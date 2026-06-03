import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.js'
import { dbAll, dbGet, dbRun } from '../db.js'

const router = Router()

function dayKey(iso: string) {
  return iso.slice(0, 10)
}

function computeStreak(daysWithActivity: Set<string>, todayIso: string) {
  const today = new Date(todayIso)
  let streak = 0
  for (;;) {
    const key = today.toISOString().slice(0, 10)
    if (!daysWithActivity.has(key)) break
    streak += 1
    today.setUTCDate(today.getUTCDate() - 1)
  }
  return streak
}

async function syncAchievements(userId: string) {
  const nowIso = new Date().toISOString()
  const prefs = await dbGet<{ primary_language: string }>(
    'SELECT primary_language FROM user_preferences WHERE user_id = ?',
    [userId],
  )
  const primary = prefs?.primary_language ?? 'en'

  const events = await dbAll<{ event_type: string; created_at: string }>(
    'SELECT event_type, created_at FROM progress_events WHERE user_id = ? AND language_code = ? ORDER BY created_at DESC LIMIT 5000',
    [userId, primary],
  )

  const days = new Set<string>()
  const counts = new Map<string, number>()
  for (const e of events) {
    days.add(dayKey(e.created_at))
    counts.set(e.event_type, (counts.get(e.event_type) ?? 0) + 1)
  }
  const streak = computeStreak(days, nowIso)

  const ach = await dbAll<{
    id: string
    code: string
    name: string
    description: string
    rule_json: string
  }>('SELECT id, code, name, description, rule_json FROM achievements ORDER BY id')

  const owned = await dbAll<{ achievement_id: string }>(
    'SELECT achievement_id FROM user_achievements WHERE user_id = ?',
    [userId],
  )
  const ownedSet = new Set(owned.map((o) => o.achievement_id))

  for (const a of ach) {
    if (ownedSet.has(a.id)) continue
    const rule = JSON.parse(a.rule_json) as
      | { type: 'streak'; days: number }
      | { type: 'count'; eventType: string; count: number }

    const ok =
      rule.type === 'streak'
        ? streak >= rule.days
        : (counts.get(rule.eventType) ?? 0) >= rule.count

    if (!ok) continue

    await dbRun(
      'INSERT INTO user_achievements (id, user_id, achievement_id, earned_at, claimed) VALUES (?, ?, ?, ?, ?)',
      [nanoid(), userId, a.id, nowIso, 0],
    )
  }
}

router.get('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const userId = (req as AuthenticatedRequest).userId
  await syncAchievements(userId)

  const rows = await dbAll<{
    id: string
    code: string
    name: string
    description: string
    earned_at: string | null
    claimed: number | null
  }>(
    `
    SELECT
      a.id as id,
      a.code as code,
      a.name as name,
      a.description as description,
      ua.earned_at as earned_at,
      ua.claimed as claimed
    FROM achievements a
    LEFT JOIN user_achievements ua
      ON ua.achievement_id = a.id AND ua.user_id = ?
    ORDER BY a.id
  `,
    [userId],
  )

  res.status(200).json({
    ok: true,
    data: rows.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      earnedAt: r.earned_at,
      claimed: (r.claimed ?? 0) === 1,
      earned: !!r.earned_at,
    })),
  })
})

const ClaimSchema = z.object({
  achievementId: z.string().min(3),
})

router.post('/claim', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const userId = (req as AuthenticatedRequest).userId
  const parsed = ClaimSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
    return
  }

  const row = await dbGet<{ id: string; claimed: number }>(
    'SELECT id, claimed FROM user_achievements WHERE user_id = ? AND achievement_id = ?',
    [userId, parsed.data.achievementId],
  )
  if (!row) {
    res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
    return
  }

  if (row.claimed === 1) {
    res.status(200).json({ ok: true, data: true })
    return
  }

  await dbRun('UPDATE user_achievements SET claimed = 1 WHERE id = ?', [row.id])
  res.status(200).json({ ok: true, data: true })
})

export default router

