import { useState, useEffect, useRef, useCallback } from 'react';
import { useSocket } from '@/hooks/useSocket';

/**
 * Hook for live meeting transcription, action items, and audio chunk stream capture.
 * 
 * @param {string} roomId - Current meeting/call room ID
 * @param {MediaStream|null} mediaStream - Local microphone or combined media stream (optional)
 * @returns {object} { transcripts, actionItems, isRecording, error, startAudioCapture, stopAudioCapture, sendAudioChunk }
 */
export const useTranscript = (roomId, mediaStream = null) => {
  const socket = useSocket();
  const [transcripts, setTranscripts] = useState([]);
  const [actionItems, setActionItems] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState(null);

  const mediaRecorderRef = useRef(null);

  // 1. Socket listeners for live transcripts, action items, and errors
  useEffect(() => {
    if (!socket || !roomId) return;

    const handleNewTranscript = (data) => {
      setTranscripts((prev) => [...prev, data]);
    };

    const handleNewActionItems = (items) => {
      setActionItems((prev) => {
        // Prevent duplicate action items by ID
        const existingIds = new Set(prev.map((i) => i._id || i.id));
        const uniqueNew = items.filter((i) => !existingIds.has(i._id || i.id));
        return [...prev, ...uniqueNew];
      });
    };

    const handleTranscriptError = (errData) => {
      console.warn('Transcript Error:', errData);
      setError(errData.message || 'Speech recognition error.');
      // Auto-clear error notification after 4s
      setTimeout(() => setError(null), 4000);
    };

    socket.on('meeting:transcript', handleNewTranscript);
    socket.on('meeting:actionItems', handleNewActionItems);
    socket.on('meeting:transcript-error', handleTranscriptError);

    return () => {
      socket.off('meeting:transcript', handleNewTranscript);
      socket.off('meeting:actionItems', handleNewActionItems);
      socket.off('meeting:transcript-error', handleTranscriptError);
    };
  }, [socket, roomId]);

  // 2. Helper to emit binary audio chunk to socket
  const sendAudioChunk = useCallback(
    (audioBlob, mimeType = 'audio/webm') => {
      if (!socket || !roomId || !audioBlob || audioBlob.size === 0) return;

      audioBlob.arrayBuffer().then((buffer) => {
        socket.emit('meeting:audio-chunk', {
          roomId,
          audioData: buffer,
          mimeType,
        });
      }).catch((err) => {
        console.error('Failed to convert audio blob to ArrayBuffer:', err);
      });
    },
    [socket, roomId]
  );

  // 3. Audio Capture in Browser: Slice audio into 5-second chunks using MediaRecorder
  const startAudioCapture = useCallback(
    (streamOverride = null) => {
      const activeStream = streamOverride || mediaStream;
      if (!activeStream) {
        console.warn('No media stream available for transcription capture.');
        return;
      }

      try {
        // Create audio-only stream from active stream
        const audioTracks = activeStream.getAudioTracks();
        if (audioTracks.length === 0) {
          console.warn('No audio track found in media stream.');
          return;
        }

        const audioStream = new MediaStream(audioTracks);
        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : 'audio/webm';

        const recorder = new MediaRecorder(audioStream, { mimeType });

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            sendAudioChunk(e.data, mimeType);
          }
        };

        recorder.start(5000); // Send chunk every 5 seconds
        mediaRecorderRef.current = recorder;
        setIsRecording(true);
      } catch (err) {
        console.error('Error starting MediaRecorder for transcription:', err);
      }
    },
    [mediaStream, sendAudioChunk]
  );

  const stopAudioCapture = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
    setIsRecording(false);
  }, []);

  // Clean up MediaRecorder on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  return {
    transcripts,
    actionItems,
    isRecording,
    error,
    startAudioCapture,
    stopAudioCapture,
    sendAudioChunk,
  };
};