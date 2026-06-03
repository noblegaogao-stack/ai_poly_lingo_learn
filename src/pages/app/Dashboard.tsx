import { Button } from '@/components/Button'
import { Panel } from '@/components/Panel'
import { authedFetch } from '@/stores/authStore'
import { useMeStore } from '@/stores/meStore'
import { ArrowRight, BarChart3, BookOpen, CalendarCheck, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

type Summary = {
  userId: string
  language: string
  level: string
  totalMinutes: number
  streakDays: number
  courseCompletion: number
  reviewDueCount: number
  weakSkills: Array<{ type: string; score: number }>
}

type TodayPlan = {
  date: string
  plan: Array<{ type: string; refId: string; minutes: number; reason: string }>
}

export default function Dashboard() {
  const me = useMeStore((s) => s.me)
  const lang = me?.preferences.primaryLanguage ?? 'en'
  const [summary, setSummary] = useState<Summary | null>(null)
  const [today, setToday] = useState<TodayPlan | null>(null)
  const [timeline, setTimeline] = useState<Array<{ date: string; minutes: number }>>([])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [s, t, tl] = await Promise.all([
          authedFetch<Summary>(`/api/progress/summary?language=${lang}`),
          authedFetch<TodayPlan>(`/api/recommend/today?language=${lang}`),
          authedFetch<Array<{ date: string; minutes: number }>>(
            `/api/progress/timeline?language=${lang}&days=14`,
          ),
        ])
        if (cancelled) return
        setSummary(s)
        setToday(t)
        setTimeline(tl)
      } catch {
      }
    })()
    return () => {
      cancelled = true
    }
  }, [lang])

  const lastDays = useMemo(() => timeline.slice(-14), [timeline])
  const max = useMemo(() => Math.max(1, ...lastDays.map((d) => d.minutes)), [lastDays])

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="p-5 lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs text-white/55">今日计划</div>
              <div className="mt-1 font-['Fraunces'] text-xl tracking-tight">
                {today?.date ?? '—'}
              </div>
            </div>
            <div className="hidden items-center gap-2 md:flex">
              <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-xs text-white/60">
                <CalendarCheck className="h-4 w-4 text-[color:var(--accent)]" />
                先做最短的那一步
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-2">
            {(today?.plan ?? []).map((p, idx) => (
              <div
                key={`${p.type}-${idx}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/4 p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="text-sm text-white/85">
                      {p.type === 'lesson'
                        ? '课时学习'
                        : p.refId === 'vocab'
                          ? '词卡热身'
                          : p.refId === 'grammar'
                            ? '语法拧紧'
                            : p.refId === 'speaking'
                              ? '口语跟读'
                              : '听力训练'}
                    </div>
                    <div className="rounded-full bg-white/7 px-2 py-0.5 text-xs text-white/60">
                      {p.minutes} 分钟
                    </div>
                  </div>
                  <div className="mt-1 truncate text-xs text-white/55">{p.reason}</div>
                </div>
                <Link
                  to={
                    p.type === 'lesson'
                      ? `/app/lesson/${p.refId}`
                      : p.refId === 'vocab'
                        ? '/app/practice/vocab'
                        : p.refId === 'grammar'
                          ? '/app/practice/grammar'
                          : p.refId === 'speaking'
                            ? '/app/practice/speaking'
                            : '/app/practice/listening'
                  }
                  className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-xs text-white/80 hover:bg-white/8"
                >
                  开始 <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
            {!today?.plan?.length ? (
              <div className="rounded-2xl border border-white/10 bg-white/4 p-4 text-sm text-white/70">
                载入中…
              </div>
            ) : null}
          </div>
        </Panel>

        <Panel className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-white/55">学习状态</div>
              <div className="mt-1 font-['Fraunces'] text-xl tracking-tight">
                {summary ? `${summary.streakDays} 天连击` : '—'}
              </div>
            </div>
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/6 ring-1 ring-white/10">
              <Sparkles className="h-5 w-5 text-[color:var(--accent-2)]" />
            </div>
          </div>
          <div className="mt-4 grid gap-2">
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm">
              <span className="text-white/60">累计时长</span>
              <span className="text-white/85">{summary?.totalMinutes ?? 0} 分钟</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm">
              <span className="text-white/60">到期复习</span>
              <span className="text-white/85">{summary?.reviewDueCount ?? 0} 个</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm">
              <span className="text-white/60">课程完成度</span>
              <span className="text-white/85">
                {summary ? Math.round(summary.courseCompletion * 100) : 0}%
              </span>
            </div>
          </div>
          <div className="mt-4 text-xs text-white/50">
            建议先做复习到期的词卡，再进课时。
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[color:var(--accent)]" />
              <div className="text-sm text-white/80">近 14 天学习分钟</div>
            </div>
            <div className="text-xs text-white/55">主修 {lang.toUpperCase()}</div>
          </div>
          <div className="mt-4 flex h-24 items-end gap-1">
            {lastDays.map((d) => (
              <div key={d.date} className="group flex-1">
                <div
                  className="w-full rounded-lg bg-white/10 transition group-hover:bg-white/16"
                  style={{ height: `${Math.max(6, (d.minutes / max) * 96)}px` }}
                  title={`${d.date} · ${d.minutes} 分钟`}
                />
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-5">
          <div className="flex items-center justify-between">
            <div className="text-sm text-white/80">快速入口</div>
            <div className="text-xs text-white/55">专注模式</div>
          </div>
          <div className="mt-4 grid gap-2">
            <Link
              to="/app/practice/vocab"
              className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/4 p-3 hover:bg-white/7"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[color:var(--accent)]" />
                <span className="text-sm text-white/85">词卡记忆</span>
              </div>
              <ArrowRight className="h-4 w-4 text-white/50" />
            </Link>
            <Link
              to="/app/courses"
              className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/4 p-3 hover:bg-white/7"
            >
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[color:var(--accent-2)]" />
                <span className="text-sm text-white/85">课程体系</span>
              </div>
              <ArrowRight className="h-4 w-4 text-white/50" />
            </Link>
          </div>
          <div className="mt-4 text-xs text-white/50">
            建议：先把“最短任务”做完，再决定是否加餐。
          </div>
        </Panel>
      </div>
    </div>
  )
}
