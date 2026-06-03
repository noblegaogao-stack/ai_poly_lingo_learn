import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { dbAll, dbGet } from '../db.js'

const router = Router()

const CatalogQuery = z.object({
  language: z.enum(['en', 'ja', 'ko']).optional(),
  level: z.string().optional(),
})

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const parsed = CatalogQuery.safeParse(req.query)
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
    return
  }

  const language = parsed.data.language
  const level = parsed.data.level

  const where: string[] = []
  const params: unknown[] = []

  if (language) {
    where.push('l.language_code = ?')
    params.push(language)
  }
  if (level) {
    where.push('l.code = ?')
    params.push(level)
  }

  const sql = `
    SELECT
      c.id as id,
      c.title as title,
      c.description as description,
      l.language_code as language,
      l.code as level,
      (
        SELECT COUNT(1) FROM lessons ls WHERE ls.course_id = c.id
      ) as lessonCount
    FROM courses c
    JOIN levels l ON l.id = c.level_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY l.language_code, l.code, c.order_index
  `

  const items = await dbAll<{
    id: string
    title: string
    description: string | null
    language: string
    level: string
    lessonCount: number
  }>(sql, params)

  res.status(200).json({ ok: true, data: items })
})

router.get(
  '/courses/:courseId',
  async (req: Request, res: Response): Promise<void> => {
    const courseId = req.params.courseId
    const course = await dbGet<{
      id: string
      title: string
      description: string | null
      language: string
      level: string
    }>(
      `
      SELECT
        c.id as id,
        c.title as title,
        c.description as description,
        l.language_code as language,
        l.code as level
      FROM courses c
      JOIN levels l ON l.id = c.level_id
      WHERE c.id = ?
    `,
      [courseId],
    )
    if (!course) {
      res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
      return
    }

    const lessons = await dbAll<{ id: string; title: string; order_index: number }>(
      'SELECT id, title, order_index FROM lessons WHERE course_id = ? ORDER BY order_index',
      [courseId],
    )

    res.status(200).json({ ok: true, data: { ...course, lessons } })
  },
)

router.get(
  '/lessons/:lessonId',
  async (req: Request, res: Response): Promise<void> => {
    const lessonId = req.params.lessonId
    const lesson = await dbGet<{
      id: string
      course_id: string
      title: string
      content_json: string
      order_index: number
    }>('SELECT id, course_id, title, content_json, order_index FROM lessons WHERE id = ?', [
      lessonId,
    ])

    if (!lesson) {
      res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
      return
    }

    const exercises = await dbAll<{ id: string; type: string }>(
      'SELECT id, type FROM exercises WHERE lesson_id = ? ORDER BY id',
      [lessonId],
    )

    res.status(200).json({
      ok: true,
      data: {
        id: lesson.id,
        courseId: lesson.course_id,
        title: lesson.title,
        orderIndex: lesson.order_index,
        content: JSON.parse(lesson.content_json) as unknown,
        exercises,
      },
    })
  },
)

export default router

