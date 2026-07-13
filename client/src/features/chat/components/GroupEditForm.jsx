import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { renameGroup, uploadGroupAvatar } from '../api/groups'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

export default function GroupEditForm({ conversation, onSuccess }) {
  const [name, setName] = useState(conversation.groupName || '')
  const renameMutation = useMutation({
    mutationFn: () => renameGroup({ conversationId: conversation._id, groupName: name }),
    onSuccess: () => onSuccess?.(),
  })

  const handleAvatar = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    await uploadGroupAvatar({ conversationId: conversation._id, file })
    onSuccess?.()
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Group Name</label>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <Button onClick={() => renameMutation.mutate()} disabled={renameMutation.isPending}>
        {renameMutation.isPending ? 'Saving...' : 'Save Name'}
      </Button>
      <div>
        <label className="block text-sm font-medium mb-1">Group Avatar</label>
        <input type="file" accept="image/*" onChange={handleAvatar} />
      </div>
    </div>
  )
}