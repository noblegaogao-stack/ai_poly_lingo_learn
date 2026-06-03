import { cn } from '@/lib/utils'
import type { InputHTMLAttributes } from 'react'

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-11 w-full rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-white/22 focus:bg-white/7',
        className,
      )}
      {...props}
    />
  )
}

