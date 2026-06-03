import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { Panel } from '@/components/Panel'
import { authedFetch } from '@/stores/authStore'
import { useMeStore } from '@/stores/meStore'
import { MessageCirclePlus, Search, ThumbsUp } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

type Post = {
  id: string
  title: string
  body: string
  language: string
  likeCount: number
  createdAt: string
  author: string
}

export default function Community() {
  const lang = useMeStore((s) => s.me?.preferences.primaryLanguage ?? 'en')
  const [items, setItems] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [sort, setSort] = useState<'hot' | 'new'>('hot')
  const [keyword, setKeyword] = useState('')

  const [draftTitle, setDraftTitle] = useState('')
  const [draftBody, setDraftBody] = useState('')
  const [posting, setPosting] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const data = await authedFetch<Post[]>(
        `/api/community/posts?language=${lang}&sort=${sort}`,
      )
      setItems(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [lang, sort])

  const filtered = useMemo(() => {
    const k = keyword.trim().toLowerCase()
    if (!k) return items
    return items.filter((p) => (p.title + ' ' + p.body).toLowerCase().includes(k))
  }, [items, keyword])

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="grid gap-4 lg:col-span-2">
        <Panel className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="text-sm text-white/80">帖子流</div>
              <div className="rounded-full bg-white/7 px-2 py-0.5 text-xs text-white/60">
                {lang.toUpperCase()}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                <Input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  className="h-10 w-[220px] pl-9"
                  placeholder="搜索标题/内容"
                />
              </div>
              <div className="flex gap-2">
                {(['hot', 'new'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSort(s)}
                    className={[
                      'h-10 rounded-xl border px-3 text-sm transition',
                      sort === s
                        ? 'border-white/20 bg-white/10 text-white'
                        : 'border-white/10 bg-white/4 text-white/70 hover:bg-white/7',
                    ].join(' ')}
                  >
                    {s === 'hot' ? '最热' : '最新'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Panel>

        <div className="grid gap-3">
          {loading ? (
            Array.from({ length: 5 }).map((_, idx) => (
              <Panel key={idx} className="p-5">
                <div className="animate-pulse">
                  <div className="h-5 w-2/3 rounded-lg bg-white/10" />
                  <div className="mt-3 h-4 w-full rounded-lg bg-white/10" />
                  <div className="mt-2 h-4 w-5/6 rounded-lg bg-white/10" />
                </div>
              </Panel>
            ))
          ) : (
            filtered.map((p) => (
              <Link key={p.id} to={`/app/community/post/${p.id}`} className="group">
                <Panel className="p-5 transition group-hover:bg-[color:var(--panel-2)]">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-base text-white/90">{p.title}</div>
                      <div className="mt-2 max-h-10 overflow-hidden text-sm leading-relaxed text-white/60">
                        {p.body}
                      </div>
                      <div className="mt-3 text-xs text-white/45">
                        {p.author} · {p.createdAt.slice(0, 10)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/4 px-2 py-1 text-xs text-white/60">
                      <ThumbsUp className="h-3.5 w-3.5" />
                      {p.likeCount}
                    </div>
                  </div>
                </Panel>
              </Link>
            ))
          )}
        </div>
      </div>

      <div className="grid gap-4">
        <Panel className="p-5">
          <div className="flex items-center gap-2 text-sm text-white/80">
            <MessageCirclePlus className="h-4 w-4 text-[color:var(--accent)]" />
            发布帖子
          </div>
          <div className="mt-4 grid gap-2">
            <Input
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="标题（2-60 字）"
            />
            <textarea
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              placeholder="内容（学习心得/提问/打卡）"
              className="min-h-[140px] w-full resize-none rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-sm text-white outline-none placeholder:text-white/40 focus:border-white/22 focus:bg-white/7"
            />
          </div>
          <Button
            className="mt-3 w-full"
            disabled={posting || draftTitle.trim().length < 2 || draftBody.trim().length < 2}
            onClick={async () => {
              setPosting(true)
              try {
                await authedFetch<{ id: string }>('/api/community/posts', {
                  method: 'POST',
                  body: JSON.stringify({
                    language: lang,
                    title: draftTitle.trim(),
                    body: draftBody.trim(),
                  }),
                })
                setDraftTitle('')
                setDraftBody('')
                await load()
              } finally {
                setPosting(false)
              }
            }}
          >
            发布
          </Button>
          <div className="mt-3 text-xs text-white/50">
            发布会触发“社区首帖”成就判断。
          </div>
        </Panel>
      </div>
    </div>
  )
}
