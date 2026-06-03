import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { Panel } from '@/components/Panel'
import { authedFetch } from '@/stores/authStore'
import { ChevronLeft, Send, ThumbsUp } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

type Post = {
  id: string
  title: string
  body: string
  language: string
  likeCount: number
  createdAt: string
  author: string
}

type Comment = { id: string; body: string; createdAt: string; author: string }

type Detail = { post: Post; comments: Comment[] }

export default function PostDetail() {
  const { postId } = useParams()
  const [data, setData] = useState<Detail | null>(null)
  const [loading, setLoading] = useState(true)
  const [comment, setComment] = useState('')
  const [sending, setSending] = useState(false)

  async function load() {
    if (!postId) return
    setLoading(true)
    try {
      const d = await authedFetch<Detail>(`/api/community/posts/${postId}`)
      setData(d)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [postId])

  return (
    <div className="grid gap-4">
      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/app/community"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white/80 hover:bg-white/8"
          >
            <ChevronLeft className="h-4 w-4" />
            返回
          </Link>
          <div className="rounded-full bg-white/7 px-3 py-1 text-xs text-white/60">
            {data?.post.language?.toUpperCase() ?? '—'}
          </div>
        </div>
      </Panel>

      {loading ? (
        <Panel className="p-5">
          <div className="animate-pulse">
            <div className="h-6 w-2/3 rounded-lg bg-white/10" />
            <div className="mt-3 h-4 w-full rounded-lg bg-white/10" />
            <div className="mt-2 h-4 w-5/6 rounded-lg bg-white/10" />
          </div>
        </Panel>
      ) : !data ? (
        <Panel className="p-5">
          <div className="text-sm text-white/70">帖子不存在。</div>
        </Panel>
      ) : (
        <>
          <Panel className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="font-['Fraunces'] text-2xl tracking-tight">{data.post.title}</div>
                <div className="mt-2 text-xs text-white/45">
                  {data.post.author} · {data.post.createdAt.slice(0, 10)}
                </div>
              </div>
              <button
                onClick={async () => {
                  await authedFetch(`/api/community/posts/${data.post.id}/like`, {
                    method: 'POST',
                    body: JSON.stringify({}),
                  })
                  await load()
                }}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white/80 hover:bg-white/8"
              >
                <ThumbsUp className="h-4 w-4" />
                {data.post.likeCount}
              </button>
            </div>
            <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-white/70">
              {data.post.body}
            </div>
          </Panel>

          <Panel className="p-5">
            <div className="text-sm text-white/80">评论</div>
            <div className="mt-4 grid gap-2">
              {data.comments.length ? (
                data.comments.map((c) => (
                  <div key={c.id} className="rounded-2xl border border-white/10 bg-white/4 p-3">
                    <div className="flex items-center justify-between gap-3 text-xs text-white/45">
                      <span>{c.author}</span>
                      <span>{c.createdAt.slice(0, 10)}</span>
                    </div>
                    <div className="mt-2 whitespace-pre-wrap text-sm text-white/75">{c.body}</div>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-white/10 bg-white/4 p-3 text-sm text-white/60">
                  还没有评论，来抢沙发。
                </div>
              )}
            </div>
            <div className="mt-4 flex items-center gap-2">
              <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="写下你的想法…" />
              <Button
                disabled={sending || comment.trim().length < 1}
                onClick={async () => {
                  if (!postId) return
                  setSending(true)
                  try {
                    await authedFetch(`/api/community/posts/${postId}/comments`, {
                      method: 'POST',
                      body: JSON.stringify({ body: comment.trim() }),
                    })
                    setComment('')
                    await load()
                  } finally {
                    setSending(false)
                  }
                }}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </Panel>
        </>
      )}
    </div>
  )
}

