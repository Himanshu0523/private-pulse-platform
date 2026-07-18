import { clsx } from 'clsx'

export function Card({ children, className }) {
  return (
    <div 
      className={clsx(
        'rounded-2xl border border-border bg-glass p-6 backdrop-blur-2xl shadow-[0_30px_80px_rgba(0,0,0,.45)]', 
        className
      )}
    >
      {children}
    </div>
  )
}