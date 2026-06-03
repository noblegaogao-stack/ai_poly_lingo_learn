import { Button } from '@/components/Button'
import { Panel } from '@/components/Panel'
import { authedFetch } from '@/stores/authStore'
import { useMeStore } from '@/stores/meStore'
import { CheckCircle2, ChevronLeft, RefreshCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

type Grammar = {
  id: string
  payload: {
    prompt: string
    choices: string[]
  }
}

export default function GrammarPractice() {
  const lang = useMeStore((s) => s.me?.preferences.primaryLanguage ?? 'en')
  const [q, setQ] = useState<Grammar | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const [result, setResult] = useState<{ correct: boolean; explanation: string | null } | null>(null)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const data = await authedFetch<Grammar>(`/api/practice/grammar/next?language=${lang}`)
      setQ(data)
      setPicked(null)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [lang])

  async function submit() {
    if (!q || picked === null) return
    const r = await authedFetch<{ correct: boolean; explanation: string | null }>(
      '/api/practice/grammar/answer',
      {
        method: 'POST',
        body: JSON.stringify({
          questionId: q.id,
          answerIndex: picked,
          durationMs: 24_000,
          language: lang,
        }),
      },
    )
    setResult(r)
  }

  return (
    <div className="grid gap-4">
      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-white/55">语法练习</div>
            <div className="mt-1 font-['Fraunces'] text-xl tracking-tight">短题型 · 错因定位</div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/app/practice"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white/80 hover:bg-white/8"
            >
              <ChevronLeft className="h-4 w-4" />
              返回
            </Link>
            <button
              onClick={() => void load()}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white/80 hover:bg-white/8"
            >
              <RefreshCcw className="h-4 w-4" />
              下一题
            </button>
          </div>
        </div>
      </Panel>

      <Panel className="p-5">
        {loading ? (
          <div className="animate-pulse">
            <div className="h-5 w-2/3 rounded-lg bg-white/10" />
            <div className="mt-4 h-12 w-full rounded-2xl bg-white/10" />
            <div className="mt-2 h-12 w-full rounded-2xl bg-white/10" />
            <div className="mt-2 h-12 w-full rounded-2xl bg-white/10" />
          </div>
        ) : !q ? (
          <div className="text-sm text-white/70">暂无题目。</div>
        ) : (
          <div>
            <div className="flex items-center gap-2 text-sm text-white/80">
              <CheckCircle2 className="h-4 w-4 text-[color:var(--accent-2)]" />
              {q.payload.prompt}
            </div>

            <div className="mt-4 grid gap-2">
              {q.payload.choices.map((c, i) => {
                const isPicked = picked === i
                const ok = result ? (result.correct ? i === picked : false) : null
                const variant = result
                  ? isPicked
                    ? result.correct
                      ? 'border-[color:var(--accent)]/40 bg-[color:var(--accent)]/10'
                      : 'border-[color:var(--danger)]/35 bg-[color:var(--danger)]/10'
                    : 'border-white/10 bg-white/4'
                  : isPicked
                    ? 'border-white/25 bg-white/10'
                    : 'border-white/10 bg-white/4 hover:bg-white/7'
                return (
                  <button
                    key={i}
                    onClick={() => setPicked(i)}
                    disabled={!!result}
                    className={`rounded-2xl border p-3 text-left text-sm text-white/85 transition ${variant}`}
                  >
                    {c}
                  </button>
                )
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button disabled={picked === null || !!result} onClick={() => void submit()}>
                提交
              </Button>
              {result ? (
                <div
                  className={[
                    'rounded-xl border px-3 py-2 text-xs',
                    result.correct
                      ? 'border-[color:var(--accent)]/35 bg-[color:var(--accent)]/10 text-white/80'
                      : 'border-[color:var(--danger)]/30 bg-[color:var(--danger)]/10 text-white/80',
                  ].join(' ')}
                >
                  {result.correct ? '正确' : '不正确'}
                </div>
              ) : null}
            </div>

            {result?.explanation ? (
              <div className="mt-4 rounded-2xl border border-white/10 bg-white/4 p-4 text-sm leading-relaxed text-white/70">
                {result.explanation}
              </div>
            ) : null}
          </div>
        )}
      </Panel>
    </div>
  )
}

