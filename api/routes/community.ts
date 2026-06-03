import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.js'
import { dbAll, dbGet, dbRun } from '../db.js'

const router = Router()

const ListQuery = z.object({
  language: z.enum(['en', 'ja', 'ko']).optional(),
  sort: z.enum(['hot', 'new']).optional(),
})

router.get('/posts', async (req: Request, res: Response): Promise<void> => {
  const parsed = ListQuery.safeParse(req.query)
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
    return
  }

  const where: string[] = []
  const params: unknown[] = []
  if (parsed.data.language) {
    where.push('p.language_code = ?')
    params.push(parsed.data.language)
  }

  const order =
    parsed.data.sort === 'hot'
      ? 'ORDER BY p.like_count DESC, p.created_at DESC'
      : 'ORDER BY p.created_at DESC'

  const sql = `
    SELECT
      p.id as id,
      p.title as title,
      p.body as body,
      p.language_code as language,
      p.like_count as likeCount,
      p.created_at as createdAt,
      u.nickname as author
    FROM community_posts p
    JOIN users u ON u.id = p.user_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ${order}
    LIMIT 50
  `

  const items = await dbAll<{
    id: string
    title: string
    body: string
    language: string
    likeCount: number
    createdAt: string
    author: string
  }>(sql, params)

  res.status(200).json({ ok: true, data: items })
})

const CreatePostSchema = z.object({
  language: z.enum(['en', 'ja', 'ko']),
  title: z.string().min(2).max(60),
  body: z.string().min(2).max(2000),
})

router.post(
  '/posts',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req as AuthenticatedRequest).userId
    const parsed = CreatePostSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    const now = new Date().toISOString()
    const id = nanoid()
    await dbRun(
      'INSERT INTO community_posts (id, user_id, language_code, title, body, like_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, userId, parsed.data.language, parsed.data.title, parsed.data.body, 0, now],
    )
    await dbRun(
      'INSERT INTO progress_events (id, user_id, language_code, event_type, ref_id, duration_ms, score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [nanoid(), userId, parsed.data.language, 'community_post', id, 0, 1, now],
    )

    res.status(200).json({ ok: true, data: { id } })
  },
)

router.get(
  '/posts/:postId',
  async (req: Request, res: Response): Promise<void> => {
    const postId = req.params.postId
    const post = await dbGet<{
      id: string
      title: string
      body: string
      language: string
      likeCount: number
      createdAt: string
      author: string
    }>(
      `
      SELECT
        p.id as id,
        p.title as title,
        p.body as body,
        p.language_code as language,
        p.like_count as likeCount,
        p.created_at as createdAt,
        u.nickname as author
      FROM community_posts p
      JOIN users u ON u.id = p.user_id
      WHERE p.id = ?
    `,
      [postId],
    )

    if (!post) {
      res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
      return
    }

    const comments = await dbAll<{
      id: string
      body: string
      createdAt: string
      author: string
    }>(
      `
      SELECT
        c.id as id,
        c.body as body,
        c.created_at as createdAt,
        u.nickname as author
      FROM community_comments c
      JOIN users u ON u.id = c.user_id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC
      LIMIT 200
    `,
      [postId],
    )

    res.status(200).json({ ok: true, data: { post, comments } })
  },
)

const CreateCommentSchema = z.object({
  body: z.string().min(1).max(800),
})

router.post(
  '/posts/:postId/comments',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req as AuthenticatedRequest).userId
    const postId = req.params.postId
    const parsed = CreateCommentSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    const post = await dbGet<{ id: string; language_code: string }>(
      'SELECT id, language_code FROM community_posts WHERE id = ?',
      [postId],
    )
    if (!post) {
      res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
      return
    }

    const now = new Date().toISOString()
    const id = nanoid()
    await dbRun(
      'INSERT INTO community_comments (id, post_id, user_id, body, created_at) VALUES (?, ?, ?, ?, ?)',
      [id, postId, userId, parsed.data.body, now],
    )

    res.status(200).json({ ok: true, data: { id } })
  },
)

router.post(
  '/posts/:postId/like',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const postId = req.params.postId
    const post = await dbGet<{ id: string }>('SELECT id FROM community_posts WHERE id = ?', [
      postId,
    ])
    if (!post) {
      res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
      return
    }
    await dbRun('UPDATE community_posts SET like_count = like_count + 1 WHERE id = ?', [postId])
    res.status(200).json({ ok: true, data: true })
  },
)

const ReportSchema = z.object({
  targetType: z.enum(['post', 'comment']),
  targetId: z.string().min(5),
  reason: z.string().min(2).max(200),
})

router.post(
  '/report',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const parsed = ReportSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }
    res.status(200).json({ ok: true, data: true })
  },
)

export default router

