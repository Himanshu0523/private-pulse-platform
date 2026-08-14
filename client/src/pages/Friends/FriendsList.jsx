import { useFriends } from "@/features/friends/hooks/useFriends";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { removeFriend } from "@/features/friends/api/friends";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/context/ToastContext";

import { Spinner } from "@/components/ui/Spinner";

export default function FriendsListPage() {
  const { data: friends, isLoading } = useFriends();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const removeMutation = useMutation({
    mutationFn: removeFriend,
    onSuccess: () => {
      // ✅ Correct v5 syntax
      queryClient.invalidateQueries({
        queryKey: ["friends"],
      });
      showToast("Friend removed successfully");
    },
    onError: (error) =>
      showToast(error.response?.data?.message || "Remove failed", "error"),
  });

  if (isLoading) return <Spinner center />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Friends</h1>
      
      {/* ✅ Recommended: Add empty state check */}
      {!friends || friends.length === 0 ? (
        <p className="text-gray-500">No friends yet.</p>
      ) : (
        <div className="grid gap-4">
          {friends.map((friend) => (
            <Card key={friend._id} className="flex justify-between items-center p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-200 flex items-center justify-center">
                  {friend.displayName?.charAt(0)}
                </div>
                <div>
                  <p className="font-medium">{friend.displayName}</p>
                  <p className="text-sm text-gray-500">{friend.email}</p>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => removeMutation.mutate(friend._id)}
                // ✅ Fixed syntax: added missing closing parenthesis
                disabled={removeMutation.isPending}
              >
                {removeMutation.isPending ? "Removing..." : "Remove"}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}