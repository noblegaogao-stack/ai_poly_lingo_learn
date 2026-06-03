/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import meRoutes from './routes/me.js'
import catalogRoutes from './routes/catalog.js'
import progressRoutes from './routes/progress.js'
import recommendRoutes from './routes/recommend.js'
import practiceRoutes from './routes/practice.js'
import communityRoutes from './routes/community.js'
import achievementsRoutes from './routes/achievements.js'
import learningRoutes from './routes/learning.js'
import { getDb } from './db.js'

// for esm mode
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// load env
dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

void getDb()

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/me', meRoutes)
app.use('/api/catalog', catalogRoutes)
app.use('/api/progress', progressRoutes)
app.use('/api/recommend', recommendRoutes)
app.use('/api/practice', practiceRoutes)
app.use('/api/community', communityRoutes)
app.use('/api/achievements', achievementsRoutes)
app.use('/api', learningRoutes)

app.use('/media', express.static(path.join(__dirname, '..', '.data', 'uploads')))

/**
 * health
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      ok: true,
      data: 'ok',
    })
  },
)

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    ok: false,
    error: { code: 'INTERNAL_ERROR' },
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    ok: false,
    error: { code: 'NOT_FOUND' },
  })
})

export default app
