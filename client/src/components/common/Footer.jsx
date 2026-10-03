import { Link } from 'react-router-dom';
import Logo from '@/components/common/Logo';
import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] text-[var(--pulse-text-secondary)] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl flex flex-col md:flex-row items-center justify-between gap-6">
        
        {/* Brand & Mission */}
        <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
          <Link to="/" className="flex items-center gap-2" aria-label="Private Pulse Home">
            <Logo imageSize="h-8 w-8" />
            <span className="font-display text-base font-bold text-[var(--pulse-text)]">
              Private Pulse
            </span>
          </Link>
          <span className="hidden sm:inline text-[var(--pulse-border)]">|</span>
          <p className="text-xs text-[var(--pulse-text-muted)]">
            Focused, encrypted collaboration for teams.
          </p>
        </div>

        {/* Quick Links */}
        <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium">
          <a href="#features" className="hover:text-[var(--pulse-text)] transition-colors">
            Features
          </a>
          <a href="#how-it-works" className="hover:text-[var(--pulse-text)] transition-colors">
            How It Works
          </a>
          <a href="#privacy" className="hover:text-[var(--pulse-text)] transition-colors">
            Privacy & Trust
          </a>
          <Link to="/login" className="hover:text-[var(--pulse-text)] transition-colors">
            Log In
          </Link>
          <Link to="/register" className="hover:text-[var(--pulse-text)] transition-colors text-[var(--pulse-primary-hover)]">
            Create Account
          </Link>
        </div>

        {/* Security badge & copyright */}
        <div className="flex flex-col items-center md:items-end gap-1 text-[11px] text-[var(--pulse-text-muted)]">
          <div className="flex items-center gap-1 text-emerald-400 font-medium">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Zero-Knowledge Architecture</span>
          </div>
          <p>&copy; {new Date().getFullYear()} Private Pulse. All rights reserved.</p>
        </div>

      </div>
    </footer>
  );
}