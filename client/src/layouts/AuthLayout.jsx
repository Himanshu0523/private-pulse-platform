import { Outlet } from 'react-router-dom';
import Logo from '@/components/common/Logo';

export default function AuthLayout() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-950 p-4 sm:p-6 lg:p-8 overflow-hidden">
      
      {/* 1. Unified Background: Matches the subtle radial gradient from your Hero section */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950" />

      <div className="relative z-10 w-full max-w-md animate-fadeInUp">
        
        {/* Logo Section */}
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        
        {/* 2. The Premium Glass Card:
            Matches the Hero card exactly (bg-white/[0.05], backdrop-blur-xl, deep shadow)
        */}
        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.01] p-8 backdrop-blur-xl shadow-2xl shadow-black/60 sm:p-10">
          
          {/* 3. The "Glass Edge" top light reflection to make it pop */}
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