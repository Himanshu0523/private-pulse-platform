import { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  Search,
  Users,
  AlertTriangle,
  Zap,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Sparkles,
  ShieldAlert,
  ArrowRight,
  Filter,
  Trash2,
  MessageSquare,
  Clock,
  HardDrive,
  Crown,
} from 'lucide-react';
import { knowledgeService } from '@/services/knowledgeService';
import { useWorkspace } from '@/context/WorkspaceContext';
import api from '@/services/axios';

export default function KnowledgeHub() {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?._id;

  const [activeTab, setActiveTab] = useState('wiki'); // 'wiki' | 'experts' | 'alerts' | 'quota'
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Expert Finder State
  const [expertQuery, setExpertQuery] = useState('');
  const [experts, setExperts] = useState([]);
  const [loadingExperts, setLoadingExperts] = useState(false);

  // Deprecation Alerts State
  const [alerts, setAlerts] = useState([]);
  const [loadingAlerts, setLoadingAlerts] = useState(false);

  // Quota & Tier State
  const [quota, setQuota] = useState(null);

  // Modal / Reader State
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [showIndexModal, setShowIndexModal] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [selectedConvoId, setSelectedConvoId] = useState('');
  const [indexing, setIndexing] = useState(false);

  // Toast Notification
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const categories = ['All', 'Decisions', 'Processes', 'Lessons Learned', 'FAQs', 'Code Snippets'];

  // Fetch articles
  const fetchArticles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await knowledgeService.getArticles({
        workspaceId,
        query: searchQuery,
        category: selectedCategory,
      });
      setArticles(data.articles || []);
    } catch (err) {
      console.error('Failed to fetch articles:', err);
    } finally {
      setLoading(false);
    }
  }, [workspaceId, searchQuery, selectedCategory]);

  // Fetch quota
  const fetchQuota = useCallback(async () => {
    try {
      const data = await knowledgeService.getQuota({ workspaceId });
      setQuota(data.quota);
    } catch (err) {
      console.error('Failed to fetch quota:', err);
    }
  }, [workspaceId]);

  // Fetch alerts
  const fetchAlerts = useCallback(async () => {
    setLoadingAlerts(true);
    try {
      const data = await knowledgeService.getDeprecationAlerts({ workspaceId });
      setAlerts(data.alerts || []);
    } catch (err) {
      console.error('Failed to fetch alerts:', err);
    } finally {
      setLoadingAlerts(false);
    }
  }, [workspaceId]);

  // Fetch conversations for indexing modal
  const fetchConversations = useCallback(async () => {
    try {
      const res = await api.get('/conversations');
      setConversations(res.data.conversations || res.data || []);
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const timer = setTimeout(() => {
      if (active) {
        fetchArticles();
        fetchQuota();
        fetchAlerts();
      }
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [fetchArticles, fetchQuota, fetchAlerts]);

  // Handle Search
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchArticles();
  };

  // Expert Search
  const handleExpertSearch = async (e) => {
    e.preventDefault();
    if (!expertQuery.trim()) return;
    setLoadingExperts(true);
    try {
      const data = await knowledgeService.getExperts({ workspaceId, query: expertQuery });
      setExperts(data.experts || []);
    } catch {
      showToast('Failed to find experts', 'error');
    } finally {
      setLoadingExperts(false);
    }
  };

  // Trigger Conversation Indexing
  const handleTriggerIndexing = async () => {
    if (!selectedConvoId) return;
    setIndexing(true);
    try {
      const res = await knowledgeService.indexConversation({
        conversationId: selectedConvoId,
        workspaceId,
      });
      showToast(res.message || 'Auto-indexing completed!');
      setShowIndexModal(false);
      fetchArticles();
      fetchQuota();
    } catch (err) {
      showToast(err.message || 'Indexing failed', 'error');
    } finally {
      setIndexing(false);
    }
  };

  // Verify Article
  const handleVerify = async (articleId) => {
    try {
      await knowledgeService.verifyArticle(articleId);
      showToast('Article verified as up-to-date!');
      fetchArticles();
      fetchAlerts();
      if (selectedArticle && selectedArticle._id === articleId) {
        setSelectedArticle(prev => ({ ...prev, isDeprecated: false, deprecationAlert: '' }));
      }
    } catch {
      showToast('Failed to verify article', 'error');
    }
  };

  // Deprecate Article
  const handleDeprecate = async (articleId) => {
    const reason = prompt('Enter deprecation reason or update notes:');
    if (reason === null) return;

    try {
      await knowledgeService.deprecateArticle(articleId, reason);
      showToast('Article marked as deprecated.');
      fetchArticles();
      fetchAlerts();
      if (selectedArticle && selectedArticle._id === articleId) {
        setSelectedArticle(prev => ({ ...prev, isDeprecated: true, deprecationReason: reason }));
      }
    } catch {
      showToast('Failed to deprecate article', 'error');
    }
  };

  // Delete Article
  const handleDelete = async (articleId) => {
    if (!confirm('Are you sure you want to delete this knowledge article?')) return;
    try {
      await knowledgeService.deleteArticle(articleId);
      showToast('Article deleted');
      setSelectedArticle(null);
      fetchArticles();
    } catch {
      showToast('Failed to delete article', 'error');
    }
  };

  // Upgrade / Downgrade Tier
  const handleToggleTier = async () => {
    const targetTier = quota?.tier === 'paid' ? 'free' : 'paid';
    try {
      const res = await knowledgeService.updateTier({ workspaceId, tier: targetTier });
      setQuota(res.quota);
      showToast(`Tier updated to ${targetTier.toUpperCase()}!`);
    } catch {
      showToast('Failed to update tier', 'error');
    }
  };

  // Trigger Paid Tier 7-Day Auto Refresh
  const handleAutoRefresh = async () => {
    try {
      const res = await knowledgeService.autoRefresh({ workspaceId });
      showToast(res.message || 'Auto-refreshed Knowledge Base!');
      fetchArticles();
      fetchQuota();
    } catch (err) {
      showToast(err.message || 'Auto-refresh failed', 'error');
    }
  };

  // Category Icon Mapper
  const getCategoryBadge = (category) => {
    switch (category) {
      case 'Decisions':
        return 'bg-purple-500/15 text-purple-400 border-purple-500/30';
      case 'Processes':
        return 'bg-blue-500/15 text-blue-400 border-blue-500/30';
      case 'Lessons Learned':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'FAQs':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case 'Code Snippets':
        return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
      default:
        return 'bg-gray-500/15 text-gray-400 border-gray-500/30';
    }
  };

  const usedKB = quota ? (quota.monthlyUsedBytes / 1024).toFixed(1) : '0';
  const limitKB = quota?.tier === 'paid' ? 'Unlimited' : '50 KB';
  const usagePercentage = quota?.tier === 'paid' ? 15 : Math.min(100, Math.round((quota?.monthlyUsedBytes / (50 * 1024)) * 100));

  return (
    <div className="w-full max-w-7xl mx-auto min-h-full flex flex-col p-3 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 text-text animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl border backdrop-blur-xl flex items-center gap-3 text-sm font-medium transition-all duration-300 ${
            toast.type === 'error'
              ? 'bg-red-500/15 border-red-500/30 text-red-500 dark:text-red-300'
              : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
          }`}
        >
          {toast.type === 'error' ? <XCircle className="w-5 h-5 text-red-500" /> : <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Top Banner Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-900 via-[var(--pulse-primary)] to-emerald-800 p-5 sm:p-8 text-white shadow-xl border border-teal-500/30">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-2 sm:space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <span className="bg-white/15 backdrop-blur-md text-white border border-white/20 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> AI-Powered
              </span>
              {quota && (
                <span className="px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 bg-white/15 backdrop-blur-md text-white border border-white/20 shadow-xs">
                  {quota.tier === 'paid' ? <Crown className="w-3.5 h-3.5 text-amber-300" /> : <HardDrive className="w-3.5 h-3.5 text-teal-200" />}
                  {quota.tier === 'paid' ? 'Unlimited storage' : `${usedKB} of 50 KB used`}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Knowledge
            </h1>
            <p className="text-teal-50/90 text-xs sm:text-sm leading-relaxed max-w-xl">
              Save decisions, how-tos, and key takeaways from conversations into a searchable library.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => {
                fetchConversations();
                setShowIndexModal(true);
              }}
              className="w-full sm:w-auto bg-white text-[var(--pulse-primary-hover)] hover:bg-teal-50 font-bold px-4 sm:px-5 py-2.5 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 text-xs sm:text-sm active:scale-95 cursor-pointer"
            >
              <Zap className="w-4 h-4 text-[var(--pulse-primary)]" /> Save from a chat
            </button>
          </div>
        </div>
        <BookOpen className="absolute -right-8 -bottom-8 h-48 sm:h-64 w-48 sm:w-64 text-white/10 pointer-events-none" />
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto rounded-2xl bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] p-1.5 scrollbar-none flex-nowrap w-full">
        <button
          onClick={() => setActiveTab('wiki')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 sm:flex-1 cursor-pointer ${
            activeTab === 'wiki'
              ? 'bg-[var(--pulse-primary)] text-white shadow-md shadow-[var(--pulse-primary)]/20'
              : 'bg-transparent text-[var(--pulse-text-muted)] hover:bg-[var(--pulse-surface-hover)] hover:text-[var(--pulse-text)]'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>Articles</span>
        </button>

        <button
          onClick={() => setActiveTab('experts')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 sm:flex-1 cursor-pointer ${
            activeTab === 'experts'
              ? 'bg-[var(--pulse-primary)] text-white shadow-md shadow-[var(--pulse-primary)]/20'
              : 'bg-transparent text-[var(--pulse-text-muted)] hover:bg-[var(--pulse-surface-hover)] hover:text-[var(--pulse-text)]'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span>Find an expert</span>
        </button>

        <button
          onClick={() => setActiveTab('alerts')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 sm:flex-1 cursor-pointer ${
            activeTab === 'alerts'
              ? 'bg-[var(--pulse-primary)] text-white shadow-md shadow-[var(--pulse-primary)]/20'
              : 'bg-transparent text-[var(--pulse-text-muted)] hover:bg-[var(--pulse-surface-hover)] hover:text-[var(--pulse-text)]'
          }`}
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>Needs a refresh</span>
          {alerts.length > 0 && (
            <span className="bg-amber-500 text-black font-bold text-[10px] px-1.5 py-0.5 rounded-full ml-1 shrink-0">
              {alerts.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('quota')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 sm:flex-1 cursor-pointer ${
            activeTab === 'quota'
              ? 'bg-[var(--pulse-primary)] text-white shadow-md shadow-[var(--pulse-primary)]/20'
              : 'bg-transparent text-[var(--pulse-text-muted)] hover:bg-[var(--pulse-surface-hover)] hover:text-[var(--pulse-text)]'
          }`}
        >
          <HardDrive className="w-4 h-4 shrink-0" />
          <span>Storage</span>
        </button>
      </div>

      {/* TAB 1: Wiki Knowledge Base */}
      {activeTab === 'wiki' && (
        <div className="space-y-4 sm:space-y-6">
          {/* Search & Category Filter Controls */}
          <div className="flex flex-col md:flex-row gap-3 sm:gap-4 justify-between items-stretch md:items-center bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] p-3 sm:p-4 rounded-2xl shadow-2xs">
            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--pulse-text-muted)]" />
              <input
                type="text"
                placeholder="Search decisions, how-tos, and tips..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[var(--pulse-surface2)] border border-[var(--pulse-border-subtle)] rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm focus:outline-none focus:border-[var(--pulse-primary)] transition-all text-[var(--pulse-text)] placeholder:text-[var(--pulse-text-muted)]"
              />
            </form>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
              <Filter className="w-3.5 h-3.5 text-[var(--pulse-text-muted)] shrink-0 ml-1" />
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[var(--pulse-primary)] text-white shadow-sm'
                      : 'bg-[var(--pulse-surface2)] text-[var(--pulse-text-muted)] hover:text-[var(--pulse-text)] hover:bg-[var(--pulse-surface-hover)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Articles Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <RefreshCw className="w-8 h-8 text-[var(--pulse-primary)] animate-spin" />
            </div>
          ) : articles.length === 0 ? (
            <div className="text-center py-16 bg-[var(--pulse-surface)] border border-dashed border-[var(--pulse-border-subtle)] rounded-2xl p-6 sm:p-8 space-y-4">
              <BookOpen className="w-12 h-12 text-[var(--pulse-text-muted)] mx-auto opacity-50" />
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-semibold text-[var(--pulse-text)]">Nothing saved yet</h3>
                <p className="text-xs sm:text-sm text-[var(--pulse-text-muted)] max-w-md mx-auto">
                  Pulse can read your team chats and turn decisions, how-tos, and FAQs into searchable articles. Try it with your first conversation.
                </p>
              </div>
              <button
                onClick={() => {
                  fetchConversations();
                  setShowIndexModal(true);
                }}
                className="bg-[var(--pulse-primary)]/10 text-[var(--pulse-primary)] border border-[var(--pulse-primary)]/20 hover:bg-[var(--pulse-primary)]/20 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all inline-flex items-center gap-2 cursor-pointer"
              >
                <Zap className="w-4 h-4" /> Save from a chat
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {articles.map((article) => (
                <div
                  key={article._id}
                  onClick={() => setSelectedArticle(article)}
                  className="group relative bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] hover:border-[var(--pulse-primary)]/50 p-5 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getCategoryBadge(
                          article.category
                        )}`}
                      >
                        {article.category}
                      </span>
                      {article.isDeprecated ? (
                        <span className="bg-red-500/15 text-red-500 dark:text-red-400 border border-red-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Deprecated
                        </span>
                      ) : (
                        <span className="text-[10px] text-[var(--pulse-text-muted)] flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {new Date(article.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-[var(--pulse-text)] group-hover:text-[var(--pulse-primary)] transition-colors line-clamp-2">
                      {article.title}
                    </h3>

                    <p className="text-sm text-[var(--pulse-text-muted)] line-clamp-3 leading-relaxed">
                      {article.summary || article.content.substring(0, 150)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[var(--pulse-border-subtle)] flex items-center justify-between text-xs text-[var(--pulse-text-muted)]">
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-[var(--pulse-primary)]" />
                      <span>{article.contributors?.length || 1} Contributors</span>
                    </div>

                    <span className="text-[var(--pulse-primary)] font-medium group-hover:translate-x-1 transition-transform flex items-center gap-1">
                      Read article <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Expert Finder ("Who Knows About X?") */}
      {activeTab === 'experts' && (
        <div className="space-y-6">
          <div className="bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] p-6 sm:p-8 rounded-2xl shadow-sm space-y-4 max-w-3xl mx-auto text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--pulse-primary)]/10 text-[var(--pulse-primary)] flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-[var(--pulse-text)]">Find a teammate who knows the answer</h2>
            <p className="text-sm text-[var(--pulse-text-muted)] max-w-lg mx-auto">
              Search by topic, feature, or tool to find who has the most context on your team.
            </p>

            <form onSubmit={handleExpertSearch} className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto pt-2">
              <input
                type="text"
                placeholder="e.g. Design, Mobile, Billing, Auth, APIs..."
                value={expertQuery}
                onChange={(e) => setExpertQuery(e.target.value)}
                className="flex-1 bg-[var(--pulse-surface2)] border border-[var(--pulse-border-subtle)] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--pulse-primary)] transition-all text-[var(--pulse-text)] placeholder:text-[var(--pulse-text-muted)]"
              />
              <button
                type="submit"
                disabled={loadingExperts}
                className="bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-semibold px-5 py-2.5 rounded-xl shadow-md shadow-[var(--pulse-primary)]/20 transition-all flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-60"
              >
                {loadingExperts ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Find teammates
              </button>
            </form>
          </div>

          {/* Expert Cards Grid */}
          {experts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {experts.map((exp, idx) => (
                <div key={idx} className="bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] p-5 rounded-2xl shadow-sm space-y-4 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-[var(--pulse-primary)]/15 text-[var(--pulse-primary)] border border-[var(--pulse-primary)]/30 font-bold flex items-center justify-center text-lg shrink-0">
                        {exp.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-base text-[var(--pulse-text)]">{exp.name}</h4>
                        <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                          {exp.matchPercentage}% Topic Match
                        </span>
                      </div>
                    </div>

                    <div className="text-xs space-y-1 bg-[var(--pulse-surface2)] p-3 rounded-xl border border-[var(--pulse-border-subtle)] text-[var(--pulse-text-muted)]">
                      <div className="flex justify-between">
                        <span>Articles authored:</span>
                        <span className="font-semibold text-[var(--pulse-text)]">{exp.articlesAuthored}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Chat messages:</span>
                        <span className="font-semibold text-[var(--pulse-text)]">{exp.messagesCount}</span>
                      </div>
                    </div>

                    {exp.sampleQuote && (
                      <p className="text-xs text-[var(--pulse-text-muted)] italic bg-[var(--pulse-surface2)]/60 p-2.5 rounded-lg border border-[var(--pulse-border-subtle)]">
                        "{exp.sampleQuote}"
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {exp.topics.map((t, i) => (
                        <span key={i} className="text-[11px] bg-[var(--pulse-primary)]/10 text-[var(--pulse-primary)] px-2 py-0.5 rounded-md border border-[var(--pulse-primary)]/20">
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <a
                    href={`/chat`}
                    className="w-full text-center bg-[var(--pulse-surface2)] hover:bg-[var(--pulse-primary)]/15 hover:text-[var(--pulse-primary)] text-[var(--pulse-text)] text-xs font-semibold py-2 rounded-xl border border-[var(--pulse-border-subtle)] transition-all flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Message {exp.name.split(' ')[0]}
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Auto-Deprecation Alerts */}
      {activeTab === 'alerts' && (
        <div className="space-y-6">
          <div className="bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] p-6 rounded-2xl shadow-sm space-y-2">
            <h2 className="text-xl font-bold flex items-center gap-2 text-[var(--pulse-text)]">
              <ShieldAlert className="w-5 h-5 text-amber-500" /> Outdated Content Review
            </h2>
            <p className="text-sm text-[var(--pulse-text-muted)]">
              Decisions and guides older than 30–60 days are flagged so your team can verify they are still accurate.
            </p>
          </div>

          {loadingAlerts ? (
            <div className="flex items-center justify-center py-16">
              <RefreshCw className="w-8 h-8 text-[var(--pulse-primary)] animate-spin" />
            </div>
          ) : alerts.length === 0 ? (
            <div className="text-center py-12 bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] rounded-2xl p-6">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <h4 className="font-bold text-[var(--pulse-text)]">Everything is up to date</h4>
              <p className="text-xs text-[var(--pulse-text-muted)] mt-1">No articles need review right now.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map((item) => (
                <div
                  key={item.articleId}
                  className="bg-[var(--pulse-surface)] border border-amber-500/30 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30">
                        {item.category}
                      </span>
                      <h4 className="font-bold text-sm text-[var(--pulse-text)]">{item.title}</h4>
                    </div>
                    <p className="text-xs text-[var(--pulse-text-muted)]">{item.alertReason}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleVerify(item.articleId)}
                      className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify still accurate
                    </button>
                    <button
                      onClick={() => handleDeprecate(item.articleId)}
                      className="bg-red-500/15 text-red-600 dark:text-red-300 border border-red-500/30 hover:bg-red-500/25 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Mark outdated
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Storage Quota & Tier Settings */}
      {activeTab === 'quota' && (
        <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto w-full">
          <div className="bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] p-4 sm:p-6 rounded-2xl shadow-sm space-y-4 sm:space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2 text-[var(--pulse-text)]">
                  <HardDrive className="w-5 h-5 text-[var(--pulse-primary)] shrink-0" /> Knowledge Storage
                </h2>
                <p className="text-xs sm:text-sm text-[var(--pulse-text-muted)]">
                  Free tier includes 50 KB per month. Paid tier provides unlimited storage and automated 7-day refreshes.
                </p>
              </div>

              <button
                onClick={handleToggleTier}
                className={`px-4 sm:px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-sm shrink-0 self-start sm:self-auto cursor-pointer ${
                  quota?.tier === 'paid'
                    ? 'bg-[var(--pulse-surface2)] text-[var(--pulse-text-muted)] border border-[var(--pulse-border-subtle)] hover:bg-[var(--pulse-surface-hover)]'
                    : 'bg-gradient-to-r from-amber-500 to-amber-600 text-black hover:from-amber-400 hover:to-amber-500 shadow-amber-500/20'
                }`}
              >
                <Crown className="w-4 h-4 shrink-0" />
                <span>{quota?.tier === 'paid' ? 'Switch to Free tier' : 'Upgrade to Unlimited'}</span>
              </button>
            </div>

            {/* Storage Meter */}
            <div className="space-y-2 bg-[var(--pulse-surface2)] p-4 sm:p-5 rounded-xl border border-[var(--pulse-border-subtle)]">
              <div className="flex justify-between text-xs sm:text-sm font-semibold text-[var(--pulse-text)]">
                <span>Monthly storage used</span>
                <span>
                  {usedKB} KB / {limitKB}
                </span>
              </div>

              <div className="w-full bg-[var(--pulse-surface)] rounded-full h-3 overflow-hidden border border-[var(--pulse-border-subtle)]">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    usagePercentage > 90 ? 'bg-red-500' : usagePercentage > 75 ? 'bg-amber-500' : 'bg-[var(--pulse-primary)]'
                  }`}
                  style={{ width: `${usagePercentage}%` }}
                />
              </div>

              <p className="text-[11px] sm:text-xs text-[var(--pulse-text-muted)] pt-1">
                {quota?.tier === 'paid'
                  ? '⚡ Unlimited plan active: Knowledge articles refresh every 7 days automatically.'
                  : `Free tier resets monthly. You have used ${usagePercentage}% of your 50 KB quota.`}
              </p>
            </div>

            {/* Feature Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 pt-1 sm:pt-2">
              <div className="bg-[var(--pulse-surface2)]/50 border border-[var(--pulse-border-subtle)] p-4 rounded-xl space-y-2">
                <h4 className="font-bold text-xs sm:text-sm flex items-center gap-2 text-[var(--pulse-text)]">
                  <HardDrive className="w-4 h-4 text-[var(--pulse-text-muted)] shrink-0" /> Free Plan
                </h4>
                <ul className="text-xs text-[var(--pulse-text-muted)] space-y-1.5">
                  <li className="flex items-center gap-2">✓ 50 KB monthly indexing</li>
                  <li className="flex items-center gap-2">✓ AI discussion extraction</li>
                  <li className="flex items-center gap-2">✓ Searchable team library</li>
                </ul>
              </div>

              <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl space-y-2">
                <h4 className="font-bold text-xs sm:text-sm text-amber-600 dark:text-amber-400 flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" /> Unlimited Plan ($19/mo)
                </h4>
                <ul className="text-xs text-amber-700 dark:text-amber-200/80 space-y-1.5">
                  <li className="flex items-center gap-2">⚡ Unlimited storage quota</li>
                  <li className="flex items-center gap-2">⚡ Automatic 7-day library refreshes</li>
                  <li className="flex items-center gap-2">⚡ Faster AI extraction & expert matching</li>
                </ul>
                {quota?.tier === 'paid' && (
                  <button
                    onClick={handleAutoRefresh}
                    className="mt-3 w-full bg-amber-500 text-black font-bold py-2 rounded-lg text-xs hover:bg-amber-400 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" /> Refresh library now
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ARTICLE SLIDE-IN DRAWER READER */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          {/* Backdrop click dismiss */}
          <div className="fixed inset-0" onClick={() => setSelectedArticle(null)} />

          {/* Sliding Panel */}
          <div className="relative z-10 w-full max-w-2xl bg-[var(--pulse-surface)] border-l border-[var(--pulse-border-subtle)] h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-300 overflow-hidden">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/90 backdrop-blur-md shrink-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getCategoryBadge(selectedArticle.category)}`}>
                  {selectedArticle.category}
                </span>
                {selectedArticle.isDeprecated && (
                  <span className="bg-red-500/20 text-red-500 dark:text-red-400 border border-red-500/30 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Deprecated
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedArticle(null)}
                  className="text-[var(--pulse-text-muted)] hover:text-[var(--pulse-text)] bg-[var(--pulse-surface2)] hover:bg-[var(--pulse-surface-hover)] p-2 rounded-xl transition-all flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                  title="Close Reader"
                >
                  <span>Close</span>
                  <span className="text-base leading-none">✕</span>
                </button>
              </div>
            </div>

            {/* Drawer Body (Scrollable) */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              <div className="space-y-2">
                <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--pulse-text)] tracking-tight leading-snug">
                  {selectedArticle.title}
                </h2>
                <div className="flex items-center gap-3 text-xs text-[var(--pulse-text-muted)] flex-wrap">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[var(--pulse-primary)]" /> Created {new Date(selectedArticle.createdAt).toLocaleDateString()}
                  </span>
                  {selectedArticle.isDeprecated && selectedArticle.deprecationReason && (
                    <span className="text-amber-500 font-medium">
                      • Reason: {selectedArticle.deprecationReason}
                    </span>
                  )}
                </div>
              </div>

              {selectedArticle.summary && (
                <div className="p-3.5 sm:p-4 rounded-xl bg-[var(--pulse-primary)]/5 border border-[var(--pulse-primary)]/20 text-xs sm:text-sm text-[var(--pulse-text)]/90 italic leading-relaxed">
                  <strong className="text-[var(--pulse-primary)] font-semibold not-italic block mb-1">Summary:</strong>
                  {selectedArticle.summary}
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase text-[var(--pulse-text-muted)] tracking-wider">Document Content</h4>
                <div className="bg-[var(--pulse-surface2)] border border-[var(--pulse-border-subtle)] p-4 sm:p-5 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-sans text-[var(--pulse-text)]">
                  {selectedArticle.content}
                </div>
              </div>

              {/* Contributors */}
              {selectedArticle.contributors?.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h4 className="text-xs font-bold uppercase text-[var(--pulse-text-muted)] tracking-wider">Key Contributors</h4>
                  <div className="flex items-center gap-2 flex-wrap">
                    {selectedArticle.contributors.map((c, i) => (
                      <span key={i} className="bg-[var(--pulse-surface2)] border border-[var(--pulse-border-subtle)] px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 text-[var(--pulse-text)]">
                        <Users className="w-3.5 h-3.5 text-[var(--pulse-primary)]" /> {c.name || 'Team Member'}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 sm:p-5 border-t border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface2)] shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                onClick={() => handleDelete(selectedArticle._id)}
                className="text-red-500 hover:text-red-600 text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto py-1 px-2 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Delete article
              </button>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  onClick={() => handleVerify(selectedArticle._id)}
                  className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" /> Verify still accurate
                </button>

                <button
                  onClick={() => handleDeprecate(selectedArticle._id)}
                  className="bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" /> Mark outdated
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INDEX CONVERSATION MODAL */}
      {showIndexModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] rounded-2xl max-w-lg w-full p-4 sm:p-6 space-y-4 sm:space-y-6 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-[var(--pulse-border-subtle)] pb-3 sm:pb-4">
              <h3 className="font-extrabold text-base sm:text-lg flex items-center gap-2 text-[var(--pulse-text)]">
                <Zap className="w-5 h-5 text-[var(--pulse-primary)] shrink-0" /> Save discussion to Knowledge
              </h3>
              <button onClick={() => setShowIndexModal(false)} className="text-[var(--pulse-text-muted)] hover:text-[var(--pulse-text)] bg-[var(--pulse-surface2)] p-1.5 rounded-lg cursor-pointer">
                ✕
              </button>
            </div>

            <div className="space-y-2 sm:space-y-3">
              <label className="text-xs font-semibold text-[var(--pulse-text-muted)] uppercase">Choose chat or room</label>
              <select
                value={selectedConvoId}
                onChange={(e) => setSelectedConvoId(e.target.value)}
                className="w-full bg-[var(--pulse-surface2)] border border-[var(--pulse-border-subtle)] rounded-xl p-2.5 sm:p-3 text-xs sm:text-sm text-[var(--pulse-text)] focus:outline-none focus:border-[var(--pulse-primary)]"
              >
                <option value="">-- Select active discussion --</option>
                {conversations.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name || c.title || `Chat ${c._id.substring(0, 8)}`}
                  </option>
                ))}
              </select>
              <p className="text-xs text-[var(--pulse-text-muted)]">
                Pulse will automatically extract decisions, step-by-step guides, and key takeaways into a searchable article.
              </p>
            </div>

            <div className="flex justify-end gap-2 sm:gap-3 pt-2">
              <button
                onClick={() => setShowIndexModal(false)}
                className="px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-[var(--pulse-border-subtle)] text-[var(--pulse-text-muted)] hover:text-[var(--pulse-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleTriggerIndexing}
                disabled={!selectedConvoId || indexing}
                className="bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 shadow-lg shadow-[var(--pulse-primary)]/20 disabled:opacity-50 cursor-pointer"
              >
                {indexing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {indexing ? 'Extracting...' : 'Save to library'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

