import { Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import ThemeToggle from './ThemeToggle';
import Logo from '@/components/common/Logo';

export default function Navbar() {
  const user = useAuthStore((state) => state.user);

  return (
    <nav className="fixed top-0 z-50 w-full border-b border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        
        <Link to="/" className="flex items-center gap-2">
          <Logo imageSize="h-9 w-9" />
          <span className="font-display text-lg font-extrabold tracking-tight text-[var(--pulse-text)]">
            Pulse
          </span>
        </Link>
        
        <div className="flex items-center gap-4 sm:gap-6">
          <ThemeToggle />
          
          {user ? (
            <Link to="/dashboard">
              <Button size="sm" className="bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-semibold rounded-lg px-4 border-none">
                Go to Dashboard
              </Button>
            </Link>
          ) : (
            <div className="flex items-center gap-3 sm:gap-4">
              <Link to="/login" className="text-sm font-semibold text-[var(--pulse-text-secondary)] transition-colors hover:text-[var(--pulse-primary-hover)]">
                Log in
              </Link>
              <Link to="/register">
                <Button size="sm" className="bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-semibold rounded-lg px-4 border-none">
                  Get started
                </Button>
              </Link>
            </div>
          )}
        </div>
        
      </div>
    </nav>
  );
}