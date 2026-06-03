import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { Panel } from '@/components/Panel'
import { useAuthStore } from '@/stores/authStore'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

export default function Login() {
  const navigate = useNavigate()
  const loc = useLocation() as { state?: { from?: string } }
  const login = useAuthStore((s) => s.login)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const canSubmit = useMemo(() => email.includes('@') && password.length >= 1, [email, password])

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[520px] items-center px-5 py-10">
      <Panel className="w-full p-6">
        <div className="font-['Fraunces'] text-2xl tracking-tight">登录</div>
        <div className="mt-1 text-sm text-white/55">回到你的学习工作台。</div>

        <div className="mt-6 grid gap-3">
          <div>
            <div className="mb-2 text-xs text-white/60">邮箱</div>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          </div>
          <div>
            <div className="mb-2 text-xs text-white/60">密码</div>
            <div className="relative">
              <Input
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 8 位（演示环境）"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-white/55 hover:bg-white/8 hover:text-white"
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {error ? (
          <div className="mt-4 rounded-xl border border-[color:var(--danger)]/30 bg-[color:var(--danger)]/10 px-3 py-2 text-sm text-white/85">
            {error}
          </div>
        ) : null}

        <Button
          className="mt-6 w-full"
          disabled={!canSubmit || loading}
          onClick={async () => {
            setLoading(true)
            setError(null)
            try {
              await login({ email, password })
              navigate(loc.state?.from ?? '/app', { replace: true })
            } catch (e) {
              const code = (e as Error & { code?: string }).code ?? (e as Error).message
              setError(code === 'INVALID_CREDENTIALS' ? '邮箱或密码不正确。' : '登录失败，请重试。')
            } finally {
              setLoading(false)
            }
          }}
        >
          <LogIn className="h-4 w-4" />
          进入工作台
        </Button>

        <div className="mt-5 text-xs text-white/55">
          没有账号？{' '}
          <Link to="/auth/register" className="text-white underline decoration-white/25 underline-offset-4 hover:decoration-white/60">
            创建一个
          </Link>
        </div>
      </Panel>
    </div>
  )
}

