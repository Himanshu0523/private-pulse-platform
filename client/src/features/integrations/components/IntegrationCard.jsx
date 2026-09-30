import { 
  GitBranch, 
  Terminal, 
  Mail, 
  AlertCircle, 
  Kanban, 
  Workflow, 
  MessageSquare, 
  Clock,
  Sparkles 
} from 'lucide-react';

const BRAND_THEMES = {
  github: {
    bg: 'bg-slate-900',
    border: 'border-slate-700',
    text: 'text-white',
    badge: 'bg-slate-800 text-slate-200 border-slate-700',
    icon: GitBranch,
  },
  jira: {
    bg: 'bg-sky-950/60',
    border: 'border-sky-800/60',
    text: 'text-sky-400',
    badge: 'bg-sky-900/40 text-sky-300 border-sky-800/50',
    icon: Kanban,
  },
  gitlab: {
    bg: 'bg-orange-950/60',
    border: 'border-orange-800/60',
    text: 'text-orange-400',
    badge: 'bg-orange-900/40 text-orange-300 border-orange-800/50',
    icon: Workflow,
  },
  linear: {
    bg: 'bg-indigo-950/60',
    border: 'border-indigo-800/60',
    text: 'text-indigo-400',
    badge: 'bg-indigo-900/40 text-indigo-300 border-indigo-800/50',
    icon: Sparkles,
  },
  sentry: {
    bg: 'bg-rose-950/60',
    border: 'border-rose-800/60',
    text: 'text-rose-400',
    badge: 'bg-rose-900/40 text-rose-300 border-rose-800/50',
    icon: AlertCircle,
  },
  slack: {
    bg: 'bg-emerald-950/60',
    border: 'border-emerald-800/60',
    text: 'text-emerald-400',
    badge: 'bg-emerald-900/40 text-emerald-300 border-emerald-800/50',
    icon: MessageSquare,
  },
  'custom-webhook': {
    bg: 'bg-cyan-950/60',
    border: 'border-cyan-800/60',
    text: 'text-cyan-400',
    badge: 'bg-cyan-900/40 text-cyan-300 border-cyan-800/50',
    icon: Terminal,
  },
  email: {
    bg: 'bg-purple-950/60',
    border: 'border-purple-800/60',
    text: 'text-purple-400',
    badge: 'bg-purple-900/40 text-purple-300 border-purple-800/50',
    icon: Mail,
  },
};

export default function IntegrationCard({ integration, connection, onConnect, onDisconnect, onConfigure }) {
  const isConnected = connection && connection.status === 'ACTIVE';
  const isComingSoon = integration.status === 'COMING_SOON';

  const theme = BRAND_THEMES[integration.key] || {
    bg: 'bg-slate-900',
    border: 'border-slate-800',
    text: 'text-indigo-400',
    badge: 'bg-slate-800 text-slate-300 border-slate-700',
    icon: Workflow,
  };

  const IconComponent = theme.icon;

  return (
    <div
      className={`p-6 rounded-xl border transition-all duration-200 flex flex-col justify-between shadow-xl ${
        isConnected
          ? 'border-emerald-500/40 bg-emerald-500/5 shadow-emerald-500/5'
          : 'bg-[#151C28] border-slate-800/80 hover:border-slate-700/80'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl ${theme.bg} ${theme.border} border flex items-center justify-center ${theme.text} shadow-sm shrink-0`}
            >
              <IconComponent className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-white text-base leading-snug">
                {integration.name}
              </h3>
              <span className="text-[11px] font-semibold tracking-wider text-indigo-400 uppercase">
                {integration.category ? integration.category.replace(/_/g, ' ') : ''}
              </span>
            </div>
          </div>
          {isConnected && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Connected
            </span>
          )}
          {isComingSoon && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
              <Clock className="w-3 h-3" />
              Coming Soon
            </span>
          )}
        </div>

        <p className="text-xs text-slate-300 mb-4 leading-relaxed">
          {integration.description}
        </p>

        {/* Capability Badges */}
        <div className="flex flex-wrap gap-1.5 mb-5">
          {integration.capabilities?.webhookSupported && (
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800/80 text-slate-300 border border-slate-700/80">
              Webhooks
            </span>
          )}
          {integration.capabilities?.actionsSupported && (
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800/80 text-slate-300 border border-slate-700/80">
              Actions
            </span>
          )}
          {integration.capabilities?.oauthSupported && (
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800/80 text-slate-300 border border-slate-700/80">
              OAuth 2.0
            </span>
          )}
          {integration.capabilities?.customWebhookSupported && (
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-cyan-900/30 text-cyan-300 border border-cyan-800/50">
              Custom HTTP
            </span>
          )}
          {integration.capabilities?.emailBridgeSupported && (
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-purple-900/30 text-purple-300 border border-purple-800/50">
              Email Ingress
            </span>
          )}
        </div>
      </div>

      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
        {isConnected ? (
          <>
            <button
              onClick={() => onConfigure && onConfigure(integration, connection)}
              className="flex-1 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors shadow-sm"
            >
              Configure
            </button>
            <button
              onClick={() => onDisconnect && onDisconnect(connection.id)}
              className="px-3.5 py-2 text-xs font-medium rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors"
            >
              Disconnect
            </button>
          </>
        ) : (
          <button
            disabled={isComingSoon}
            onClick={() => onConnect && onConnect(integration.key)}
            className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${
              isComingSoon
                ? 'bg-slate-800/60 text-slate-500 cursor-not-allowed border border-slate-700'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 active:scale-[0.99]'
            }`}
          >
            {isComingSoon ? (
              <>
                <Clock className="w-4 h-4" />
                Notify Me
              </>
            ) : (
              'Connect Integration'
            )}
          </button>
        )}
      </div>
    </div>
  );
}
