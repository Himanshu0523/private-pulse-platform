import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import ProductPreview from "@/components/landing/ProductPreview";
import {
  ShieldCheck,
  Lock,
  MessageSquare,
  Zap,
  Video,
  Users,
  Layers,
  ArrowRight,
  Sparkles,
  KeyRound,
  EyeOff,
  ServerOff,
  CheckCircle2
} from "lucide-react";

export default function HomePage() {
  const coreFeatures = [
    {
      icon: Lock,
      title: "Private conversations",
      description:
        "Every message, thread, and file attachment is encrypted on your device. Only intended recipients can decrypt them.",
      badge: "Zero-Knowledge",
    },
    {
      icon: Zap,
      title: "Real-time collaboration",
      description:
        "Instant delivery with sub-second websocket sync, live typing signals, and real-time interactive canvas whiteboards.",
      badge: "Sub-second Sync",
    },
    {
      icon: Video,
      title: "Voice and video calls",
      description:
        "Crystal-clear WebRTC audio and video rooms with screen sharing, noise suppression, and seamless one-click join.",
      badge: "HD WebRTC",
    },
    {
      icon: Users,
      title: "Organized team spaces",
      description:
        "Structure communication with channels, direct messages, customizable roles, and a central team knowledge hub.",
      badge: "Team Workspaces",
    },
  ];

  const workflowSteps = [
    {
      step: "01",
      title: "Create your space",
      description: "Set up a focused, encrypted workspace for your team or organization in seconds.",
    },
    {
      step: "02",
      title: "Connect your people",
      description: "Invite teammates and collaborators using secure single-use invitation links.",
    },
    {
      step: "03",
      title: "Share and collaborate",
      description: "Chat, call, brainstorm on live canvases, and stay organized in one private place.",
    },
  ];

  const privacyHighlights = [
    {
      icon: KeyRound,
      title: "Client-Side Cryptography",
      description: "Encryption keys never leave your browser or native device memory in plaintext.",
    },
    {
      icon: EyeOff,
      title: "No Data Harvesting",
      description: "No ads, no tracking cookies, and zero behavioral telemetry mining.",
    },
    {
      icon: ServerOff,
      title: "Zero-Knowledge Architecture",
      description: "Even if a server is compromised, your encrypted payloads remain unreadable.",
    },
  ];

  return (
    <div className="w-full text-[var(--pulse-text)]">
      {/* ────────────────────────────────────────────────────────────────────────
          1. HERO SECTION
         ──────────────────────────────────────────────────────────────────────── */}
      <section className="relative pt-6 sm:pt-10 lg:pt-14 pb-14 sm:pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          {/* Hero Header Content */}
          <div className="mx-auto max-w-3xl text-center flex flex-col items-center">
            {/* Status indicator badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--pulse-primary)]/30 bg-[var(--pulse-primary-soft)] px-4 py-1.5 text-xs font-semibold text-[var(--pulse-primary-hover)] backdrop-blur-md mb-6">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--pulse-primary)] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--pulse-primary)]" />
              </span>
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Private workspace · End-to-end encrypted</span>
            </div>

            {/* Clear, focused headline */}
            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[var(--pulse-text)] leading-[1.15] sm:leading-[1.1]">
              Stay connected without losing control.
            </h1>

            {/* Concise description */}
            <p className="mt-5 text-base sm:text-lg lg:text-xl text-[var(--pulse-text-secondary)] font-normal max-w-2xl leading-relaxed">
              Private Pulse gives your team a focused space for conversations, updates, and real-time collaboration.
            </p>

            {/* Two primary action buttons (approx 44px+ touch targets) */}
            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 w-full sm:w-auto">
              <Link to="/register" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="w-full sm:w-auto min-h-[48px] px-8 bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-bold rounded-xl shadow-lg shadow-[var(--pulse-primary)]/25 cursor-pointer border-none flex items-center justify-center gap-2 text-base"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#features" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto min-h-[48px] px-7 border-[var(--pulse-border)] bg-[var(--pulse-surface)] text-[var(--pulse-text)] hover:bg-[var(--pulse-surface-hover)] font-semibold rounded-xl cursor-pointer text-base"
                >
                  Explore Features
                </Button>
              </a>
            </div>

            {/* Quick feature checklist */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-[var(--pulse-text-muted)]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[var(--pulse-primary)]" />
                No credit card required
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[var(--pulse-primary)]" />
                Instant setup
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[var(--pulse-primary)]" />
                Self-custody encryption keys
              </span>
            </div>
          </div>

          {/* ────────────────────────────────────────────────────────────────────────
              2. PRODUCT PREVIEW
             ──────────────────────────────────────────────────────────────────────── */}
          <div className="mt-12 sm:mt-16 lg:mt-20">
            <ProductPreview />
          </div>

        </div>
      </section>

      {/* ────────────────────────────────────────────────────────────────────────
          3. FEATURES SECTION
         ──────────────────────────────────────────────────────────────────────── */}
      <section id="features" className="py-16 sm:py-24 border-t border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          <div className="mx-auto max-w-2xl text-center mb-12 sm:mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--pulse-primary-hover)]">
              Core Capabilities
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--pulse-text)]">
              Engineered for speed, privacy, and focus
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--pulse-text-secondary)]">
              Everything your team needs to communicate seamlessly without sacrificing security.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {coreFeatures.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <div
                  key={idx}
                  className="group relative rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-6 sm:p-8 transition-all duration-300 hover:border-[var(--pulse-primary)]/40 hover:bg-[var(--pulse-surface-hover)] hover:-translate-y-1 shadow-xs hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] group-hover:scale-110 transition-transform">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="text-[11px] font-mono font-medium px-2.5 py-1 rounded-full bg-[var(--pulse-surface-elevated)] border border-[var(--pulse-border-subtle)] text-[var(--pulse-text-muted)]">
                      {feature.badge}
                    </span>
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--pulse-text)]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm sm:text-base leading-relaxed text-[var(--pulse-text-secondary)]">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* ────────────────────────────────────────────────────────────────────────
          4. HOW IT WORKS SECTION
         ──────────────────────────────────────────────────────────────────────── */}
      <section id="how-it-works" className="py-16 sm:py-24 border-t border-[var(--pulse-border-subtle)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          <div className="mx-auto max-w-2xl text-center mb-12 sm:mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--pulse-primary-hover)]">
              Workflow
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--pulse-text)]">
              Up and running in three simple steps
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--pulse-text-secondary)]">
              No complex server setups or cryptographic configuration required.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {workflowSteps.map((step, idx) => (
              <div
                key={idx}
                className="relative rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 hover:border-[var(--pulse-primary)]/30"
              >
                <div>
                  <div className="font-mono text-3xl sm:text-4xl font-extrabold text-[var(--pulse-primary)]/40 mb-4">
                    {step.step}
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--pulse-text)]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm sm:text-base text-[var(--pulse-text-secondary)] leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ────────────────────────────────────────────────────────────────────────
          5. PRIVACY & TRUST SECTION
         ──────────────────────────────────────────────────────────────────────── */}
      <section id="privacy" className="py-16 sm:py-24 border-t border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          <div className="rounded-2xl sm:rounded-3xl border border-[var(--pulse-border)] bg-[var(--pulse-surface-elevated)] p-6 sm:p-10 lg:p-14 shadow-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              
              {/* Left Column: Heading & Value Prop */}
              <div className="lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-400 mb-4">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Privacy-First Philosophy</span>
                </div>
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--pulse-text)] leading-tight">
                  Your conversations belong to you. Not to us.
                </h2>
                <p className="mt-4 text-sm sm:text-base text-[var(--pulse-text-secondary)] leading-relaxed">
                  Traditional platforms store your private chats, meetings, and shared documents in reversible database fields. 
                  Private Pulse uses uncompromising client-side cryptography to keep your data confidential at rest and in transit.
                </p>
              </div>

              {/* Right Column: Key Trust Pillars */}
              <div className="lg:col-span-6 space-y-4">
                {privacyHighlights.map((pillar, idx) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={idx}
                      className="flex items-start gap-3.5 p-4 rounded-xl bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)]"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[var(--pulse-text)]">{pillar.title}</h4>
                        <p className="text-xs sm:text-sm text-[var(--pulse-text-secondary)] mt-0.5 leading-normal">
                          {pillar.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* ────────────────────────────────────────────────────────────────────────
          6. CALL-TO-ACTION SECTION
         ──────────────────────────────────────────────────────────────────────── */}
      <section className="py-16 sm:py-24 border-t border-[var(--pulse-border-subtle)]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
          
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--pulse-text)]">
            Ready to upgrade your team's privacy?
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[var(--pulse-text-secondary)] max-w-xl mx-auto">
            Experience real-time collaboration with zero-knowledge security. Set up your workspace in minutes.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full sm:w-auto min-h-[48px] px-8 bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-bold rounded-xl shadow-lg shadow-[var(--pulse-primary)]/25 cursor-pointer border-none flex items-center justify-center gap-2 text-base"
              >
                <span>Get Started Free</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login" className="w-full sm:w-auto">
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto min-h-[48px] px-8 border-[var(--pulse-border)] bg-[var(--pulse-surface)] text-[var(--pulse-text)] hover:bg-[var(--pulse-surface-hover)] font-semibold rounded-xl cursor-pointer text-base"
              >
                Sign In to Workspace
              </Button>
            </Link>
          </div>

        </div>
      </section>

    </div>
  );
}
