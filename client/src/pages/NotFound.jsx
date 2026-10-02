import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--pulse-background,#0f172a)] px-4">
      <div className="text-center max-w-sm">
        <div className="text-7xl mb-4">🔍</div>
        <h1 className="text-3xl font-bold text-[var(--pulse-text,#f1f5f9)] mb-2">
          Page not found
        </h1>
        <p className="text-sm text-[var(--pulse-text-secondary,#94a3b8)] mb-8 leading-relaxed">
          Looks like this page does not exist, or the link might have changed.
          Let us get you back somewhere useful.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[var(--pulse-primary,#0EA5A0)] hover:bg-[var(--pulse-primary-hover,#0A9690)] text-white text-sm font-semibold transition-colors w-full sm:w-auto"
          >
            Go to Dashboard
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-[var(--pulse-border-subtle,rgba(255,255,255,0.08))] text-[var(--pulse-text-secondary,#94a3b8)] hover:text-[var(--pulse-text,#f1f5f9)] hover:bg-[var(--pulse-surface-hover)] text-sm font-semibold transition-colors w-full sm:w-auto"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}