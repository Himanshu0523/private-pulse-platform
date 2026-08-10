import apiClient from '@/services/axios';

export const scheduleMessage = async (data) => {
  const { data: res } = await apiClient.post('/messages/schedule', data);
  return res.data;
};

export const getScheduledMessages = async (params) => {
  const { data } = await apiClient.get('/messages/scheduled', { params });
  return data; // { data: [...], pagination: {...} }
};

export const updateScheduledMessage = async (id, updates) => {
  const { data } = await apiClient.patch(`/messages/scheduled/${id}`, updates);
  return data.data;
};

export const cancelScheduledMessage = async (id) => {
  const { data } = await apiClient.delete(`/messages/scheduled/${id}`);
  return data.data;
};