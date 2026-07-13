import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { renameGroup, uploadGroupAvatar } from '../api/groups'
import { X } from 'lucide-react'

export default function EditGroupModal({ conversation, onClose }) {
  const [name, setName] = useState(conversation.groupName || '')
  const renameMutation = useMutation({
    mutationFn: () => renameGroup({ conversationId: conversation._id, groupName: name }),
    onSuccess: () => onClose(),
  })

  const handleAvatar = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    await uploadGroupAvatar({ conversationId: conversation._id, file })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-lg w-80 p-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold">Edit Group</h3>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <label className="text-sm font-medium">Group Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border rounded px-3 py-2 mt-1 text-sm"
        />
        <button
          onClick={() => renameMutation.mutate()}
          disabled={renameMutation.isPending}
          className="mt-3 w-full bg-primary-600 text-white py-2 rounded"
        >
          Save
        </button>
        <label className="mt-4 block">
          <span className="text-sm font-medium">Group Avatar</span>
          <input type="file" accept="image/*" onChange={handleAvatar} className="mt-1 text-sm" />
        </label>
      </div>
    </div>
  )
}