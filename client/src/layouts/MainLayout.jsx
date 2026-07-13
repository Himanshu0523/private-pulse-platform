import { Outlet } from 'react-router-dom';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';

export default function MainLayout() {
  return (
    <div className="flex-col bg-gradient-to-br from-white via-emerald-50/30 to-white dark:from-gray-950 dark:via-gray-900/50 dark:to-gray-950">
      
      {/* 1. Global Navigation */}
      <Navbar />

      {/* 2. Main Content Area */}
      <main className="flex-1">
        {/* Container to center content and add padding */}
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          
          {/* 3. Dynamic Page Content (Home, Dashboard, etc.) */}
          <div className="animate-fadeInUp">
            <Outlet />
          </div>

        </div>
      </main>

      {/* 4. Global Footer */}
      <Footer />
      
    </div>
  );
}