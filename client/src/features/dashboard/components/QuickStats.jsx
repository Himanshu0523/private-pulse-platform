import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { MessageSquare, Users, Bell, Phone } from 'lucide-react';

export default function QuickStats({ conversationCount = 0, friendCount = 0, onlineCount = 0, unreadCount = 0, activeCallCount = 0 }) {
  const stats = [
    {
      label: 'Conversations',
      value: conversationCount,
      subtext: 'Active chat threads',
      to: '/chat',
      icon: MessageSquare,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'group-hover:border-blue-500/30',
    },
    {
      label: 'Friends',
      value: `${onlineCount} / ${friendCount}`,
      subtext: `${onlineCount} online now`,
      to: '/friends',
      icon: Users,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'group-hover:border-emerald-500/30',
    },
    {
      label: 'Notifications',
      value: unreadCount,
      subtext: unreadCount > 0 ? 'Requires attention' : 'All caught up',
      to: '/notifications',
      icon: Bell,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderColor: 'group-hover:border-amber-500/30',
      badge: unreadCount > 0,
    },
    {
      label: 'Live Meetings',
      value: activeCallCount,
      subtext: activeCallCount > 0 ? 'In progress' : 'No active calls',
      to: '/calls',
      icon: Phone,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
      borderColor: 'group-hover:border-cyan-500/30',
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

