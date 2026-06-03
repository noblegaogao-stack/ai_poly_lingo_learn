import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { Panel } from '@/components/Panel'
import { useAuthStore } from '@/stores/authStore'
import { UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

export default function Register() {
  const navigate = useNavigate()
  const register = useAuthStore((s) => s.register)
  const [email, setEmail] = useState('')
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const canSubmit = useMemo(
    () => email.includes('@') && nickname.trim().length >= 1 && password.length >= 8,
    [email, nickname, password],
  )

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[520px] items-center px-5 py-10">
      <Panel className="w-full p-6">
        <div className="font-['Fraunces'] text-2xl tracking-tight">创建账号</div>
        <div className="mt-1 text-sm text-white/55">
          先注册，再选择主修语种与目标等级。
        </div>

        <div className="mt-6 grid gap-3">
          <div>
            <div className="mb-2 text-xs text-white/60">邮箱</div>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          </div>
          <div>
            <div className="mb-2 text-xs text-white/60">昵称</div>
            <Input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="例如：Mia" />
          </div>
          <div>
            <div className="mb-2 text-xs text-white/60">密码</div>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="至少 8 位" />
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
              await register({ email, password, nickname: nickname.trim() })
              navigate('/onboarding', { replace: true })
            } catch (e) {
              const code = (e as Error & { code?: string }).code ?? (e as Error).message
              setError(code === 'EMAIL_EXISTS' ? '该邮箱已被注册。' : '注册失败，请重试。')
            } finally {
              setLoading(false)
            }
          }}
        >
          <UserPlus className="h-4 w-4" />
          下一步：选择语种与目标
        </Button>

        <div className="mt-5 text-xs text-white/55">
          已有账号？{' '}
          <Link to="/auth/login" className="text-white underline decoration-white/25 underline-offset-4 hover:decoration-white/60">
            去登录
          </Link>
        </div>
      </Panel>
    </div>
  )
}

