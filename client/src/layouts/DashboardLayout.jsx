import { Outlet } from "react-router-dom";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import Logo from "@/components/common/Logo";

// global call overlays
import IncomingCallOverlay from "@/features/calls/components/IncomingCallOverlay";
import OutgoingCallOverlay from "@/features/calls/components/OutgoingCallOverlay";
import ActiveCallBanner from "@/features/calls/components/ActiveCallBanner";
import { useCallSocket } from "@/features/calls/hooks/useCallSocket";
import { useScheduledSocket } from '@/features/chat/hooks/useScheduledSocket';

import AppVideoBackground from "@/components/common/AppVideoBackground";

export default function DashboardLayout() {
  useCallSocket();
  useScheduledSocket();

  return (
    <div className="relative flex flex-col h-screen w-full overflow-hidden bg-slate-100/40 dark:bg-slate-950/40 font-sans text-slate-900 dark:text-slate-50">
      <AppVideoBackground speed={0.4} />
      <Header />
      <div className="flex flex-1 min-h-0 relative z-10">
        <Sidebar />
        <main className="flex-1 overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] bg-white/60 dark:bg-slate-900/60 backdrop-blur-[2px] md:rounded-tl-2xl md:border-t md:border-l border-slate-200/50 dark:border-slate-800/50 shadow-sm transition-colors duration-200">
          <div className="mx-auto h-full w-full max-w-screen-2xl p-4 sm:p-6 lg:p-8">
            <div className="animate-fadeInUp h-full">
              <Outlet />
            </div>
          </div>
        </main>

        {/* Global Call Overlays */}
        <IncomingCallOverlay />
        <OutgoingCallOverlay />
        <ActiveCallBanner />
      </div>
    </div>
  );
}
