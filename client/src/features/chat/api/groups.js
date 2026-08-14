import apiClient from '@/services/axios';

export const createGroup = async ({ groupName, participantIds }) => {
  const { data } = await apiClient.post('/groups', { groupName, participantIds });
  return data;
};

export const getGroupDetails = async (conversationId) => {
  const { data } = await apiClient.get(`/groups/${conversationId}/members`);
  return data.members || data;
};

export const getGroupMembers = async (conversationId) => {
  const { data } = await apiClient.get(`/groups/${conversationId}/members`);
  return data.members || data;
};

export const updateGroup = async ({ conversationId, groupData }) => {
  const { data } = await apiClient.put(`/conversations/${conversationId}`, groupData);
  return data;
};

export const renameGroup = async ({ conversationId, groupName }) => {
  const { data } = await apiClient.put(`/groups/${conversationId}/rename`, { groupName });
  return data;
};

export const uploadGroupAvatar = async ({ conversationId, file }) => {
  const formData = new FormData();
  formData.append('avatar', file);
  const { data } = await apiClient.put(`/groups/${conversationId}/avatar`, formData);
  return data;
};

export const inviteMember = async ({ conversationId, userId }) => {
  const { data } = await apiClient.post(`/groups/${conversationId}/invite`, { userId });
  return data;
};

export const kickMember = async ({ conversationId, userId }) => {
  const { data } = await apiClient.delete(`/groups/${conversationId}/members/${userId}`);
  return data;
};

export const leaveGroup = async (conversationId) => {
  const { data } = await apiClient.post(`/groups/${conversationId}/leave`);
  return data;
};

export const changeMemberRole = async ({ conversationId, userId, action }) => {
  const { data } = await apiClient.put(`/groups/${conversationId}/role/${userId}`, { action });
  return data;
};