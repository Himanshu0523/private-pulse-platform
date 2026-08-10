/**
 * Thread helper functions and payload formatters.
 */

function formatThreadSnippet(text, maxLength = 80) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength)}...`;
}

function calculateUnreadReplies(lastReadAt, replies = []) {
  if (!lastReadAt) return replies.length;
  const readDate = new Date(lastReadAt).getTime();
  return replies.filter((reply) => new Date(reply.createdAt).getTime() > readDate).length;
}

module.exports = {
  formatThreadSnippet,
  calculateUnreadReplies,
};
