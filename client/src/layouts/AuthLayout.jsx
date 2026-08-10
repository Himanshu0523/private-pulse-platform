import { Outlet } from 'react-router-dom';
import Logo from '@/components/common/Logo';
import AppVideoBackground from '@/components/common/AppVideoBackground';

export default function AuthLayout() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background p-4 sm:p-6 lg:p-8 overflow-hidden">
      <AppVideoBackground speed={0.4} opacity="opacity-45 dark:opacity-25" />
      
      {/* 1. Unified Background: Matches the subtle radial gradient from your Hero section */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-surface/80 via-background/90 to-background/90" />

      {/* 2. Background Glows for a dynamic feel */}
      <div className="absolute -top-48 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-blue-600/20 blur-[120px]" />
      <div className="absolute bottom-0 right-0 h-[350px] w-[350px] rounded-full bg-emerald-500/10 blur-[120px]" />

      {/* Increased max-width to lg here */}
      <div className="relative z-10 w-full max-w-lg animate-fadeInUp">
        
        {/* Logo Section */}
        <div className="flex justify-center">
            <Logo imageSize="h-45 w-45" />
        </div>
        
        {/* 3. The Premium Glass Card */}
        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.01] p-8 backdrop-blur-xl shadow-2xl shadow-black/60 sm:p-10">
          
          {/* 4. The "Glass Edge" top light reflection to make it pop */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-70" />

          {/* Form Content (Login/Register components will render here) */}
          <div className="relative z-10">
            <Outlet />
          </div>
          
        </div>

      </div>
      
    </div>
  );
}