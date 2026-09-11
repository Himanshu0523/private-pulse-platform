import axios from '../../../services/axios';

/**
 * Get email bridge information for a channel/conversation.
 */
export async function getChannelEmailBridge(channelId) {
  try {
    const res = await axios.get(`/integrations/email-bridge/${channelId}`);
    return res.data;
  } catch (err) {
    if (err.response?.status === 404) {
      return null;
    }
    throw err;
  }
}

/**
 * Activate email bridge for a channel/conversation.
 */
export async function activateChannelEmailBridge(channelId, workspaceId) {
  const res = await axios.post('/integrations/email-bridge/activate', {
    channelId,
    workspaceId,
  });
  return res.data;
}

/**
 * Deactivate email bridge for a channel/conversation.
 */
export async function deactivateChannelEmailBridge(channelId) {
  const res = await axios.delete(`/integrations/email-bridge/${channelId}`);
  return res.data;
}

/**
 * Update sender policies (allowlist/blocklist, spam threshold) for a channel.
 */
export async function updateChannelEmailBridgePolicy(channelId, policy) {
  const res = await axios.patch(`/integrations/email-bridge/${channelId}/policy`, policy);
  return res.data;
}
