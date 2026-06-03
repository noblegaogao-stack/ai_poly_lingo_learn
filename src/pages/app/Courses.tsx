import { Panel } from '@/components/Panel'
import { authedFetch } from '@/stores/authStore'
import { useMeStore, type LanguageCode } from '@/stores/meStore'
import { ArrowRight, Filter } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

type CatalogItem = {
  id: string
  title: string
  description: string | null
  language: string
  level: string
  lessonCount: number
}

export default function Courses() {
  const me = useMeStore((s) => s.me)
  const primary = me?.preferences.primaryLanguage ?? 'en'
  const [language, setLanguage] = useState<LanguageCode>(primary)
  const [level, setLevel] = useState(me?.preferences.targetLevel ?? 'A1')
  const [items, setItems] = useState<CatalogItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const data = await authedFetch<CatalogItem[]>(
          `/api/catalog?language=${language}&level=${encodeURIComponent(level)}`,
        )
        if (cancelled) return
        setItems(data)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [language, level])

  const languageOptions = useMemo(
    () => [
      { code: 'en' as const, name: '英语' },
      { code: 'ja' as const, name: '日语' },
      { code: 'ko' as const, name: '韩语' },
    ],
    [],
  )

  const levelOptions = useMemo(() => ['A1', 'A2', 'B1', 'B2'], [])

  return (
    <div className="grid gap-4">
      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-white/80">
            <Filter className="h-4 w-4 text-[color:var(--accent)]" />
            筛选
          </div>
          <div className="flex flex-wrap gap-2">
            {languageOptions.map((l) => (
              <button
                key={l.code}
                onClick={() => setLanguage(l.code)}
                className={[
                  'h-9 rounded-xl border px-3 text-sm transition',
                  language === l.code
                    ? 'border-white/20 bg-white/10 text-white'
                    : 'border-white/10 bg-white/4 text-white/70 hover:bg-white/7',
                ].join(' ')}
              >
                {l.name}
              </button>
            ))}
            {levelOptions.map((lv) => (
              <button
                key={lv}
                onClick={() => setLevel(lv)}
                className={[
                  'h-9 rounded-xl border px-3 text-sm transition',
                  level === lv
                    ? 'border-[color:var(--accent)]/35 bg-[color:var(--accent)]/10 text-white'
                    : 'border-white/10 bg-white/4 text-white/70 hover:bg-white/7',
                ].join(' ')}
              >
                {lv}
              </button>
            ))}
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        {(loading ? Array.from({ length: 2 }) : items).map((it, idx) => (
          <Panel key={loading ? idx : (it as CatalogItem).id} className="p-5">
            {loading ? (
              <div className="animate-pulse">
                <div className="h-5 w-2/3 rounded-lg bg-white/10" />
                <div className="mt-3 h-4 w-full rounded-lg bg-white/10" />
                <div className="mt-2 h-4 w-5/6 rounded-lg bg-white/10" />
                <div className="mt-5 h-9 w-28 rounded-xl bg-white/10" />
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-['Fraunces'] text-xl tracking-tight">
                      {(it as CatalogItem).title}
                    </div>
                    <div className="mt-2 text-sm leading-relaxed text-white/65">
                      {(it as CatalogItem).description}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/4 px-3 py-2 text-xs text-white/60">
                    {(it as CatalogItem).language.toUpperCase()} · {(it as CatalogItem).level}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div className="text-xs text-white/55">
                    课时数 {(it as CatalogItem).lessonCount}
                  </div>
                  <Link
                    to={`/app/course/${(it as CatalogItem).id}`}
                    className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white/85 hover:bg-white/8"
                  >
                    打开 <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </>
            )}
          </Panel>
        ))}
      </div>
    </div>
  )
}
