import { Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import ThemeToggle from './ThemeToggle';
import Logo from '@/components/common/Logo';

export default function Navbar() {
  const user = useAuthStore((state) => state.user);

  return (
    <nav className="fixed top-0 z-50 w-full border-b border-transparent bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        
        <Link to="/">
          <Logo imageSize="h-32 w-32" />
        </Link>
        
        <div className="flex items-center gap-6">
          <ThemeToggle />
          
          {user ? (
            <Link to="/dashboard" className="text-sm font-medium text-text transition-colors hover:text-primary">
              Dashboard
            </Link>
          ) : (
            <div className="flex items-center gap-5">
              <Link to="/login" className="text-sm font-medium text-muted transition-colors hover:text-primary">
                Log in
              </Link>
              <Link to="/register">
                {/* Switched to 'outline' since 'ghost' wasn't in your Button variants */}
                <Button variant="outline" size="sm" className="font-semibold">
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