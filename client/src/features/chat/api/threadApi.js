import apiClient from '@/services/axios';

/**
 * Create a reply in a thread.
 * @param {string} messageId - ID of the root message.
 * @param {object} data - { text, fileUrl, fileMeta, mentions, parentMessageId }
 */
export const createReply = async (messageId, data) => {
  const response = await apiClient.post(
    `/messages/${messageId}/thread`,
    data
  );
  return response.data.data; // reply object
};

/**
 * Fetch paginated thread replies.
 * @param {string} messageId - root message ID
 * @param {object} params - { limit, before }
 */
export const getThread = async (messageId, params = {}) => {
  const response = await apiClient.get(
    `/messages/${messageId}/thread`,
    { params }
  );
  return response.data.data; // { replies, hasMore, nextCursor }
};

/**
 * Mark all replies in a thread as read for the current user.
 * @param {string} messageId - root message ID
 */
export const markRead = async (messageId) => {
  const response = await apiClient.patch(
    `/messages/${messageId}/thread/read`
  );
  return response.data.modifiedCount;
};

/**
 * Get thread info (root message + reply count + lastReplyAt).
 * @param {string} messageId - root message ID
 */
export const getThreadInfo = async (messageId) => {
  const response = await apiClient.get(
    `/messages/${messageId}/thread/info`
  );
  return response.data.data;
};