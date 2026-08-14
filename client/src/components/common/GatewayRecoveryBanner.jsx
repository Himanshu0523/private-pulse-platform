import { useEffect, useState } from 'react';
import { useSocketStore } from '@/store/socketStore';

export default function GatewayRecoveryBanner() {
  const { connected, isReconnecting, isRecovered, syncStatus } = useSocketStore();
  const [showBanner, setShowBanner] = useState(false);
  const [bannerType, setBannerType] = useState('reconnecting'); // 'reconnecting' | 'recovered' | 'resyncing'

  useEffect(() => {
    if (!connected || isReconnecting || syncStatus === 'reconnecting') {
      setShowBanner(true);
      setBannerType('reconnecting');
    } else if (connected && syncStatus === 'synced') {
      if (isRecovered) {
        setBannerType('recovered');
      } else {
        setBannerType('resyncing');
      }
      setShowBanner(true);
      const timer = setTimeout(() => {
        setShowBanner(false);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [connected, isReconnecting, isRecovered, syncStatus]);

  if (!showBanner) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 transform scale-100">
      {bannerType === 'reconnecting' && (
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-full bg-amber-500/90 dark:bg-amber-600/90 text-white shadow-xl backdrop-blur-md border border-amber-400/30 text-xs font-semibold animate-pulse">
          <svg className="w-4 h-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span>⚡ Gateway Disconnected — UI Frozen (Auto-Resyncing within 3m buffer window...)</span>
        </div>
      )}

      {bannerType === 'recovered' && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-emerald-600/90 text-white shadow-xl backdrop-blur-md border border-emerald-400/30 text-xs font-semibold animate-fadeIn">
          <svg className="w-4 h-4 text-emerald-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
          <span>⚡ Gateway Reconnected — State Restored Seamlessly (0 Packet Loss)</span>
        </div>
      )}

      {bannerType === 'resyncing' && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-blue-600/90 text-white shadow-xl backdrop-blur-md border border-blue-400/30 text-xs font-semibold animate-fadeIn">
          <svg className="w-4 h-4 text-blue-200 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span>🔄 Gateway Reconnected — Synchronizing missing event queues...</span>
        </div>
      )}
    </div>
  );
}
