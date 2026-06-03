import { Panel } from '@/components/Panel'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { useMeStore } from '@/stores/meStore'
import {
  BadgeCheck,
  BookOpen,
  Compass,
  Flame,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Settings,
  Sparkles,
} from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'

const nav = [
  { to: '/app', label: '仪表盘', icon: LayoutDashboard },
  { to: '/app/courses', label: '课程体系', icon: BookOpen },
  { to: '/app/practice', label: '互动练习', icon: Sparkles },
  { to: '/app/community', label: '社区', icon: MessageCircle },
  { to: '/app/achievements', label: '成就', icon: BadgeCheck },
  { to: '/app/profile', label: '设置', icon: Settings },
] as const

export default function AppShell() {
  const { pathname } = useLocation()
  const logout = useAuthStore((s) => s.logout)
  const { me, load } = useMeStore()

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="relative mx-auto flex min-h-screen w-full max-w-[1240px] gap-5 px-5 py-6">
      <aside className="hidden w-[280px] shrink-0 lg:block">
        <Panel className="sticky top-6 p-4">
          <div className="flex items-center justify-between gap-3">
            <Link to="/app" className="group flex items-center gap-2">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/6 ring-1 ring-white/10">
                <Compass className="h-5 w-5 text-[color:var(--accent)]" />
              </div>
              <div>
                <div className="font-['Fraunces'] text-lg leading-none tracking-tight">
                  LinguaForge
                </div>
                <div className="mt-1 text-xs text-white/55">沉浸式多语种学习工作台</div>
              </div>
            </Link>
          </div>

          <div className="mt-5 grid gap-2">
            {nav.map((n) => {
              const Icon = n.icon
              return (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.to === '/app'}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 rounded-xl border border-transparent px-3 py-2 text-sm text-white/80 transition hover:bg-white/6',
                      isActive && 'border-white/12 bg-white/7 text-white',
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{n.label}</span>
                </NavLink>
              )
            })}
          </div>

          <div className="mt-5 rounded-xl border border-white/10 bg-white/4 p-3">
            <div className="flex items-center justify-between">
              <div className="text-xs text-white/55">当前主修</div>
              <div className="inline-flex items-center gap-1 rounded-full bg-white/7 px-2 py-1 text-xs text-white/80">
                <Flame className="h-3.5 w-3.5 text-[color:var(--accent-2)]" />
                <span>{me?.preferences.primaryLanguage?.toUpperCase() ?? 'EN'}</span>
              </div>
            </div>
            <div className="mt-2 text-sm text-white/85">
              {me?.user.nickname ?? '学习者'}
            </div>
            <div className="mt-1 text-xs text-white/55">
              目标等级 {me?.preferences.targetLevel ?? 'A1'}
            </div>
          </div>

          <button
            onClick={() => void logout()}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-sm text-white/85 transition hover:bg-white/8"
          >
            <LogOut className="h-4 w-4" />
            退出登录
          </button>
        </Panel>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <div className="font-['Fraunces'] text-2xl tracking-tight">
              {pathname.startsWith('/app/practice')
                ? '互动练习'
                : pathname.startsWith('/app/community')
                  ? '社区'
                  : pathname.startsWith('/app/achievements')
                    ? '成就'
                    : pathname.startsWith('/app/courses')
                      ? '课程体系'
                      : pathname.startsWith('/app/profile')
                        ? '设置'
                        : '仪表盘'}
            </div>
            <div className="mt-1 text-sm text-white/55">
              把学习拆成可执行的下一步，然后持续发生。
            </div>
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-xs text-white/65">
              <Sparkles className="h-4 w-4 text-[color:var(--accent)]" />
              <span>建议：每天先做 8 分钟词卡热身</span>
            </div>
          </div>
        </div>

        <Outlet />

        <div className="h-10" />
      </main>
    </div>
  )
}

