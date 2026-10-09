import { 
  GitBranch, 
  Terminal, 
  Mail, 
  AlertCircle, 
  Kanban, 
  Workflow, 
  MessageSquare, 
  Clock,
  Sparkles,
  Settings2
} from 'lucide-react';

/* Per-brand accent colours — kept intentionally vibrant so each card is
   recognisable; only the base card chrome uses design tokens. */
const BRAND_THEMES = {
  github: {
    iconBg:   'bg-slate-800/80 border-slate-700',
    iconText: 'text-slate-200',
    catText:  'text-[var(--pulse-text-secondary)]',
    icon: GitBranch,
  },
  jira: {
    iconBg:   'bg-sky-500/10 border-sky-500/20',
    iconText: 'text-sky-400',
    catText:  'text-sky-400',
    icon: Kanban,
  },
  gitlab: {
    iconBg:   'bg-orange-500/10 border-orange-500/20',
    iconText: 'text-orange-400',
    catText:  'text-orange-400',
    icon: Workflow,
  },
  linear: {
    iconBg:   'bg-indigo-500/10 border-indigo-500/20',
    iconText: 'text-indigo-400',
    catText:  'text-indigo-400',
    icon: Sparkles,
  },
  sentry: {
    iconBg:   'bg-rose-500/10 border-rose-500/20',
    iconText: 'text-rose-400',
    catText:  'text-rose-400',
    icon: AlertCircle,
  },
  slack: {
    iconBg:   'bg-emerald-500/10 border-emerald-500/20',
    iconText: 'text-emerald-400',
    catText:  'text-emerald-400',
    icon: MessageSquare,
  },
  'custom-webhook': {
    iconBg:   'bg-[var(--pulse-primary)]/10 border-[var(--pulse-primary)]/20',
    iconText: 'text-[var(--pulse-primary)]',
    catText:  'text-[var(--pulse-primary)]',
    icon: Terminal,
  },
  email: {
    iconBg:   'bg-purple-500/10 border-purple-500/20',
    iconText: 'text-purple-400',
    catText:  'text-purple-400',
    icon: Mail,
  },
};

const DEFAULT_THEME = {
  iconBg:   'bg-[var(--pulse-primary)]/10 border-[var(--pulse-primary)]/20',
  iconText: 'text-[var(--pulse-primary)]',
  catText:  'text-[var(--pulse-text-secondary)]',
  icon: Workflow,
};

export default function IntegrationCard({ integration, connection, onConnect, onDisconnect, onConfigure }) {
  const isConnected  = connection && connection.status === 'ACTIVE';
  const isComingSoon = integration.status === 'COMING_SOON';

  const theme = BRAND_THEMES[integration.key] || DEFAULT_THEME;
  const IconComponent = theme.icon;

  return (
    <div
      className={`p-5 rounded-2xl border transition-all duration-200 flex flex-col justify-between ${
        isConnected
          ? 'border-emerald-500/30 bg-emerald-500/5'
          : 'bg-[var(--pulse-surface)] border-[var(--pulse-border-subtle)] hover:border-[var(--pulse-primary)]/30'
      }`}
    >
      <div>
        {/* Card header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl ${theme.iconBg} border flex items-center justify-center ${theme.iconText} shrink-0`}
            >
              <IconComponent className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-[var(--pulse-text)] text-sm leading-snug">
                {integration.name}
              </h3>
              <span className={`text-[11px] font-medium uppercase tracking-wide ${theme.catText}`}>
                {integration.category ? integration.category.replace(/_/g, ' ') : ''}
              </span>
            </div>
          </div>

          {isConnected && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Connected
            </span>
          )}
          {isComingSoon && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
              <Clock className="w-3 h-3" />
              Soon
            </span>
          )}
        </div>

        {/* Description */}
        <p className="text-xs text-[var(--pulse-text-secondary)] mb-4 leading-relaxed">
          {integration.description}
        </p>

        {/* Capability badges */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {integration.capabilities?.webhookSupported && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--pulse-surface-hover)] text-[var(--pulse-text-secondary)] border border-[var(--pulse-border-subtle)]">
              Webhooks
            </span>
          )}
          {integration.capabilities?.actionsSupported && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--pulse-surface-hover)] text-[var(--pulse-text-secondary)] border border-[var(--pulse-border-subtle)]">
              Actions
            </span>
          )}
          {integration.capabilities?.oauthSupported && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--pulse-surface-hover)] text-[var(--pulse-text-secondary)] border border-[var(--pulse-border-subtle)]">
              OAuth
            </span>
          )}
          {integration.capabilities?.customWebhookSupported && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--pulse-primary)]/10 text-[var(--pulse-primary)] border border-[var(--pulse-primary)]/20">
              Custom webhook
            </span>
          )}
          {integration.capabilities?.emailBridgeSupported && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-purple-500/10 text-purple-400 border border-purple-500/20">
              Email bridge
            </span>
          )}
        </div>
      </div>

      {/* Footer actions */}
      <div className="pt-3 border-t border-[var(--pulse-border-subtle)] flex items-center justify-between gap-2">
        {isConnected ? (
          <>
            <button
              onClick={() => onConfigure && onConfigure(integration, connection)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[var(--pulse-surface-hover)] hover:bg-[var(--pulse-border-subtle)] text-[var(--pulse-text)] border border-[var(--pulse-border-subtle)] transition-colors cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              Configure
            </button>
            <button
              onClick={() => onDisconnect && onDisconnect(connection._id || connection.id)}
              className="px-3.5 py-2 text-xs font-medium rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors cursor-pointer"
            >
              Disconnect
            </button>
          </>
        ) : (
          <button
            disabled={isComingSoon}
            onClick={() => onConnect && onConnect(integration.key)}
            className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              isComingSoon
                ? 'bg-[var(--pulse-surface-hover)] text-[var(--pulse-text-secondary)] cursor-not-allowed border border-[var(--pulse-border-subtle)]'
                : 'bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white shadow-md shadow-[var(--pulse-primary)]/20 active:scale-[0.99]'
            }`}
          >
            {isComingSoon ? (
              <>
                <Clock className="w-4 h-4" />
                Notify me
              </>
            ) : (
              'Connect'
            )}
          </button>
        )}
      </div>
    </div>
  );
}
