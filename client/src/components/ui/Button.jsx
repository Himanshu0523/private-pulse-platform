import { clsx } from 'clsx'

const variants = {
  primary:
    "bg-gradient-to-r from-primary to-primaryHover text-white shadow-lg shadow-primary/25 hover:scale-[1.02] hover:shadow-xl active:scale-[0.98]",
  secondary:
    "bg-surface border border-border text-text hover:bg-surface2",
  outline:
    "border border-border bg-transparent text-text hover:bg-surface2",
};

const sizes = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
}

export function Button({ children, variant = 'primary', size = 'md', className, ...props }) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center rounded-md font-medium transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary-500',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}