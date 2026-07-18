import { Outlet } from "react-router-dom";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";

// global features
import IncomingCallOverlay from "@/features/calls/components/IncomingCallOverlay";
import { useCallSocket } from "@/features/calls/hooks/useCallSocket";

export default function DashboardLayout() {
  useCallSocket();
  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-100 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-50">
      <Sidebar />

      <div className="flex flex-1 flex-col min-w-0 relative">
        <Header />
        <main className="flex-1 overflow-y-auto bg-white dark:bg-slate-900 md:rounded-tl-2xl md:border-t md:border-l border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-200">
          <div className="mx-auto h-full w-full max-w-screen-2xl p-4 sm:p-6 lg:p-8">
            <div className="animate-fadeInUp h-full">
              <Outlet />
            </div>
          </div>
        </main>
        <IncomingCallOverlay />
      </div>
    </div>
  );
}
