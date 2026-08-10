import api from './axios';

export const knowledgeService = {
  getArticles: async (params = {}) => {
    const response = await api.get('/knowledge', { params });
    return response.data;
  },

  indexConversation: async (data) => {
    const response = await api.post('/knowledge/index', data);
    return response.data;
  },

  getExperts: async (params = {}) => {
    const response = await api.get('/knowledge/experts', { params });
    return response.data;
  },

  getDeprecationAlerts: async (params = {}) => {
    const response = await api.get('/knowledge/deprecation-alerts', { params });
    return response.data;
  },

  verifyArticle: async (id) => {
    const response = await api.put(`/knowledge/articles/${id}/verify`);
    return response.data;
  },

  deprecateArticle: async (id, reason) => {
    const response = await api.put(`/knowledge/articles/${id}/deprecate`, { reason });
    return response.data;
  },

  deleteArticle: async (id) => {
    const response = await api.delete(`/knowledge/articles/${id}`);
    return response.data;
  },

  getQuota: async (params = {}) => {
    const response = await api.get('/knowledge/quota', { params });
    return response.data;
  },

  updateTier: async (data) => {
    const response = await api.post('/knowledge/tier', data);
    return response.data;
  },

  autoRefresh: async (data = {}) => {
    const response = await api.post('/knowledge/auto-refresh', data);
    return response.data;
  },
};

export default knowledgeService;
