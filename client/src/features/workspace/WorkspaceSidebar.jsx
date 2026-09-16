import React from 'react';
import { useWorkspace } from './WorkspaceContext';
import { NavLink } from 'react-router-dom';
import { Spinner } from '@/components/ui/Spinner';

const WorkspaceSidebar = () => {
  const { workspace, workspaces, switchWorkspace, loading } = useWorkspace();

  if (loading) {
    return (
      <div className="w-64 bg-surface/80 dark:bg-surface2/80 backdrop-blur-xl border-r border-border text-text p-4 flex flex-col justify-center items-center h-full transition-colors duration-200">
        <Spinner center />
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="w-64 bg-surface/80 dark:bg-surface2/80 backdrop-blur-xl border-r border-border text-muted p-4 flex flex-col h-full transition-colors duration-200">
        No workspaces found.
      </div>
    );
  }

  return (
    <div className="w-64 bg-surface/80 dark:bg-surface2/80 backdrop-blur-xl border-r border-border text-text p-4 flex flex-col h-full transition-colors duration-200">
      <div className="mb-6">
        <select
          className="w-full bg-surface2 dark:bg-surface text-text p-2 rounded-xl outline-none border border-border shadow-xs transition-colors"
          value={workspace._id}
          onChange={(e) => switchWorkspace(e.target.value)}
        >
          {workspaces.map((ws) => (
            <option key={ws._id} value={ws._id}>
              {ws.name}
            </option>
          ))}
        </select>
      </div>

      <nav className="flex-1 space-y-1.5">
        <NavLink
          to={`/w/${workspace.slug}/chat`}
          className={({ isActive }) =>
            `block px-3.5 py-2.5 rounded-xl transition-all font-medium text-sm ${
              isActive
                ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                : 'text-muted hover:text-text hover:bg-surface2/70 dark:hover:bg-surface/70'
            }`
          }
        >
          Channels
        </NavLink>
        <NavLink
          to={`/w/${workspace.slug}/dms`}
          className={({ isActive }) =>
            `block px-3.5 py-2.5 rounded-xl transition-all font-medium text-sm ${
              isActive
                ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                : 'text-muted hover:text-text hover:bg-surface2/70 dark:hover:bg-surface/70'
            }`
          }
        >
          Direct Messages
        </NavLink>
        <NavLink
          to={`/w/${workspace.slug}/meetings`}
          className={({ isActive }) =>
            `block px-3.5 py-2.5 rounded-xl transition-all font-medium text-sm ${
              isActive
                ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                : 'text-muted hover:text-text hover:bg-surface2/70 dark:hover:bg-surface/70'
            }`
          }
        >
          Meetings
        </NavLink>
        <NavLink
          to={`/w/${workspace.slug}/files`}
          className={({ isActive }) =>
            `block px-3.5 py-2.5 rounded-xl transition-all font-medium text-sm ${
              isActive
                ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                : 'text-muted hover:text-text hover:bg-surface2/70 dark:hover:bg-surface/70'
            }`
          }
        >
          Files
        </NavLink>
        <NavLink
          to={`/w/${workspace.slug}/ai`}
          className={({ isActive }) =>
            `block px-3.5 py-2.5 rounded-xl transition-all font-medium text-sm ${
              isActive
                ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                : 'text-muted hover:text-text hover:bg-surface2/70 dark:hover:bg-surface/70'
            }`
          }
        >
          AI Assistant
        </NavLink>
      </nav>

      <div className="mt-auto pt-4 border-t border-border">
        <NavLink
          to={`/w/${workspace.slug}/settings`}
          className={({ isActive }) =>
            `block px-3.5 py-2.5 rounded-xl transition-all font-medium text-sm ${
              isActive
                ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                : 'text-muted hover:text-text hover:bg-surface2/70 dark:hover:bg-surface/70'
            }`
          }
        >
          Settings
        </NavLink>
      </div>
    </div>
  );
};

export default WorkspaceSidebar;
