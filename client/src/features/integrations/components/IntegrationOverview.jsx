import { useState, useMemo } from 'react';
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
  const { catalog, connections, loading, error, refresh, connectIntegration, disconnectIntegration } = useIntegrations(workspaceId);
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
      if (integrationKey === 'github') {
        const res = await axios.get(`/integrations/github/auth-url?workspaceId=${workspaceId}`);
        if (res.data?.isMock && res.data?.mockCallbackUrl) {
          // Full URL already includes base; axios baseURL will prepend correctly
          await axios.get(res.data.mockCallbackUrl);
          await refresh();
          return;
        }
        if (res.data?.authUrl && !res.data?.isMock) {
          // Open GitHub OAuth in a centered popup for better UX
          const width = 600, height = 700;
          const left = window.screenX + (window.outerWidth - width) / 2;
          const top = window.screenY + (window.outerHeight - height) / 2;
          const popup = window.open(
            '',
 '_blank',
            `width=${width},height=${height},left=${left},top=${top}`
          );
          if (!popup) {
            console.warn('Popup blocked — redirecting to full page instead');
            window.location.href = res.data.authUrl;
            return;
          }
          popup.location.href = res.data.authUrl;

          // Listen for the callback URL the popup navigates to
          const poll = setInterval(async () => {
            try {
              const url = new URL(popup.location.href);
              if (url.searchParams.has('code') || url.searchParams.has('error')) {
                clearInterval(poll);
                popup.close();

                if (url.searchParams.get('error')) {
                  console.error('GitHub OAuth denied:', url.searchParams.get('error_description'));
                  return;
                }
                // Forward the callback code+state to the backend
                try {
                  await axios.post('/integrations/github/callback', {
                    code: url.searchParams.get('code'),
                    state: url.searchParams.get('state'),
                  });
                  await refresh();
                } catch (callbackErr) {
                  console.error('GitHub callback exchange failed:', callbackErr.message);
                }
              }
            } catch {
              // Cross-origin while on github.com — ignore and keep polling
            }
          }, 500);
          return;
        }
      }
      await connectIntegration(integrationKey);
    } catch (err) {
      console.error('Failed to connect integration:', err);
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
      <div className="p-12 text-center">
        <div className="w-8 h-8 border-2 border-[var(--pulse-primary)] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm font-medium text-[var(--pulse-text-secondary)]">Loading connected apps…</p>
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
    <div className="space-y-8 w-full">
      {/* 1. Header Section */}
      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary)] border border-[var(--pulse-primary)]/20 shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--pulse-text)] tracking-tight">
            Connected apps
          </h1>
        </div>
        <p className="text-[var(--pulse-text-secondary)] text-sm max-w-2xl pl-1 leading-relaxed">
          Link Pulse to your favourite tools — GitHub, Jira, Sentry, email, and more.
        </p>
      </header>

      {/* 2. Controls Section (Filter Pills + Search Bar) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[var(--pulse-border-subtle)]">
        {/* Category Pills Group */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            const count =
              cat === 'ALL'
                ? catalog.length
                : catalog.filter((i) => i.category === cat).length;
            const formattedLabel =
              CATEGORY_LABELS[cat] || cat.replace(/_/g, ' ');

            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                  isSelected
                    ? 'bg-[var(--pulse-primary)] text-white shadow-md shadow-[var(--pulse-primary)]/20'
                    : 'bg-[var(--pulse-surface-hover)] text-[var(--pulse-text-primary)] hover:bg-[var(--pulse-border-subtle)] border border-[var(--pulse-border)]'
                }`}
              >
                {formattedLabel} <span className="opacity-75">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Search Input Box */}
        <div className="relative min-w-[240px] sm:w-72">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search integrations..."
            className="w-full bg-[var(--pulse-surface-hover)] border border-[var(--pulse-border)] rounded-lg pl-9 pr-4 py-2 text-sm text-[var(--pulse-text-primary)] placeholder:text-[var(--pulse-text-muted)] focus:outline-none focus:border-[var(--pulse-primary)] focus:ring-1 focus:ring-[var(--pulse-primary)] transition-all"
          />
          <Search className="w-4 h-4 text-[var(--pulse-text-muted)] absolute left-3 top-2.5 pointer-events-none" />
        </div>
      </div>

      {/* 3. Cards Grid */}
      {filteredCatalog.length === 0 ? (
        <div className="p-12 text-center border border-dashed border-[var(--pulse-border-subtle)] rounded-2xl bg-[var(--pulse-surface)]">
          <div className="text-4xl mb-3">🔌</div>
          <p className="text-sm font-medium text-[var(--pulse-text)]">No apps match that search.</p>
          <p className="text-xs text-[var(--pulse-text-secondary)] mt-1">Try a different term or browse all categories.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredCatalog.map((item) => {
            const connection = connections.find(
              (c) => c.integrationKey === item.key
            );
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
