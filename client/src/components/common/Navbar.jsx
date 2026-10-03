import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import ThemeToggle from './ThemeToggle';
import Logo from '@/components/common/Logo';
import { Menu, X, ShieldCheck, ArrowRight } from 'lucide-react';

export default function Navbar() {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Monitor scroll state for enhanced glassmorphism header
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { name: 'Features', href: '#features' },
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Privacy & Security', href: '#privacy' },
  ];

  return (
    <header
      className={`fixed top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? 'border-b border-[var(--pulse-border)] bg-[var(--pulse-surface)]/90 backdrop-blur-xl shadow-xs'
          : 'border-b border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/75 backdrop-blur-lg'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand & Logo */}
        <Link
          to="/"
          className="group flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pulse-primary)] rounded-lg p-1"
          aria-label="Private Pulse Home"
        >
          <Logo imageSize="h-8 w-8 sm:h-9 sm:w-9" />
          <div className="flex flex-col">
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[var(--pulse-text)] group-hover:text-[var(--pulse-primary-hover)] transition-colors">
              Private Pulse
            </span>
            <span className="hidden sm:inline-flex text-[10px] font-medium tracking-wide uppercase text-[var(--pulse-text-muted)]">
              Secure Collaboration
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8" aria-label="Main Navigation">
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              className="text-sm font-medium text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pulse-primary)] rounded-md px-1.5 py-1"
            >
              {link.name}
            </a>
          ))}
        </nav>

        {/* Desktop Actions & Theme Toggle */}
        <div className="hidden md:flex items-center gap-4">
          <ThemeToggle />

          {user ? (
            <Link to="/dashboard">
              <Button
                size="sm"
                className="min-h-[44px] bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-semibold rounded-xl px-5 border-none shadow-sm shadow-[var(--pulse-primary)]/20 cursor-pointer flex items-center gap-2"
              >
                <span>Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className="min-h-[44px] px-4 flex items-center justify-center text-sm font-semibold text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text)] transition-colors rounded-xl hover:bg-[var(--pulse-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pulse-primary)]"
              >
                Log in
              </Link>
              <Link to="/register">
                <Button
                  size="sm"
                  className="min-h-[44px] bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-semibold rounded-xl px-5 border-none shadow-sm shadow-[var(--pulse-primary)]/25 cursor-pointer"
                >
                  Get Started
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Controls (Theme Toggle + Hamburger) */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-hover)] text-[var(--pulse-text)] hover:bg-[var(--pulse-surface-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pulse-primary)]"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close main menu' : 'Open main menu'}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[var(--pulse-border)] bg-[var(--pulse-surface)]/95 backdrop-blur-2xl px-4 pt-3 pb-6 animate-fadeInUp">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-4 text-sm font-medium text-[var(--pulse-text)] hover:bg-[var(--pulse-surface-hover)] transition-colors"
              >
                {link.name}
              </a>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t border-[var(--pulse-border-subtle)] flex flex-col gap-2.5">
            {user ? (
              <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                <Button className="w-full min-h-[48px] bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-semibold rounded-xl">
                  Go to Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button
                    variant="outline"
                    className="w-full min-h-[48px] border-[var(--pulse-border)] bg-[var(--pulse-surface)] text-[var(--pulse-text)] font-semibold rounded-xl"
                  >
                    Log in
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full min-h-[48px] bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-semibold rounded-xl">
                    Get Started Free
                  </Button>
                </Link>
              </>
            )}
            <div className="mt-2 flex items-center justify-center gap-1.5 text-xs text-[var(--pulse-text-muted)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--pulse-primary)]" />
              <span>Zero-knowledge client-side encryption</span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}