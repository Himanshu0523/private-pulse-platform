import { useState } from 'react';
import { useFriends } from '@/features/friends/hooks/useFriends';
import { createGroup } from '@/features/chat/api/groups';
import { createDirectConversation } from '@/features/chat/api/conversations';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { X, Users, Check, MessageSquare, AlertCircle } from 'lucide-react';
import Spinner from '@/components/ui/Spinner';

export default function CreateGroupModal({ isOpen, onClose }) {
  const { data: friends = [], isLoading: isLoadingFriends } = useFriends();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [groupName, setGroupName] = useState('');
  const [selectedFriendIds, setSelectedFriendIds] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const toggleSelectFriend = (id) => {
    setSelectedFriendIds(prev => 
      prev.includes(id) ? prev.filter(fId => fId !== id) : [...prev, id]
    );
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) {
      setError('Please enter a group name');
      return;
    }
    if (selectedFriendIds.length === 0) {
      setError('Please select at least one participant');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      const newGroup = await createGroup({
        groupName: groupName.trim(),
        participantIds: selectedFriendIds
      });
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      onClose();
      setGroupName('');
      setSelectedFriendIds([]);
      if (newGroup?._id) {
        navigate(`/chat/group/${newGroup._id}`);
      }
    } catch (err) {
      console.error('Failed to create group:', err);
      setError(err.response?.data?.message || 'Failed to create group. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-[#111b21] border border-[#1f2e38] text-[#e9edef] rounded-2xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#1f2e38] flex items-center justify-between bg-[#1f2c33]/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#00a884]/10 text-[#00a884]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[#e9edef]">New Group Chat</h3>
              <p className="text-xs text-[#8696a0]">Select friends to start a group conversation</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8696a0] hover:text-[#e9edef] hover:bg-[#202c33] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleCreateGroup} className="flex flex-col flex-1 min-h-0">
          <div className="p-6 space-y-5 flex-1 overflow-y-auto">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Group Name Input */}
            <div>
              <label className="block text-xs font-medium text-[#8696a0] uppercase tracking-wider mb-2">
                Group Name
              </label>
              <input
                type="text"
                placeholder="e.g. Project Alpha Team"
                value={groupName}
                onChange={(e) => {
                  setGroupName(e.target.value);
                  if (error) setError('');
                }}
                className="w-full bg-[#202c33] border border-[#2a3942] focus:border-[#00a884] rounded-xl px-4 py-2.5 text-sm text-[#e9edef] placeholder-[#8696a0] outline-none transition-colors"
                maxLength={50}
              />
            </div>

            {/* Friends Selector */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-medium text-[#8696a0] uppercase tracking-wider">
                  Add Members ({selectedFriendIds.length} selected)
                </label>
              </div>

              {isLoadingFriends ? (
                <div className="py-8 flex justify-center">
                  <Spinner center />
                </div>
              ) : friends.length === 0 ? (
                <div className="p-6 text-center border border-dashed border-[#2a3942] rounded-xl text-[#8696a0] space-y-2">
                  <MessageSquare className="h-6 w-6 mx-auto opacity-50" />
                  <p className="text-sm font-light">No friends available to add.</p>
                  <p className="text-xs text-[#8696a0]">Add friends first from the Friends Hub!</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {friends.map((friend) => {
                    const isSelected = selectedFriendIds.includes(friend._id);
                    return (
                      <div
                        key={friend._id}
                        onClick={() => toggleSelectFriend(friend._id)}
                        className={`flex items-center justify-between p-3 rounded-xl cursor-pointer border transition-all ${
                          isSelected
                            ? 'bg-[#00a884]/10 border-[#00a884]/40 text-[#e9edef]'
                            : 'bg-[#202c33]/50 border-[#2a3942] hover:bg-[#202c33] text-[#8696a0]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-9 w-9 rounded-full bg-[#2a3942] flex items-center justify-center text-sm font-semibold text-[#e9edef] overflow-hidden shrink-0">
                            {friend.avatar ? (
                              <img src={friend.avatar} alt={friend.displayName} className="w-full h-full object-cover" />
                            ) : (
                              friend.displayName?.[0]?.toUpperCase() || 'U'
                            )}
                          </div>
                          <div className="truncate">
                            <p className="text-sm font-medium text-[#e9edef] truncate">
                              {friend.displayName}
                            </p>
                            <p className="text-xs text-[#8696a0] truncate">{friend.email}</p>
                          </div>
                        </div>

                        <div className={`h-5 w-5 rounded-md flex items-center justify-center border transition-colors ${
                          isSelected ? 'bg-[#00a884] border-[#00a884] text-[#111b21]' : 'border-[#8696a0]/40'
                        }`}>
                          {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-[#1f2e38] bg-[#1f2c33]/30 flex justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-sm font-medium text-[#8696a0] hover:text-[#e9edef] hover:bg-[#202c33] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !groupName.trim() || selectedFriendIds.length === 0}
              className="px-5 py-2 rounded-xl text-sm font-medium bg-[#00a884] hover:bg-[#029676] text-[#111b21] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Spinner size="sm" />
                  <span>Creating...</span>
                </>
              ) : (
                <span>Create Group</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
