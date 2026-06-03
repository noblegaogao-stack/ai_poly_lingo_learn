import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1180px] flex-col px-5 py-10">
      <div className="flex items-start justify-between gap-6">
        <div className="max-w-[720px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/4 px-3 py-1 text-xs text-white/70">
            <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--accent)]" />
            多语种 · 分级体系 · 互动训练 · 社区激励
          </div>
          <h1 className="mt-6 font-['Fraunces'] text-5xl leading-[1.02] tracking-tight">
            让语言学习变成
            <span className="bg-gradient-to-r from-[color:var(--accent)] to-[color:var(--accent-2)] bg-clip-text text-transparent">
              一套可执行的系统
            </span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-white/70">
            LinguaForge 把英语、日语、韩语等主流语种拆成分级课程、词卡/语法/口语/听力训练与可视化进度。
            你只需要每天进入“学习工作台”，完成下一步。
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/auth/register"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[color:var(--accent)] px-5 text-sm font-medium text-black shadow-[0_16px_70px_rgba(32,227,178,0.22)] hover:brightness-110"
            >
              创建账号并开始
            </Link>
            <Link
              to="/auth/login"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-white/12 bg-white/5 px-5 text-sm text-white/85 hover:bg-white/8"
            >
              登录
            </Link>
            <div className="ml-1 text-xs text-white/50">
              Demo：注册后会自动生成示例课程与题目
            </div>
          </div>
        </div>

        <div className="hidden w-[360px] shrink-0 md:block">
          <div className="rounded-3xl border border-white/10 bg-[color:var(--panel)] p-4 shadow-[0_18px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl">
            <div className="text-xs text-white/55">沉浸式学习工作台</div>
            <div className="mt-2 font-['Fraunces'] text-xl tracking-tight">
              今日计划（示例）
            </div>
            <div className="mt-4 grid gap-2">
              <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
                <div className="text-sm text-white/85">词卡热身</div>
                <div className="mt-1 text-xs text-white/55">8 分钟 · 复习到期 + 新词</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
                <div className="text-sm text-white/85">课时学习</div>
                <div className="mt-1 text-xs text-white/55">12 分钟 · 情景对话 + 关键句</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
                <div className="text-sm text-white/85">语法拧紧</div>
                <div className="mt-1 text-xs text-white/55">6 分钟 · 高频错因定位</div>
              </div>
            </div>
            <div className="mt-4 text-xs text-white/50">
              进入应用后会根据你的语种与数据动态生成
            </div>
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          {
            t: '分级体系',
            d: '语种 → 等级 → 课程 → 课时，形成可持续的学习主线。',
          },
          {
            t: '互动练习',
            d: '词卡（SRS）/语法/口语跟读/听力训练，闭环反馈。',
          },
          {
            t: '进度与激励',
            d: '连续学习、薄弱项、成就徽章与社区互动，提升留存。',
          },
        ].map((c) => (
          <div
            key={c.t}
            className="rounded-2xl border border-white/10 bg-white/4 p-4 backdrop-blur-xl"
          >
            <div className="font-['Fraunces'] text-lg tracking-tight">{c.t}</div>
            <div className="mt-2 text-sm leading-relaxed text-white/65">{c.d}</div>
          </div>
        ))}
      </div>

      <div className="mt-10 text-xs text-white/45">
        提示：本 Demo 重点展示端到端流程与 UI 体验，语音评分与更复杂推荐可后续接入外部服务。
      </div>
    </div>
  )
}
