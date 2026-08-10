import { useWorkspace } from '@/context/WorkspaceContext'
import { Users, Settings, Mail } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function WorkspaceDashboard() {
  const { currentWorkspace, workspaces } = useWorkspace()

  if (!currentWorkspace) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-muted">No workspace selected. Create or switch to one.</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="flex items-center gap-4 mb-6">
        {currentWorkspace.logo ? (
          <img src={currentWorkspace.logo} alt="" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
            {currentWorkspace.name.charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold">{currentWorkspace.name}</h1>
          <p className="text-sm text-muted">Workspace dashboard</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Quick stats cards */}
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium">Members</span>
          </div>
          {/* You could fetch member count here */}
          <p className="text-2xl font-bold mt-2">—</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium">Invites</span>
          </div>
          <p className="text-2xl font-bold mt-2">—</p>
        </div>
      </div>

      {/* Quick actions */}
      <div className="mt-8 flex gap-3">
        <Link
          to={`/w/${currentWorkspace.slug}/settings`}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-surface2"
        >
          <Settings className="h-4 w-4" />
          Workspace settings
        </Link>
      </div>
    </div>
  )
}