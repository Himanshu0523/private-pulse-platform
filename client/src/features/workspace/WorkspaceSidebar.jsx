import React from 'react';
import { useWorkspace } from './WorkspaceContext';
import { NavLink } from 'react-router-dom';
import { Spinner } from '@/components/ui/Spinner';

const WorkspaceSidebar = () => {
  const { workspace, workspaces, switchWorkspace, loading } = useWorkspace();

  if (loading) {
    return (
      <div className="w-64 bg-gray-900 text-white p-4 flex flex-col justify-center items-center h-full">
        <Spinner center />
      </div>
    );
  }

  if (!workspace) {
    return <div className="w-64 bg-gray-900 text-white p-4 flex flex-col h-full">No workspaces found.</div>;
  }

  return (
    <div className="w-64 bg-gray-900 text-white p-4 flex flex-col h-full">
      <div className="mb-6">
        <select
          className="w-full bg-gray-800 text-white p-2 rounded outline-none border border-gray-700"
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

      <nav className="flex-1 space-y-2">
        <NavLink
          to={`/w/${workspace.slug}/chat`}
          className={({ isActive }) =>
            `block px-3 py-2 rounded transition-colors ${
              isActive ? 'bg-blue-600' : 'hover:bg-gray-800'
            }`
          }
        >
          Channels
        </NavLink>
        <NavLink
          to={`/w/${workspace.slug}/dms`}
          className={({ isActive }) =>
            `block px-3 py-2 rounded transition-colors ${
              isActive ? 'bg-blue-600' : 'hover:bg-gray-800'
            }`
          }
        >
          Direct Messages
        </NavLink>
        <NavLink
          to={`/w/${workspace.slug}/meetings`}
          className={({ isActive }) =>
            `block px-3 py-2 rounded transition-colors ${
              isActive ? 'bg-blue-600' : 'hover:bg-gray-800'
            }`
          }
        >
          Meetings
        </NavLink>
        <NavLink
          to={`/w/${workspace.slug}/files`}
          className={({ isActive }) =>
            `block px-3 py-2 rounded transition-colors ${
              isActive ? 'bg-blue-600' : 'hover:bg-gray-800'
            }`
          }
        >
          Files
        </NavLink>
        <NavLink
          to={`/w/${workspace.slug}/ai`}
          className={({ isActive }) =>
            `block px-3 py-2 rounded transition-colors ${
              isActive ? 'bg-blue-600' : 'hover:bg-gray-800'
            }`
          }
        >
          AI Assistant
        </NavLink>
      </nav>

      <div className="mt-auto">
        <NavLink
          to={`/w/${workspace.slug}/settings`}
          className={({ isActive }) =>
            `block px-3 py-2 rounded transition-colors ${
              isActive ? 'bg-blue-600' : 'hover:bg-gray-800'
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
