import { Sparkles, Clock, Users, FileText, CheckCircle2, Home, Video } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function MeetingSummaryScreen({
  roomCode = '',
  meetingTitle = 'Meeting Summary',
  duration = '0 mins',
  participantCount = 0,
  onRejoin = () => {},
  summaryData = null,
}) {
  const navigate = useNavigate();

  const overview = summaryData?.overview || 'No AI executive summary available for this session.';
  const keyDecisions = summaryData?.keyDecisions || [];
  const actionItems = summaryData?.actionItems || [];

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[var(--pulse-bg)] px-4 py-8 text-[var(--pulse-text-primary)] select-none">
      <div className="w-full max-w-4xl space-y-6">
        {/* Top Header Navigation */}
        <div className="flex items-center justify-between border-b border-[var(--pulse-border-subtle)] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--pulse-primary)]/15 border border-[var(--pulse-primary)]/30 text-[var(--pulse-primary)] font-bold text-base shadow-xs">
              P
            </div>
            <span className="text-lg font-semibold tracking-wide text-[var(--pulse-text-primary)]">PULSE</span>
            <span className="w-2 h-2 rounded-full bg-[var(--pulse-cyan)] pulse-signal-active" />
          </div>

          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 rounded-[10px] border border-[var(--pulse-border)] bg-[var(--pulse-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--pulse-text-secondary)] hover:bg-[var(--pulse-surface-hover)] hover:text-[var(--pulse-text-primary)] transition cursor-pointer"
          >
            <Home className="h-4 w-4 text-[var(--pulse-primary-hover)]" /> Dashboard
          </button>
        </div>

        {/* Main Card Header */}
        <div className="rounded-[16px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--pulse-border-subtle)] pb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--pulse-success-soft)] text-[var(--pulse-success)] border border-[var(--pulse-success)]/20 text-xs font-semibold uppercase tracking-wider mb-2">
                <CheckCircle2 className="h-3.5 w-3.5" /> Meeting Ended
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[var(--pulse-text-primary)]">{meetingTitle}</h1>
              {roomCode && <p className="text-xs text-[var(--pulse-text-muted)] mt-1 font-mono">Room Code: {roomCode}</p>}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={onRejoin}
                className="flex items-center gap-2 rounded-[10px] bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] active:scale-[0.98] px-4 py-2 text-xs font-medium text-white shadow-xs transition cursor-pointer"
              >
                <Video className="h-4 w-4" /> Rejoin Call
              </button>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-[10px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-bg-secondary)] p-3.5">
              <div className="flex items-center gap-2 text-[var(--pulse-text-muted)] text-xs mb-1">
                <Clock className="h-3.5 w-3.5 text-[var(--pulse-primary-hover)]" /> Duration
              </div>
              <div className="text-base font-semibold text-[var(--pulse-text-primary)]">{duration}</div>
            </div>

            <div className="rounded-[10px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-bg-secondary)] p-3.5">
              <div className="flex items-center gap-2 text-[var(--pulse-text-muted)] text-xs mb-1">
                <Users className="h-3.5 w-3.5 text-[var(--pulse-primary-hover)]" /> Participants
              </div>
              <div className="text-base font-semibold text-[var(--pulse-text-primary)]">{participantCount} Members</div>
            </div>

            <div className="col-span-2 sm:col-span-1 rounded-[10px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-bg-secondary)] p-3.5">
              <div className="flex items-center gap-2 text-[var(--pulse-text-muted)] text-xs mb-1">
                <Sparkles className="h-3.5 w-3.5 text-[var(--pulse-lavender)]" /> Status
              </div>
              <div className="text-base font-semibold text-[var(--pulse-success)]">Complete</div>
            </div>
          </div>

          {/* AI Summary */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold text-[var(--pulse-text-secondary)] uppercase tracking-wider flex items-center gap-2">
              <FileText className="h-4 w-4 text-[var(--pulse-lavender)]" /> Summary
            </h2>
            <div className="rounded-[10px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-bg-secondary)] p-4 text-xs sm:text-sm text-[var(--pulse-text-primary)] leading-relaxed">
              {overview}
            </div>
          </div>

          {/* Key Decisions */}
          {keyDecisions.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold text-[var(--pulse-text-secondary)] uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[var(--pulse-success)]" /> Key Decisions
              </h2>
              <div className="space-y-2">
                {keyDecisions.map((decision, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 rounded-[10px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-bg-secondary)] p-3 text-xs sm:text-sm text-[var(--pulse-text-primary)]">
                    <div className="h-1.5 w-1.5 rounded-full bg-[var(--pulse-success)] mt-2 shrink-0" />
                    <span>{decision}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Items */}
          {actionItems.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold text-[var(--pulse-text-secondary)] uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--pulse-lavender)]" /> Action Items
              </h2>
              <div className="space-y-2">
                {actionItems.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-[10px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-bg-secondary)] p-3 text-xs sm:text-sm">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={item.done}
                        readOnly
                        className="rounded border-[var(--pulse-border)] bg-[var(--pulse-surface)] text-[var(--pulse-primary)]"
                      />
                      <span className={item.done ? 'line-through text-[var(--pulse-text-disabled)]' : 'text-[var(--pulse-text-primary)] font-medium'}>
                        {item.task}
                      </span>
                    </div>
                    {item.assignee && (
                      <span className="rounded-full bg-[var(--pulse-primary-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--pulse-primary-hover)] border border-[var(--pulse-primary)]/20">
                        @{item.assignee}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
