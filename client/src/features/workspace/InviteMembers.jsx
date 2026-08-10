import React, { useState } from 'react';
import api from '@/app/apiClient';
import { useWorkspace } from './WorkspaceContext';

const InviteMembers = () => {
  const { workspace } = useWorkspace();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!email) return;
    
    try {
      setStatus('sending');
      await api.post(`/workspaces/${workspace._id}/invites`, { email });
      setStatus('success');
      setEmail('');
    } catch (error) {
      console.error('Invite error', error);
      setStatus('error');
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold mb-4 border-b pb-2">Invite Members</h2>
      <form onSubmit={handleInvite} className="flex gap-2">
        <input 
          type="email" 
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="user@example.com"
          className="flex-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
          required
        />
        <button 
          type="submit" 
          disabled={status === 'sending'}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition-colors disabled:opacity-50"
        >
          {status === 'sending' ? 'Sending...' : 'Invite'}
        </button>
      </form>
      {status === 'success' && <p className="text-green-500 mt-2 text-sm">Invitation sent successfully!</p>}
      {status === 'error' && <p className="text-red-500 mt-2 text-sm">Failed to send invitation. Please try again.</p>}
    </div>
  );
};

export default InviteMembers;
