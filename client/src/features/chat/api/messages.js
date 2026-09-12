import apiClient from '@/services/axios';

// Get messages for a conversation (with cursor or offset pagination)
export const getMessages = async (conversationId, pageOrOptions = 1, limit = 20) => {
  const params = typeof pageOrOptions === 'object'
    ? pageOrOptions
    : { page: pageOrOptions, limit };

  const { data } = await apiClient.get(`/messages/${conversationId}`, {
    params,
  });
  return data;
};

// Send a message via HTTP (fallback when socket is disconnected)
export const sendMessage = async (payload) => {
  // If payload is FormData (contains files), axios handles the multipart header
  const isFormData = payload instanceof FormData;
  
  const { data } = await apiClient.post('/messages', payload, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  });
  
  return data;
};

// Alias for useSendMessage hook which imports this name
export const sendMessageHTTP = async ({ conversationId, content, text, replyTo }) => {
  const { data } = await apiClient.post('/messages', {
    conversationId,
    text: text || content,
    replyTo: replyTo || null,
  });
  return data;
};

// Mark messages as read
export const markAsRead = async (conversationId) => {
  const { data } = await apiClient.put('/messages/read', { conversationId });
  return data;
};

// Delete a message
export const deleteMessage = async ({ messageId, mode = 'self' }) => {
  const { data } = await apiClient.delete(`/messages/${messageId}`, {
    params: { mode }
  });
  return data;
};

// Edit a text message
export const editMessage = async ({ messageId, text }) => {
  const { data } = await apiClient.put(`/messages/${messageId}/edit`, { text });
  return data;
};

// Toggle pin/unpin a message
export const togglePinMessage = async (messageId) => {
  const { data } = await apiClient.put(`/messages/${messageId}/pin`);
  return data;
};

// Forward a message
export const forwardMessage = async ({ messageId, targetConversationId }) => {
  const { data } = await apiClient.post(`/messages/${messageId}/forward`, { targetConversationId });
  return data;
};