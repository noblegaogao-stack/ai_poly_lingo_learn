import { Panel } from '@/components/Panel'
import { authedFetch } from '@/stores/authStore'
import { ArrowRight, BookOpenText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

type Course = {
  id: string
  title: string
  description: string | null
  language: string
  level: string
  lessons: Array<{ id: string; title: string; order_index: number }>
}

export default function CourseDetail() {
  const { courseId } = useParams()
  const [course, setCourse] = useState<Course | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!courseId) return
      setLoading(true)
      try {
        const data = await authedFetch<Course>(`/api/catalog/courses/${courseId}`)
        if (cancelled) return
        setCourse(data)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [courseId])

  if (loading) {
    return (
      <Panel className="p-5">
        <div className="animate-pulse">
          <div className="h-6 w-2/3 rounded-lg bg-white/10" />
          <div className="mt-3 h-4 w-full rounded-lg bg-white/10" />
          <div className="mt-2 h-4 w-5/6 rounded-lg bg-white/10" />
          <div className="mt-6 h-20 w-full rounded-2xl bg-white/10" />
        </div>
      </Panel>
    )
  }

  if (!course) {
    return (
      <Panel className="p-5">
        <div className="text-sm text-white/70">课程不存在或已下架。</div>
      </Panel>
    )
  }

  return (
    <div className="grid gap-4">
      <Panel className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="font-['Fraunces'] text-2xl tracking-tight">{course.title}</div>
            <div className="mt-2 text-sm leading-relaxed text-white/65">
              {course.description}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/4 px-3 py-2 text-xs text-white/60">
            {course.language.toUpperCase()} · {course.level}
          </div>
        </div>
      </Panel>

      <Panel className="p-5">
        <div className="flex items-center gap-2 text-sm text-white/80">
          <BookOpenText className="h-4 w-4 text-[color:var(--accent)]" />
          课时列表
        </div>
        <div className="mt-4 grid gap-2">
          {course.lessons.map((l, idx) => (
            <Link
              key={l.id}
              to={`/app/lesson/${l.id}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/4 p-3 hover:bg-white/7"
            >
              <div className="min-w-0">
                <div className="text-sm text-white/85">
                  {idx + 1}. {l.title}
                </div>
                <div className="mt-1 truncate text-xs text-white/55">
                  打开课时，学习内容与练习会一起呈现
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-white/45 transition group-hover:text-white/70" />
            </Link>
          ))}
        </div>
      </Panel>
    </div>
  )
}

