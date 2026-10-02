import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { MessageSquarePlus, Video, PenTool, Bot, FolderLock, Sparkles } from 'lucide-react';

export default function QuickActionsGrid() {
  const actions = [
    {
      title: 'Start a chat',
      description: 'Message someone or create a group',
      to: '/friends',
      icon: MessageSquarePlus,
      accent: 'text-[var(--pulse-primary)] border-[var(--pulse-primary)]/20 hover:border-[var(--pulse-primary)]/50',
    },
    {
      title: 'Start a video call',
      description: 'Get everyone together in one click',
      to: '/rooms',
      icon: Video,
      accent: 'text-[var(--pulse-success)] border-[var(--pulse-success)]/20 hover:border-[var(--pulse-success)]/50',
    },
    {
      title: 'Share a whiteboard',
      description: 'Sketch ideas together, in real time',
      to: '/whiteboard',
      icon: PenTool,
      accent: 'text-[var(--pulse-lavender)] border-[var(--pulse-lavender)]/20 hover:border-[var(--pulse-lavender)]/50',
    },
    {
      title: 'Ask Pulse AI',
      description: 'Get answers or a quick catch-up',
      to: '/ai',
      icon: Bot,
      accent: 'text-[var(--pulse-warning)] border-[var(--pulse-warning)]/20 hover:border-[var(--pulse-warning)]/50',
    },
    {
      title: 'Files',
      description: "Everything you've shared, in one place",
      to: '/files',
      icon: FolderLock,
      accent: 'text-[var(--pulse-info)] border-[var(--pulse-info)]/20 hover:border-[var(--pulse-info)]/50',
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--pulse-text-secondary)] flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[var(--pulse-primary-hover)]" />
          Quick Actions
        </h3>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {actions.map((action, idx) => {
          const Icon = action.icon;
          return (
            <Link key={idx} to={action.to} className="group">
              <Card
                className="h-full p-4 border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] rounded-[14px] hover:bg-[var(--pulse-surface-hover)] hover:border-[var(--pulse-border)] transition-all duration-200 shadow-xs hover:shadow-md flex flex-col items-start justify-between gap-3 cursor-pointer"
              >
                <div className="p-2.5 rounded-[10px] bg-[var(--pulse-bg-secondary)] border border-[var(--pulse-border-subtle)] group-hover:scale-105 transition-transform text-[var(--pulse-primary-hover)]">
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-[var(--pulse-text-primary)] group-hover:text-[var(--pulse-primary-hover)] transition-colors">
                    {action.title}
                  </h4>
                  <p className="text-[11px] text-[var(--pulse-text-muted)] line-clamp-1 mt-0.5">
                    {action.description}
                  </p>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
