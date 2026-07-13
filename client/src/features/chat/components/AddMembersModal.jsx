import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { inviteMember } from '../api/groups'
import { searchUsers } from '@/features/friends/api/search' // reuse search API
import { X } from 'lucide-react'

export default function AddMembersModal({ conversationId, onClose }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const inviteMutation = useMutation({
    mutationFn: (userId) => inviteMember({ conversationId, userId }),
    onSuccess: () => onClose(),
  })

  const handleSearch = async (e) => {
    setQuery(e.target.value)
    if (e.target.value.length > 1) {
      const data = await searchUsers(e.target.value)
      setResults(data.results)
    } else {
      setResults([])
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-lg w-80 p-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold">Add Members</h3>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <input
          type="text"
          placeholder="Search users..."
          value={query}
          onChange={handleSearch}
          className="w-full border rounded px-3 py-2 text-sm"
        />
        <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
          {results.map((user) => (
            <div key={user._id} className="flex justify-between items-center p-2 hover:bg-gray-100 rounded">
              <span>{user.displayName}</span>
              <button
                onClick={() => inviteMutation.mutate(user._id)}
                className="text-xs bg-primary-500 text-white px-2 py-1 rounded"
              >
                Add
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}