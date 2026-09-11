import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  UserIcon,
  StarIcon,
  ClockIcon,
  TrashIcon,
  NoSymbolIcon,
  ArrowDownTrayIcon,
  ShieldCheckIcon,
  SparklesIcon,
  XMarkIcon,
  CheckIcon,
  CommandLineIcon,
  FolderIcon,
  EnvelopeIcon,
} from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { updateConversationSettings, clearChatHistory, deleteConversation, exportChatHistory } from '@/features/chat/api/conversations';
import ChatSummaryModal from './ChatSummaryModal';
import ChannelEmailBridgeModal from '@/features/integrations/components/ChannelEmailBridgeModal';

export default function ChatMoreMenu({ conversation, recipientUser, currentUserId, onUpdateConversation, onClearMessages }) {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [showDisappearingModal, setShowDisappearingModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [showWebhookModal, setShowWebhookModal] = useState(false);
  const [showEmailBridgeModal, setShowEmailBridgeModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  // Derived directly from props — no setState-in-effect needed
  const isFavorite = useMemo(
    () => Boolean(conversation?.favoritedBy?.includes(currentUserId)),
    [conversation, currentUserId]
  );
  // Optimistic local override: null means "use server value"
  const [optimisticFavorite, setOptimisticFavorite] = useState(null);
  const displayFavorite = optimisticFavorite ?? isFavorite;
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleFavorite = async () => {
    const nextFav = !displayFavorite;
    setOptimisticFavorite(nextFav); // optimistic update
    setIsOpen(false);
    try {
      const updated = await updateConversationSettings(conversation._id, { isFavorite: nextFav });
      if (onUpdateConversation) onUpdateConversation(updated);
    } catch (err) {
      console.error('Failed to update favorite status:', err);
      setOptimisticFavorite(!nextFav); // revert on error
    } finally {
      setOptimisticFavorite(null); // clear override; let server value from props take over
    }
  };

  const handleDisappearingChange = async (duration) => {
    try {
      const updated = await updateConversationSettings(conversation._id, { disappearingMessagesDuration: duration });
      if (onUpdateConversation) onUpdateConversation(updated);
      setShowDisappearingModal(false);
    } catch (err) {
      console.error('Failed to set disappearing messages:', err);
    }
  };

  const handleClearHistory = async () => {
    try {
      await clearChatHistory(conversation._id);
      if (onClearMessages) onClearMessages();
      setShowClearConfirm(false);
      setIsOpen(false);
    } catch (err) {
      console.error('Failed to clear chat history:', err);
    }
  };

  const handleExportChat = async (format) => {
    try {
      setIsExporting(true);
      const response = await exportChatHistory(conversation._id, format);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `chat_export_${conversation._id}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setShowExportModal(false);
      setIsOpen(false);
    } catch (err) {
      console.error('Failed to export chat history:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-full hover:bg-surface2 text-muted hover:text-text transition-colors"
        title="More Options"
      >
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-surface dark:bg-gray-800 border border-border rounded-xl shadow-xl z-50 py-1 text-sm animate-in fade-in duration-150">
          <button
            onClick={() => { setShowContactModal(true); setIsOpen(false); }}
            className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-surface2 dark:hover:bg-gray-700/60 text-text"
          >
            <UserIcon className="w-4 h-4 text-muted" />
            <span>Contact Info</span>
          </button>

          <button
            onClick={() => { navigate(`/chat/${conversation._id}/files`); setIsOpen(false); }}
            className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-surface2 dark:hover:bg-gray-700/60 text-text"
          >
            <FolderIcon className="w-4 h-4 text-muted" />
            <span>View Shared Files</span>
          </button>

          <button
            onClick={() => { setShowSummaryModal(true); setIsOpen(false); }}
            className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-indigo-500/10 text-indigo-500 font-medium"
          >
            <SparklesIcon className="w-4 h-4 text-indigo-500" />
            <span>AI Summarize Chat</span>
          </button>

          <button
            onClick={handleToggleFavorite}
            className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-surface2 dark:hover:bg-gray-700/60 text-text"
          >
            {displayFavorite ? (
              <StarIconSolid className="w-4 h-4 text-amber-500" />
            ) : (
              <StarIcon className="w-4 h-4 text-muted" />
            )}
            <span>{displayFavorite ? 'Remove from Favorites' : 'Add to Favorites'}</span>
          </button>

          <button
            onClick={() => { setShowDisappearingModal(true); setIsOpen(false); }}
            className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-surface2 dark:hover:bg-gray-700/60 text-text"
          >
            <ClockIcon className="w-4 h-4 text-muted" />
            <div className="flex-1 flex items-center justify-between">
              <span>Disappearing Messages</span>
              {conversation?.disappearingMessagesDuration > 0 && (
                <span className="text-[10px] bg-indigo-500/10 text-indigo-500 px-1.5 py-0.5 rounded font-medium">On</span>
              )}
            </div>
          </button>

          <button
            onClick={() => { setShowExportModal(true); setIsOpen(false); }}
            className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-surface2 dark:hover:bg-gray-700/60 text-text"
          >
            <ArrowDownTrayIcon className="w-4 h-4 text-muted" />
            <span>Export Chat</span>
          </button>

          <button
            onClick={() => { setShowWebhookModal(true); setIsOpen(false); }}
            className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-surface2 dark:hover:bg-gray-700/60 text-text"
          >
            <CommandLineIcon className="w-4 h-4 text-muted" />
            <span>GitHub / Jira Webhooks</span>
          </button>

          <button
            onClick={() => { setShowEmailBridgeModal(true); setIsOpen(false); }}
            className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-surface2 dark:hover:bg-gray-700/60 text-text"
          >
            <EnvelopeIcon className="w-4 h-4 text-purple-400" />
            <span>Channel Email Bridge</span>
          </button>

          <hr className="my-1 border-border" />

          <button
            onClick={() => { setShowClearConfirm(true); setIsOpen(false); }}
            className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-red-500/10 text-red-600 dark:text-red-400"
          >
            <TrashIcon className="w-4 h-4" />
            <span>Clear History</span>
          </button>
        </div>
      )}

      {/* Export Chat Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface dark:bg-gray-900 border border-border w-full max-w-sm rounded-2xl p-6 shadow-2xl relative">
            <button
              onClick={() => setShowExportModal(false)}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-surface2 text-muted"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 mb-2 text-indigo-500">
              <ArrowDownTrayIcon className="w-5 h-5" />
              <h3 className="font-semibold text-text">Export Chat History</h3>
            </div>
            <p className="text-xs text-muted mb-4">
              Choose the file format to download your conversation history.
            </p>

            <div className="space-y-3">
              <button
                disabled={isExporting}
                onClick={() => handleExportChat('json')}
                className="w-full p-3 rounded-xl border border-border hover:border-indigo-500 hover:bg-indigo-500/10 flex items-center justify-between text-sm text-text transition-all"
              >
                <div className="text-left">
                  <div className="font-medium text-text">JSON Format</div>
                  <div className="text-[11px] text-muted">Structured data with message metadata</div>
                </div>
                <span className="text-xs font-mono bg-surface2 px-2 py-1 rounded text-muted">.json</span>
              </button>

              <button
                disabled={isExporting}
                onClick={() => handleExportChat('txt')}
                className="w-full p-3 rounded-xl border border-border hover:border-indigo-500 hover:bg-indigo-500/10 flex items-center justify-between text-sm text-text transition-all"
              >
                <div className="text-left">
                  <div className="font-medium text-text">Text Format</div>
                  <div className="text-[11px] text-muted">Plain text transcript with timestamps</div>
                </div>
                <span className="text-xs font-mono bg-surface2 px-2 py-1 rounded text-muted">.txt</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contact Info Modal */}
      {showContactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface dark:bg-gray-900 border border-border w-full max-w-sm rounded-2xl p-6 shadow-2xl relative">
            <button
              onClick={() => setShowContactModal(false)}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-surface2 text-muted"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white text-2xl font-bold flex items-center justify-center mb-3 shadow-md">
                {recipientUser?.avatar ? (
                  <img src={recipientUser.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  (recipientUser?.displayName?.[0] || 'C').toUpperCase()
                )}
              </div>
              <h3 className="text-lg font-semibold text-text">{recipientUser?.displayName || 'User'}</h3>
              <p className="text-sm text-muted mb-4">{recipientUser?.email || 'No email provided'}</p>

              <div className="w-full bg-surface2 dark:bg-gray-800/60 rounded-xl p-3 text-left text-xs space-y-2 mb-4">
                <div className="flex justify-between">
                  <span className="text-muted">Status:</span>
                  <span className="font-medium text-emerald-500">{recipientUser?.status || 'Active now'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Encryption:</span>
                  <span className="font-medium text-indigo-500 flex items-center gap-1">
                    <ShieldCheckIcon className="w-3.5 h-3.5" /> End-to-End Encrypted
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Disappearing Messages Modal */}
      {showDisappearingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface dark:bg-gray-900 border border-border w-full max-w-sm rounded-2xl p-6 shadow-2xl relative">
            <button
              onClick={() => setShowDisappearingModal(false)}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-surface2 text-muted"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 mb-2 text-indigo-500">
              <ClockIcon className="w-5 h-5" />
              <h3 className="font-semibold text-text">Disappearing Messages</h3>
            </div>
            <p className="text-xs text-muted mb-4">
              For more privacy, new messages will disappear from this chat for everyone after the specified duration.
            </p>

            <div className="space-y-2">
              {[
                { label: 'Off', duration: 0 },
                { label: '24 Hours', duration: 86400 },
                { label: '7 Days', duration: 604800 },
                { label: '90 Days', duration: 7776000 }
              ].map((opt) => (
                <button
                  key={opt.duration}
                  onClick={() => handleDisappearingChange(opt.duration)}
                  className={`w-full p-3 rounded-xl border flex items-center justify-between text-sm transition-all ${
                    (conversation?.disappearingMessagesDuration || 0) === opt.duration
                      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-medium'
                      : 'border-border hover:bg-surface2 text-text'
                  }`}
                >
                  <span>{opt.label}</span>
                  {(conversation?.disappearingMessagesDuration || 0) === opt.duration && (
                    <CheckIcon className="w-4 h-4 text-indigo-500" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface dark:bg-gray-900 border border-border w-full max-w-sm rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-text mb-2">Clear Chat History?</h3>
            <p className="text-xs text-muted mb-6">
              This action will permanently delete all messages in this conversation. This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 text-xs font-medium text-muted hover:text-text rounded-lg hover:bg-surface2 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleClearHistory}
                className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-500 rounded-lg shadow transition-colors"
              >
                Clear Messages
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Chat Summary Modal */}
      {showSummaryModal && (
        <ChatSummaryModal
          conversationId={conversation._id}
          onClose={() => setShowSummaryModal(false)}
        />
      )}

      {/* GitHub / Jira Webhook Modal */}
      {showWebhookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface dark:bg-gray-900 border border-border w-full max-w-md rounded-2xl p-6 shadow-2xl relative">
            <button
              onClick={() => setShowWebhookModal(false)}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-surface2 text-muted"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 mb-2 text-indigo-500">
              <CommandLineIcon className="w-5 h-5" />
              <h3 className="font-semibold text-text">Channel Webhook URLs</h3>
            </div>
            <p className="text-xs text-muted mb-4">
              Paste these webhook URLs into your GitHub repo or Jira project settings to mirror commits, PRs, and tickets directly into this conversation in real time.
            </p>

            <div className="space-y-4">
              {/* GitHub */}
              <div>
                <label className="block text-xs font-semibold text-text mb-1 flex items-center gap-1.5">
                  🐙 GitHub Webhook URL
                </label>
                <div className="flex items-center gap-2 bg-background border border-border rounded-xl p-2 font-mono text-xs text-muted overflow-x-auto">
                  <span className="truncate flex-1">
                    {window.location.origin.replace('5173', '5000')}/api/webhooks/github/{conversation._id}
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin.replace('5173', '5000')}/api/webhooks/github/${conversation._id}`);
                      setCopied('github');
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-indigo-500 text-white text-xs font-sans font-medium shrink-0 hover:bg-indigo-600 transition-colors"
                  >
                    {copied === 'github' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>

              {/* Jira */}
              <div>
                <label className="block text-xs font-semibold text-text mb-1 flex items-center gap-1.5">
                  🔷 Jira Webhook URL
                </label>
                <div className="flex items-center gap-2 bg-background border border-border rounded-xl p-2 font-mono text-xs text-muted overflow-x-auto">
                  <span className="truncate flex-1">
                    {window.location.origin.replace('5173', '5000')}/api/webhooks/jira/{conversation._id}
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin.replace('5173', '5000')}/api/webhooks/jira/${conversation._id}`);
                      setCopied('jira');
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-indigo-500 text-white text-xs font-sans font-medium shrink-0 hover:bg-indigo-600 transition-colors"
                  >
                    {copied === 'jira' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Channel Email Bridge Modal */}
      {showEmailBridgeModal && (
        <ChannelEmailBridgeModal
          conversation={conversation}
          workspaceId={conversation?.workspaceId}
          onClose={() => setShowEmailBridgeModal(false)}
        />
      )}
    </div>
  );
}
