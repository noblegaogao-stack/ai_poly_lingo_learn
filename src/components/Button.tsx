import { cn } from '@/lib/utils'
import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: Props) {
  const base =
    'inline-flex select-none items-center justify-center gap-2 rounded-xl font-medium transition will-change-transform active:translate-y-[1px] disabled:opacity-50 disabled:pointer-events-none'
  const sizes = size === 'sm' ? 'h-9 px-3 text-sm' : 'h-11 px-4 text-sm'
  const variants =
    variant === 'primary'
      ? 'bg-[color:var(--accent)] text-black shadow-[0_14px_60px_rgba(32,227,178,0.22)] hover:brightness-110'
      : variant === 'danger'
        ? 'bg-[color:var(--danger)] text-white hover:brightness-110'
        : 'border border-white/12 bg-white/5 text-white hover:bg-white/8'

  return <button className={cn(base, sizes, variants, className)} {...props} />
}

