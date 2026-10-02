import { Outlet, Link } from "react-router-dom";
import Logo from "@/components/common/Logo";

export default function AuthLayout() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[var(--pulse-surface)] p-4 sm:p-6 lg:p-8 overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/2 h-[350px] w-[350px] -translate-x-1/2 rounded-full bg-[var(--pulse-primary)]/10 blur-[100px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-lg animate-fadeInUp">
        {/* Logo Section */}
        <div className="flex justify-center mb-6">
          <Link to="/" className="flex items-center gap-2.5">
            <Logo imageSize="h-12 w-12" />
            <span className="font-display text-2xl font-extrabold tracking-tight text-[var(--pulse-text)]">
              Pulse
            </span>
          </Link>
        </div>

        {/* Premium Card */}
        <div className="relative overflow-hidden rounded-3xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-6 sm:p-10 shadow-xl backdrop-blur-xl">
          <div className="relative z-10">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
