import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.js'
import { dbGet, dbRun } from '../db.js'

const router = Router()

router.get('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const userId = (req as AuthenticatedRequest).userId
  const user = await dbGet<{
    id: string
    email: string
    nickname: string
    avatar_url: string | null
  }>('SELECT id, email, nickname, avatar_url FROM users WHERE id = ?', [userId])

  const prefs = await dbGet<{
    primary_language: string
    target_level: string
    daily_minutes_goal: number
    languages_json: string
    goals_json: string
  }>(
    'SELECT primary_language, target_level, daily_minutes_goal, languages_json, goals_json FROM user_preferences WHERE user_id = ?',
    [userId],
  )

  if (!user || !prefs) {
    res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
    return
  }

  res.status(200).json({
    ok: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        avatarUrl: user.avatar_url,
      },
      preferences: {
        primaryLanguage: prefs.primary_language,
        targetLevel: prefs.target_level,
        dailyMinutesGoal: prefs.daily_minutes_goal,
        languages: JSON.parse(prefs.languages_json) as string[],
        goals: JSON.parse(prefs.goals_json) as string[],
      },
    },
  })
})

const PatchMeSchema = z.object({
  nickname: z.string().min(1).max(24).optional(),
  avatarUrl: z.string().url().optional(),
  dailyMinutesGoal: z.number().int().min(5).max(240).optional(),
})

router.patch(
  '/',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req as AuthenticatedRequest).userId
    const parsed = PatchMeSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    const now = new Date().toISOString()
    if (parsed.data.nickname || parsed.data.avatarUrl) {
      const existed = await dbGet<{ id: string }>('SELECT id FROM users WHERE id = ?', [
        userId,
      ])
      if (!existed) {
        res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
        return
      }
      if (parsed.data.nickname) {
        await dbRun('UPDATE users SET nickname = ? WHERE id = ?', [
          parsed.data.nickname,
          userId,
        ])
      }
      if (parsed.data.avatarUrl) {
        await dbRun('UPDATE users SET avatar_url = ? WHERE id = ?', [
          parsed.data.avatarUrl,
          userId,
        ])
      }
    }

    if (typeof parsed.data.dailyMinutesGoal === 'number') {
      await dbRun(
        'UPDATE user_preferences SET daily_minutes_goal = ?, updated_at = ? WHERE user_id = ?',
        [parsed.data.dailyMinutesGoal, now, userId],
      )
    }

    res.status(200).json({ ok: true, data: true })
  },
)

const PreferencesSchema = z.object({
  languages: z.array(z.enum(['en', 'ja', 'ko'])).min(1),
  primaryLanguage: z.enum(['en', 'ja', 'ko']),
  targetLevel: z.string().min(2).max(6),
  goals: z.array(z.string().min(1).max(40)).max(10).default([]),
})

router.put(
  '/preferences',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req as AuthenticatedRequest).userId
    const parsed = PreferencesSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    const now = new Date().toISOString()
    await dbRun(
      'UPDATE user_preferences SET primary_language = ?, target_level = ?, languages_json = ?, goals_json = ?, updated_at = ? WHERE user_id = ?',
      [
        parsed.data.primaryLanguage,
        parsed.data.targetLevel,
        JSON.stringify(parsed.data.languages),
        JSON.stringify(parsed.data.goals),
        now,
        userId,
      ],
    )

    res.status(200).json({ ok: true, data: true })
  },
)

export default router

