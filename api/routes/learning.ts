import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.js'
import { dbAll, dbGet, dbRun } from '../db.js'

const router = Router()

const CompleteSchema = z.object({
  durationMs: z.number().int().min(0).max(4 * 60 * 60 * 1000).default(0),
})

router.post(
  '/lessons/:lessonId/complete',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req as AuthenticatedRequest).userId
    const lessonId = req.params.lessonId
    const parsed = CompleteSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    const info = await dbGet<{ courseId: string; language: string }>(
      `
      SELECT ls.course_id as courseId, l.language_code as language
      FROM lessons ls
      JOIN courses c ON c.id = ls.course_id
      JOIN levels l ON l.id = c.level_id
      WHERE ls.id = ?
    `,
      [lessonId],
    )
    if (!info) {
      res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
      return
    }

    const now = new Date().toISOString()

    await dbRun(
      'INSERT INTO progress_events (id, user_id, language_code, event_type, ref_id, duration_ms, score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [nanoid(), userId, info.language, 'lesson_complete', lessonId, parsed.data.durationMs, 1, now],
    )

    const enrolled = await dbGet<{ id: string }>(
      'SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?',
      [userId, info.courseId],
    )
    if (!enrolled) {
      await dbRun(
        'INSERT INTO enrollments (id, user_id, course_id, enrolled_at, completion) VALUES (?, ?, ?, ?, ?)',
        [nanoid(), userId, info.courseId, now, 0],
      )
    }

    const total = await dbGet<{ c: number }>(
      'SELECT COUNT(1) as c FROM lessons WHERE course_id = ?',
      [info.courseId],
    )

    const completed = await dbGet<{ c: number }>(
      `
      SELECT COUNT(1) as c FROM (
        SELECT DISTINCT ref_id FROM progress_events
        WHERE user_id = ? AND event_type = 'lesson_complete' AND ref_id IN (
          SELECT id FROM lessons WHERE course_id = ?
        )
      )
    `,
      [userId, info.courseId],
    )

    const completion =
      (total?.c ?? 0) === 0 ? 0 : Math.min(1, (completed?.c ?? 0) / (total?.c ?? 1))

    await dbRun(
      'UPDATE enrollments SET completion = ? WHERE user_id = ? AND course_id = ?',
      [completion, userId, info.courseId],
    )

    res.status(200).json({ ok: true, data: { completion } })
  },
)

export default router

