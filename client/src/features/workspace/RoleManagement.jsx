import React, { useState, useEffect } from 'react';
import api from '@/app/apiClient';
import { useWorkspace } from './WorkspaceContext';

const RoleManagement = () => {
  const { workspace } = useWorkspace();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (workspace) {
      fetchMembers();
    }
  }, [workspace]);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/workspaces/${workspace._id}/members`);
      setMembers(res.data.members || []);
    } catch (error) {
      console.error('Error fetching members:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (memberId, newRole) => {
    try {
      await api.patch(`/workspaces/${workspace._id}/members/${memberId}`, { role: newRole });
      setMembers(members.map(m => m._id === memberId ? { ...m, role: newRole } : m));
    } catch (error) {
      console.error('Error updating role:', error);
    }
  };

  if (loading) return <div className="p-4">Loading members...</div>;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold mb-4 border-b pb-2">Manage Members & Roles</h2>
      
      <div className="space-y-4">
        {members.map(member => (
          <div key={member._id} className="flex items-center justify-between p-3 border rounded dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                {member.user.username?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-medium">{member.user.username}</p>
                <p className="text-sm text-gray-500">{member.user.email}</p>
              </div>
            </div>
            
            <select 
              value={member.role}
              onChange={(e) => handleRoleChange(member._id, e.target.value)}
              className="p-2 border rounded bg-white dark:bg-gray-700 dark:border-gray-600"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        ))}
        {members.length === 0 && <p className="text-gray-500">No members found.</p>}
      </div>
    </div>
  );
};

export default RoleManagement;
