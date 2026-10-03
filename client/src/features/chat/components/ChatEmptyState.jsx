import { useState } from 'react';
import { MessageSquare, MessageSquarePlus, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import CreateGroupModal from './CreateGroupModal';

export default function ChatEmptyState({ hasConversations = false }) {
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[var(--pulse-surface)]/30 backdrop-blur-md h-full">
      <div className="max-w-md flex flex-col items-center">
        {/* Visual Icon Badge */}
        <div className="h-16 w-16 rounded-3xl bg-[var(--pulse-primary-soft)] border border-[var(--pulse-primary)]/20 flex items-center justify-center text-[var(--pulse-primary-hover)] mb-6 shadow-sm">
          <MessageSquare className="h-8 w-8" />
        </div>

        {/* Title & Subtitle */}
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--pulse-text)] tracking-tight">
          {hasConversations ? 'Select a conversation' : 'Start your first conversation'}
        </h2>
        <p className="text-sm text-[var(--pulse-text-secondary)] mt-2 leading-relaxed">
          {hasConversations
            ? 'Choose a conversation from the left to continue chatting.'
            : 'Find a friend or create a group to get started.'}
        </p>

        {/* Primary Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 w-full sm:w-auto">
          <Link
            to="/friends"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white text-sm font-semibold shadow-md shadow-[var(--pulse-primary)]/20 transition-all cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            Find people to chat
          </Link>
          <button
            onClick={() => setIsGroupModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[var(--pulse-border)] bg-[var(--pulse-surface)] hover:bg-[var(--pulse-surface-hover)] text-[var(--pulse-text)] text-sm font-semibold transition-all cursor-pointer"
          >
            <MessageSquarePlus className="h-4 w-4 text-[var(--pulse-primary-hover)]" />
            Create group
          </button>
        </div>
      </div>

      <CreateGroupModal
        isOpen={isGroupModalOpen}
        onClose={() => setIsGroupModalOpen(false)}
      />
    </div>
  );
}
