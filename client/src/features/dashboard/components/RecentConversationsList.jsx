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
    <Card className="border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-5 sm:p-6 rounded-[14px] flex flex-col justify-between h-full shadow-xs">
      <div>
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--pulse-border-subtle)]">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--pulse-text-secondary)] flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[var(--pulse-primary-hover)]" />
            Recent chats
          </h2>
          {recent.length > 0 && (
            <Link
              to="/friends"
              className="text-xs font-medium text-[var(--pulse-primary-hover)] hover:underline flex items-center gap-1 transition-colors"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center px-4 rounded-[12px] border border-dashed border-[var(--pulse-border-subtle)] bg-[var(--pulse-bg-secondary)]/50">
            <div className="p-3.5 rounded-full bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] text-[var(--pulse-primary-hover)] mb-3 shadow-xs">
              <MessageSquare className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[var(--pulse-text-primary)] mb-1">No chats yet</p>
            <p className="text-xs text-[var(--pulse-text-secondary)] mb-4 max-w-xs">
              Say hello to someone. Your chats will show up here.
            </p>
            <Link
              to="/friends"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-[10px] bg-[var(--pulse-surface-hover)] border border-[var(--pulse-border)] hover:bg-[var(--pulse-surface-active)] text-[var(--pulse-text-primary)] transition-all cursor-pointer shadow-xs"
            >
              <MessageSquare className="w-4 h-4 text-[var(--pulse-primary-hover)]" />
              Start a Chat
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {recent.map((conv) => {
              const otherUser = conv.participants?.find((p) => p.user) || conv.participants?.[0];
              const title = conv.isGroup
                ? conv.groupName || 'Group chat'
                : otherUser?.displayName || otherUser?.user?.displayName || 'Someone';
              const avatar = otherUser?.avatar;

              return (
                <Link
                  key={conv._id}
                  to={`/chat/${conv._id}`}
                  className="flex items-center justify-between p-3 rounded-[10px] bg-[var(--pulse-bg-secondary)] hover:bg-[var(--pulse-surface-hover)] border border-[var(--pulse-border-subtle)] transition-all duration-150 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      {avatar ? (
                        <img
                          src={avatar}
                          alt={title}
                          className="w-9 h-9 rounded-[8px] object-cover border border-[var(--pulse-border-subtle)]"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-[8px] bg-[var(--pulse-primary-soft)] border border-[var(--pulse-primary)]/30 flex items-center justify-center text-xs font-bold text-[var(--pulse-primary-hover)]">
                          {conv.isGroup ? <Users className="w-4 h-4" /> : title.charAt(0).toUpperCase()}
                        </div>
                      )}
                      {conv.isGroup && (
                        <span className="absolute -bottom-1 -right-1 bg-[var(--pulse-primary)] text-[9px] font-bold px-1 rounded text-white">
                          GRP
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--pulse-text-primary)] group-hover:text-[var(--pulse-primary-hover)] transition-colors truncate">
                        {title}
                      </p>
                      <p className="text-xs text-[var(--pulse-text-muted)] truncate">
                        {conv.lastMessage?.text || (conv.isEncrypted ? 'Message hidden for privacy' : 'Open chat')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    {conv.lastMessageAt && (
                      <span className="text-[11px] text-[var(--pulse-text-muted)] flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3 text-[var(--pulse-text-muted)]" />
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
