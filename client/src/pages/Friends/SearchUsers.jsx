import { useState } from 'react';
import { useSearchUsers } from '@/features/friends/hooks/useSearchUsers';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sendFriendRequest, blockUser } from '@/features/friends/api/friends';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/context/ToastContext';

export default function SearchUsersPage() {
  const [query, setQuery] = useState('');
  const { data, isLoading, error } = useSearchUsers(query);
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  
  const sendMutation = useMutation({
    mutationFn: sendFriendRequest,
    onSuccess: () => {
      showToast('Friend request sent');
      // Standardized v5 invalidation
      queryClient.invalidateQueries({ queryKey: ['friendRequests'] });
    },
    onError: (err) => showToast(err.response?.data?.message || 'Error', 'error'),
  });

  const blockMutation = useMutation({
    mutationFn: blockUser,
    onSuccess: () => {
      // Standardized v5 invalidation
      queryClient.invalidateQueries({ queryKey: ['blockedUsers'] });
      showToast('User blocked');
    },
    onError: (err) => showToast(err.response?.data?.message || 'Error', 'error'),
  });

  return (
    <div className="py-6">
      <h1 className="text-2xl font-bold mb-4">Search Users</h1>
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by name or email"
        className="mb-4 max-w-md"
      />

      {/* Improved Empty/Instructional States */}
      {query.length === 0 && (
        <p className="text-gray-500">Enter a name or email to search for users.</p>
      )}
      {isLoading && <p>Searching...</p>}
      {error && <p className="text-red-500">Error searching users.</p>}
      
      {data?.results?.length === 0 && query.length > 0 && (
        <p className="text-gray-500">No users found.</p>
      )}

      <div className="grid gap-4">
        {data?.results?.map((user) => (
          <Card key={user._id} className="flex justify-between items-center p-4">
            <div>
              <p className="font-medium">{user.displayName}</p>
              <p className="text-sm text-gray-500">{user.email}</p>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => sendMutation.mutate(user._id)}
                disabled={sendMutation.isPending}
              >
                {sendMutation.isPending ? 'Sending...' : 'Add Friend'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => blockMutation.mutate(user._id)}
                disabled={blockMutation.isPending}
              >
                {blockMutation.isPending ? 'Blocking...' : 'Block'}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}