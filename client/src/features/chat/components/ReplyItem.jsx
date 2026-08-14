import { format } from 'date-fns';
import { useAuthStore } from '@/store/authStore';
import { resolveFileUrl } from '@/utils/resolveFileUrl';

export default function ReplyItem({ reply }) {
  const user = useAuthStore((s) => s.user);
  const currentUserId = user?._id || user?.id;
  const replySenderId = reply.sender?._id || reply.sender;
  const isOwn = String(replySenderId) === String(currentUserId);

  const formattedTime = reply.createdAt && !isNaN(new Date(reply.createdAt).getTime())
    ? format(new Date(reply.createdAt), 'h:mm a')
    : 'Just now';

  return (
    <div className={`flex gap-3 ${isOwn ? 'justify-end' : 'justify-start'}`}>
      {!isOwn && (
        <img
          src={reply.sender?.avatar || '/default-avatar.png'}
          alt=""
          className="w-6 h-6 rounded-full mt-1 object-cover"
          onError={(e) => { e.target.src = '/default-avatar.png'; }}
        />
      )}
      <div className={`max-w-[75%] ${isOwn ? 'bg-blue-500 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100'} rounded-lg px-3 py-2`}>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-semibold">{reply.sender?.displayName || 'User'}</span>
          <span className="text-xs opacity-70">
            {formattedTime}
          </span>
        </div>
        <p className="text-sm whitespace-pre-wrap break-words">{reply.text}</p>
        {reply.fileUrl && (
          <div className="mt-1 text-xs underline">
            <a href={resolveFileUrl(reply.fileUrl)} target="_blank" rel="noopener noreferrer">
              📎 {reply.fileMeta?.originalName || 'Attachment'}
            </a>
          </div>
        )}
        {reply.editedAt && (
          <span className="text-xs opacity-60 ml-1">(edited)</span>
        )}
      </div>
      {isOwn && (
        <img
          src={reply.sender?.avatar || '/default-avatar.png'}
          alt=""
          className="w-6 h-6 rounded-full mt-1 object-cover"
          onError={(e) => { e.target.src = '/default-avatar.png'; }}
        />
      )}
    </div>
  );
}