import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.js'
import { dbAll, dbGet } from '../db.js'

const router = Router()

const Query = z.object({
  language: z.enum(['en', 'ja', 'ko']).optional(),
})

async function getPrimaryLanguage(userId: string) {
  const pref = await dbGet<{ primary_language: string }>(
    'SELECT primary_language FROM user_preferences WHERE user_id = ?',
    [userId],
  )
  return pref?.primary_language ?? 'en'
}

router.get('/path', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const userId = (req as AuthenticatedRequest).userId
  const parsed = Query.safeParse(req.query)
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
    return
  }

  const language = parsed.data.language ?? (await getPrimaryLanguage(userId))

  const firstLesson = await dbGet<{ lessonId: string; courseId: string }>(
    `
    SELECT ls.id as lessonId, c.id as courseId
    FROM lessons ls
    JOIN courses c ON c.id = ls.course_id
    JOIN levels l ON l.id = c.level_id
    WHERE l.language_code = ?
    ORDER BY l.code, c.order_index, ls.order_index
    LIMIT 1
  `,
    [language],
  )

  if (!firstLesson) {
    res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
    return
  }

  res.status(200).json({
    ok: true,
    data: {
      pathId: `${language}_starter`,
      items: [
        { type: 'lesson', refId: firstLesson.lessonId, reason: '从当前语种最基础课时开始建立表达闭环。' },
        { type: 'practice', refId: 'vocab', reason: '先用高频词卡建立可用词汇底座。' },
        { type: 'practice', refId: 'grammar', reason: '用短题型巩固关键句结构与常见错误。' },
      ],
    },
  })
})

router.get('/today', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const userId = (req as AuthenticatedRequest).userId
  const parsed = Query.safeParse(req.query)
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
    return
  }

  const language = parsed.data.language ?? (await getPrimaryLanguage(userId))
  const now = new Date()

  const due = await dbGet<{ c: number }>(
    'SELECT COUNT(1) as c FROM vocab_srs WHERE user_id = ? AND language_code = ? AND due_at <= ?',
    [userId, language, now.toISOString()],
  )

  const firstLesson = await dbGet<{ lessonId: string }>(
    `
    SELECT ls.id as lessonId
    FROM lessons ls
    JOIN courses c ON c.id = ls.course_id
    JOIN levels l ON l.id = c.level_id
    WHERE l.language_code = ?
    ORDER BY l.code, c.order_index, ls.order_index
    LIMIT 1
  `,
    [language],
  )

  const plan: Array<{ type: string; refId: string; minutes: number; reason: string }> = []

  if ((due?.c ?? 0) > 0) {
    plan.push({ type: 'practice', refId: 'vocab', minutes: 10, reason: '先清理到期复习，保证记忆曲线稳定。' })
  } else {
    plan.push({ type: 'practice', refId: 'vocab', minutes: 8, reason: '先热身一组词卡进入状态。' })
  }

  if (firstLesson) {
    plan.push({ type: 'lesson', refId: firstLesson.lessonId, minutes: 12, reason: '补齐关键句与情景对话，形成可用表达。' })
  }

  plan.push({ type: 'practice', refId: 'grammar', minutes: 6, reason: '用短题型把句型“拧紧”。' })

  res.status(200).json({
    ok: true,
    data: { date: now.toISOString().slice(0, 10), plan },
  })
})

export default router

