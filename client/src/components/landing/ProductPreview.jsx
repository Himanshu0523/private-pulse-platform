import { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  MessageSquare,
  Users,
  Video,
  FileCode2,
  CheckCheck,
  Sparkles,
  Bell,
  Mic,
  Smile,
  Paperclip,
  Send,
  MoreVertical,
  Activity,
  Circle,
  Clock
} from 'lucide-react';

export default function ProductPreview() {
  const [activeChannel, setActiveChannel] = useState('project-core');

  const channels = [
    { id: 'project-core', name: 'project-core', unread: 0, isVoice: false },
    { id: 'security-audit', name: 'security-audit', unread: 2, isVoice: false },
    { id: 'live-huddle', name: 'Sprint Sync', unread: 0, isVoice: true, participants: 3 },
  ];

  return (
    <div className="w-full rounded-2xl sm:rounded-3xl border border-[var(--pulse-border)] bg-[var(--pulse-surface)] shadow-2xl overflow-hidden transition-all duration-300">
      {/* 1. App Mockup Window Header */}
      <div className="flex flex-wrap items-center justify-between border-b border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-elevated)] px-4 py-3 gap-2">
        {/* Window controls & Workspace Title */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-rose-500/80" />
            <span className="h-3 w-3 rounded-full bg-amber-500/80" />
            <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
          </div>
          <div className="h-4 w-px bg-[var(--pulse-border-subtle)] hidden sm:block" />
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--pulse-text)]">
            <span className="font-display font-bold">Acme Core Workspace</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] font-mono">
              E2EE v2
            </span>
          </div>
        </div>

        {/* Security & System Status Badges */}
        <div className="flex items-center gap-2 sm:gap-3 text-xs">
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-medium text-[11px]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span className="hidden xs:inline">E2EE Verified</span>
          </div>
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--pulse-surface-hover)] border border-[var(--pulse-border-subtle)] text-[var(--pulse-text-muted)] text-[11px] font-mono">
            <Activity className="h-3 w-3 text-[var(--pulse-primary)]" />
            <span>18ms</span>
          </div>
        </div>
      </div>

      {/* 2. Main Mockup Grid (Sidebar + Chat Area + Activity Panel) */}
      <div className="grid grid-cols-1 md:grid-cols-12 min-h-[380px] sm:min-h-[420px] bg-[var(--pulse-bg)]">
        
        {/* Left Mini-Sidebar (Channels & Team) */}
        <div className="hidden md:flex md:col-span-4 lg:col-span-3 border-r border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/60 p-3 flex-col justify-between">
          <div>
            {/* User Profile Card */}
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-[var(--pulse-surface-hover)]/70 border border-[var(--pulse-border-subtle)] mb-4">
              <div className="relative">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-teal-500 to-cyan-400 flex items-center justify-center font-bold text-white text-xs">
                  AV
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--pulse-surface)]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-[var(--pulse-text)] truncate">Alex Vance</p>
                <p className="text-[10px] text-[var(--pulse-text-muted)] truncate">Product Lead</p>
              </div>
            </div>

            {/* Channels List */}
            <div className="space-y-1">
              <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--pulse-text-muted)]">
                Channels & Rooms
              </span>
              {channels.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChannel(ch.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    activeChannel === ch.id
                      ? 'bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] font-semibold'
                      : 'text-[var(--pulse-text-secondary)] hover:bg-[var(--pulse-surface-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {ch.isVoice ? (
                      <Video className="h-3.5 w-3.5 text-cyan-400" />
                    ) : (
                      <span className="text-[var(--pulse-text-muted)] font-mono">#</span>
                    )}
                    <span className="truncate">{ch.name}</span>
                  </div>
                  {ch.unread > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-[var(--pulse-primary)] text-white text-[10px] font-bold">
                      {ch.unread}
                    </span>
                  )}
                  {ch.isVoice && (
                    <span className="flex items-center gap-1 text-[10px] text-emerald-400">
                      <Circle className="h-2 w-2 fill-emerald-400 text-emerald-400 animate-pulse" />
                      {ch.participants}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Secure Workspace Indicator */}
          <div className="p-2.5 rounded-xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-elevated)] text-[11px] text-[var(--pulse-text-secondary)]">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--pulse-text)]">
              <Lock className="h-3.5 w-3.5 text-[var(--pulse-primary)]" />
              <span>Zero-Knowledge Key</span>
            </div>
            <p className="text-[10px] text-[var(--pulse-text-muted)] mt-1">
              Keys are generated in memory and never touch server disks.
            </p>
          </div>
        </div>

        {/* Center: Conversation Card & Chat Feed */}
        <div className="md:col-span-8 lg:col-span-6 flex flex-col justify-between p-3.5 sm:p-4 bg-[var(--pulse-bg)]">
          {/* Chat Stream */}
          <div className="space-y-3.5 overflow-hidden">
            {/* Header info */}
            <div className="flex items-center justify-between pb-2 border-b border-[var(--pulse-border-subtle)]">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[var(--pulse-primary)] text-sm">#</span>
                <span className="text-xs sm:text-sm font-bold text-[var(--pulse-text)]">project-core</span>
              </div>
              <span className="text-[10px] text-[var(--pulse-text-muted)] flex items-center gap-1">
                <Clock className="h-3 w-3" /> Real-time sync
              </span>
            </div>

            {/* Message 1 (Teammate) */}
            <div className="flex items-start gap-2.5">
              <div className="h-7 w-7 rounded-lg bg-indigo-500/20 text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0">
                SC
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold text-[var(--pulse-text)]">Sarah Chen</span>
                  <span className="text-[10px] text-[var(--pulse-text-muted)]">10:42 AM</span>
                </div>
                <div className="mt-1 p-2.5 rounded-xl rounded-tl-sm bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] text-xs text-[var(--pulse-text-secondary)] leading-relaxed">
                  The client side WebCrypto key exchange is active. Team keys verified across all 12 participants.
                </div>
              </div>
            </div>

            {/* Message 2 (You) */}
            <div className="flex items-start gap-2.5 justify-end">
              <div className="flex-1 min-w-0 flex flex-col items-end">
                <div className="flex items-baseline gap-2 justify-end">
                  <span className="text-[10px] text-[var(--pulse-text-muted)]">10:43 AM</span>
                  <span className="text-xs font-semibold text-[var(--pulse-primary-hover)]">Alex Vance (You)</span>
                </div>
                <div className="mt-1 p-2.5 rounded-xl rounded-tr-sm bg-[var(--pulse-primary)] text-white text-xs leading-relaxed max-w-[85%] shadow-sm">
                  Awesome. I just uploaded the verified build to the encrypted knowledge base.
                  <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-teal-100">
                    <span>Delivered</span>
                    <CheckCheck className="h-3.5 w-3.5" />
                  </div>
                </div>
              </div>
              <div className="h-7 w-7 rounded-lg bg-teal-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                AV
              </div>
            </div>

            {/* Smart Summary / AI Snippet */}
            <div className="p-2.5 rounded-xl border border-[var(--pulse-primary)]/25 bg-[var(--pulse-primary-soft)] flex items-start gap-2">
              <Sparkles className="h-4 w-4 text-[var(--pulse-primary-hover)] shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0 text-[11px]">
                <span className="font-semibold text-[var(--pulse-text)]">Pulse AI Summary: </span>
                <span className="text-[var(--pulse-text-secondary)]">
                  All tests green. Milestone 1.4 ready for release.
                </span>
              </div>
            </div>
          </div>

          {/* Chat Input Mockup */}
          <div className="mt-3 pt-2">
            <div className="flex items-center gap-2 p-2 rounded-xl bg-[var(--pulse-surface)] border border-[var(--pulse-border)]">
              <div className="flex items-center gap-1 text-[var(--pulse-text-muted)]">
                <Paperclip className="h-4 w-4 hover:text-[var(--pulse-text)] cursor-pointer" />
                <Smile className="h-4 w-4 hover:text-[var(--pulse-text)] cursor-pointer" />
              </div>
              <input
                type="text"
                readOnly
                placeholder="Write an encrypted message..."
                className="flex-1 bg-transparent text-xs text-[var(--pulse-text)] placeholder:text-[var(--pulse-text-muted)] focus:outline-none"
              />
              <button
                type="button"
                className="h-7 w-7 rounded-lg bg-[var(--pulse-primary)] text-white flex items-center justify-center shadow-xs"
                aria-label="Send message preview"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Notification & Activity Drawer (Desktop LG only) */}
        <div className="hidden lg:flex lg:col-span-3 border-l border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/60 p-3 flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--pulse-text)]">
              <span className="flex items-center gap-1.5">
                <Bell className="h-3.5 w-3.5 text-[var(--pulse-primary)]" /> Live Activity
              </span>
              <span className="text-[10px] text-emerald-400 font-mono">Live</span>
            </div>

            {/* Notification items */}
            <div className="space-y-2">
              <div className="p-2 rounded-lg bg-[var(--pulse-surface-hover)] border border-[var(--pulse-border-subtle)] text-[11px]">
                <p className="font-semibold text-[var(--pulse-text)]">Voice Room Active</p>
                <p className="text-[10px] text-[var(--pulse-text-muted)] mt-0.5">3 team members connected in Sprint Sync</p>
              </div>

              <div className="p-2 rounded-lg bg-[var(--pulse-surface-hover)] border border-[var(--pulse-border-subtle)] text-[11px]">
                <p className="font-semibold text-[var(--pulse-text)]">Encrypted File Shared</p>
                <p className="text-[10px] text-[var(--pulse-text-muted)] mt-0.5">architecture-v2.pdf (1.2 MB)</p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--pulse-border-subtle)] flex items-center justify-between text-[10px] text-[var(--pulse-text-muted)]">
            <span>Client Encryption: RSA-4096</span>
            <span className="text-emerald-400 font-bold">100% Protected</span>
          </div>
        </div>

      </div>
    </div>
  );
}
