import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, Copy, Check } from 'lucide-react';

export default function GetStartedChecklist({ friendCount = 0, conversationCount = 0 }) {
  const navigate = useNavigate();
  const [linkCopied, setLinkCopied] = useState(false);

  const handleCopyInviteLink = (e) => {
    e.stopPropagation();
    const inviteUrl = `${window.location.origin}/register`;
    navigator.clipboard.writeText(inviteUrl).catch(() => {});
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2500);
  };

  const steps = [
    {
      num: 1,
      title: 'Invite your first teammate',
      description: 'Share your invite link and start collaborating.',
      completed: friendCount > 0,
      action: handleCopyInviteLink,
      actionLabel: linkCopied ? 'Copied!' : 'Copy invite link',
      actionIcon: linkCopied ? Check : Copy,
    },
    {
      num: 2,
      title: 'Start a direct chat',
      description: 'Send encrypted messages, share links, or post files.',
      completed: conversationCount > 0,
      action: () => navigate('/chat'),
      actionLabel: 'Start chat',
      actionIcon: null,
    },
    {
      num: 3,
      title: 'Try a video call',
      description: 'Host an instant meeting or join with a room code.',
      completed: false,
      action: () => navigate('/rooms'),
      actionLabel: 'Open video room',
      actionIcon: null,
    },
  ];

  const completedCount = steps.filter((s) => s.completed).length;

  if (completedCount === steps.length) {
    return null; // hide checklist once user is set up
  }

  return (
    <div className="rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-base font-bold text-[var(--pulse-text)]">
            Getting started with Pulse
          </h2>
          <p className="text-xs text-[var(--pulse-text-secondary)] mt-0.5">
            {completedCount} of {steps.length} done
          </p>
        </div>
        {/* Progress bar */}
        <div className="w-28 bg-[var(--pulse-surface-hover)] rounded-full h-2 overflow-hidden border border-[var(--pulse-border-subtle)]">
          <div
            className="bg-[var(--pulse-primary)] h-full transition-all duration-500 rounded-full"
            style={{ width: `${(completedCount / steps.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {steps.map((step) => {
          const ActionIcon = step.actionIcon;
          return (
            <button
              key={step.num}
              onClick={step.action}
              className={`flex flex-col justify-between p-4 rounded-xl border text-left transition-all w-full ${
                step.completed
                  ? 'border-emerald-500/20 bg-emerald-500/5 cursor-default'
                  : 'border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-hover)] hover:border-[var(--pulse-primary)]/40 hover:bg-[var(--pulse-surface)] cursor-pointer'
              }`}
            >
              <div>
                <div className="flex items-center gap-2 mb-2">
                  {step.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-[var(--pulse-text-muted)] shrink-0" />
                  )}
                  <span className="text-xs font-semibold text-[var(--pulse-text-muted)]">
                    {step.num}
                  </span>
                </div>
                <h3 className={`text-sm font-bold line-clamp-1 ${step.completed ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--pulse-text)]'}`}>
                  {step.title}
                </h3>
                <p className="text-xs text-[var(--pulse-text-secondary)] mt-1 line-clamp-2">
                  {step.description}
                </p>
              </div>

              {!step.completed && (
                <div className="mt-4 pt-2 border-t border-[var(--pulse-border-subtle)] flex items-center gap-1.5 text-xs font-semibold text-[var(--pulse-primary-hover)]">
                  {ActionIcon && <ActionIcon className="h-3.5 w-3.5 shrink-0" />}
                  {step.actionLabel}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
