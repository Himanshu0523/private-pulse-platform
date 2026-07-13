import apiClient from '@/services/axios';

export const createInstantRoom = async () => {
  const { data } = await apiClient.post('/rooms/instant');
  return data; 
};
export const getOrCreatePersonalRoom = async () => {
  const { data } = await apiClient.get('/rooms/personal');
  return data; 
};

export const joinRoom = async (roomCode) => {
  const { data } = await apiClient.post('/rooms/join', { roomCode });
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