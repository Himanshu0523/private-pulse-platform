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
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-5 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-2 sm:space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <span className="bg-white/20 backdrop-blur-md text-white border border-white/30 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> AI Knowledge Engine
              </span>
              {quota && (
                <span className="px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 bg-white/15 backdrop-blur-md text-white/90 border border-white/25">
                  {quota.tier === 'paid' ? <Crown className="w-3.5 h-3.5 text-amber-300" /> : <HardDrive className="w-3.5 h-3.5" />}
                  {quota.tier === 'paid' ? 'Paid Tier (Unlimited)' : `Free Tier (${usedKB} / 50 KB)`}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Knowledge Hub & Memory
            </h1>
            <p className="text-white/85 text-xs sm:text-sm leading-relaxed">
              Automatically extract decisions, processes, and code snippets from team chat into a live searchable wiki.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => {
                fetchConversations();
                setShowIndexModal(true);
              }}
              className="w-full sm:w-auto bg-white text-primary hover:bg-slate-50 font-semibold px-4 sm:px-5 py-2.5 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 text-xs sm:text-sm active:scale-95"
            >
              <Zap className="w-4 h-4 text-primary" /> Auto-Index Discussion
            </button>
          </div>
        </div>
        <BookOpen className="absolute -right-8 -bottom-8 h-48 sm:h-64 w-48 sm:w-64 text-white/10 pointer-events-none" />
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto rounded-2xl bg-surface2 p-1.5 scrollbar-none flex-nowrap w-full">
        <button
          onClick={() => setActiveTab('wiki')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 sm:flex-1 ${
            activeTab === 'wiki'
              ? 'bg-gradient-to-r from-primary to-primaryHover text-white shadow-md shadow-primary/20'
              : 'bg-transparent text-muted hover:bg-surface hover:text-text'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>Wiki Base</span>
        </button>

        <button
          onClick={() => setActiveTab('experts')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 sm:flex-1 ${
            activeTab === 'experts'
              ? 'bg-gradient-to-r from-primary to-primaryHover text-white shadow-md shadow-primary/20'
              : 'bg-transparent text-muted hover:bg-surface hover:text-text'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span>Expert Finder</span>
        </button>

        <button
          onClick={() => setActiveTab('alerts')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 sm:flex-1 ${
            activeTab === 'alerts'
              ? 'bg-gradient-to-r from-primary to-primaryHover text-white shadow-md shadow-primary/20'
              : 'bg-transparent text-muted hover:bg-surface hover:text-text'
          }`}
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>Staleness Monitor</span>
          {alerts.length > 0 && (
            <span className="bg-amber-500 text-black font-bold text-[10px] px-1.5 py-0.5 rounded-full ml-1 shrink-0">
              {alerts.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('quota')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 sm:flex-1 ${
            activeTab === 'quota'
              ? 'bg-gradient-to-r from-primary to-primaryHover text-white shadow-md shadow-primary/20'
              : 'bg-transparent text-muted hover:bg-surface hover:text-text'
          }`}
        >
          <HardDrive className="w-4 h-4 shrink-0" />
          <span>Storage & Quota</span>
        </button>
      </div>

      {/* TAB 1: Wiki Knowledge Base */}
      {activeTab === 'wiki' && (
        <div className="space-y-4 sm:space-y-6">
          {/* Search & Category Filter Controls */}
          <div className="flex flex-col md:flex-row gap-3 sm:gap-4 justify-between items-stretch md:items-center bg-surface border border-border p-3 sm:p-4 rounded-2xl shadow-sm">
            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input
                type="text"
                placeholder="Search extracted decisions, processes, code snippets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-surface2 border border-border/80 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm focus:outline-none focus:border-primary transition-all text-text placeholder:text-muted"
              />
            </form>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
              <Filter className="w-3.5 h-3.5 text-muted shrink-0 ml-1" />
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-primary text-white shadow-sm'
                      : 'bg-surface2 text-muted hover:text-text hover:bg-surface2/80'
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
              <RefreshCw className="w-8 h-8 text-primary animate-spin" />
            </div>
          ) : articles.length === 0 ? (
            <div className="text-center py-16 bg-surface border border-dashed border-border rounded-2xl p-6 sm:p-8 space-y-4">
              <BookOpen className="w-12 h-12 text-muted mx-auto opacity-50" />
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-semibold">No Knowledge Articles Found</h3>
                <p className="text-xs sm:text-sm text-muted max-w-md mx-auto">
                  Click "Auto-Index Discussion" to automatically analyze team conversation chat and build structured articles.
                </p>
              </div>
              <button
                onClick={() => {
                  fetchConversations();
                  setShowIndexModal(true);
                }}
                className="bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all inline-flex items-center gap-2"
              >
                <Zap className="w-4 h-4" /> Index First Conversation
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {articles.map((article) => (
                <div
                  key={article._id}
                  onClick={() => setSelectedArticle(article)}
                  className="group relative bg-surface border border-border/80 hover:border-primary/50 p-5 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-4"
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
                        <span className="bg-red-500/20 text-red-400 border border-red-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Deprecated
                        </span>
                      ) : (
                        <span className="text-[10px] text-muted flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {new Date(article.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold group-hover:text-primary transition-colors line-clamp-2">
                      {article.title}
                    </h3>

                    <p className="text-sm text-muted line-clamp-3 leading-relaxed">
                      {article.summary || article.content.substring(0, 150)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs text-muted">
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-primary" />
                      <span>{article.contributors?.length || 1} Contributors</span>
                    </div>

                    <span className="text-primary font-medium group-hover:translate-x-1 transition-transform flex items-center gap-1">
                      Read Article <ArrowRight className="w-3.5 h-3.5" />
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
          <div className="bg-surface border border-border p-6 rounded-2xl shadow-lg space-y-4 max-w-3xl mx-auto text-center">
            <Users className="w-10 h-10 text-primary mx-auto" />
            <h2 className="text-xl font-bold">Team Expert & Knowledge Finder</h2>
            <p className="text-sm text-muted">
              Ask "Who knows about Authentication?", "Who worked on WebSockets?", or search any technical domain.
            </p>

            <form onSubmit={handleExpertSearch} className="flex gap-3 max-w-xl mx-auto">
              <input
                type="text"
                placeholder="Enter topic e.g. MongoDB, WebRTC, Security..."
                value={expertQuery}
                onChange={(e) => setExpertQuery(e.target.value)}
                className="flex-1 bg-surface2 border border-border/80 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary transition-all"
              />
              <button
                type="submit"
                disabled={loadingExperts}
                className="bg-primary hover:bg-primary/90 text-white font-semibold px-5 py-2.5 rounded-xl shadow-md transition-all flex items-center gap-2 text-sm"
              >
                {loadingExperts ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Find Experts
              </button>
            </form>
          </div>

          {/* Expert Cards Grid */}
          {experts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {experts.map((exp, idx) => (
                <div key={idx} className="bg-surface border border-border p-5 rounded-2xl shadow-md space-y-4 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/20 text-primary border border-primary/30 font-bold flex items-center justify-center text-lg">
                        {exp.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-base">{exp.name}</h4>
                        <span className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                          {exp.matchPercentage}% Topic Match
                        </span>
                      </div>
                    </div>

                    <div className="text-xs space-y-1 bg-surface2 p-3 rounded-xl border border-border/60">
                      <div className="flex justify-between">
                        <span className="text-muted">Knowledge Articles:</span>
                        <span className="font-semibold">{exp.articlesAuthored}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">Chat Messages Contributed:</span>
                        <span className="font-semibold">{exp.messagesCount}</span>
                      </div>
                    </div>

                    {exp.sampleQuote && (
                      <p className="text-xs text-muted italic bg-surface2/50 p-2.5 rounded-lg border border-border/40">
                        "{exp.sampleQuote}"
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {exp.topics.map((t, i) => (
                        <span key={i} className="text-[11px] bg-primary/10 text-primary px-2 py-0.5 rounded-md border border-primary/20">
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <a
                    href={`/chat`}
                    className="w-full text-center bg-surface2 hover:bg-primary/20 hover:text-primary text-text text-xs font-semibold py-2 rounded-xl border border-border transition-all flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Direct Message Expert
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
          <div className="bg-surface border border-border p-6 rounded-2xl shadow-lg space-y-2">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-400" /> Auto-Deprecation & Staleness Monitor
            </h2>
            <p className="text-sm text-muted">
              Decisions and processes older than 30-60 days are flagged automatically to prevent outdated team practices.
            </p>
          </div>

          {loadingAlerts ? (
            <div className="flex items-center justify-center py-16">
              <RefreshCw className="w-8 h-8 text-primary animate-spin" />
            </div>
          ) : alerts.length === 0 ? (
            <div className="text-center py-12 bg-surface border border-border rounded-2xl p-6">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
              <h4 className="font-bold">All Knowledge Base Articles Are Up-To-Date!</h4>
              <p className="text-xs text-muted">No stale or deprecated decisions require review at this time.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map((item) => (
                <div
                  key={item.articleId}
                  className="bg-surface border border-amber-500/30 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-amber-500/20 text-amber-400 text-xs font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30">
                        {item.category}
                      </span>
                      <h4 className="font-bold text-sm">{item.title}</h4>
                    </div>
                    <p className="text-xs text-muted">{item.alertReason}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleVerify(item.articleId)}
                      className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify Up-to-Date
                    </button>
                    <button
                      onClick={() => handleDeprecate(item.articleId)}
                      className="bg-red-500/20 text-red-300 border border-red-500/40 hover:bg-red-500/30 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Mark Deprecated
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
          <div className="bg-surface border border-border p-4 sm:p-6 rounded-2xl shadow-xl space-y-4 sm:space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2 text-text">
                  <HardDrive className="w-5 h-5 text-primary shrink-0" /> Workspace Indexing Storage Quota
                </h2>
                <p className="text-xs sm:text-sm text-muted">
                  Free Tier includes 50 KB / month. Paid Tier provides unlimited indexing storage & 7-day auto refresh.
                </p>
              </div>

              <button
                onClick={handleToggleTier}
                className={`px-4 sm:px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-lg shrink-0 self-start sm:self-auto ${
                  quota?.tier === 'paid'
                    ? 'bg-surface2 text-muted border border-border hover:bg-surface2/80'
                    : 'bg-gradient-to-r from-amber-500 to-amber-600 text-black hover:from-amber-400 hover:to-amber-500 shadow-amber-500/20'
                }`}
              >
                <Crown className="w-4 h-4 shrink-0" />
                <span>{quota?.tier === 'paid' ? 'Downgrade to Free Tier' : 'Upgrade to Paid Tier (Unlimited)'}</span>
              </button>
            </div>

            {/* Storage Meter */}
            <div className="space-y-2 bg-surface2 p-4 sm:p-5 rounded-xl border border-border/80">
              <div className="flex justify-between text-xs sm:text-sm font-semibold text-text">
                <span>Monthly Storage Used</span>
                <span>
                  {usedKB} KB / {limitKB}
                </span>
              </div>

              <div className="w-full bg-background rounded-full h-3 overflow-hidden border border-border">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    usagePercentage > 90 ? 'bg-red-500' : usagePercentage > 75 ? 'bg-amber-500' : 'bg-primary'
                  }`}
                  style={{ width: `${usagePercentage}%` }}
                />
              </div>

              <p className="text-[11px] sm:text-xs text-muted pt-1">
                {quota?.tier === 'paid'
                  ? '⚡ Paid Tier active: Auto-indexing will refresh every 7 days automatically.'
                  : `Free tier resets monthly. You have used ${usagePercentage}% of your 50 KB quota.`}
              </p>
            </div>

            {/* Paid Tier Feature Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 pt-1 sm:pt-2">
              <div className="bg-surface2/50 border border-border p-4 rounded-xl space-y-2">
                <h4 className="font-bold text-xs sm:text-sm flex items-center gap-2 text-text">
                  <HardDrive className="w-4 h-4 text-muted shrink-0" /> Free Tier
                </h4>
                <ul className="text-xs text-muted space-y-1.5">
                  <li className="flex items-center gap-2">✓ 50 KB Monthly Indexing Quota</li>
                  <li className="flex items-center gap-2">✓ AI Discussion Auto-Extraction</li>
                  <li className="flex items-center gap-2">✓ Searchable Team Wiki Base</li>
                </ul>
              </div>

              <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl space-y-2">
                <h4 className="font-bold text-xs sm:text-sm text-amber-500 dark:text-amber-400 flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" /> Paid Tier ($19/mo)
                </h4>
                <ul className="text-xs text-amber-700 dark:text-amber-200/80 space-y-1.5">
                  <li className="flex items-center gap-2">⚡ Unlimited Storage Quota</li>
                  <li className="flex items-center gap-2">⚡ 7-Day Auto-Refresh Background Indexing</li>
                  <li className="flex items-center gap-2">⚡ Priority Groq AI Extraction & Expert Matching</li>
                </ul>
                {quota?.tier === 'paid' && (
                  <button
                    onClick={handleAutoRefresh}
                    className="mt-3 w-full bg-amber-500 text-black font-bold py-2 rounded-lg text-xs hover:bg-amber-400 transition-all flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" /> Trigger 7-Day Auto-Refresh Now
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
          <div className="relative z-10 w-full max-w-2xl bg-surface border-l border-border h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-300 overflow-hidden">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border bg-surface/90 backdrop-blur-md shrink-0">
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
                  className="text-muted hover:text-text bg-surface2 hover:bg-surface2/80 p-2 rounded-xl transition-all flex items-center gap-1.5 text-xs font-medium"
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
                <h2 className="text-xl sm:text-2xl font-extrabold text-text tracking-tight leading-snug">
                  {selectedArticle.title}
                </h2>
                <div className="flex items-center gap-3 text-xs text-muted flex-wrap">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-primary" /> Created {new Date(selectedArticle.createdAt).toLocaleDateString()}
                  </span>
                  {selectedArticle.isDeprecated && selectedArticle.deprecationReason && (
                    <span className="text-amber-500 font-medium">
                      • Reason: {selectedArticle.deprecationReason}
                    </span>
                  )}
                </div>
              </div>

              {selectedArticle.summary && (
                <div className="p-3.5 sm:p-4 rounded-xl bg-primary/5 border border-primary/20 text-xs sm:text-sm text-text/90 italic leading-relaxed">
                  <strong className="text-primary font-semibold not-italic block mb-1">Executive Summary:</strong>
                  {selectedArticle.summary}
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase text-muted tracking-wider">Document Content</h4>
                <div className="bg-surface2/60 border border-border/70 p-4 sm:p-5 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-sans text-text">
                  {selectedArticle.content}
                </div>
              </div>

              {/* Contributors */}
              {selectedArticle.contributors?.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h4 className="text-xs font-bold uppercase text-muted tracking-wider">Key Contributors</h4>
                  <div className="flex items-center gap-2 flex-wrap">
                    {selectedArticle.contributors.map((c, i) => (
                      <span key={i} className="bg-surface2 border border-border px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 text-text">
                        <Users className="w-3.5 h-3.5 text-primary" /> {c.name || 'Team Member'}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 sm:p-5 border-t border-border bg-surface2/50 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                onClick={() => handleDelete(selectedArticle._id)}
                className="text-red-500 hover:text-red-600 text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto py-1 px-2 rounded-lg hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" /> Delete Article
              </button>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  onClick={() => handleVerify(selectedArticle._id)}
                  className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 active:scale-95"
                >
                  <CheckCircle2 className="w-4 h-4" /> Verify Up-to-Date
                </button>

                <button
                  onClick={() => handleDeprecate(selectedArticle._id)}
                  className="bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 active:scale-95"
                >
                  <XCircle className="w-4 h-4" /> Mark Deprecated
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INDEX CONVERSATION MODAL */}
      {showIndexModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-surface border border-border rounded-2xl max-w-lg w-full p-4 sm:p-6 space-y-4 sm:space-y-6 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-border/80 pb-3 sm:pb-4">
              <h3 className="font-extrabold text-base sm:text-lg flex items-center gap-2 text-text">
                <Zap className="w-5 h-5 text-primary shrink-0" /> Select Discussion to Index
              </h3>
              <button onClick={() => setShowIndexModal(false)} className="text-muted hover:text-text bg-surface2 p-1.5 rounded-lg">
                ✕
              </button>
            </div>

            <div className="space-y-2 sm:space-y-3">
              <label className="text-xs font-semibold text-muted uppercase">Choose Team Chat / Room</label>
              <select
                value={selectedConvoId}
                onChange={(e) => setSelectedConvoId(e.target.value)}
                className="w-full bg-surface2 border border-border rounded-xl p-2.5 sm:p-3 text-xs sm:text-sm text-text focus:outline-none focus:border-primary"
              >
                <option value="">-- Select active discussion --</option>
                {conversations.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name || c.title || `Chat ${c._id.substring(0, 8)}`}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted">
                Our AI model will extract decisions, step-by-step guides, gotchas, and code snippets automatically into knowledge base articles.
              </p>
            </div>

            <div className="flex justify-end gap-2 sm:gap-3 pt-2">
              <button
                onClick={() => setShowIndexModal(false)}
                className="px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-border text-muted hover:text-text"
              >
                Cancel
              </button>
              <button
                onClick={handleTriggerIndexing}
                disabled={!selectedConvoId || indexing}
                className="bg-primary hover:bg-primary/90 text-white px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 shadow-lg shadow-primary/20 disabled:opacity-50"
              >
                {indexing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {indexing ? 'Extracting...' : 'Start Auto-Indexing'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
