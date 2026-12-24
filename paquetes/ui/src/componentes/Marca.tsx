import { useId } from 'react'
import { cn } from '../cn.ts'

// El sello del sistema: un campo visto desde arriba bajo las luces, con el centro en naranja.
export function Marca({ className }: { className?: string }) {
  const noche = useId()
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn('size-12 shrink-0 rounded-[28%] ring-1 ring-white/20', className)}>
      <defs><linearGradient id={noche} x2="1" y2="1"><stop stopColor="#1c4a86" /><stop offset="1" stopColor="#0a1c36" /></linearGradient></defs>
      <rect width="48" height="48" fill={`url(#${noche})`} />
      <g fill="none" stroke="#f2f7ff" strokeWidth="2.2">
        <rect x="12" y="8" width="24" height="32" rx="2.5" /><path d="M12 24H36M19 8V13H29V8M19 40V35H29V40" /></g>
      <circle cx="24" cy="24" r="5" fill="#ff8a4c" />
    </svg>
  )
}
