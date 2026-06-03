import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'

function getJwtSecret() {
  return process.env.JWT_SECRET ?? 'dev-secret-change-me'
}

export type AuthenticatedRequest = Request & { userId: string }

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ ok: false, error: { code: 'UNAUTHORIZED' } })
    return
  }

  const token = header.slice('Bearer '.length)
  try {
    const payload = jwt.verify(token, getJwtSecret()) as { sub?: string }
    const userId = payload.sub
    if (!userId) {
      res.status(401).json({ ok: false, error: { code: 'UNAUTHORIZED' } })
      return
    }
    ;(req as AuthenticatedRequest).userId = userId
    next()
  } catch {
    res.status(401).json({ ok: false, error: { code: 'UNAUTHORIZED' } })
  }
}

