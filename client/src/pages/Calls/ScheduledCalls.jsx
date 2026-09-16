import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/context/ToastContext'
import { Calendar, Clock, Video, Plus, UserPlus, Trash2, Link as LinkIcon, Check, ArrowLeft } from 'lucide-react'

export default function ScheduledCallsPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [calls, setCalls] = useState([
    {
      id: 'sch-1',
      title: 'Sprint Planning & Tech Sync',
      date: '2026-07-28',
      time: '10:00 AM',
      host: 'You',
      participants: ['Alex Morgan', 'David Miller'],
      link: 'https://pulse.app/room/sch-1'
    },
    {
      id: 'sch-2',
      title: 'Design Review & Feedback',
      date: '2026-07-29',
      time: '02:30 PM',
      host: 'Sarah Connor',
      participants: ['You', 'Alex Morgan'],
      link: 'https://pulse.app/room/sch-2'
    }
  ])

  const [showModal, setShowModal] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDate, setNewDate] = useState('')
  const [newTime, setNewTime] = useState('')
  const [copiedId, setCopiedId] = useState(null)

  const handleCreateSchedule = (e) => {
    e.preventDefault()
    if (!newTitle || !newDate || !newTime) {
      showToast('Please fill in all fields', 'error')
      return
    }

    const newCall = {
      id: `sch-${Date.now()}`,
      title: newTitle,
      date: newDate,
      time: newTime,
      host: 'You',
      participants: ['You'],
      link: `https://pulse.app/room/sch-${Date.now()}`
    }

    setCalls([newCall, ...calls])
    setShowModal(false)
    setNewTitle('')
    setNewDate('')
    setNewTime('')
    showToast('Meeting scheduled successfully!', 'success')
  }

  const handleDeleteSchedule = (id) => {
    setCalls(calls.filter((c) => c.id !== id))
    showToast('Scheduled call removed', 'info')
  }

  const handleCopyLink = (id, link) => {
    navigator.clipboard.writeText(link)
    setCopiedId(id)
    showToast('Meeting link copied to clipboard!', 'success')
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 w-full animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/calls')}
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-border bg-surface text-muted hover:text-text hover:border-primary/40 transition-all active:scale-95"
            title="Back to Calls Hub"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-text">Scheduled Calls</h1>
            <p className="text-sm text-muted">Plan future video meetings and send invites to your team or friends.</p>
          </div>
        </div>
        <Button onClick={() => setShowModal(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Schedule Call
        </Button>
      </div>

      {calls.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-2 border-border bg-surface/50">
          <Calendar className="h-12 w-12 text-muted mx-auto mb-3 opacity-40" />
          <h3 className="text-base font-semibold text-text">No upcoming calls</h3>
          <p className="text-xs text-muted mt-1 max-w-sm mx-auto">
            You have no upcoming video calls scheduled. Click the button above to schedule your first meeting!
          </p>
          <Button onClick={() => setShowModal(true)} className="mt-4 gap-2" variant="outline" size="sm">
            <Plus className="h-4 w-4" /> Schedule Now
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {calls.map((call) => (
            <Card
              key={call.id}
              className="p-5 border-border bg-surface hover:border-primary/30 transition-all duration-200"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-text">{call.title}</h3>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                      {call.host === 'You' ? 'Host' : 'Invited'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      {call.date}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-primary" />
                      {call.time}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <UserPlus className="h-3.5 w-3.5 text-primary" />
                      {call.participants.join(', ')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t sm:border-t-0 pt-3 sm:pt-0 border-border">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopyLink(call.id, call.link)}
                    className="gap-1.5 text-xs text-muted hover:text-text"
                  >
                    {copiedId === call.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-green-500" /> Copied
                      </>
                    ) : (
                      <>
                        <LinkIcon className="h-3.5 w-3.5" /> Copy Link
                      </>
                    )}
                  </Button>
                  {call.host === 'You' && (
                    <button
                      onClick={() => handleDeleteSchedule(call.id)}
                      className="p-2 rounded-lg text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors"
                      title="Cancel Call"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <Button size="sm" className="gap-1.5">
                    <Video className="h-4 w-4" /> Join Room
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Schedule Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 border-border bg-surface shadow-2xl space-y-4">
            <h2 className="text-xl font-bold text-text">Schedule New Call</h2>
            <form onSubmit={handleCreateSchedule} className="space-y-4">
              <Input
                label="Meeting Title"
                placeholder="e.g., Weekly Sync"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Date"
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  required
                />
                <Input
                  label="Time"
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  required
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button type="button" variant="ghost" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Schedule</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  )
}