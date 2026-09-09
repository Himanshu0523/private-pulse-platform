import React, { useState } from 'react';
import { useIntegrations } from '../hooks/useIntegrations';
import IntegrationCard from './IntegrationCard';

export default function IntegrationOverview({ workspaceId }) {
  const { catalog, connections, loading, error, connectIntegration, disconnectIntegration } = useIntegrations(workspaceId);
  const [connectingKey, setConnectingKey] = useState(null);

  const handleConnect = async (integrationKey) => {
    try {
      setConnectingKey(integrationKey);
      await connectIntegration(integrationKey);
    } catch (err) {
      console.error(err);
    } finally {
      setConnectingKey(null);
    }
  };

  const handleDisconnect = async (connectionId) => {
    if (window.confirm('Are you sure you want to disconnect this integration?')) {
      try {
        await disconnectIntegration(connectionId);
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-center text-slate-400">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading integration platform catalog...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Workspace Integrations</h2>
        <p className="text-sm text-slate-400">
          Connect external tools, monitoring systems, and webhooks directly to Private Pulse channels.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {catalog.map(item => {
          const connection = connections.find(c => c.integrationKey === item.key);
          return (
            <IntegrationCard
              key={item.key}
              integration={item}
              connection={connection}
              onConnect={handleConnect}
              onDisconnect={handleDisconnect}
            />
          );
        })}
      </div>
    </div>
  );
}
