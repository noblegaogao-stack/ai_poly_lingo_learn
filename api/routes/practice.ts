import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { nanoid } from 'nanoid'
import { requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.js'
import { dbAll, dbGet, dbRun } from '../db.js'

const router = Router()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.join(__dirname, '..', '..')
const uploadsDir = path.join(rootDir, '.data', 'uploads')

function ensureDir(p: string) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true })
}

function nowIso() {
  return new Date().toISOString()
}

const VocabQueueQuery = z.object({
  language: z.enum(['en', 'ja', 'ko']),
})

router.get(
  '/vocab/queue',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req as AuthenticatedRequest).userId
    const parsed = VocabQueueQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }
    const language = parsed.data.language
    const now = nowIso()

    const due = await dbAll<{
      id: string
      term: string
      reading: string | null
      meaning: string
      example: string | null
    }>(
      `
      SELECT v.id, v.term, v.reading, v.meaning, v.example
      FROM vocab_srs s
      JOIN vocab_items v ON v.id = s.vocab_item_id
      WHERE s.user_id = ? AND s.language_code = ? AND s.due_at <= ?
      ORDER BY s.due_at ASC
      LIMIT 12
    `,
      [userId, language, now],
    )

    if (due.length > 0) {
      res.status(200).json({ ok: true, data: { mode: 'review', items: due } })
      return
    }

    const items = await dbAll<{
      id: string
      term: string
      reading: string | null
      meaning: string
      example: string | null
    }>(
      `
      SELECT id, term, reading, meaning, example
      FROM vocab_items
      WHERE language_code = ?
      ORDER BY id
      LIMIT 12
    `,
      [language],
    )
    res.status(200).json({ ok: true, data: { mode: 'learn', items } })
  },
)

const VocabAnswerSchema = z.object({
  itemId: z.string().min(3),
  result: z.enum(['again', 'hard', 'good', 'easy']),
  durationMs: z.number().int().min(0).max(10 * 60 * 1000).default(0),
  language: z.enum(['en', 'ja', 'ko']),
})

router.post(
  '/vocab/answer',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req as AuthenticatedRequest).userId
    const parsed = VocabAnswerSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    const { itemId, result, durationMs, language } = parsed.data
    const now = new Date()

    const row = await dbGet<{
      id: string
      ease: number
      interval_days: number
    }>(
      'SELECT id, ease, interval_days FROM vocab_srs WHERE user_id = ? AND vocab_item_id = ?',
      [userId, itemId],
    )

    const baseInterval =
      result === 'again' ? 0 : result === 'hard' ? 1 : result === 'good' ? 2 : 4
    const nextInterval = row ? Math.max(baseInterval, Math.round(row.interval_days * 1.7)) : baseInterval
    const dueAt = new Date(now)
    dueAt.setUTCDate(dueAt.getUTCDate() + (nextInterval === 0 ? 0 : nextInterval))

    if (!row) {
      await dbRun(
        'INSERT INTO vocab_srs (id, user_id, language_code, vocab_item_id, ease, interval_days, due_at, last_result) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          nanoid(),
          userId,
          language,
          itemId,
          2.5,
          nextInterval === 0 ? 1 : nextInterval,
          dueAt.toISOString(),
          result === 'again' ? 0 : result === 'hard' ? 1 : result === 'good' ? 2 : 3,
        ],
      )
    } else {
      await dbRun('UPDATE vocab_srs SET interval_days = ?, due_at = ?, last_result = ? WHERE id = ?', [
        nextInterval === 0 ? 1 : nextInterval,
        dueAt.toISOString(),
        result === 'again' ? 0 : result === 'hard' ? 1 : result === 'good' ? 2 : 3,
        row.id,
      ])
    }

    await dbRun(
      'INSERT INTO progress_events (id, user_id, language_code, event_type, ref_id, duration_ms, score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        nanoid(),
        userId,
        language,
        'vocab_answer',
        itemId,
        durationMs,
        result === 'again' ? 0 : result === 'hard' ? 0.4 : result === 'good' ? 0.7 : 1,
        now.toISOString(),
      ],
    )

    res.status(200).json({ ok: true, data: { dueAt: dueAt.toISOString() } })
  },
)

const GrammarNextQuery = z.object({
  language: z.enum(['en', 'ja', 'ko']),
})

router.get(
  '/grammar/next',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const parsed = GrammarNextQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    const language = parsed.data.language
    const list = await dbAll<{ id: string; payload_json: string }>(
      "SELECT id, payload_json FROM exercises WHERE type = 'grammar' AND language_code = ? ORDER BY RANDOM() LIMIT 1",
      [language],
    )
    if (!list[0]) {
      res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
      return
    }

    res.status(200).json({
      ok: true,
      data: { id: list[0].id, payload: JSON.parse(list[0].payload_json) as unknown },
    })
  },
)

