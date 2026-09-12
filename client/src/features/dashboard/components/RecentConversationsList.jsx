import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { MessageSquare, ArrowRight, Clock, Users } from 'lucide-react';

export default function RecentConversationsList({ conversations = [] }) {
  const recent = conversations.slice(0, 5);

  const formatTimestamp = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffHours = Math.abs(now - date) / 36e5;

    if (diffHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <Card className="border border-slate-800/80 bg-slate-900/60 backdrop-blur-md p-5 sm:p-6 rounded-2xl flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-indigo-400" />
            Recent Conversations
          </h2>
          {recent.length > 0 && (
            <Link
              to="/friends"
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center px-4 rounded-xl border border-dashed border-slate-800 bg-slate-800/20">
            <div className="p-3 rounded-full bg-indigo-500/10 text-indigo-400 mb-3">
              <MessageSquare className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-white mb-1">No conversations yet</p>
            <p className="text-xs text-slate-400 mb-4 max-w-xs">
              Start a direct conversation with friends or create a channel.
            </p>
            <Link
              to="/friends"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 shadow-md shadow-indigo-500/20 transition-all hover:scale-105"
            >
              <MessageSquare className="w-4 h-4" />
              Start a Chat
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {recent.map((conv) => {
              const otherUser = conv.participants?.find((p) => p.user) || conv.participants?.[0];
              const title = conv.isGroup ? conv.groupName || 'Group Chat' : otherUser?.displayName || 'Direct Chat';
              const avatar = otherUser?.avatar;

              return (
                <Link
                  key={conv._id}
                  to={`/chat/${conv._id}`}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-800/40 hover:bg-slate-800 border border-slate-800/60 hover:border-slate-700 transition-all duration-150 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      {avatar ? (
                        <img
                          src={avatar}
                          alt={title}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-700"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-700 flex items-center justify-center text-sm font-bold text-white shadow-inner">
                          {conv.isGroup ? <Users className="w-5 h-5" /> : title.charAt(0).toUpperCase()}
                        </div>
                      )}
                      {conv.isGroup && (
                        <span className="absolute -bottom-1 -right-1 bg-indigo-600 text-[9px] font-bold px-1 rounded-md text-white border border-slate-900">
                          GRP
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-100 group-hover:text-indigo-300 transition-colors truncate">
                        {title}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {conv.lastMessage?.text || (conv.isEncrypted ? '🔒 End-to-end encrypted' : 'Open chat')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    {conv.lastMessageAt && (
                      <span className="text-[11px] text-slate-500 flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3" />
                        {formatTimestamp(conv.lastMessageAt)}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
