import apiClient from '@/services/axios';

export const createInstantRoom = async (payload = {}) => {
  const { data } = await apiClient.post('/rooms/instant', payload);
  return data; 
};
export const getOrCreatePersonalRoom = async () => {
  const { data } = await apiClient.get('/rooms/personal');
  return data; 
};

export const joinRoom = async (roomCode, passcode = '') => {
  const { data } = await apiClient.post('/rooms/join', { roomCode, passcode });
  return data; 
};
export const getRoom = async (roomCode) => {
  const { data } = await apiClient.get(`/rooms/${roomCode}`);
  return data; 
};
export const leaveRoom = async (roomCode) => {
  const { data } = await apiClient.post(`/rooms/${roomCode}/leave`);
  return data;
};

export const updateRoomSettings = async (roomCode, settings) => {
  const { data } = await apiClient.put(`/rooms/${roomCode}`, settings);
  return data; 
};