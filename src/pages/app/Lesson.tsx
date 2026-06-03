import { Button } from '@/components/Button'
import { Panel } from '@/components/Panel'
import { authedFetch } from '@/stores/authStore'
import { useMeStore } from '@/stores/meStore'
import { CheckCircle2, Headphones, Mic, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

type LessonData = {
  id: string
  courseId: string
  title: string
  orderIndex: number
  content: {
    blocks: Array<
      | { type: 'text'; title: string; body: string }
      | { type: 'dialog'; title: string; lines: Array<{ s: string; t: string }> }
      | { type: 'key'; title: string; items: string[] }
    >
  }
  exercises: Array<{ id: string; type: string }>
}

export default function Lesson() {
  const { lessonId } = useParams()
  const lang = useMeStore((s) => s.me?.preferences.primaryLanguage ?? 'en')
  const [data, setData] = useState<LessonData | null>(null)
  const [loading, setLoading] = useState(true)
  const [done, setDone] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!lessonId) return
      setLoading(true)
      try {
        const d = await authedFetch<LessonData>(`/api/catalog/lessons/${lessonId}`)
        if (cancelled) return
        setData(d)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [lessonId])

  const blocks = useMemo(() => data?.content?.blocks ?? [], [data])

  if (loading) {
    return (
      <Panel className="p-5">
        <div className="animate-pulse">
          <div className="h-6 w-2/3 rounded-lg bg-white/10" />
          <div className="mt-4 h-20 w-full rounded-2xl bg-white/10" />
          <div className="mt-3 h-20 w-full rounded-2xl bg-white/10" />
        </div>
      </Panel>
    )
  }

  if (!data) {
    return (
      <Panel className="p-5">
        <div className="text-sm text-white/70">课时不存在或已下架。</div>
      </Panel>
    )
  }

  return (
    <div className="grid gap-4">
      <Panel className="p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs text-white/55">课时</div>
            <div className="mt-1 font-['Fraunces'] text-2xl tracking-tight">{data.title}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/app/practice/vocab"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white/85 hover:bg-white/8"
            >
              <Sparkles className="h-4 w-4 text-[color:var(--accent)]" />
              词卡
            </Link>
            <Link
              to="/app/practice/grammar"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white/85 hover:bg-white/8"
            >
              <CheckCircle2 className="h-4 w-4 text-[color:var(--accent-2)]" />
              语法
            </Link>
            <Link
              to="/app/practice/listening"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white/85 hover:bg-white/8"
            >
              <Headphones className="h-4 w-4 text-white/70" />
              听力
            </Link>
            <Link
              to="/app/practice/speaking"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white/85 hover:bg-white/8"
            >
              <Mic className="h-4 w-4 text-white/70" />
              口语
            </Link>
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="grid gap-4 lg:col-span-2">
          {blocks.map((b, idx) => (
            <Panel key={idx} className="p-5">
              <div className="text-xs text-white/55">{b.title}</div>
              {b.type === 'text' ? (
                <div className="mt-2 text-sm leading-relaxed text-white/75">{b.body}</div>
              ) : b.type === 'dialog' ? (
                <div className="mt-3 grid gap-2">
                  {b.lines.map((l, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-white/10 bg-white/4 p-3 text-sm text-white/80"
                    >
                      <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-white/6 text-xs text-white/65">
                        {l.s}
                      </span>
                      <span className="tracking-wide">{l.t}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3 grid gap-2">
                  {b.items.map((it, i) => (
                    <div key={i} className="rounded-2xl border border-white/10 bg-white/4 p-3 text-sm text-white/85">
                      {it}
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          ))}
        </div>

        <div className="grid gap-4">
          <Panel className="p-5">
            <div className="text-xs text-white/55">沉浸模式</div>
            <div className="mt-2 text-sm leading-relaxed text-white/70">
              把注意力压缩到下一步：看完关键句 → 做 1 道语法题 → 跟读 30 秒。
            </div>
            <div className="mt-4">
              <Button
                className="w-full"
                disabled={saving}
                onClick={async () => {
                  if (!lessonId) return
                  setSaving(true)
                  try {
                    await authedFetch<{ completion: number }>(`/api/lessons/${lessonId}/complete`, {
                      method: 'POST',
                      body: JSON.stringify({ durationMs: 6 * 60 * 1000 }),
                    })
                    setDone(true)
                  } finally {
                    setSaving(false)
                  }
                }}
              >
                {done ? '已完成' : '完成课时'}
              </Button>
            </div>
            <div className="mt-3 text-xs text-white/50">主修 {lang.toUpperCase()} · 自动记录进度</div>
          </Panel>

          <Panel className="p-5">
            <div className="text-xs text-white/55">练习建议</div>
            <div className="mt-3 grid gap-2">
              <Link
                to="/app/practice/grammar"
                className="rounded-2xl border border-white/10 bg-white/4 p-3 text-sm text-white/80 hover:bg-white/7"
              >
                做一题语法，立刻锁定结构
              </Link>
              <Link
                to="/app/practice/vocab"
                className="rounded-2xl border border-white/10 bg-white/4 p-3 text-sm text-white/80 hover:bg-white/7"
              >
                刷 8 张词卡，热身与复习
              </Link>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}

