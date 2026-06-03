import { Button } from '@/components/Button'
import { Panel } from '@/components/Panel'
import { authedFetch } from '@/stores/authStore'
import { BadgeCheck, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'

type Achievement = {
  id: string
  code: string
  name: string
  description: string
  earnedAt: string | null
  claimed: boolean
  earned: boolean
}

export default function Achievements() {
  const [items, setItems] = useState<Achievement[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const data = await authedFetch<Achievement[]>('/api/achievements')
      setItems(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  return (
    <div className="grid gap-4">
      <Panel className="p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-white/80">
            <BadgeCheck className="h-4 w-4 text-[color:var(--accent)]" />
            徽章墙
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-xs text-white/60">
            <Sparkles className="h-4 w-4 text-[color:var(--accent-2)]" />
            完成行为即可自动解锁
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        {(loading ? Array.from({ length: 4 }) : items).map((a, idx) => (
          <Panel key={loading ? idx : (a as Achievement).id} className="p-5">
            {loading ? (
              <div className="animate-pulse">
                <div className="h-5 w-2/3 rounded-lg bg-white/10" />
                <div className="mt-3 h-4 w-full rounded-lg bg-white/10" />
                <div className="mt-5 h-9 w-28 rounded-xl bg-white/10" />
              </div>
            ) : (
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-['Fraunces'] text-xl tracking-tight">
                    {(a as Achievement).name}
                  </div>
                  <div className="mt-2 text-sm leading-relaxed text-white/65">
                    {(a as Achievement).description}
                  </div>
                  <div className="mt-3 text-xs text-white/45">
                    {(a as Achievement).earned
                      ? `已解锁 · ${(a as Achievement).earnedAt?.slice(0, 10) ?? ''}`
                      : '未解锁'}
                  </div>
                </div>
                <div className="shrink-0">
                  {(a as Achievement).earned ? (
                    <Button
                      size="sm"
                      variant={(a as Achievement).claimed ? 'ghost' : 'primary'}
                      disabled={(a as Achievement).claimed}
                      onClick={async () => {
                        await authedFetch('/api/achievements/claim', {
                          method: 'POST',
                          body: JSON.stringify({ achievementId: (a as Achievement).id }),
                        })
                        await load()
                      }}
                    >
                      {(a as Achievement).claimed ? '已领取' : '领取'}
                    </Button>
                  ) : (
                    <div className="rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-xs text-white/55">
                      锁定
                    </div>
                  )}
                </div>
              </div>
            )}
          </Panel>
        ))}
      </div>
    </div>
  )
}

