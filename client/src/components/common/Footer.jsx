import { Link } from 'react-router-dom';
import Logo from '@/components/common/Logo';
import { Shield } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] text-[var(--pulse-text-secondary)] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
          <Link to="/" className="flex items-center gap-2" aria-label="Pulse Home">
            <Logo imageSize="h-8 w-8" />
            <span className="font-display text-base font-bold text-[var(--pulse-text)]">
              Pulse
            </span>
          </Link>
          <span className="hidden sm:inline text-[var(--pulse-border)]">|</span>
          <p className="text-xs text-[var(--pulse-text-muted)]">
            Private collaboration for engineering teams.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium">
          <a href="#benefits" className="hover:text-[var(--pulse-text)] transition-colors">
            Benefits
          </a>
          <a href="#how-it-works" className="hover:text-[var(--pulse-text)] transition-colors">
            How It Works
          </a>
          <a href="#security-disclosure" className="hover:text-[var(--pulse-text)] transition-colors">
            Security Disclosure
          </a>
          <a href="#pricing" className="hover:text-[var(--pulse-text)] transition-colors">
            Pricing
          </a>
          <a href="#faq" className="hover:text-[var(--pulse-text)] transition-colors">
            FAQ
          </a>
          <Link to="/login" className="hover:text-[var(--pulse-text)] transition-colors">
            Log In
          </Link>
          <Link to="/register" className="hover:text-[var(--pulse-text)] transition-colors text-[var(--pulse-primary-hover)]">
            Create a workspace
          </Link>
        </div>

        <div className="flex flex-col items-center md:items-end gap-1 text-[11px] text-[var(--pulse-text-muted)]">
          <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
            <Shield className="h-3.5 w-3.5 text-emerald-500" />
            <span>AES-GCM Client Encrypted</span>
          </div>
          <p>&copy; {new Date().getFullYear()} Pulse. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}