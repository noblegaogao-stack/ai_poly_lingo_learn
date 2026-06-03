import { Button } from '@/components/Button'
import { Panel } from '@/components/Panel'
import { authedFetch } from '@/stores/authStore'
import { useMeStore } from '@/stores/meStore'
import { ChevronLeft, RotateCcw, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

type VocabItem = {
  id: string
  term: string
  reading: string | null
  meaning: string
  example: string | null
}

type Queue = { mode: 'review' | 'learn'; items: VocabItem[] }

export default function VocabPractice() {
  const lang = useMeStore((s) => s.me?.preferences.primaryLanguage ?? 'en')
  const [queue, setQueue] = useState<Queue | null>(null)
  const [idx, setIdx] = useState(0)
  const [reveal, setReveal] = useState(false)
  const [loading, setLoading] = useState(true)

  const current = useMemo(() => queue?.items[idx] ?? null, [queue, idx])

  async function load() {
    setLoading(true)
    try {
      const data = await authedFetch<Queue>(`/api/practice/vocab/queue?language=${lang}`)
      setQueue(data)
      setIdx(0)
      setReveal(false)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [lang])

  async function submit(result: 'again' | 'hard' | 'good' | 'easy') {
    if (!current) return
    await authedFetch(`/api/practice/vocab/answer`, {
      method: 'POST',
      body: JSON.stringify({
        itemId: current.id,
        result,
        durationMs: 18_000,
        language: lang,
      }),
    })
    const next = idx + 1
    if (!queue || next >= queue.items.length) {
      await load()
      return
    }
    setIdx(next)
    setReveal(false)
  }

  return (
    <div className="grid gap-4">
      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-white/55">单词记忆</div>
            <div className="mt-1 font-['Fraunces'] text-xl tracking-tight">
              {queue ? (queue.mode === 'review' ? '到期复习' : '新词热身') : '载入中…'}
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
              <RotateCcw className="h-4 w-4" />
              刷新
            </button>
          </div>
        </div>
      </Panel>

      <Panel className="p-5">
        {loading ? (
          <div className="animate-pulse">
            <div className="h-8 w-2/3 rounded-lg bg-white/10" />
            <div className="mt-3 h-4 w-1/2 rounded-lg bg-white/10" />
            <div className="mt-6 h-10 w-full rounded-xl bg-white/10" />
          </div>
        ) : !current ? (
          <div className="text-sm text-white/70">当前没有词卡。</div>
        ) : (
          <div className="grid gap-4">
            <div className="flex items-center justify-between">
              <div className="text-xs text-white/55">
                {idx + 1} / {queue?.items.length ?? 0} · {lang.toUpperCase()}
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-xs text-white/60">
                <Sparkles className="h-4 w-4 text-[color:var(--accent)]" />
                先看词，再决定是否揭示
              </div>
            </div>

            <button
              onClick={() => setReveal((v) => !v)}
              className="group rounded-3xl border border-white/10 bg-white/4 p-5 text-left transition hover:bg-white/7"
            >
              <div className="text-3xl tracking-wide text-white/95">{current.term}</div>
              {current.reading ? (
                <div className="mt-2 text-sm text-white/55">{current.reading}</div>
              ) : null}
              <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="text-xs text-white/50">点击翻开</div>
                <div className="mt-2 text-base text-white/90">
                  {reveal ? current.meaning : '••••••'}
                </div>
                {reveal && current.example ? (
                  <div className="mt-2 text-sm text-white/60">{current.example}</div>
                ) : null}
              </div>
            </button>

            <div className="grid gap-2 md:grid-cols-4">
              <Button variant="ghost" onClick={() => void submit('again')}>
                Again
              </Button>
              <Button variant="ghost" onClick={() => void submit('hard')}>
                Hard
              </Button>
              <Button variant="primary" onClick={() => void submit('good')}>
                Good
              </Button>
              <Button variant="ghost" onClick={() => void submit('easy')}>
                Easy
              </Button>
            </div>
            <div className="text-xs text-white/50">
              建议：没揭示就能回忆出来再点 Good/Easy。
            </div>
          </div>
        )}
      </Panel>
    </div>
  )
}

