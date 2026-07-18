import { Link } from 'react-router-dom';
import { useConversations } from '@/hooks/useConversations';
import { useAuth } from '@/hooks/useAuth';
import Spinner from '@/components/ui/Spinner';

export default function ConversationsListPage() {
  const { data: conversations = [], isLoading, isError } = useConversations();
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id;

  if (isLoading) return <Spinner />;
  if (isError) return <p className="text-red-400 p-4">Failed to load conversations.</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Chats</h1>
      {conversations.length === 0 && (
        <p className="text-gray-500">No conversations yet. Start chatting with a friend!</p>
      )}
      {conversations.map((conv) => {
        // Safely determine display name and avatar letter
        let name = 'Unknown';
        let avatarLetter = '?';

        if (conv.type === 'group') {
          name = conv.groupName || 'Group';
          avatarLetter = name[0];
        } else {
          // Find the other participant (not current user)
          const other = conv.participants?.find(
            (p) => p.user?._id?.toString() !== currentUserId
          );
          if (other?.user) {
            name = other.user.displayName || other.user.email || 'Unknown';
            avatarLetter = name[0];
          }
        }

        const lastMessageText = conv.lastMessage?.text || 'No messages yet';
        const lastMessageTime = conv.lastMessage?.createdAt || conv.updatedAt;

        return (
          <Link
            key={conv._id}
            to={conv.type === 'group' ? `/chat/group/${conv._id}` : `/chat/${conv._id}`}
            className="block p-3 border-b hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center font-bold text-gray-600 dark:text-gray-300">
                {avatarLetter.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{name}</div>
                <div className="text-sm text-gray-500 truncate">{lastMessageText}</div>
              </div>
              {lastMessageTime && (
                <div className="text-xs text-gray-400 whitespace-nowrap">
                  {new Date(lastMessageTime).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}