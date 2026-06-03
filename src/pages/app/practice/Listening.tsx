import { Button } from '@/components/Button'
import { Panel } from '@/components/Panel'
import { authedFetch } from '@/stores/authStore'
import { useMeStore } from '@/stores/meStore'
import { ChevronLeft, Headphones, RefreshCcw, Volume2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

type Payload = {
  prompt: string
  choices: string[]
  answerIndex?: number
  explanation?: string
}

type Listening = { id: string; payload: Payload }

export default function ListeningPractice() {
  const lang = useMeStore((s) => s.me?.preferences.primaryLanguage ?? 'en')
  const [q, setQ] = useState<Listening | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const [result, setResult] = useState<{ correct: boolean } | null>(null)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const data = await authedFetch<Listening>(`/api/practice/listening/next?language=${lang}`)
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

  const voiceLang = useMemo(() => {
    if (lang === 'ja') return 'ja-JP'
    if (lang === 'ko') return 'ko-KR'
    return 'en-US'
  }, [lang])

  function speak(text: string) {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = voiceLang
    u.rate = 0.95
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
  }

  async function submit() {
    if (!q || picked === null) return
    const correct = typeof q.payload.answerIndex === 'number' ? q.payload.answerIndex === picked : false
    await authedFetch('/api/practice/listening/answer', {
      method: 'POST',
      body: JSON.stringify({
        questionId: q.id,
        correct,
        durationMs: 28_000,
        language: lang,
      }),
    })
    setResult({ correct })
  }

  return (
    <div className="grid gap-4">
      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-white/55">听力训练</div>
            <div className="mt-1 font-['Fraunces'] text-xl tracking-tight">
              分段听 · 选择句子
            </div>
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-white/80">
                <Headphones className="h-4 w-4 text-white/80" />
                {q.payload.prompt}
              </div>
              <button
                onClick={() => speak(q.payload.choices.join(' / '))}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white/80 hover:bg-white/8"
              >
                <Volume2 className="h-4 w-4" />
                播放（TTS）
              </button>
            </div>

            <div className="mt-4 grid gap-2">
              {q.payload.choices.map((c, i) => (
                <button
                  key={i}
                  onClick={() => setPicked(i)}
                  disabled={!!result}
                  className={[
                    'rounded-2xl border p-3 text-left text-sm transition',
                    picked === i ? 'border-white/25 bg-white/10 text-white' : 'border-white/10 bg-white/4 text-white/85 hover:bg-white/7',
                  ].join(' ')}
                >
                  {c}
                </button>
              ))}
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
            {result && q.payload.explanation ? (
              <div className="mt-4 rounded-2xl border border-white/10 bg-white/4 p-4 text-sm leading-relaxed text-white/70">
                {q.payload.explanation}
              </div>
            ) : null}
          </div>
        )}
      </Panel>
    </div>
  )
}

