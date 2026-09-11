import React, { useState, useEffect } from 'react';
import {
  getChannelEmailBridge,
  activateChannelEmailBridge,
  deactivateChannelEmailBridge,
  updateChannelEmailBridgePolicy,
} from '../api/emailBridge';

export default function ChannelEmailBridgeModal({
  conversation,
  workspaceId,
  onClose,
}) {
  const channelId = conversation?._id;
  const channelName = conversation?.groupName || conversation?.name || 'Channel';

  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [bridgeInfo, setBridgeInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Policy Form State
  const [allowedDomains, setAllowedDomains] = useState('');
  const [blockedDomains, setBlockedDomains] = useState('');
  const [spamThreshold, setSpamThreshold] = useState(5.0);
  const [isSavingPolicy, setIsSavingPolicy] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function fetchInfo() {
      if (!channelId) return;
      try {
        setLoading(true);
        setError(null);
        const data = await getChannelEmailBridge(channelId);
        if (mounted && data) {
          setBridgeInfo(data);
          if (data.policy) {
            setAllowedDomains(data.policy.allowedSenderDomains?.join(', ') || '');
            setBlockedDomains(data.policy.blockedSenderDomains?.join(', ') || '');
            setSpamThreshold(data.policy.spamScoreThreshold ?? 5.0);
          }
        }
      } catch (err) {
        if (mounted) {
          setError(err.response?.data?.error || err.message || 'Failed to load email bridge');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchInfo();
    return () => {
      mounted = false;
    };
  }, [channelId]);

  const handleActivate = async () => {
    try {
      setActing(true);
      setError(null);
      const wsId = workspaceId || conversation?.workspaceId || 'default';
      const result = await activateChannelEmailBridge(channelId, wsId);
      setBridgeInfo((prev) => ({
        ...prev,
        emailAddress: result.emailAddress,
        isActive: result.isActive,
        channelId: result.channelId,
      }));
      setSuccessMsg('Email address created and bridge activated!');
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to activate email bridge');
    } finally {
      setActing(false);
    }
  };

  const handleDeactivate = async () => {
    if (!window.confirm('Are you sure you want to deactivate the email bridge? Emails sent to this address will be dropped.')) {
      return;
    }
    try {
      setActing(true);
      setError(null);
      await deactivateChannelEmailBridge(channelId);
      setBridgeInfo((prev) => (prev ? { ...prev, isActive: false } : null));
      setSuccessMsg('Email bridge deactivated');
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to deactivate email bridge');
    } finally {
      setActing(false);
    }
  };

  const handleCopy = () => {
    if (!bridgeInfo?.emailAddress) return;
    navigator.clipboard.writeText(bridgeInfo.emailAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    try {
      setIsSavingPolicy(true);
      setError(null);
      const allowedArr = allowedDomains
        .split(',')
        .map((d) => d.trim().toLowerCase())
        .filter(Boolean);
      const blockedArr = blockedDomains
        .split(',')
        .map((d) => d.trim().toLowerCase())
        .filter(Boolean);

      const updated = await updateChannelEmailBridgePolicy(channelId, {
        allowedSenderDomains: allowedArr,
        blockedSenderDomains: blockedArr,
        spamScoreThreshold: parseFloat(spamThreshold),
      });

      setBridgeInfo((prev) => ({ ...prev, policy: updated.policy }));
      setSuccessMsg('Security policies updated successfully!');
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to update policy');
    } finally {
      setIsSavingPolicy(false);
    }
  };

  const isActive = bridgeInfo?.isActive && bridgeInfo?.emailAddress;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-surface dark:bg-slate-900 border border-border dark:border-slate-800 w-full max-w-lg rounded-2xl p-6 shadow-2xl relative text-text dark:text-slate-100 max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-surface2 dark:hover:bg-slate-800 text-muted transition-colors"
          aria-label="Close"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Title */}
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Channel Email Bridge</h3>
            <p className="text-xs text-slate-400">Post inbound emails directly to #{channelName}</p>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="my-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-rose-400 font-bold ml-2">✕</button>
          </div>
        )}

        {successMsg && (
          <div className="my-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
            ✓ {successMsg}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-slate-400">
            <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Loading email bridge details...
          </div>
        ) : (
          <div className="space-y-5 mt-4">
            {/* Status Card */}
            <div className={`p-4 rounded-xl border ${isActive ? 'bg-purple-950/20 border-purple-800/40' : 'bg-slate-800/40 border-slate-800'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Bridge Status</span>
                {isActive ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Active
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-700 text-slate-400">
                    Inactive
                  </span>
                )}
              </div>

              {isActive ? (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Channel Inbound Email Address
                  </label>
                  <div className="flex items-center gap-2 bg-slate-900 border border-slate-700/80 rounded-xl p-2 font-mono text-xs text-purple-300 overflow-x-auto">
                    <span className="truncate flex-1 font-semibold">{bridgeInfo.emailAddress}</span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-sans font-medium shrink-0 transition-colors shadow-sm"
                    >
                      {copied ? '✓ Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">
                    Send or forward emails to this address. They will be verified (SPF/DKIM), sanitized against XSS, and appear in #{channelName} as interactive email cards.
                  </p>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-xs text-slate-300 mb-4">
                    Generate a unique, cryptographically-secure inbound email address for this channel.
                  </p>
                  <button
                    type="button"
                    onClick={handleActivate}
                    disabled={acting}
                    className="px-4 py-2 text-xs font-medium rounded-xl bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/20 transition-all disabled:opacity-50"
                  >
                    {acting ? 'Generating Address...' : 'Activate Email Bridge'}
                  </button>
                </div>
              )}
            </div>

            {/* Security Verification Info */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800">
                <div className="flex items-center gap-1.5 font-medium text-slate-300 mb-1">
                  <span className="text-emerald-400">🛡️</span> SPF & DKIM
                </div>
                <p className="text-[11px] text-slate-400">
                  Spoofed or unauthenticated emails failing SPF or DKIM are quarantined or dropped.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800">
                <div className="flex items-center gap-1.5 font-medium text-slate-300 mb-1">
                  <span className="text-indigo-400">🧹</span> HTML Sanitizer
                </div>
                <p className="text-[11px] text-slate-400">
                  Scripts, iframes, and malicious scheme links are stripped before rendering.
                </p>
              </div>
            </div>

            {/* Sender Policy Settings (if active) */}
            {isActive && (
              <form onSubmit={handleSavePolicy} className="p-4 rounded-xl bg-slate-800/30 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Sender Policies</h4>
                  <span className="text-[10px] text-slate-500">Channel Specific</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Allowed Sender Domains <span className="text-slate-500 font-normal">(comma-separated)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. google.com, github.com, mycompany.org"
                    value={allowedDomains}
                    onChange={(e) => setAllowedDomains(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-purple-500"
                  />
                  <span className="text-[10px] text-slate-500">Leave blank to allow any domain passing SPF/DKIM</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Blocked Sender Domains <span className="text-slate-500 font-normal">(comma-separated)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. spammer.net, marketing-blast.com"
                    value={blockedDomains}
                    onChange={(e) => setBlockedDomains(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <label className="font-medium text-slate-300">Spam Score Threshold</label>
                    <span className="font-mono text-purple-400">{spamThreshold}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.5"
                    value={spamThreshold}
                    onChange={(e) => setSpamThreshold(e.target.value)}
                    className="w-full accent-purple-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>1 (Strict)</span>
                    <span>5 (Recommended)</span>
                    <span>10 (Permissive)</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={isSavingPolicy}
                    className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-purple-600 hover:bg-purple-500 text-white transition-colors disabled:opacity-50"
                  >
                    {isSavingPolicy ? 'Saving...' : 'Save Policies'}
                  </button>

                  <button
                    type="button"
                    onClick={handleDeactivate}
                    disabled={acting}
                    className="text-xs text-rose-400 hover:text-rose-300 hover:underline transition-colors"
                  >
                    Deactivate Bridge
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
