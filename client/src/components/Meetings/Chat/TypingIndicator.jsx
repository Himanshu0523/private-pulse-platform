export default function TypingIndicator({ usersTyping }) {
  if (!usersTyping || usersTyping.length === 0) return null;

  return (
    <div className="flex items-center gap-2 px-2 py-1 text-xs text-muted">
      <div className="flex items-center gap-1 rounded-full border border-border bg-surface2 px-2.5 py-1.5">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" />
      </div>
      <span className="truncate max-w-[150px]">
        {usersTyping.join(', ')} {usersTyping.length > 1 ? 'are' : 'is'} typing...
      </span>
    </div>
  );
}