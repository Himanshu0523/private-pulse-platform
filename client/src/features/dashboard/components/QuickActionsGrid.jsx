import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { MessageSquarePlus, Video, PenTool, Bot, FolderLock, Sparkles } from 'lucide-react';

export default function QuickActionsGrid() {
  const actions = [
    {
      title: 'New Conversation',
      description: 'Chat 1:1 or start a group',
      to: '/friends',
      icon: MessageSquarePlus,
      accent: 'from-indigo-500/20 to-indigo-600/5 text-indigo-400 border-indigo-500/20 hover:border-indigo-500/50',
    },
    {
      title: 'Start Video Room',
      description: 'Host an instant SFU meeting',
      to: '/rooms',
      icon: Video,
      accent: 'from-emerald-500/20 to-emerald-600/5 text-emerald-400 border-emerald-500/20 hover:border-emerald-500/50',
    },
    {
      title: 'Collaborative Whiteboard',
      description: 'Real-time drawing canvas',
      to: '/whiteboard',
      icon: PenTool,
      accent: 'from-purple-500/20 to-purple-600/5 text-purple-400 border-purple-500/20 hover:border-purple-500/50',
    },
    {
      title: 'AI Smart Assistant',
      description: 'Ask questions or summarize',
      to: '/ai',
      icon: Bot,
      accent: 'from-amber-500/20 to-amber-600/5 text-amber-400 border-amber-500/20 hover:border-amber-500/50',
    },
    {
      title: 'Secure File Vault',
      description: 'Browse shared documents',
      to: '/files',
      icon: FolderLock,
      accent: 'from-sky-500/20 to-sky-600/5 text-sky-400 border-sky-500/20 hover:border-sky-500/50',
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
