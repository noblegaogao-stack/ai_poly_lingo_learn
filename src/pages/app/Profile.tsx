import { Button } from '@/components/Button'
import { Panel } from '@/components/Panel'
import { useMeStore, type LanguageCode } from '@/stores/meStore'
import { Save } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

const languageOptions: Array<{ code: LanguageCode; name: string }> = [
  { code: 'en', name: '英语' },
  { code: 'ja', name: '日语' },
  { code: 'ko', name: '韩语' },
]

const levelOptions = ['A1', 'A2', 'B1', 'B2'] as const

export default function Profile() {
  const { me, load, updatePreferences } = useMeStore()
  const [primaryLanguage, setPrimaryLanguage] = useState<LanguageCode>('en')
  const [targetLevel, setTargetLevel] = useState<string>('A1')
  const [dailyMinutesGoal, setDailyMinutesGoal] = useState<number>(20)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!me) return
    setPrimaryLanguage(me.preferences.primaryLanguage)
    setTargetLevel(me.preferences.targetLevel)
    setDailyMinutesGoal(me.preferences.dailyMinutesGoal)
  }, [me])

  const changed = useMemo(() => {
    if (!me) return false
    return (
      me.preferences.primaryLanguage !== primaryLanguage ||
      me.preferences.targetLevel !== targetLevel ||
      me.preferences.dailyMinutesGoal !== dailyMinutesGoal
    )
  }, [me, primaryLanguage, targetLevel, dailyMinutesGoal])

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Panel className="p-5 lg:col-span-2">
        <div className="text-sm text-white/80">学习偏好</div>
        <div className="mt-1 text-xs text-white/55">这些信息会影响推荐路径与今日计划。</div>

        <div className="mt-5 grid gap-4">
          <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
            <div className="text-xs text-white/55">主修语种</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {languageOptions.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setPrimaryLanguage(l.code)}
                  className={[
                    'h-10 rounded-xl border px-3 text-sm transition',
                    primaryLanguage === l.code
                      ? 'border-[color:var(--accent)]/35 bg-[color:var(--accent)]/10 text-white'
                      : 'border-white/10 bg-white/4 text-white/70 hover:bg-white/7',
                  ].join(' ')}
                >
                  {l.name}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
            <div className="text-xs text-white/55">目标等级</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {levelOptions.map((lv) => (
                <button
                  key={lv}
                  onClick={() => setTargetLevel(lv)}
                  className={[
                    'h-10 rounded-xl border px-3 text-sm transition',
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

          <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
            <div className="flex items-center justify-between text-xs text-white/55">
              <span>每日学习时长</span>
              <span className="text-white/80">{dailyMinutesGoal} 分钟</span>
            </div>
            <input
              type="range"
              min={5}
              max={120}
              step={5}
              value={dailyMinutesGoal}
              onChange={(e) => setDailyMinutesGoal(parseInt(e.target.value, 10))}
              className="mt-3 w-full accent-[color:var(--accent)]"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end">
          <Button
            disabled={!changed || saving}
            onClick={async () => {
              if (!me) return
              setSaving(true)
              try {
                await updatePreferences({
                  primaryLanguage,
                  targetLevel,
                  dailyMinutesGoal,
                  languages: [primaryLanguage],
                  goals: me.preferences.goals,
                })
              } finally {
                setSaving(false)
              }
            }}
          >
            <Save className="h-4 w-4" />
            保存
          </Button>
        </div>
      </Panel>

      <Panel className="p-5">
        <div className="text-sm text-white/80">账户</div>
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/4 p-4">
          <div className="text-xs text-white/55">邮箱</div>
          <div className="mt-1 text-sm text-white/85">{me?.user.email ?? '—'}</div>
          <div className="mt-3 text-xs text-white/55">昵称</div>
          <div className="mt-1 text-sm text-white/85">{me?.user.nickname ?? '—'}</div>
        </div>
        <div className="mt-4 text-xs text-white/50">
          账号信息修改可扩展到 /api/me PATCH。
        </div>
      </Panel>
    </div>
  )
}

