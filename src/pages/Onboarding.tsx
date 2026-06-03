import { Button } from '@/components/Button'
import { Panel } from '@/components/Panel'
import { useMeStore, type LanguageCode } from '@/stores/meStore'
import { Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const languages: Array<{ code: LanguageCode; name: string; hint: string }> = [
  { code: 'en', name: '英语', hint: '高频表达 · 听说读写' },
  { code: 'ja', name: '日语', hint: '假名与礼貌表达 · 情景会话' },
  { code: 'ko', name: '韩语', hint: '发音与语尾变化 · 生活口语' },
]

const levels = ['A1', 'A2', 'B1', 'B2'] as const

export default function Onboarding() {
  const navigate = useNavigate()
  const { me, updatePreferences } = useMeStore()
  const [primaryLanguage, setPrimaryLanguage] = useState<LanguageCode>(
    me?.preferences.primaryLanguage ?? 'en',
  )
  const [targetLevel, setTargetLevel] = useState<string>(
    me?.preferences.targetLevel ?? 'A1',
  )
  const [dailyMinutesGoal, setDailyMinutesGoal] = useState<number>(
    me?.preferences.dailyMinutesGoal ?? 20,
  )
  const [saving, setSaving] = useState(false)

  const selected = useMemo(
    () => languages.find((l) => l.code === primaryLanguage),
    [primaryLanguage],
  )

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[860px] items-center px-5 py-10">
      <Panel className="w-full p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-['Fraunces'] text-2xl tracking-tight">新手引导</div>
            <div className="mt-1 text-sm text-white/55">
              先把目标钉住，推荐路径才会精准。
            </div>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-xs text-white/60">
            <Sparkles className="h-4 w-4 text-[color:var(--accent)]" />
            推荐会根据你的选择动态生成
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
            <div className="text-xs text-white/55">主修语种</div>
            <div className="mt-3 grid gap-2">
              {languages.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setPrimaryLanguage(l.code)}
                  className={[
                    'flex items-center justify-between rounded-xl border px-3 py-3 text-left transition',
                    primaryLanguage === l.code
                      ? 'border-[color:var(--accent)]/40 bg-[color:var(--accent)]/10'
                      : 'border-white/10 bg-white/3 hover:bg-white/6',
                  ].join(' ')}
                >
                  <div>
                    <div className="text-sm text-white/90">{l.name}</div>
                    <div className="mt-1 text-xs text-white/55">{l.hint}</div>
                  </div>
                  <div className="text-xs text-white/55">{l.code.toUpperCase()}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
            <div className="text-xs text-white/55">目标与节奏</div>
            <div className="mt-3 grid gap-3">
              <div>
                <div className="mb-2 text-xs text-white/55">目标等级</div>
                <div className="flex flex-wrap gap-2">
                  {levels.map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => setTargetLevel(lv)}
                      className={[
                        'h-9 rounded-xl border px-3 text-sm transition',
                        targetLevel === lv
                          ? 'border-white/20 bg-white/10 text-white'
                          : 'border-white/10 bg-white/4 text-white/70 hover:bg-white/7',
                      ].join(' ')}
                    >
                      {lv}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-white/55">
                  <span>每日学习时长（分钟）</span>
                  <span className="text-white/80">{dailyMinutesGoal}</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={120}
                  step={5}
                  value={dailyMinutesGoal}
                  onChange={(e) => setDailyMinutesGoal(parseInt(e.target.value, 10))}
                  className="w-full accent-[color:var(--accent)]"
                />
              </div>

              <div className="rounded-xl border border-white/10 bg-white/3 p-3 text-xs text-white/60">
                <div className="text-white/80">你选择了</div>
                <div className="mt-1">
                  主修 {selected?.name ?? '英语'} · 目标 {targetLevel} · 每天 {dailyMinutesGoal}{' '}
                  分钟
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-white/55">
            之后可在“设置”中随时调整语种与目标。
          </div>
          <Button
            disabled={saving}
            onClick={async () => {
              setSaving(true)
              try {
                await updatePreferences({
                  primaryLanguage,
                  targetLevel,
                  dailyMinutesGoal,
                  languages: [primaryLanguage],
                  goals: [],
                })
                navigate('/app', { replace: true })
              } finally {
                setSaving(false)
              }
            }}
          >
            开始学习
          </Button>
        </div>
      </Panel>
    </div>
  )
}

