import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.js'
import { dbAll, dbGet } from '../db.js'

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

const SummaryQuery = z.object({
  language: z.enum(['en', 'ja', 'ko']).optional(),
})

router.get(
  '/summary',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req as AuthenticatedRequest).userId
    const parsed = SummaryQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    const pref = await dbGet<{ primary_language: string; target_level: string }>(
      'SELECT primary_language, target_level FROM user_preferences WHERE user_id = ?',
      [userId],
    )
    if (!pref) {
      res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
      return
    }

    const language = parsed.data.language ?? pref.primary_language
    const nowIso = new Date().toISOString()

    const events = await dbAll<{ created_at: string; duration_ms: number; event_type: string }>(
      'SELECT created_at, duration_ms, event_type FROM progress_events WHERE user_id = ? AND language_code = ? ORDER BY created_at DESC LIMIT 2000',
      [userId, language],
    )

    const totalMinutes = Math.round(
      events.reduce((acc, e) => acc + (e.duration_ms ?? 0), 0) / 60000,
    )

    const daysWithActivity = new Set<string>()
    for (const e of events) daysWithActivity.add(dayKey(e.created_at))
    const streakDays = computeStreak(daysWithActivity, nowIso)

    const enrollments = await dbAll<{ completion: number }>(
      `
      SELECT e.completion as completion
      FROM enrollments e
      JOIN courses c ON c.id = e.course_id
      JOIN levels l ON l.id = c.level_id
      WHERE e.user_id = ? AND l.language_code = ?
    `,
      [userId, language],
    )
    const courseCompletion =
      enrollments.length === 0
        ? 0
        : enrollments.reduce((a, r) => a + (r.completion ?? 0), 0) / enrollments.length

    const due = await dbGet<{ c: number }>(
      'SELECT COUNT(1) as c FROM vocab_srs WHERE user_id = ? AND language_code = ? AND due_at <= ?',
      [userId, language, nowIso],
    )

    const weak = [
      { type: 'vocab', score: 0.8 },
      { type: 'grammar', score: 0.8 },
      { type: 'speaking', score: 0.8 },
      { type: 'listening', score: 0.8 },
    ] as const

    const typeCounts = new Map<string, number>()
    for (const e of events) {
      const k =
        e.event_type === 'vocab_answer'
          ? 'vocab'
          : e.event_type === 'grammar_answer'
            ? 'grammar'
            : e.event_type === 'speaking_submit'
              ? 'speaking'
              : e.event_type === 'listening_answer'
                ? 'listening'
                : null
      if (!k) continue
      typeCounts.set(k, (typeCounts.get(k) ?? 0) + 1)
    }

    const weakSkills = weak
      .map((w) => ({
        type: w.type,
        score: Math.max(0.2, w.score - Math.min(0.6, (typeCounts.get(w.type) ?? 0) * 0.02)),
      }))
      .sort((a, b) => a.score - b.score)

    res.status(200).json({
      ok: true,
      data: {
        userId,
        language,
        level: pref.target_level,
        totalMinutes,
        streakDays,
        courseCompletion,
        reviewDueCount: due?.c ?? 0,
        weakSkills,
      },
    })
  },
)

const TimelineQuery = z.object({
  days: z.coerce.number().int().min(1).max(120).default(30),
  language: z.enum(['en', 'ja', 'ko']).optional(),
})

router.get(
  '/timeline',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req as AuthenticatedRequest).userId
    const parsed = TimelineQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    const pref = await dbGet<{ primary_language: string }>(
      'SELECT primary_language FROM user_preferences WHERE user_id = ?',
      [userId],
    )
    if (!pref) {
      res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
      return
    }

    const language = parsed.data.language ?? pref.primary_language
    const now = new Date()
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    start.setUTCDate(start.getUTCDate() - (parsed.data.days - 1))

    const events = await dbAll<{ created_at: string; duration_ms: number }>(
      'SELECT created_at, duration_ms FROM progress_events WHERE user_id = ? AND language_code = ? AND created_at >= ? ORDER BY created_at ASC',
      [userId, language, start.toISOString()],
    )

    const map = new Map<string, number>()
    for (const e of events) {
      const k = dayKey(e.created_at)
      map.set(k, (map.get(k) ?? 0) + (e.duration_ms ?? 0))
    }

    const out: Array<{ date: string; minutes: number }> = []
    const cursor = new Date(start)
    for (let i = 0; i < parsed.data.days; i++) {
      const k = cursor.toISOString().slice(0, 10)
      out.push({ date: k, minutes: Math.round((map.get(k) ?? 0) / 60000) })
      cursor.setUTCDate(cursor.getUTCDate() + 1)
    }

    res.status(200).json({ ok: true, data: out })
  },
)

export default router

