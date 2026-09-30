import { Sparkles, ArrowRight, X } from 'lucide-react';
import { clsx } from 'clsx';

export default function AIAssistCard({
  title = 'Pulse Assistant',
  description = '',
  actionLabel = '',
  onAction = () => {},
  onDismiss = null,
  provenance = '', // e.g., "Generated from meeting transcript"
  className = '',
}) {
  return (
    <div
      className={clsx(
        "relative rounded-[14px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-4 shadow-xs transition-all duration-200",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[var(--pulse-lavender-soft)] text-[var(--pulse-lavender)] shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-[var(--pulse-text-primary)]">{title}</h4>
            {provenance && (
              <span className="text-[10px] text-[var(--pulse-text-muted)] font-mono">{provenance}</span>
            )}
          </div>
        </div>

        {onDismiss && (
          <button
            onClick={onDismiss}
            className="rounded-[6px] p-1 text-[var(--pulse-text-muted)] hover:text-[var(--pulse-text-primary)] hover:bg-[var(--pulse-surface-hover)] transition-colors cursor-pointer"
            title="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {description && (
        <p className="mt-2.5 text-xs text-[var(--pulse-text-secondary)] leading-relaxed">
          {description}
        </p>
      )}

      {actionLabel && (
        <div className="mt-3.5 flex items-center justify-end">
          <button
            onClick={onAction}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--pulse-lavender-soft)] px-3 py-1.5 text-xs font-medium text-[var(--pulse-lavender)] hover:bg-[var(--pulse-lavender)]/20 transition-colors cursor-pointer"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
