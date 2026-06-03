/**
 * This is a user authentication API route demo.
 * Handle user registration, login, token management, etc.
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { nanoid } from 'nanoid'
import crypto from 'crypto'
import { dbGet, dbRun } from '../db.js'

const router = Router()

function getJwtSecret() {
  return process.env.JWT_SECRET ?? 'dev-secret-change-me'
}

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

function issueTokens(userId: string) {
  const secret = getJwtSecret()
  const accessToken = jwt.sign({ sub: userId }, secret, { expiresIn: '30m' })
  const refreshToken = nanoid(40)
  return { accessToken, refreshToken }
}

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  nickname: z.string().min(1).max(24),
})

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  const parsed = RegisterSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
    return
  }

  const { email, password, nickname } = parsed.data
  const existed = await dbGet<{ id: string }>('SELECT id FROM users WHERE email = ?', [
    email,
  ])
  if (existed) {
    res.status(409).json({ ok: false, error: { code: 'EMAIL_EXISTS' } })
    return
  }

  const userId = nanoid()
  const passwordHash = await bcrypt.hash(password, 10)
  const now = new Date().toISOString()

  await dbRun(
    'INSERT INTO users (id, email, password_hash, nickname, avatar_url, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [userId, email, passwordHash, nickname, null, now],
  )

  await dbRun(
    'INSERT INTO user_preferences (user_id, primary_language, target_level, daily_minutes_goal, languages_json, goals_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [userId, 'en', 'A1', 20, JSON.stringify(['en']), JSON.stringify([]), now, now],
  )

  const { accessToken, refreshToken } = issueTokens(userId)
  const refreshId = nanoid()
  await dbRun(
    'INSERT INTO refresh_tokens (id, user_id, token_hash, created_at, revoked_at) VALUES (?, ?, ?, ?, ?)',
    [refreshId, userId, hashToken(refreshToken), now, null],
  )

  res.status(200).json({
    ok: true,
    data: {
      accessToken,
      refreshToken,
      user: { id: userId, email, nickname },
    },
  })
})

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(128),
})

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const parsed = LoginSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
    return
  }

  const { email, password } = parsed.data
  const user = await dbGet<{
    id: string
    email: string
    password_hash: string
    nickname: string
  }>('SELECT id, email, password_hash, nickname FROM users WHERE email = ?', [email])

  if (!user) {
    res.status(401).json({ ok: false, error: { code: 'INVALID_CREDENTIALS' } })
    return
  }

  const ok = await bcrypt.compare(password, user.password_hash)
  if (!ok) {
    res.status(401).json({ ok: false, error: { code: 'INVALID_CREDENTIALS' } })
    return
  }

  const { accessToken, refreshToken } = issueTokens(user.id)
  const refreshId = nanoid()
  const now = new Date().toISOString()
  await dbRun(
    'INSERT INTO refresh_tokens (id, user_id, token_hash, created_at, revoked_at) VALUES (?, ?, ?, ?, ?)',
    [refreshId, user.id, hashToken(refreshToken), now, null],
  )

  res.status(200).json({
    ok: true,
    data: {
      accessToken,
      refreshToken,
      user: { id: user.id, email: user.email, nickname: user.nickname },
    },
  })
})

const RefreshSchema = z.object({
  refreshToken: z.string().min(10),
})

router.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  const parsed = RefreshSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
    return
  }

  const rtHash = hashToken(parsed.data.refreshToken)
  const row = await dbGet<{ id: string; user_id: string; revoked_at: string | null }>(
    'SELECT id, user_id, revoked_at FROM refresh_tokens WHERE token_hash = ?',
    [rtHash],
  )
  if (!row || row.revoked_at) {
    res.status(401).json({ ok: false, error: { code: 'INVALID_REFRESH' } })
    return
  }

  await dbRun('UPDATE refresh_tokens SET revoked_at = ? WHERE id = ?', [
    new Date().toISOString(),
    row.id,
  ])

  const { accessToken, refreshToken } = issueTokens(row.user_id)
  const refreshId = nanoid()
  const now = new Date().toISOString()
  await dbRun(
    'INSERT INTO refresh_tokens (id, user_id, token_hash, created_at, revoked_at) VALUES (?, ?, ?, ?, ?)',
    [refreshId, row.user_id, hashToken(refreshToken), now, null],
  )

  res.status(200).json({
    ok: true,
    data: { accessToken, refreshToken },
  })
})

const LogoutSchema = z.object({
  refreshToken: z.string().min(10),
})

router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  const parsed = LogoutSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: { code: 'BAD_INPUT' } })
    return
  }
  const rtHash = hashToken(parsed.data.refreshToken)
  await dbRun('UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ?', [
    new Date().toISOString(),
    rtHash,
  ])
  res.status(200).json({ ok: true, data: true })
})

export default router
