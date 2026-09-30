import { useTheme } from '@/context/ThemeContext'
import { Sun, Moon } from 'lucide-react'

export default function ThemeToggle() {
  const { darkMode, toggleTheme } = useTheme()

  return (
    <button
      onClick={toggleTheme}
      title={darkMode ? "Switch to Soft Light Theme" : "Switch to Dark Theme"}
      aria-label="Toggle Theme"
      className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--pulse-border)] bg-[var(--pulse-surface)] text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text-primary)] hover:bg-[var(--pulse-surface-hover)] hover:border-[var(--pulse-border-strong)] transition-all duration-150 cursor-pointer shadow-xs"
    >
      {darkMode ? (
        <Sun className="h-4.5 w-4.5 text-[var(--pulse-warning)]" />
      ) : (
        <Moon className="h-4.5 w-4.5 text-[var(--pulse-primary)]" />
      )}
    </button>
  );
}