import { clsx } from 'clsx'

export function Card({ children, className }) {
  return (
    <div className={clsx('bg-white dark:bg-gray-800 rounded-lg shadow p-6', className)}>
      {children}
    </div>
  )
}