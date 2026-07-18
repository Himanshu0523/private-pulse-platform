import apiClient from '@/services/axios';

// Get all conversations for the current user
export const getConversations = async () => {
  const { data } = await apiClient.get('/conversations');
  return Array.isArray(data) ? data : (data.conversations || []);
};

// Create or find existing direct (1-to-1) conversation
export const createDirectConversation = async (userId) => {
  const { data } = await apiClient.post('/conversations/direct', { userId });
  return data;
};

// Get a single conversation by ID
export const getConversationById = async (conversationId) => {
  const { data } = await apiClient.get(`/conversations/${conversationId}`);
  return data;
};

// Delete a conversation
export const deleteConversation = async (conversationId) => {
  const { data } = await apiClient.delete(`/conversations/${conversationId}`);
  return data;
};