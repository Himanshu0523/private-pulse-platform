import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import apiClient from '@/services/axios';

const WorkspaceContext = createContext({});

export function WorkspaceProvider({ children }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [currentWorkspace, setCurrentWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch user's workspaces on mount
  useEffect(() => {
    if (!user) {
      setWorkspaces([]);
      setCurrentWorkspace(null);
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const { data } = await apiClient.get('/workspaces');
        setWorkspaces(data.workspaces);
        // Attempt to restore last selected workspace from localStorage
        const lastSlug = localStorage.getItem('currentWorkspaceSlug');
        const ws = lastSlug ? data.workspaces.find(w => w.slug === lastSlug) : data.workspaces[0];
        setCurrentWorkspace(ws || data.workspaces[0] || null);
      } catch (err) {
        console.error('Failed to load workspaces', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  const switchWorkspace = useCallback((workspace) => {
    setCurrentWorkspace(workspace);
    localStorage.setItem('currentWorkspaceSlug', workspace?.slug || '');
    // Navigate to workspace dashboard
    window.location.href = `/w/${workspace?.slug}/dashboard`; // or use navigate()
  }, []);

  const createWorkspace = async (name, logo) => {
    const { data } = await apiClient.post('/workspaces', { name, logo });
    setWorkspaces(prev => [...prev, data.workspace]);
    return data.workspace;
  };

  return (
    <WorkspaceContext.Provider value={{
      workspaces,
      currentWorkspace,
      switchWorkspace,
      createWorkspace,
      loading
    }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export const useWorkspace = () => useContext(WorkspaceContext);