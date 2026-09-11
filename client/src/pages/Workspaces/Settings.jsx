import { useState, useEffect, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useWorkspace } from '@/context/WorkspaceContext'
import apiClient from '@/services/axios'
import { Trash2, UserX, Shield, Loader2, Save, Upload, ArrowLeft, Blocks, Users, Settings as SettingsIcon } from 'lucide-react'
import IntegrationOverview from '@/features/integrations/components/IntegrationOverview'

export default function WorkspaceSettings() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { currentWorkspace, switchWorkspace } = useWorkspace()
  const [activeTab, setActiveTab] = useState('general') // 'general' | 'members' | 'integrations'
  const [workspace, setWorkspace] = useState(null)
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [name, setName] = useState('')
  const [logo, setLogo] = useState('')
  const [aiEnabled, setAiEnabled] = useState(false)
  const [e2eeEnabled, setE2eeEnabled] = useState(false)

  // Fetch workspace details and members
  const fetchData = useCallback(async () => {
    if (!currentWorkspace) return
    try {
      const [wsRes, memRes] = await Promise.all([
        apiClient.get(`/workspaces/${currentWorkspace.slug}`),
        apiClient.get(`/workspaces/${currentWorkspace._id}/members`),
      ])
      setWorkspace(wsRes.data.workspace)
      setMembers(memRes.data.members)
      setName(wsRes.data.workspace.name)
      setLogo(wsRes.data.workspace.logo || '')
      setAiEnabled(wsRes.data.workspace.settings?.aiEnabled || false)
      setE2eeEnabled(wsRes.data.workspace.settings?.e2eeEnabled || false)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [currentWorkspace])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleSave = async () => {
    if (!workspace) return
    setSaving(true)
    try {
      const res = await apiClient.put(`/workspaces/${workspace._id}`, {
        name,
        logo,
        settings: {
          aiEnabled,
          e2eeEnabled,
        },
      })
      setWorkspace(res.data.workspace)
      switchWorkspace(res.data.workspace) // update context
      setTimeout(() => {
        navigate(-1)
      }, 500)
    } catch (err) {
      console.error('Failed to save settings', err)
    } finally {
      setSaving(false)
    }
  }

  const handleRoleChange = async (memberId, newRole) => {
    try {
      await apiClient.put(`/workspaces/${workspace._id}/members/${memberId}`, { role: newRole })
      // Refresh member list
      const memRes = await apiClient.get(`/workspaces/${workspace._id}/members`)
      setMembers(memRes.data.members)
    } catch (err) {
      console.error('Failed to update role', err)
    }
  }

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm('Remove this member?')) return
    try {
      await apiClient.delete(`/workspaces/${workspace._id}/members/${memberId}`)
      setMembers(prev => prev.filter(m => m._id !== memberId))
    } catch (err) {
      console.error('Failed to remove member', err)
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted" />
      </div>
    )
  }
  if (!workspace) return <div className="p-8 text-muted">Workspace not found</div>

  return (
    <div className="max-w-3xl mx-auto py-8 space-y-8">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl border border-border hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Go Back"
        >
          <ArrowLeft className="h-5 w-5 text-text" />
        </button>
        <h1 className="text-2xl font-bold">Workspace settings</h1>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-border gap-6 text-sm font-medium">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
            activeTab === 'general'
              ? 'border-indigo-500 text-indigo-500 font-semibold'
              : 'border-transparent text-muted hover:text-text'
          }`}
        >
          <SettingsIcon className="w-4 h-4" />
          General
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('members')}
          className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
            activeTab === 'members'
              ? 'border-indigo-500 text-indigo-500 font-semibold'
              : 'border-transparent text-muted hover:text-text'
          }`}
        >
          <Users className="w-4 h-4" />
          Members ({members.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('integrations')}
          className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
            activeTab === 'integrations'
              ? 'border-indigo-500 text-indigo-500 font-semibold'
              : 'border-transparent text-muted hover:text-text'
          }`}
        >
          <Blocks className="w-4 h-4" />
          Integrations
        </button>
      </div>

      {/* Tab 1: General */}
      {activeTab === 'general' && (
        <section className="rounded-xl border border-border bg-surface p-6 space-y-4">
          <h2 className="text-lg font-semibold">General</h2>
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-border bg-white px-4 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Logo URL</label>
            <input
              type="text"
              value={logo}
              onChange={(e) => setLogo(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-border bg-white px-4 py-2 text-sm"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">AI features</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={aiEnabled}
                onChange={(e) => setAiEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">End‑to‑end encryption</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={e2eeEnabled}
                onChange={(e) => setE2eeEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-white hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save changes
          </button>
        </section>
      )}

      {/* Tab 2: Members */}
      {activeTab === 'members' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Members ({members.length})</h2>
            </div>
            <div className="divide-y divide-border">
              {members.map(member => (
                <div key={member._id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium">
                      {member.user?.displayName?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{member.user?.displayName}</p>
                      <p className="text-xs text-muted">{member.user?.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={member.role}
                      onChange={(e) => handleRoleChange(member._id, e.target.value)}
                      className="rounded-md border border-border px-2 py-1 text-xs"
                      disabled={member.role === 'admin' && members.filter(m => m.role === 'admin').length <= 1}
                    >
                      <option value="admin">Admin</option>
                      <option value="member">Member</option>
                    </select>
                    <button
                      onClick={() => handleRemoveMember(member._id)}
                      className="p-1 text-red-500 hover:bg-red-100 rounded"
                    >
                      <UserX className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="flex justify-end">
            <Link
              to={`/w/${workspace.slug}/invite`}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-surface2"
            >
              <Upload className="h-4 w-4" />
              Invite members
            </Link>
          </div>
        </div>
      )}

      {/* Tab 3: Integrations */}
      {activeTab === 'integrations' && (
        <section className="rounded-xl border border-border bg-surface dark:bg-slate-900 p-6">
          <IntegrationOverview workspaceId={workspace._id} />
        </section>
      )}
    </div>
  )
}