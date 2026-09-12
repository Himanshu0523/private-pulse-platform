import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { Building, ShieldCheck, UserPlus, Settings, Layers } from 'lucide-react';
import { useWorkspaceStore } from '@/store/workspaceStore';

export default function WorkspaceOverviewCard() {
  const currentWorkspace = useWorkspaceStore((s) => s.currentWorkspace);
  const members = useWorkspaceStore((s) => s.members);

  if (!currentWorkspace) return null;

  return (
    <Card className="border border-slate-800/80 bg-gradient-to-r from-slate-900/80 via-slate-900/50 to-indigo-950/20 backdrop-blur-md p-5 sm:p-6 rounded-2xl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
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
              <h3 className="text-lg font-bold text-white tracking-tight">
                {currentWorkspace.name}
              </h3>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                <ShieldCheck className="w-3 h-3" />
                Workspace
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Slug: <span className="font-mono text-slate-300">/{currentWorkspace.slug || 'default'}</span> • {members.length} {members.length === 1 ? 'member' : 'members'} enrolled
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/workspaces"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors shadow-sm"
          >
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            Switch Workspace
          </Link>
          <Link
            to="/integrations"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors shadow-sm"
          >
            <Settings className="w-3.5 h-3.5 text-amber-400" />
            Integrations
          </Link>
        </div>
      </div>
    </Card>
  );
}
