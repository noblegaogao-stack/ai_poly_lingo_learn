import { Panel } from '@/components/Panel'
import { ArrowRight, CheckCircle2, Headphones, Mic, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

const modules = [
  {
    to: '/app/practice/vocab',
    title: '单词记忆',
    desc: 'SRS 复习 + 新词热身。用最短路径建立可用词汇。',
    icon: Sparkles,
    tone: 'text-[color:var(--accent)]',
  },
  {
    to: '/app/practice/grammar',
    title: '语法练习',
    desc: '短题型定位错因，把关键句结构“拧紧”。',
    icon: CheckCircle2,
    tone: 'text-[color:var(--accent-2)]',
  },
  {
    to: '/app/practice/speaking',
    title: '口语跟读',
    desc: '录音 + 回放对比。先把“敢开口”练成习惯。',
    icon: Mic,
    tone: 'text-white/80',
  },
  {
    to: '/app/practice/listening',
    title: '听力训练',
    desc: '分段练习与听写占位。建立“听懂关键句”的能力。',
    icon: Headphones,
    tone: 'text-white/80',
  },
] as const

export default function PracticeHub() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {modules.map((m) => {
        const Icon = m.icon
        return (
          <Link key={m.to} to={m.to} className="group">
            <Panel className="p-5 transition group-hover:translate-y-[-1px] group-hover:bg-[color:var(--panel-2)]">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Icon className={`h-5 w-5 ${m.tone}`} />
                    <div className="font-['Fraunces'] text-xl tracking-tight">{m.title}</div>
                  </div>
                  <div className="mt-2 text-sm leading-relaxed text-white/65">{m.desc}</div>
                </div>
                <div className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white/80 group-hover:bg-white/8">
                  进入 <ArrowRight className="h-4 w-4" />
                </div>
              </div>
            </Panel>
          </Link>
        )
      })}
    </div>
  )
}

