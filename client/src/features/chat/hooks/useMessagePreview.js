import { useEffect, useState } from 'react';
import { useSocket } from '@/hooks/useSocket';
import apiClient from '@/services/axios';

const URL_REGEX = /(https?:\/\/[^\s]+)/gi;

const extractFirstUrl = (text) => {
  if (!text) return null;
  const matches = text.match(URL_REGEX);
  return matches && matches.length > 0 ? matches[0] : null;
};

const useMessagePreview = (message, decryptedText = null) => {
  const socket = useSocket();
  const effectiveText = decryptedText || message?.text || '';

  const [preview, setPreview] = useState(() => {
    if (message?.preview) return message.preview;
    const url = extractFirstUrl(effectiveText);
    if (url) return { status: 'PENDING', url };
    return null;
  });

  useEffect(() => {
    if (message?.preview) {
      setPreview(message.preview);
    } else {
      const url = extractFirstUrl(effectiveText);
      if (url) {
        setPreview((prev) => (prev?.status === 'READY' ? prev : { status: 'PENDING', url }));

        // Fetch URL metadata from API for client-decrypted or plaintext URLs
        apiClient
          .post('/messages/parse-url-metadata', { url })
          .then((res) => {
            if (res.data?.preview) {
              setPreview(res.data.preview);
            }
          })
          .catch(() => {
            setPreview({ status: 'FAILED', url });
          });
      } else {
        setPreview(null);
      }
    }
  }, [message?._id, message?.preview, effectiveText]);

  useEffect(() => {
    if (!socket || !message?._id) return;

    const handlePreviewUpdate = (data) => {
      if (data.messageId === message._id) {
        setPreview(data.preview);
      }
    };

    socket.on('message:preview', handlePreviewUpdate);
    return () => {
      socket.off('message:preview', handlePreviewUpdate);
    };
  }, [socket, message?._id]);

  return { preview };
};

export default useMessagePreview;
