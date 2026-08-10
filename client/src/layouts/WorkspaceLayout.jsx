import { Outlet, useParams } from 'react-router-dom'
import Sidebar from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'
import { useWorkspace } from '@/context/WorkspaceContext'
import { useEffect } from 'react'
import { socket } from '@/lib/socket'  // adjust import if needed

export default function WorkspaceLayout() {
  const { slug } = useParams()
  const { workspaces, switchWorkspace, currentWorkspace } = useWorkspace()

  useEffect(() => {
    if (slug && workspaces.length > 0) {
      const ws = workspaces.find(w => w.slug === slug)
      if (ws && ws._id !== currentWorkspace?._id) {
        switchWorkspace(ws) // sets state & localStorage
        // Join workspace room on the socket
        socket.emit('workspace:join', ws._id)
      }
    }
  }, [slug, workspaces])

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100 dark:bg-slate-950">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto bg-white dark:bg-slate-900 md:rounded-tl-2xl border-t border-l border-slate-200 dark:border-slate-800">
          <div className="mx-auto h-full max-w-screen-2xl p-4 sm:p-6 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}