import { Outlet } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';

export default function DashboardLayout() {
  return (
    // 1. Foundational Background: 
    // This color will show behind the Sidebar and Header.
    <div className="flex h-screen w-full overflow-hidden bg-slate-100 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-50">
      
      <Sidebar />
      
      {/* min-w-0 is a crucial Tailwind flexbox trick to prevent text/tables from blowing out the layout width */}
      <div className="flex flex-1 flex-col min-w-0 relative">
        
        <Header />
        
        {/* 2. The "Layered Card" Effect:
            On medium screens and up, we round the top-left corner and add a subtle border.
            This makes the main content look like a sheet of glass resting over the background. */}
        <main className="flex-1 overflow-y-auto bg-white dark:bg-slate-900 md:rounded-tl-2xl md:border-t md:border-l border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-200">
          
          {/* 3. Responsive, constrained container. 
              Using max-w-screen-2xl keeps chat interfaces from stretching uncomfortably wide on 4K monitors. */}
          <div className="mx-auto h-full w-full max-w-screen-2xl p-4 sm:p-6 lg:p-8">
            
            {/* 4. Smooth page transitions when navigating between Dashboard, Chat, and Friends */}
            <div className="animate-fadeInUp h-full">
              <Outlet />
            </div>
            
          </div>
          
        </main>
      </div>
    </div>
  );
}