import { useState, useEffect, useCallback } from 'react';
import axios from '../../../services/axios';

export function useIntegrations(workspaceId) {
  const [catalog, setCatalog] = useState([]);
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchCatalog = useCallback(async () => {
    try {
      const res = await axios.get('/api/integrations/catalog');
      if (res.data?.success) {
        setCatalog(res.data.integrations || []);
      }
    } catch (err) {
      console.error('Failed to fetch integration catalog', err);
      setError('Failed to load integration catalog');
    }
  }, []);

  const fetchConnections = useCallback(async () => {
    if (!workspaceId) return;
    try {
      const res = await axios.get(`/api/workspaces/${workspaceId}/integrations`);
      if (res.data?.success) {
        setConnections(res.data.integrations || []);
      }
    } catch (err) {
      console.error('Failed to fetch workspace integrations', err);
    }
  }, [workspaceId]);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setLoading(true);
      await Promise.all([fetchCatalog(), fetchConnections()]);
      if (isMounted) setLoading(false);
    }
    loadData();
    return () => { isMounted = false; };
  }, [fetchCatalog, fetchConnections]);

  const connectIntegration = async (integrationKey, configuration = {}) => {
    if (!workspaceId) return;
    try {
      const res = await axios.post(`/api/workspaces/${workspaceId}/integrations`, {
        integrationKey,
        configuration,
      });
      if (res.data?.success) {
        await fetchConnections();
        return res.data.integration;
      }
    } catch (err) {
      console.error('Failed to connect integration', err);
      throw err;
    }
  };

  const disconnectIntegration = async (integrationId) => {
    if (!workspaceId) return;
    try {
      const res = await axios.delete(`/api/workspaces/${workspaceId}/integrations/${integrationId}`);
      if (res.data?.success) {
        await fetchConnections();
      }
    } catch (err) {
      console.error('Failed to disconnect integration', err);
      throw err;
    }
  };

  return {
    catalog,
    connections,
    loading,
    error,
    refresh: fetchConnections,
    connectIntegration,
    disconnectIntegration,
  };
}
