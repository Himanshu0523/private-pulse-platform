// import { useState } from 'react'
// import { useParams, useNavigate } from 'react-router-dom'
// import { useMutation } from '@tanstack/react-query'
// import { inviteMember } from '@/features/chat/api/groups'
// import { searchUsers } from '@/features/friends/api/search'
// import { Input } from '@/components/ui/Input'
// import { Button } from '@/components/ui/Button'
// import { ArrowLeft } from 'lucide-react'

// export default function AddMembersPage() {
//   const { conversationId } = useParams()
//   const navigate = useNavigate()
//   const [query, setQuery] = useState('')
//   const [results, setResults] = useState([])
//   const inviteMutation = useMutation({
//     mutationFn: (userId) => inviteMember({ conversationId, userId }),
//     onSuccess: () => navigate(-1),
//   })

//   const handleSearch = async (e) => {
//     setQuery(e.target.value)
//     if (e.target.value.length > 1) {
//       const data = await searchUsers(e.target.value)
//       setResults(data.results)
//     } else {
//       setResults([])
//     }
//   }

//   return (
//     <div className="p-6 max-w-lg mx-auto">
//       <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm mb-6 hover:underline">
//         <ArrowLeft className="w-4 h-4" /> Back
//       </button>
//       <h1 className="text-2xl font-bold mb-4">Add Members</h1>
//       <Input
//         placeholder="Search users..."
//         value={query}
//         onChange={handleSearch}
//         className="mb-4"
//       />
//       <div className="space-y-2">
//         {results.map((user) => (
//           <div key={user._id} className="flex justify-between items-center p-2 bg-white dark:bg-gray-800 rounded">
//             <span>{user.displayName}</span>
//             <Button
//               size="sm"
//               onClick={() => inviteMutation.mutate(user._id)}
//               disabled={inviteMutation.isPending}
//             >
//               Add
//             </Button>
//           </div>
//         ))}
//       </div>
//     </div>
//   )
// }


import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { inviteMember } from '@/features/chat/api/groups'
import { searchUsers } from '@/features/friends/api/search'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { ArrowLeft } from 'lucide-react'

export default function AddMembersPage() {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const inviteMutation = useMutation({
    mutationFn: (userId) => inviteMember({ conversationId, userId }),
    onSuccess: () => navigate(-1),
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
    <div className="p-6 max-w-lg mx-auto bg-background min-h-screen text-text">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm mb-6 hover:underline text-muted hover:text-text transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <h1 className="text-2xl font-bold mb-4">Add Members</h1>
      <Input
        placeholder="Search users..."
        value={query}
        onChange={handleSearch}
        className="mb-4"
      />
      <div className="space-y-2">
        {results.map((user) => (
          <div key={user._id} className="flex justify-between items-center p-3 bg-surface border border-border rounded-xl">
            <span className="text-text">{user.displayName}</span>
            <Button
              size="sm"
              onClick={() => inviteMutation.mutate(user._id)}
              disabled={inviteMutation.isPending}
            >
              Add
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}