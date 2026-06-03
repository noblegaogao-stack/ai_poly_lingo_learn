import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

export function Panel({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-white/10 bg-[color:var(--panel)] shadow-[0_12px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl',
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/5 to-transparent" />
      <div className="relative">{children}</div>
    </div>
  )
}

