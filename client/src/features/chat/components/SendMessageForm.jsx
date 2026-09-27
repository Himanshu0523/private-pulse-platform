import { useState, useRef, useEffect } from 'react';
import { useSendMessage } from '@/features/chat/hooks/useSendMessage';
import { useTyping } from '@/features/chat/hooks/useTyping';
import { useEncryptionContext } from '@/context/EncryptionContext';
import { useAuthStore } from '@/store/authStore';
import { uploadFile } from '@/features/files/api/files';
import apiClient from '@/services/axios';
import toast from 'react-hot-toast';
import SmartCompose from './SmartCompose';
import VoiceRecorder from './VoiceRecorder';
import CreatePollModal from './CreatePollModal';
import { BarChart3, SendHorizontal, Paperclip, X, FileText, Loader2, AlertCircle } from 'lucide-react';

export default function SendMessageForm({ conversationId, conversation, send }) {
  const [content, setContent] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);
  const [recipientKeyMissing, setRecipientKeyMissing] = useState(false);
  const fileInputRef = useRef(null);

  const sendMessage = useSendMessage(conversationId);
  const { emitTyping: handleTyping } = useTyping(conversationId);
  const { encryptFor, ready: encryptionReady } = useEncryptionContext();
  const user = useAuthStore((s) => s.user);
  const currentUserId = user?._id || user?.id;

  // Find the other participant in a direct chat
  const recipientParticipant = conversation?.participants?.find(
    (p) => {
      const pId = p.user?._id || p.user?.id || p.user || p._id || p;
      return String(pId) !== String(currentUserId);
    }
  );
  const recipientUser = recipientParticipant?.user || recipientParticipant;
  const recipientId = recipientUser?._id || recipientUser?.id || (typeof recipientUser === 'string' ? recipientUser : null);

  useEffect(() => {
    if (!conversation?.isEncrypted || !recipientId) {
      setRecipientKeyMissing(false);
      return;
    }

    let isMounted = true;
    apiClient
      .get(`/keys/public/${recipientId}`)
      .then((res) => {
        if (!isMounted) return;
        if (!res.data?.publicKey) {
          setRecipientKeyMissing(true);
        } else {
          setRecipientKeyMissing(false);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        if (err.response?.status === 404) {
          setRecipientKeyMissing(true);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [conversation?.isEncrypted, recipientId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && !selectedFile) return;

    const isEncrypted = conversation?.isEncrypted;

    if (isEncrypted) {
      if (!encryptionReady) {
        toast.error('Encryption keys not ready. Please unlock your keys.');
        return;
      }

      if (!recipientId) {
        toast.error('Cannot encrypt: recipient not found.');
        return;
      }

      try {
        const encryptedPayload = await encryptFor(recipientId, content);
        const msgPayload = {
          isEncrypted: true,
          ...encryptedPayload,
        };
        if (send) {
          send(msgPayload);
        } else {
          sendMessage(msgPayload);
        }
      } catch (err) {
        console.error('Encryption failed:', err);
        toast.error(err.message || 'Failed to encrypt message');
        return;
      }
    } else {
      if (selectedFile) {
        setIsUploading(true);
        try {
          const res = await uploadFile({ file: selectedFile, conversationId });
          const fileData = res.data?.file || res.data;
          const fileUrl = res.data?.url || fileData?.r2Key;

          const msgPayload = {
            text: content.trim(),
            type: selectedFile.type?.startsWith('image/') ? 'image' : selectedFile.type?.startsWith('video/') ? 'video' : 'file',
            fileUrl,
            fileMeta: {
              originalName: selectedFile.name,
              size: selectedFile.size,
              mimeType: selectedFile.type,
            },
          };
          if (send) {
            send(msgPayload);
          } else {
            sendMessage(msgPayload);
          }
        } catch (err) {
          console.error('File upload failed:', err);
          toast.error('Failed to upload file');
        } finally {
          setIsUploading(false);
          setSelectedFile(null);
        }
      } else {
        if (send) {
          send({ text: content.trim() });
        } else {
          sendMessage(content);
        }
      }
    }

    setContent('');
    setSelectedFile(null);
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="p-3 bg-surface/80 dark:bg-surface/90 backdrop-blur-md border-t border-border/80 flex flex-col gap-2 transition-all duration-200"
      >
        {/* Selected File Chip */}
        {selectedFile && (
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-primary/10 border border-primary/30 rounded-xl text-xs text-primary font-medium w-fit max-w-full">
            <div className="flex items-center gap-1.5 truncate">
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{selectedFile.name}</span>
              <span className="opacity-75 font-mono">({(selectedFile.size / 1024).toFixed(1)} KB)</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedFile(null)}
              className="p-0.5 hover:bg-primary/20 rounded-full transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Recipient Missing E2EE Key Alert */}
        {conversation?.isEncrypted && recipientKeyMissing && (
          <div className="flex items-center gap-2 px-3 py-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-700 dark:text-amber-400">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
            <span>
              <strong>{recipientUser?.displayName || 'Recipient'}</strong> has not initialized end-to-end encryption keys yet. They must log in on their device to activate secure messaging.
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          {/* File Attachment Button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Attach a file"
            disabled={conversation?.isEncrypted && recipientKeyMissing}
            className="p-2.5 rounded-xl text-muted hover:text-primary hover:bg-primary/10 transition-all duration-200 shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => {
              if (e.target.files?.[0]) setSelectedFile(e.target.files[0]);
            }}
            className="hidden"
          />

          <div className="relative flex-1 flex items-center">
            <input
              type="text"
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                handleTyping?.();
              }}
              placeholder={
                conversation?.isEncrypted
                  ? recipientKeyMissing
                    ? '🔒 Recipient encryption keys not initialized yet...'
                    : '🔒 End-to-end encrypted message...'
                  : 'Type a message...'
              }
              disabled={conversation?.isEncrypted && recipientKeyMissing}
              className="w-full bg-surface2/60 dark:bg-surface2/70 border border-border/80 rounded-2xl px-4 py-2.5 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-200 shadow-inner disabled:opacity-60 disabled:cursor-not-allowed"
            />

            {/* AI Smart Compose Button */}
            <div className="absolute right-2 flex items-center gap-1">
              <SmartCompose
                message={content}
                onInsert={(text) => setContent(text)}
              />
            </div>
          </div>

          {/* Action Buttons Toolbar */}
          <div className="flex items-center gap-1">
            {/* Voice Recorder Button */}
            {!conversation?.isEncrypted && (
              <VoiceRecorder conversationId={conversationId} />
            )}

            {/* Poll Button */}
            {!conversation?.isEncrypted && (
              <button
                type="button"
                onClick={() => setShowPollModal(true)}
                title="Create a Poll or Survey"
                className="p-2.5 rounded-xl text-muted hover:text-indigo-400 hover:bg-indigo-500/15 border border-transparent hover:border-indigo-500/30 transition-all duration-200 active:scale-95 group relative"
              >
                <BarChart3 className="w-4 h-4 transition-transform group-hover:scale-110" />
              </button>
            )}

            {/* Send Button */}
            <button
              type="submit"
              disabled={
                (!content.trim() && !selectedFile) ||
                isUploading ||
                (conversation?.isEncrypted && (!encryptionReady || recipientKeyMissing))
              }
              className="p-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 flex items-center justify-center shrink-0"
              title={conversation?.isEncrypted && recipientKeyMissing ? 'Recipient has not initialized encryption keys' : 'Send Message'}
            >
              {isUploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <SendHorizontal className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </form>

    {/* Create Poll Modal */}
    {showPollModal && (
      <CreatePollModal
        conversationId={conversationId}
        onClose={() => setShowPollModal(false)}
        onCreated={(pollData) => {
          sendMessage({
            type: 'poll',
            poll: pollData._id,
            pollId: pollData._id,
            text: `📊 Poll: ${pollData.question}`,
          });
          setShowPollModal(false);
        }}
      />
    )}
  </>
  );
}