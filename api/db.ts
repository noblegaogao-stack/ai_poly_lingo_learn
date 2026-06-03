import initSqlJs from 'sql.js'
import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'

type SqlJsDatabase = import('sql.js').Database

const require = createRequire(import.meta.url)
const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm')

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const rootDir = path.join(__dirname, '..')
const dataDir = path.join(rootDir, '.data')
const dbFilePath = path.join(dataDir, 'app.sqlite')
const migrationsDir = path.join(rootDir, 'migrations')

function ensureDir(p: string) {
  if (!fs.existsSync(p)) {
    fs.mkdirSync(p, { recursive: true })
  }
}

function nowIso() {
  return new Date().toISOString()
}

let db: SqlJsDatabase | null = null
let dbInitPromise: Promise<SqlJsDatabase> | null = null

async function initDb(): Promise<SqlJsDatabase> {
  ensureDir(dataDir)
  const SQL = await initSqlJs({ locateFile: () => wasmPath })
  const fileExists = fs.existsSync(dbFilePath)
  const data = fileExists ? new Uint8Array(fs.readFileSync(dbFilePath)) : undefined
  const d = new SQL.Database(data)

  d.run(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );`,
  )

  await migrate(d)
  await seedIfNeeded(d)

  persist(d)
  return d
}

function persist(d: SqlJsDatabase) {
  const data = d.export()
  fs.writeFileSync(dbFilePath, Buffer.from(data))
}

async function migrate(d: SqlJsDatabase) {
  if (!fs.existsSync(migrationsDir)) return

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort()

  const applied = new Set<string>()
  const appliedRows = d.exec('SELECT id FROM schema_migrations')
  if (appliedRows[0]?.values) {
    for (const row of appliedRows[0].values) {
      const id = row[0]
      if (typeof id === 'string') applied.add(id)
    }
  }

  for (const f of files) {
    if (applied.has(f)) continue
    const sql = fs.readFileSync(path.join(migrationsDir, f), 'utf-8')
    d.run(sql)
    const stmt = d.prepare(
      'INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)',
    )
    stmt.run([f, nowIso()])
    stmt.free()
    persist(d)
  }
}

async function seedIfNeeded(d: SqlJsDatabase) {
  const rows = d.exec('SELECT COUNT(1) as c FROM languages')
  const c = rows[0]?.values?.[0]?.[0]
  if (typeof c === 'number' && c > 0) return

  d.run(
    `INSERT INTO languages (code, name) VALUES
      ('en', '英语'),
      ('ja', '日语'),
      ('ko', '韩语');`,
  )

  const levels = [
    { code: 'A1', name: '入门' },
    { code: 'A2', name: '基础' },
    { code: 'B1', name: '进阶' },
    { code: 'B2', name: '熟练' },
  ]

  for (const lang of ['en', 'ja', 'ko'] as const) {
    for (const lvl of levels) {
      const id = `${lang}_${lvl.code}`
      const stmt = d.prepare(
        'INSERT INTO levels (id, language_code, code, name) VALUES (?, ?, ?, ?)',
      )
      stmt.run([id, lang, lvl.code, `${lvl.name}（${lvl.code}）`])
      stmt.free()
    }
  }

  const courseSeed = [
    {
      language: 'en',
      levelId: 'en_A1',
      courses: [
        {
          id: 'en_a1_course_1',
          title: 'A1 生存英语：日常寒暄',
          description: '从招呼、自我介绍到简单问路，建立最小表达闭环。',
          lessons: [
            {
              id: 'en_a1_l1',
              title: 'Hello & Nice to meet you',
              content: {
                blocks: [
                  {
                    type: 'text',
                    title: '目标',
                    body: '掌握最常用的招呼与自我介绍句型。',
                  },
                  {
                    type: 'dialog',
                    title: '情景对话',
                    lines: [
                      { s: 'A', t: 'Hi! I’m Alex.' },
                      { s: 'B', t: 'Nice to meet you, Alex. I’m Mia.' },
                    ],
                  },
                  {
                    type: 'key',
                    title: '关键句',
                    items: [
                      'Hi, I’m …',
                      'Nice to meet you.',
                      'Where are you from?',
                    ],
                  },
                ],
              },
            },
          ],
        },
      ],
    },
    {
      language: 'ja',
      levelId: 'ja_A1',
      courses: [
        {
          id: 'ja_a1_course_1',
          title: 'A1 日语入门：自我介绍',
          description: '从「はじめまして」开始，建立基础交流。',
          lessons: [
            {
              id: 'ja_a1_l1',
              title: 'はじめまして',
              content: {
                blocks: [
                  {
                    type: 'text',
                    title: '目标',
                    body: '掌握基础自我介绍模板与礼貌表达。',
                  },
                  {
                    type: 'dialog',
                    title: '情景对话',
                    lines: [
                      { s: 'A', t: 'はじめまして。アレックスです。' },
                      { s: 'B', t: 'ミアです。よろしくお願いします。' },
                    ],
                  },
                ],
              },
            },
          ],
        },
      ],
    },
    {
      language: 'ko',
      levelId: 'ko_A1',
      courses: [
        {
          id: 'ko_a1_course_1',
          title: 'A1 韩语入门：基础问候',
          description: '学会最常用的问候语与礼貌表达。',
          lessons: [
            {
              id: 'ko_a1_l1',
              title: '안녕하세요',
              content: {
                blocks: [
                  { type: 'text', title: '目标', body: '掌握基础问候与自我介绍。' },
                  {
                    type: 'dialog',
                    title: '情景对话',
                    lines: [
                      { s: 'A', t: '안녕하세요. 저는 Alex예요.' },
                      { s: 'B', t: '만나서 반가워요. 저는 Mia예요.' },
                    ],
                  },
                ],
              },
            },
          ],
        },
      ],
    },
  ] as const

  for (const langSeed of courseSeed) {
    for (const c of langSeed.courses) {
      const stmtCourse = d.prepare(
        'INSERT INTO courses (id, level_id, title, description, order_index) VALUES (?, ?, ?, ?, ?)',
      )
      stmtCourse.run([c.id, langSeed.levelId, c.title, c.description, 0])
      stmtCourse.free()

      for (let i = 0; i < c.lessons.length; i++) {
        const l = c.lessons[i]
        const stmtLesson = d.prepare(
          'INSERT INTO lessons (id, course_id, title, content_json, order_index) VALUES (?, ?, ?, ?, ?)',
        )
        stmtLesson.run([l.id, c.id, l.title, JSON.stringify(l.content), i])
        stmtLesson.free()

        const grammarPayload = {
          prompt: '选择正确的句子：',
          choices: ['Hi, I Alex.', "Hi, I'm Alex.", 'Hi, am Alex.'],
          answerIndex: 1,
          explanation: "I’m = I am 的缩写。'I Alex' 不完整，'am Alex' 缺少主语。",
        }

        const stmtEx = d.prepare(
          'INSERT INTO exercises (id, lesson_id, language_code, type, payload_json, difficulty) VALUES (?, ?, ?, ?, ?, ?)',
        )
        stmtEx.run([
          `${l.id}_g1`,
          l.id,
          langSeed.language,
          'grammar',
          JSON.stringify(grammarPayload),
          1,
        ])
        stmtEx.free()
      }
    }
  }

  const vocabSeed = [
    {
      language: 'en',
      items: [
        {
          id: 'en_vocab_hello',
          term: 'hello',
          meaning: '你好；喂',
          example: 'Hello! Nice to meet you.',
        },
        {
          id: 'en_vocab_meet',
          term: 'meet',
          meaning: '见面；遇见',
          example: 'Nice to meet you.',
        },
      ],
    },
    {
      language: 'ja',
      items: [
        {
          id: 'ja_vocab_hajimemashite',
          term: 'はじめまして',
          reading: 'はじめまして',
          meaning: '初次见面',
          example: 'はじめまして。よろしくお願いします。',
        },
        {
          id: 'ja_vocab_yoroshiku',
          term: 'よろしく',
          reading: 'よろしく',
          meaning: '请多关照',
          example: 'よろしくお願いします。',
        },
      ],
    },
    {
      language: 'ko',
      items: [
        {
          id: 'ko_vocab_annyeong',
          term: '안녕하세요',
          meaning: '你好',
          example: '안녕하세요. 만나서 반가워요.',
        },
        {
          id: 'ko_vocab_mannaseo',
          term: '만나서',
          meaning: '见到（你）',
          example: '만나서 반가워요.',
        },
      ],
    },
  ] as const

  for (const s of vocabSeed) {
    for (const v of s.items) {
      const stmt = d.prepare(
        'INSERT INTO vocab_items (id, language_code, term, reading, meaning, example, audio_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      stmt.run([
        v.id,
        s.language,
        v.term,
        'reading' in v ? v.reading ?? null : null,
        v.meaning,
        v.example ?? null,
        null,
      ])
      stmt.free()
    }
  }

  const ach = [
    {
      id: 'ach_streak_3',
      code: 'streak_3',
      name: '连续学习 3 天',
      description: '连续 3 天产生学习记录。',
      rule: { type: 'streak', days: 3 },
    },
    {
      id: 'ach_vocab_10',
      code: 'vocab_10',
      name: '掌握 10 个单词',
      description: '累计完成 10 次单词记忆提交。',
      rule: { type: 'count', eventType: 'vocab_answer', count: 10 },
    },
    {
      id: 'ach_first_post',
      code: 'first_post',
      name: '社区首帖',
      description: '发布第一条帖子。',
      rule: { type: 'count', eventType: 'community_post', count: 1 },
    },
  ] as const

  for (const a of ach) {
    const stmt = d.prepare(
      'INSERT INTO achievements (id, code, name, description, rule_json) VALUES (?, ?, ?, ?, ?)',
    )
    stmt.run([a.id, a.code, a.name, a.description, JSON.stringify(a.rule)])
    stmt.free()
  }
}

export async function getDb() {
  if (db) return db
  if (!dbInitPromise) dbInitPromise = initDb()
  db = await dbInitPromise
  return db
}

export async function dbGet<T extends Record<string, unknown>>(
  sql: string,
  params: Array<unknown> = [],
): Promise<T | null> {
  const d = await getDb()
  const stmt = d.prepare(sql)
  stmt.bind(params)
  const has = stmt.step()
  if (!has) {
    stmt.free()
    return null
  }
  const row = stmt.getAsObject() as T
  stmt.free()
  return row
}

export async function dbAll<T extends Record<string, unknown>>(
  sql: string,
  params: Array<unknown> = [],
): Promise<T[]> {
  const d = await getDb()
  const stmt = d.prepare(sql)
  stmt.bind(params)
  const out: T[] = []
  while (stmt.step()) out.push(stmt.getAsObject() as T)
  stmt.free()
  return out
}

export async function dbRun(
  sql: string,
  params: Array<unknown> = [],
): Promise<void> {
  const d = await getDb()
  const stmt = d.prepare(sql)
  stmt.run(params)
  stmt.free()
  persist(d)
}

