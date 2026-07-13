import { Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
  const user = useAuthStore((state) => state.user);

  return (
    <nav className="absolute top-0 z-50 w-full px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between">
        
        <Link to="/" className="text-xl font-bold tracking-tight text-slate-900 dark:text-white transition-opacity hover:opacity-80">
          Pulse
        </Link>
        
        <div className="flex items-center gap-6">
          <ThemeToggle />
          
          {user ? (
            <Link to="/dashboard" className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-white transition-colors">
              Dashboard
            </Link>
          ) : (
            <div className="flex items-center gap-5">
              <Link to="/login" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors">
                Log in
              </Link>
              <Link to="/register">
                {/* Made the button transparent/ghost to match the clean aesthetic of your screenshot */}
                <Button variant="ghost" size="sm" className="font-semibold text-slate-900 dark:text-white hover:bg-white/10">
                  Sign up
                </Button>
              </Link>
            </div>
          )}
        </div>
        
      </div>
    </nav>
  );
}