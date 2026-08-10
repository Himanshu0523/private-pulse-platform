import { useCallback } from 'react';
import {
  scheduleMessage as apiSchedule,
  getScheduledMessages,
  cancelScheduledMessage as apiCancel,
  updateScheduledMessage as apiUpdate,
} from '../api/scheduledMessagesApi';
import { useScheduledStore } from '@/store/scheduledStore';
import { useScheduledSocket } from './useScheduledSocket';

export function useScheduledMessages() {
  const messages = useScheduledStore((s) => s.messages);
  const setMessages = useScheduledStore((s) => s.setMessages);
  const addStoreMessage = useScheduledStore((s) => s.addMessage);
  const removeStoreMessage = useScheduledStore((s) => s.removeMessage);
  const updateStoreMessage = useScheduledStore((s) => s.updateMessage);
  const getPendingCount = useScheduledStore((s) => s.getPendingCount);

  // Enable socket listeners globally
  useScheduledSocket();

  const refresh = useCallback(async () => {
    try {
      const res = await getScheduledMessages({ status: 'PENDING' });
      setMessages(res.data || []);
    } catch (err) {
      console.error('Failed to fetch scheduled messages', err);
    }
  }, [setMessages]);

  const schedule = useCallback(async (data) => {
    const newMsg = await apiSchedule(data);
    addStoreMessage(newMsg);
    return newMsg;
  }, [addStoreMessage]);

  const cancel = useCallback(async (id) => {
    await apiCancel(id);
    removeStoreMessage(id);
  }, [removeStoreMessage]);

  const update = useCallback(async (id, updates) => {
    const updated = await apiUpdate(id, updates);
    updateStoreMessage(id, updated);
    return updated;
  }, [updateStoreMessage]);

  return {
    messages,
    pendingCount: getPendingCount(),
    schedule,
    cancel,
    update,
    refresh,
  };
}