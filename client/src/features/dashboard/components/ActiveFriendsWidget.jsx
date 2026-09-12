import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { Users, UserPlus, ArrowRight, MessageSquare, Phone } from 'lucide-react';
import { useCreateConversation } from '@/features/chat/hooks/useCreateConversation';

export default function ActiveFriendsWidget({ friends = [], onlineFriends = [] }) {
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
    <Card className="border border-slate-800/80 bg-slate-900/60 backdrop-blur-md p-5 sm:p-6 rounded-2xl flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-400" />
            Online Friends ({onlineFriends.length})
          </h2>
          <Link
            to="/friends"
            className="text-xs font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
          >
            Manage friends <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {onlineFriends.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center px-4 rounded-xl border border-dashed border-slate-800 bg-slate-800/20">
            <div className="p-3 rounded-full bg-emerald-500/10 text-emerald-400 mb-3">
              <UserPlus className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-white mb-1">No friends online right now</p>
            <p className="text-xs text-slate-400 mb-4 max-w-xs">
              Connect with teammates or invite friends to collaborate live.
            </p>
            <Link
              to="/friends"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 shadow-md shadow-emerald-500/20 transition-all hover:scale-105"
            >
              <UserPlus className="w-4 h-4" />
              Find & Add Friends
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {onlineFriends.slice(0, 5).map((friend) => (
              <div
                key={friend._id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-800/40 hover:bg-slate-800 border border-slate-800/60 hover:border-slate-700 transition-all duration-150"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    {friend.avatar ? (
                      <img
                        src={friend.avatar}
                        alt={friend.displayName}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-700"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-sm font-bold text-white shadow-inner">
                        {friend.displayName?.charAt(0).toUpperCase() || '?'}
                      </div>
                    )}
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-slate-900" />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate">
                      {friend.displayName}
                    </p>
                    {friend.customStatus ? (
                      <p className="text-xs text-slate-400 truncate">
                        {friend.customStatus}
                      </p>
                    ) : (
                      <p className="text-xs text-emerald-400 flex items-center gap-1 font-medium">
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
                    className="p-2 rounded-lg bg-slate-700/60 hover:bg-indigo-600 text-slate-300 hover:text-white transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                  <Link
                    to="/rooms"
                    title="Start call"
                    className="p-2 rounded-lg bg-slate-700/60 hover:bg-emerald-600 text-slate-300 hover:text-white transition-colors"
                  >
                    <Phone className="w-4 h-4" />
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
