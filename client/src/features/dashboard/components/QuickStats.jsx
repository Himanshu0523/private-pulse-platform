import React from 'react';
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
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10',
      borderColor: 'group-hover:border-indigo-500/30',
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
      color: 'text-rose-400',
      bgColor: 'bg-rose-500/10',
      borderColor: 'group-hover:border-rose-500/30',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        return (
          <Link key={idx} to={stat.to} className="block group">
            <Card
              className={`relative overflow-hidden p-5 border border-slate-800/80 bg-slate-900/60 backdrop-blur-md rounded-2xl hover:bg-slate-900/90 transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5 ${stat.borderColor}`}
            >
              <div className="flex items-center gap-4">
                <div className={`p-3.5 rounded-xl ${stat.bgColor} ${stat.color} transition-transform duration-300 group-hover:scale-110`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                      {stat.value}
                    </p>
                    {stat.badge && (
                      <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-slate-300 truncate mt-0.5">
                    {stat.label}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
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