const GrammarAnswerSchema = z.object({
  questionId: z.string().min(3),
  answerIndex: z.number().int().min(0).max(10),
  durationMs: z.number().int().min(0).max(10 * 60 * 1000).default(0),
  language: z.enum(['en', 'ja', 'ko']),
})

router.post(
  '/grammar/answer',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req as AuthenticatedRequest).userId
    const parsed = GrammarAnswerSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    const row = await dbGet<{ payload_json: string }>(
      'SELECT payload_json FROM exercises WHERE id = ?',
      [parsed.data.questionId],
    )
    if (!row) {
      res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
      return
    }

    const payload = JSON.parse(row.payload_json) as {
      answerIndex: number
      explanation?: string
    }
    const correct = payload.answerIndex === parsed.data.answerIndex
    const score = correct ? 1 : 0
    const now = nowIso()

    await dbRun(
      'INSERT INTO progress_events (id, user_id, language_code, event_type, ref_id, duration_ms, score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        nanoid(),
        userId,
        parsed.data.language,
        'grammar_answer',
        parsed.data.questionId,
        parsed.data.durationMs,
        score,
        now,
      ],
    )

    res.status(200).json({
      ok: true,
      data: { correct, explanation: payload.explanation ?? null },
    })
  },
)

const SpeakingSubmitSchema = z.object({
  promptId: z.string().min(1).max(64),
  language: z.enum(['en', 'ja', 'ko']),
  durationMs: z.number().int().min(0).max(10 * 60 * 1000).default(0),
  audioBase64: z.string().min(20),
})

router.post(
  '/speaking/submit',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req as AuthenticatedRequest).userId
    const parsed = SpeakingSubmitSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    ensureDir(uploadsDir)
    const id = nanoid()
    const fileName = `${id}.webm`
    const filePath = path.join(uploadsDir, fileName)
    const raw = parsed.data.audioBase64.includes(',')
      ? parsed.data.audioBase64.split(',')[1]
      : parsed.data.audioBase64

    const buf = Buffer.from(raw, 'base64')
    fs.writeFileSync(filePath, buf)

    const now = nowIso()
    await dbRun(
      'INSERT INTO speaking_submissions (id, user_id, language_code, prompt_id, audio_path, duration_ms, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        userId,
        parsed.data.language,
        parsed.data.promptId,
        fileName,
        parsed.data.durationMs,
        now,
      ],
    )

    await dbRun(
      'INSERT INTO progress_events (id, user_id, language_code, event_type, ref_id, duration_ms, score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [nanoid(), userId, parsed.data.language, 'speaking_submit', id, parsed.data.durationMs, 0.6, now],
    )

    res.status(200).json({ ok: true, data: { id } })
  },
)

const ListeningNextQuery = z.object({
  language: z.enum(['en', 'ja', 'ko']),
})

router.get(
  '/listening/next',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const parsed = ListeningNextQuery.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    const language = parsed.data.language
    const list = await dbAll<{ id: string; payload_json: string }>(
      "SELECT id, payload_json FROM exercises WHERE type = 'listening' AND language_code = ? ORDER BY RANDOM() LIMIT 1",
      [language],
    )

    if (!list[0]) {
      const fallback = await dbAll<{ id: string; payload_json: string }>(
        "SELECT id, payload_json FROM exercises WHERE type = 'grammar' AND language_code = ? ORDER BY RANDOM() LIMIT 1",
        [language],
      )
      if (!fallback[0]) {
        res.status(404).json({ ok: false, error: { code: 'NOT_FOUND' } })
        return
      }
      res.status(200).json({
        ok: true,
        data: { id: `${fallback[0].id}_listen`, payload: JSON.parse(fallback[0].payload_json) as unknown },
      })
      return
    }

    res.status(200).json({
      ok: true,
      data: { id: list[0].id, payload: JSON.parse(list[0].payload_json) as unknown },
    })
  },
)

const ListeningAnswerSchema = z.object({
  questionId: z.string().min(3),
  correct: z.boolean(),
  durationMs: z.number().int().min(0).max(10 * 60 * 1000).default(0),
  language: z.enum(['en', 'ja', 'ko']),
})

router.post(
  '/listening/answer',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req as AuthenticatedRequest).userId
    const parsed = ListeningAnswerSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
      return
    }

    const now = nowIso()
    await dbRun(
      'INSERT INTO progress_events (id, user_id, language_code, event_type, ref_id, duration_ms, score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        nanoid(),
        userId,
        parsed.data.language,
        'listening_answer',
        parsed.data.questionId,
        parsed.data.durationMs,
        parsed.data.correct ? 1 : 0,
        now,
      ],
    )

    res.status(200).json({ ok: true, data: true })
  },
)

export default router
