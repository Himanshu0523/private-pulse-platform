import { Link, useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { Users, UserPlus, ArrowRight, MessageSquare, Phone } from 'lucide-react';
import { useCreateConversation } from '@/features/chat/hooks/useCreateConversation';

export default function ActiveFriendsWidget({ onlineFriends = [] }) {
  const navigate = useNavigate();
  const { mutateAsync: createConversation, isPending } = useCreateConversation();

  const handleMessage = async (userId) => {
    try {
      const conv = await createConversation({ type: 'direct', userId });
      if (conv?._id) {
        navigate(`/chat/${conv._id}`);
      }
    } catch (err) {
      console.error('Failed to open chat:', err);
    }
  };

  return (
    <Card className="border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-5 sm:p-6 rounded-[14px] flex flex-col justify-between h-full shadow-xs">
      <div>
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--pulse-border-subtle)]">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--pulse-text-secondary)] flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--pulse-success)]" />
            Online Friends ({onlineFriends.length})
          </h2>
          <Link
            to="/friends"
            className="text-xs font-medium text-[var(--pulse-success)] hover:underline flex items-center gap-1 transition-colors"
          >
            Manage friends <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {onlineFriends.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center px-4 rounded-[12px] border border-dashed border-[var(--pulse-border-subtle)] bg-[var(--pulse-bg-secondary)]/50">
            <div className="p-3.5 rounded-full bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] text-[var(--pulse-success)] mb-3 shadow-xs">
              <UserPlus className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[var(--pulse-text-primary)] mb-1">No friends online right now</p>
            <p className="text-xs text-[var(--pulse-text-secondary)] mb-4 max-w-xs">
              Connect with teammates or invite friends to collaborate live.
            </p>
            <Link
              to="/friends"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-[10px] bg-[var(--pulse-surface-hover)] border border-[var(--pulse-border)] hover:bg-[var(--pulse-surface-active)] text-[var(--pulse-text-primary)] transition-all cursor-pointer shadow-xs"
            >
              <UserPlus className="w-4 h-4 text-[var(--pulse-success)]" />
              Find & Add Friends
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {onlineFriends.slice(0, 5).map((friend) => (
              <div
                key={friend._id}
                className="flex items-center justify-between p-3 rounded-[10px] bg-[var(--pulse-bg-secondary)] hover:bg-[var(--pulse-surface-hover)] border border-[var(--pulse-border-subtle)] transition-all duration-150"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    {friend.avatar ? (
                      <img
                        src={friend.avatar}
                        alt={friend.displayName}
                        className="w-9 h-9 rounded-[8px] object-cover border border-[var(--pulse-border-subtle)]"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-[8px] bg-[var(--pulse-success)]/15 border border-[var(--pulse-success)]/30 flex items-center justify-center text-xs font-bold text-[var(--pulse-success)]">
                        {friend.displayName?.charAt(0).toUpperCase() || '?'}
                      </div>
                    )}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--pulse-success)] ring-2 ring-[var(--pulse-surface)]" />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--pulse-text-primary)] truncate">
                      {friend.displayName}
                    </p>
                    {friend.customStatus ? (
                      <p className="text-xs text-[var(--pulse-text-muted)] truncate">
                        {friend.customStatus}
                      </p>
                    ) : (
                      <p className="text-xs text-[var(--pulse-success)] flex items-center gap-1 font-medium">
                        Active now
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  <button
                    onClick={() => handleMessage(friend._id)}
                    disabled={isPending}
                    title="Send message"
                    className="p-1.5 rounded-[8px] bg-[var(--pulse-surface)] hover:bg-[var(--pulse-surface-hover)] text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text-primary)] border border-[var(--pulse-border-subtle)] transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4 text-[var(--pulse-primary-hover)]" />
                  </button>
                  <Link
                    to="/rooms"
                    title="Start call"
                    className="p-1.5 rounded-[8px] bg-[var(--pulse-surface)] hover:bg-[var(--pulse-surface-hover)] text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text-primary)] border border-[var(--pulse-border-subtle)] transition-colors cursor-pointer"
                  >
                    <Phone className="w-4 h-4 text-[var(--pulse-cyan)]" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
