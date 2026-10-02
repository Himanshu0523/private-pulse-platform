import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { MessageSquare, Users, Bell, Phone } from 'lucide-react';

export default function QuickStats({ conversationCount = 0, friendCount = 0, onlineCount = 0, unreadCount = 0, activeCallCount = 0 }) {
  const stats = [
    {
      label: 'Chats',
      value: conversationCount,
      subtext: conversationCount === 1 ? '1 open chat' : conversationCount === 0 ? 'No chats yet' : `${conversationCount} open chats`,
      to: '/chat',
      icon: MessageSquare,
      color: 'text-[var(--pulse-primary)]',
      bgColor: 'bg-[var(--pulse-primary-soft)]',
      borderColor: 'group-hover:border-[var(--pulse-primary)]/30',
    },
    {
      label: 'Friends',
      value: onlineCount,
      subtext: friendCount === 0 ? 'No friends yet' : `${onlineCount} of ${friendCount} online`,
      to: '/friends',
      icon: Users,
      color: 'text-[var(--pulse-success)]',
      bgColor: 'bg-[var(--pulse-success)]/10',
      borderColor: 'group-hover:border-[var(--pulse-success)]/30',
    },
    {
      label: 'Notifications',
      value: unreadCount,
      subtext: unreadCount === 1 ? '1 thing needs you' : unreadCount > 1 ? `${unreadCount} things need you` : 'All caught up',
      to: '/notifications',
      icon: Bell,
      color: 'text-[var(--pulse-warning)]',
      bgColor: 'bg-[var(--pulse-warning)]/10',
      borderColor: 'group-hover:border-[var(--pulse-warning)]/30',
      badge: unreadCount > 0,
    },
    {
      label: 'Meetings',
      value: activeCallCount,
      subtext: activeCallCount > 0 ? `${activeCallCount} in progress` : "No one's on a call",
      to: '/calls',
      icon: Phone,
      color: 'text-[var(--pulse-cyan)]',
      bgColor: 'bg-[var(--pulse-cyan-soft)]',
      borderColor: 'group-hover:border-[var(--pulse-cyan)]/30',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        return (
          <Link key={idx} to={stat.to} className="block group">
            <Card
              className={`relative overflow-hidden p-4 sm:p-5 border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] rounded-[14px] hover:bg-[var(--pulse-surface-hover)] transition-all duration-200 shadow-xs hover:shadow-md ${stat.borderColor}`}
            >
              <div className="flex items-center gap-3.5">
                <div className={`p-3 rounded-[10px] ${stat.bgColor} ${stat.color} transition-transform duration-200 group-hover:scale-105 shrink-0`}>
                  <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold text-[var(--pulse-text-secondary)] uppercase tracking-wider truncate">
                    {stat.label}
                  </p>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <p className="text-2xl sm:text-3xl font-bold text-[var(--pulse-text-primary)] tracking-tight">
                      {stat.value}
                    </p>
                    {stat.badge && (
                      <span className="flex h-2 w-2 relative self-center">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--pulse-text-muted)] truncate mt-0.5">
                    {stat.subtext}
                  </p>
                </div>
              </div>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}

