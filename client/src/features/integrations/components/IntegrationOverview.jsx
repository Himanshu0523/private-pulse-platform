import React, { useState, useMemo } from 'react';
import axios from '../../../services/axios';
import { useIntegrations } from '../hooks/useIntegrations';
import IntegrationCard from './IntegrationCard';
import { Search, Layers } from 'lucide-react';

const CATEGORY_LABELS = {
  ALL: 'All Tools',
  DEVELOPER_TOOLS: 'Developer Tools',
  PRODUCTIVITY: 'Productivity',
  MONITORING: 'Monitoring',
  COMMUNICATION: 'Communication',
  CUSTOM: 'Custom Webhooks',
};

export default function IntegrationOverview({ workspaceId }) {
  const { catalog, connections, loading, error, connectIntegration, disconnectIntegration } = useIntegrations(workspaceId);
  const [connectingKey, setConnectingKey] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const categories = useMemo(() => {
    const cats = ['ALL'];
    catalog.forEach(item => {
      if (item.category && !cats.includes(item.category)) {
        cats.push(item.category);
      }
    });
    return cats;
  }, [catalog]);

  const filteredCatalog = useMemo(() => {
    return catalog.filter(item => {
      const matchesSearch = 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.key.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCat = selectedCategory === 'ALL' || item.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [catalog, searchQuery, selectedCategory]);

  const handleConnect = async (integrationKey) => {
    try {
      setConnectingKey(integrationKey);
      if (integrationKey === 'github') {
        const res = await axios.get(`/integrations/github/auth-url?workspaceId=${workspaceId}`);
        if (res.data?.isMock && res.data?.mockCallbackUrl) {
          await axios.get(res.data.mockCallbackUrl);
          await connectIntegration(integrationKey);
          return;
        }
        if (res.data?.authUrl && !res.data?.isMock) {
          window.location.href = res.data.authUrl;
          return;
        }
      }
      await connectIntegration(integrationKey);
    } catch (err) {
      console.error('Failed to connect integration:', err);
    } finally {
      setConnectingKey(null);
    }
  };

  const handleDisconnect = async (connectionId) => {
    if (window.confirm('Are you sure you want to disconnect this integration?')) {
      try {
        await disconnectIntegration(connectionId);
      } catch (err) {
        console.error('Failed to disconnect integration:', err);
      }
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400">
        <div className="w-9 h-9 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm font-medium text-slate-300">Loading integration platform catalog...</p>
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
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            Workspace Integrations & Directory
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Connect developer tools, project tracking, issue alerts, and email bridges directly to your Pulse channels.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search integrations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-1.5 bg-slate-900/80 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 pb-3">
        {categories.map(cat => {
          const isSelected = selectedCategory === cat;
          const count = cat === 'ALL' 
            ? catalog.length 
            : catalog.filter(i => i.category === cat).length;

          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                isSelected
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                  : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {CATEGORY_LABELS[cat] || cat} ({count})
            </button>
          );
        })}
      </div>

      {/* Grid of Integration Cards */}
      {filteredCatalog.length === 0 ? (
        <div className="p-8 text-center text-slate-400 border border-dashed border-slate-800 rounded-2xl">
          <p className="text-sm">No integrations match your search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCatalog.map(item => {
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
      )}
    </div>
  );
}
