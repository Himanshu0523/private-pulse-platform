import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { Building, ShieldCheck, Settings, Layers } from 'lucide-react';
import { useWorkspaceStore } from '@/store/workspaceStore';

export default function WorkspaceOverviewCard() {
  const currentWorkspace = useWorkspaceStore((s) => s.currentWorkspace);
  const members = useWorkspaceStore((s) => s.members);

  if (!currentWorkspace) return null;

  return (
    <Card className="border border-[var(--pulse-border)] bg-[var(--pulse-surface)] p-5 sm:p-6 rounded-2xl transition-all duration-200 shadow-md">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--pulse-primary-soft)] border border-[var(--pulse-primary)]/20 flex items-center justify-center text-[var(--pulse-primary)] shrink-0">
            {currentWorkspace.logo ? (
              <img
                src={currentWorkspace.logo}
                alt={currentWorkspace.name}
                className="w-full h-full rounded-2xl object-cover"
              />
            ) : (
              <Building className="w-6 h-6" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-[var(--pulse-text-primary)] tracking-tight">
                {currentWorkspace.name}
              </h3>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary)] border border-[var(--pulse-primary)]/20">
                <ShieldCheck className="w-3 h-3" />
                Workspace
              </span>
            </div>
            <p className="text-xs text-[var(--pulse-text-secondary)] mt-0.5">
              Slug: <span className="font-mono text-[var(--pulse-text-primary)]">/{currentWorkspace.slug || 'default'}</span> • {members.length} {members.length === 1 ? 'member' : 'members'} enrolled
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/workspaces"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl bg-[var(--pulse-surface-hover)] hover:bg-[var(--pulse-border-subtle)] text-[var(--pulse-text-primary)] border border-[var(--pulse-border)] transition-colors shadow-sm"
          >
            <Layers className="w-3.5 h-3.5 text-[var(--pulse-primary)]" />
            Switch Workspace
          </Link>
          <Link
            to="/integrations"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl bg-[var(--pulse-surface-hover)] hover:bg-[var(--pulse-border-subtle)] text-[var(--pulse-text-primary)] border border-[var(--pulse-border)] transition-colors shadow-sm"
          >
            <Settings className="w-3.5 h-3.5 text-[var(--pulse-amber)]" />
            Integrations
          </Link>
        </div>
      </div>
    </Card>
  );
}
