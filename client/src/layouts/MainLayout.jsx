import { Outlet } from 'react-router-dom';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-text">
      
      {/* 2. Global Navigation */}
      <Navbar />

      {/* 3. Main Content Area - Added pt-20 to clear the fixed Navbar */}
      <main className="flex-1 pt-20">
        {/* Container to center content and add padding (changed py-8 to pb-8 since top is covered) */}
        <div className="mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
          
          {/* 4. Dynamic Page Content (Home, Dashboard, etc.) */}
          <div className="animate-fadeInUp">
            <Outlet />
          </div>

        </div>
      </main>

      {/* 5. Global Footer */}
      <Footer />
      
    </div>
  );
}