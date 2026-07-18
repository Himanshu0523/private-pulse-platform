import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createDirectConversation } from '@/features/chat/api/conversations';
import apiClient from '@/services/axios';

export function useCreateConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ type, ...params }) => {
      if (type === 'group') {
        // Group creation goes through the groups API
        const { data } = await apiClient.post('/groups', {
          groupName: params.groupName,
          participantIds: params.participantIds,
        });
        return data;
      }
      // Direct conversation
      return createDirectConversation(params.userId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}