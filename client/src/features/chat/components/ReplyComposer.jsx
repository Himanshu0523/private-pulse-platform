import { useState, useRef, useEffect } from 'react';
import { Send, Smile } from 'lucide-react';

export default function ReplyComposer({ threadId, onSend, isSending, onTyping, unreadCount }) {
  const [text, setText] = useState('');
  const textareaRef = useRef(null);
  const typingTimeout = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [text]);

  const handleChange = (e) => {
    setText(e.target.value);
    // Typing indicator
    if (onTyping) {
      onTyping(true);
      clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => onTyping(false), 3000);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() || isSending) return;
    await onSend({ text: text.trim() });
    setText('');
    if (onTyping) onTyping(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="border-t border-gray-200 dark:border-gray-700 p-3">
      {unreadCount > 0 && (
        <div className="text-xs text-blue-500 mb-1">
          {unreadCount} new {unreadCount === 1 ? 'reply' : 'replies'} ↓
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="Reply in thread..."
          rows={1}
          className="flex-1 resize-none rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 max-h-32"
          disabled={isSending}
        />
        <button
          type="submit"
          disabled={!text.trim() || isSending}
          className="p-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}