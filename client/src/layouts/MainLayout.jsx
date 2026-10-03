import { Outlet } from 'react-router-dom';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import GatewayRecoveryBanner from '@/components/common/GatewayRecoveryBanner';

export default function MainLayout() {
  return (
    <div className="relative flex min-h-screen flex-col bg-background text-text selection:bg-[var(--pulse-primary-soft)] selection:text-[var(--pulse-primary-hover)]">
      <GatewayRecoveryBanner />
      
      {/* 1. Global Navigation */}
      <Navbar />

      {/* 2. Main Content Area */}
      <main className="relative z-10 flex-1 pt-16">
        <div className="animate-fadeInUp w-full">
          <Outlet />
        </div>
      </main>

      {/* 3. Global Footer */}
      <Footer />
    </div>
  );
}