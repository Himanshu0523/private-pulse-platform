export default function ComingSoon() {
  return (
    <div className="flex h-full min-h-[50vh] items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <div className="text-5xl mb-4">🚧</div>
        <h2 className="text-xl font-bold text-[var(--pulse-text)] mb-2">
          Coming soon
        </h2>
        <p className="text-sm text-[var(--pulse-text-secondary)] leading-relaxed">
          We are working on this. Check back soon — it will be worth it.
        </p>
      </div>
    </div>
  )
}