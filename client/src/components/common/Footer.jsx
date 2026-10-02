export default function Footer() {
  return (
    <footer className="border-t border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] py-8">
      <p className="text-center text-sm text-[var(--pulse-text-muted)] font-medium">
        &copy; {new Date().getFullYear()} Pulse. All rights reserved.
      </p>
    </footer>
  )
}