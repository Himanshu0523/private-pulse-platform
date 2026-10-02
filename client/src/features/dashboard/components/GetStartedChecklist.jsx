import { Link } from 'react-router-dom';
import { UserPlus, MessageSquare, Video, CheckCircle2, Circle } from 'lucide-react';

export default function GetStartedChecklist({ friendCount = 0, conversationCount = 0 }) {
  const steps = [
    {
      id: 'friend',
      title: 'Invite your first teammate or friend',
      description: 'Connect with people to chat, call, and share files.',
      completed: friendCount > 0,
      link: '/friends',
      actionText: 'Find friends',
      icon: UserPlus,
    },
    {
      id: 'chat',
      title: 'Start a direct chat',
      description: 'Send encrypted messages, share links, or post files.',
      completed: conversationCount > 0,
      link: '/chat',
      actionText: 'Start chat',
      icon: MessageSquare,
    },
    {
      id: 'room',
      title: 'Try a video call',
      description: 'Host an instant meeting or join with a room code.',
      completed: false, // interactive prompt
      link: '/rooms',
      actionText: 'Open video room',
      icon: Video,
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
            {completedCount} of {steps.length} completed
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
          const StepIcon = step.icon;
          return (
            <div
              key={step.id}
              className={`flex flex-col justify-between p-4 rounded-xl border transition-all ${
                step.completed
                  ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400'
                  : 'border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-hover)] hover:border-[var(--pulse-primary)]/40'
              }`}
            >
              <div>
                <div className="flex items-center gap-2 mb-2">
                  {step.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-[var(--pulse-text-muted)] shrink-0" />
                  )}
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--pulse-text-muted)]">
                    Step
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[var(--pulse-text)] line-clamp-1">
                  {step.title}
                </h3>
                <p className="text-xs text-[var(--pulse-text-secondary)] mt-1 line-clamp-2">
                  {step.description}
                </p>
              </div>

              <div className="mt-4 pt-2 border-t border-[var(--pulse-border-subtle)] flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--pulse-text-muted)] flex items-center gap-1.5">
                  <StepIcon className="h-3.5 w-3.5" />
                  {step.actionText}
                </span>
                {!step.completed && (
                  <Link
                    to={step.link}
                    className="text-xs font-bold text-[var(--pulse-primary-hover)] hover:underline"
                  >
                    Go &rarr;
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
