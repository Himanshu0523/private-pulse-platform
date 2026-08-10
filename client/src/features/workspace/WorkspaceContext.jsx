import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '@/app/apiClient';

const WorkspaceContext = createContext();

export const WorkspaceProvider = ({ children }) => {
  const [workspace, setWorkspace] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const fetchWorkspaces = async () => {
    try {
      setLoading(true);
      const res = await api.get('/workspaces');
      setWorkspaces(res.data.workspaces || []);
      if (res.data.workspaces?.length > 0) {
        setWorkspace(res.data.workspaces[0]);
      }
    } catch (error) {
      console.error('Error fetching workspaces:', error);
    } finally {
      setLoading(false);
    }
  };

  const switchWorkspace = (workspaceId) => {
    const ws = workspaces.find((w) => w._id === workspaceId);
    if (ws) {
      setWorkspace(ws);
    }
  };

  return (
    <WorkspaceContext.Provider value={{ workspace, workspaces, switchWorkspace, loading }}>
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (context === undefined) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};
