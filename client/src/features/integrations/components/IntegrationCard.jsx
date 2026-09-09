import React from 'react';

export default function IntegrationCard({ integration, connection, onConnect, onDisconnect, onConfigure }) {
  const isConnected = connection && connection.status === 'ACTIVE';
  const isComingSoon = integration.status === 'COMING_SOON';

  return (
    <div className={`p-5 rounded-2xl border transition-all duration-200 flex flex-col justify-between ${
      isConnected 
        ? 'border-emerald-500/30 bg-emerald-500/5' 
        : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
    }`}>
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-xl font-bold text-indigo-400 border border-slate-700">
              {integration.name.charAt(0)}
            </div>
            <div>
              <h3 className="font-semibold text-white text-base">{integration.name}</h3>
              <span className="text-xs text-slate-400 font-mono">{integration.category}</span>
            </div>
          </div>
          {isConnected && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Connected
            </span>
          )}
          {isComingSoon && (
            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
              Coming Soon
            </span>
          )}
        </div>

        <p className="text-sm text-slate-300 mb-4 line-clamp-2">{integration.description}</p>

        {/* Capability Badges */}
        <div className="flex flex-wrap gap-1.5 mb-5">
          {integration.capabilities?.webhookSupported && (
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
              Webhooks
            </span>
          )}
          {integration.capabilities?.actionsSupported && (
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
              Actions
            </span>
          )}
          {integration.capabilities?.customWebhookSupported && (
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
              Custom HTTP
            </span>
          )}
        </div>
      </div>

      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
        {isConnected ? (
          <>
            <button
              onClick={() => onConfigure && onConfigure(integration, connection)}
              className="flex-1 px-3 py-2 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors border border-slate-700"
            >
              Configure
            </button>
            <button
              onClick={() => onDisconnect && onDisconnect(connection.id)}
              className="px-3 py-2 text-xs font-medium rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors border border-rose-500/20"
            >
              Disconnect
            </button>
          </>
        ) : (
          <button
            disabled={isComingSoon}
            onClick={() => onConnect && onConnect(integration.key)}
            className={`w-full py-2 px-4 text-xs font-medium rounded-lg transition-colors ${
              isComingSoon
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-800'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20'
            }`}
          >
            {isComingSoon ? 'Notify Me' : 'Connect Integration'}
          </button>
        )}
      </div>
    </div>
  );
}
