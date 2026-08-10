import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useWorkspace } from '@/context/WorkspaceContext'
import apiClient from '@/services/axios'
import { Send, Loader2, Copy, Check } from 'lucide-react'

export default function InviteMembers() {
  const { slug } = useParams()
  const { currentWorkspace } = useWorkspace()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')
  const [loading, setLoading] = useState(false)
  const [inviteLink, setInviteLink] = useState('')
  const [copied, setCopied] = useState(false)

  const handleSendInvite = async (e) => {
    e.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    try {
      const res = await apiClient.post(`/workspaces/${currentWorkspace._id}/invites`, {
        email: email.trim(),
        role,
      })
      // The invite token is returned; generate a full invitation link
      const token = res.data.invite.token
      const link = `${window.location.origin}/invite/accept?token=${token}`
      setInviteLink(link)
    } catch (err) {
      console.error('Failed to send invite', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="max-w-xl mx-auto py-8">
      <h1 className="text-2xl font-bold mb-6">Invite people to {currentWorkspace?.name}</h1>
      <form onSubmit={handleSendInvite} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Email address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="colleague@example.com"
            className="w-full rounded-lg border border-border bg-surface px-4 py-2 text-sm"
            required
            disabled={loading}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-4 py-2 text-sm"
          >
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-white hover:bg-primary/90 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Send invitation
        </button>
      </form>

      {inviteLink && (
        <div className="mt-6 p-4 rounded-lg border border-border bg-surface">
          <p className="text-sm font-medium mb-2">Invitation link (share manually if email is not available)</p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={inviteLink}
              readOnly
              className="flex-1 rounded-md border border-border bg-white px-3 py-2 text-xs"
            />
            <button
              onClick={handleCopy}
              className="p-2 rounded-md hover:bg-surface2"
              title="Copy link"
            >
              {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}