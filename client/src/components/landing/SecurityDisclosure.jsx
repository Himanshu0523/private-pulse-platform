export function SecurityDisclosure() {
  const disclosurePoints = [
    {
      title: "1. What is Encrypted",
      description:
        "Text messages, file attachments, and direct canvas payloads are encrypted on the client side using AES-GCM. WebRTC audio/video streams use standard DTLS-SRTP encryption.",
    },
    {
      title: "2. Where Encryption Happens",
      description:
        "All encryption and decryption routines run locally within the user's browser via the Web Crypto API prior to WebSocket dispatch or REST transmission.",
    },
    {
      title: "3. Server Visibility & Metadata",
      description:
        "The server processes account authentication, room membership, payload routing, timestamps, and encrypted blob storage. The server cannot inspect message plaintext content.",
    },
    {
      title: "4. Key Persistence & Account Recovery",
      description:
        "Session keys are stored in browser IndexedDB. Resetting account credentials or clearing local storage without an exported recovery key will invalidate access to historical ciphertext.",
    },
  ];

  return (
    <section id="security-disclosure" className="py-16 px-4 max-w-5xl mx-auto border-t border-[var(--pulse-border-subtle)]">
      <div className="text-center mb-10">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--pulse-primary-hover)]">
          Technical Disclosure
        </span>
        <h2 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--pulse-text)]">
          Security & Architecture Disclosure
        </h2>
        <p className="mt-2 text-sm text-[var(--pulse-text-secondary)]">
          Clear, verifiable technical specifications of our encryption architecture and trust boundaries.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        {disclosurePoints.map((point, idx) => (
          <div
            key={idx}
            className="p-6 bg-[var(--pulse-surface)] rounded-2xl border border-[var(--pulse-border-subtle)] shadow-xs transition-colors hover:border-[var(--pulse-primary)]/30"
          >
            <h3 className="font-display font-bold text-base sm:text-lg mb-2 text-[var(--pulse-text)]">
              {point.title}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--pulse-text-secondary)] leading-relaxed">
              {point.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default SecurityDisclosure;
