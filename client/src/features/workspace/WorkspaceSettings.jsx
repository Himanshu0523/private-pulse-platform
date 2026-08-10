import React from 'react';
import { useWorkspace } from './WorkspaceContext';

const WorkspaceSettings = () => {
  const { workspace } = useWorkspace();

  if (!workspace) return null;

  return (
    <div className="p-8 max-w-4xl mx-auto w-full">
      <h1 className="text-3xl font-bold mb-6">Workspace Settings</h1>
      
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2">General</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Workspace Name</label>
            <input 
              type="text" 
              defaultValue={workspace.name}
              className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Workspace Slug</label>
            <input 
              type="text" 
              defaultValue={workspace.slug}
              disabled
              className="w-full p-2 border rounded bg-gray-100 dark:bg-gray-900 dark:border-gray-600 text-gray-500"
            />
            <p className="text-xs text-gray-500 mt-1">The slug cannot be changed once created.</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2">Features</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">AI Assistant</p>
              <p className="text-sm text-gray-500">Enable AI capabilities for this workspace</p>
            </div>
            <input type="checkbox" defaultChecked={workspace.settings?.aiEnabled} className="toggle" />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">End-to-End Encryption</p>
              <p className="text-sm text-gray-500">Require E2EE for all direct messages</p>
            </div>
            <input type="checkbox" defaultChecked={workspace.settings?.e2eeEnabled} className="toggle" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceSettings;
