export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface py-8">
      <p className="text-center text-sm text-muted">
        &copy; {new Date().getFullYear()} Pulse Messenger. All rights reserved.
      </p>
    </footer>
  )
}