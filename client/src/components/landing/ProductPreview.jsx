import { useState } from 'react';
import {
  Lock,
  Video,
  CheckCheck,
  FileCode2,
  Paperclip,
  Smile,
  Send,
  GitPullRequest,
  AlertCircle,
  Circle,
  Mic
} from 'lucide-react';

export default function ProductPreview() {
  const [activeChannel, setActiveChannel] = useState('incidents');

  const channels = [
    { id: 'engineering', name: 'engineering', unread: 0, isVoice: false },
    { id: 'incidents', name: 'incidents', unread: 1, isVoice: false },
    { id: 'sprint-sync', name: 'Sprint Sync', unread: 0, isVoice: true, participants: 3 },
  ];

  return (
    <div id="demo" className="w-full rounded-2xl sm:rounded-3xl border border-[var(--pulse-border)] bg-[var(--pulse-surface)] shadow-2xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between border-b border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-elevated)] px-4 py-3 gap-2">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-rose-500/80" />
            <span className="h-3 w-3 rounded-full bg-amber-500/80" />
            <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
          </div>
          <div className="h-4 w-px bg-[var(--pulse-border-subtle)] hidden sm:block" />
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--pulse-text)]">
            <span className="font-display font-bold">Pulse Dev Workspace</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] font-mono">
              Engineering
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-medium text-xs">
            <Lock className="h-3.5 w-3.5 text-emerald-500" />
            <span>Client-Side Encrypted</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 min-h-[400px] sm:min-h-[460px] bg-[var(--pulse-bg)]">
        <div className="hidden md:flex md:col-span-4 lg:col-span-3 border-r border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/70 p-3 flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-[var(--pulse-surface-hover)] border border-[var(--pulse-border-subtle)] mb-4">
              <div className="relative">
                <div className="h-8 w-8 rounded-lg bg-teal-600 flex items-center justify-center font-bold text-white text-xs">
                  AV
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--pulse-surface)]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-[var(--pulse-text)] truncate">Alex Vance</p>
                <p className="text-[11px] text-[var(--pulse-text-muted)] truncate">Tech Lead</p>
              </div>
            </div>

            <div className="space-y-1">
              <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--pulse-text-muted)]">
                Channels
              </span>
              {channels.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChannel(ch.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                    activeChannel === ch.id
                      ? 'bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] font-semibold'
                      : 'text-[var(--pulse-text-secondary)] hover:bg-[var(--pulse-surface-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {ch.isVoice ? (
                      <Video className="h-3.5 w-3.5 text-teal-500" />
                    ) : (
                      <span className="text-[var(--pulse-text-muted)] font-mono">#</span>
                    )}
                    <span className="truncate">{ch.name}</span>
                  </div>
                  {ch.unread > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[var(--pulse-primary)] text-white text-[10px] font-bold">
                      {ch.unread}
                    </span>
                  )}
                  {ch.isVoice && (
                    <span className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                      <Circle className="h-2 w-2 fill-emerald-500 text-emerald-500" />
                      {ch.participants}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-elevated)] text-xs text-[var(--pulse-text-secondary)]">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--pulse-text)]">
              <GitPullRequest className="h-3.5 w-3.5 text-[var(--pulse-primary)]" />
              <span>GitHub Connected</span>
            </div>
            <p className="text-[11px] text-[var(--pulse-text-muted)] mt-1 leading-normal">
              Webhook active for <code>api-service</code> & <code>web-client</code>.
            </p>
          </div>
        </div>

        <div className="md:col-span-8 lg:col-span-9 flex flex-col justify-between p-3.5 sm:p-5 bg-[var(--pulse-bg)]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between pb-3 border-b border-[var(--pulse-border-subtle)] gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[var(--pulse-primary)] font-bold">#</span>
                <span className="text-sm font-bold text-[var(--pulse-text)]">{activeChannel}</span>
              </div>

              <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] text-xs text-[var(--pulse-text-secondary)]">
                <div className="flex -space-x-1.5 overflow-hidden">
                  <span className="inline-block h-5 w-5 rounded-full bg-teal-600 text-[9px] font-bold text-white flex items-center justify-center ring-2 ring-[var(--pulse-surface)]">SC</span>
                  <span className="inline-block h-5 w-5 rounded-full bg-indigo-600 text-[9px] font-bold text-white flex items-center justify-center ring-2 ring-[var(--pulse-surface)]">DL</span>
                  <span className="inline-block h-5 w-5 rounded-full bg-amber-600 text-[9px] font-bold text-white flex items-center justify-center ring-2 ring-[var(--pulse-surface)]">AV</span>
                </div>
                <span className="text-[11px] font-medium">3 in Sprint Sync Voice</span>
                <Mic className="h-3 w-3 text-emerald-500" />
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs text-[var(--pulse-text)]">
                <div className="flex items-center gap-2 font-semibold text-amber-600 dark:text-amber-400">
                  <AlertCircle className="h-4 w-4" />
                  <span>GitHub Alert · Workflow Failed on <code>main</code></span>
                </div>
                <p className="mt-1 text-xs text-[var(--pulse-text-secondary)]">
                  Job <code>e2e-integration-tests</code> failed on commit <code>#7a8f9c</code> (PR #142).
                </p>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="h-7 w-7 rounded-lg bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0">
                  SC
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-semibold text-[var(--pulse-text)]">Sarah Chen</span>
                    <span className="text-[10px] text-[var(--pulse-text-muted)]">10:45 AM</span>
                  </div>
                  <div className="mt-1 p-2.5 rounded-xl rounded-tl-sm bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] text-xs text-[var(--pulse-text-secondary)] leading-relaxed">
                    Root cause identified in token rotation handler. Attaching the patch diff for review.
                  </div>

                  <div className="mt-2 flex items-center gap-3 p-2.5 rounded-xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-elevated)] max-w-sm">
                    <div className="h-8 w-8 rounded-lg bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] flex items-center justify-center shrink-0">
                      <FileCode2 className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[var(--pulse-text)] truncate">fix-token-rotation.diff</p>
                      <p className="text-[10px] text-[var(--pulse-text-muted)]">4.8 KB · Client Encrypted</p>
                    </div>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      AES-GCM
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 justify-end">
                <div className="flex-1 min-w-0 flex flex-col items-end">
                  <div className="flex items-baseline gap-2 justify-end">
                    <span className="text-[10px] text-[var(--pulse-text-muted)]">10:47 AM</span>
                    <span className="text-xs font-semibold text-[var(--pulse-primary-hover)]">Alex Vance (You)</span>
                  </div>
                  <div className="mt-1 p-2.5 rounded-xl rounded-tr-sm bg-[var(--pulse-primary)] text-white text-xs leading-relaxed max-w-[85%] shadow-sm">
                    Patch verified locally. Approved PR #142 and triggered re-run in <code>#engineering</code>.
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
            </div>
          </div>

          <div className="mt-4 pt-2">
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--pulse-surface)] border border-[var(--pulse-border)]">
              <div className="flex items-center gap-1.5 text-[var(--pulse-text-muted)]">
                <Paperclip className="h-4 w-4 hover:text-[var(--pulse-text)] cursor-pointer" />
                <Smile className="h-4 w-4 hover:text-[var(--pulse-text)] cursor-pointer" />
              </div>
              <input
                type="text"
                readOnly
                placeholder="Message #incidents..."
                className="flex-1 bg-transparent text-xs text-[var(--pulse-text)] placeholder:text-[var(--pulse-text-muted)] focus:outline-none"
              />
              <button
                type="button"
                className="h-8 w-8 rounded-lg bg-[var(--pulse-primary)] text-white flex items-center justify-center shadow-xs"
                aria-label="Send message preview"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
