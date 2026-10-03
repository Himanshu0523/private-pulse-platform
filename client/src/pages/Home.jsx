import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import ProductPreview from "@/components/landing/ProductPreview";
import SecurityDisclosure from "@/components/landing/SecurityDisclosure";
import {
  ShieldCheck,
  Lock,
  Zap,
  Video,
  GitPullRequest,
  ArrowRight,
  KeyRound,
  EyeOff,
  ServerOff,
  CheckCircle2,
  GitBranch,
  Terminal,
  Cpu,
  ChevronDown
} from "lucide-react";

export default function HomePage() {
  const coreBenefits = [
    {
      icon: GitPullRequest,
      title: "GitHub Activity & Incidents",
      description:
        "Stream pull requests, failed workflow alerts, and commit reviews directly into dedicated repository channels with contextual discussion threads.",
      badge: "Developer First",
    },
    {
      icon: Lock,
      title: "Client-Side Encrypted Chat",
      description:
        "Code snippets, architectural plans, and sensitive logs are encrypted locally using AES-GCM before server transmission. The server cannot inspect plaintext.",
      badge: "AES-GCM",
    },
    {
      icon: Video,
      title: "Low-Latency WebRTC Voice Rooms",
      description:
        "Jump into lightweight audio rooms and screen shares for sprint syncs, code reviews, and pair debugging using WebRTC DTLS-SRTP media encryption.",
      badge: "DTLS-SRTP",
    },
  ];

  const workflowSteps = [
    {
      step: "01",
      title: "Launch your workspace",
      description: "Initialize your team space with standard #engineering, #incidents, and #general channels in under a minute.",
    },
    {
      step: "02",
      title: "Connect GitHub & invite developers",
      description: "Set up repository webhooks to stream build and PR alerts directly into relevant discussion streams.",
    },
    {
      step: "03",
      title: "Collaborate with privacy",
      description: "Triage incidents, review pull requests in threads, and brainstorm in live WebRTC voice rooms.",
    },
  ];

  const pricingTiers = [
    {
      name: "Free",
      price: "$0",
      period: "forever",
      description: "Ideal for small software teams and open source contributors.",
      features: [
        "Up to 10 team members",
        "Unlimited client-side encryption",
        "GitHub webhook integration",
        "10 GB encrypted file storage",
        "Community support",
      ],
      cta: "Create a workspace",
      highlight: false,
    },
    {
      name: "Pro",
      price: "$8",
      period: "per user / month",
      description: "For growing engineering teams requiring scale and extended history.",
      features: [
        "Unlimited team members",
        "Unlimited GitHub repositories",
        "100 GB encrypted file storage",
        "Up to 50-person voice rooms",
        "AI incident summaries & decision logs",
        "Priority email support",
      ],
      cta: "Create a workspace",
      highlight: true,
    },
    {
      name: "Enterprise & Self-Hosted",
      price: "Custom",
      period: "annual licensing",
      description: "For privacy-critical organizations requiring self-hosted or dedicated infrastructure.",
      features: [
        "Air-gapped & on-premise deployment",
        "SAML 2.0 / SSO & SCIM provisioning",
        "Custom retention & audit log exports",
        "Dedicated TURN server configuration",
        "99.9% Uptime SLA & 24/7 support",
      ],
      cta: "Contact Team",
      highlight: false,
    },
  ];

  const engineeringFaqs = [
    {
      question: "How does client-side encryption work for software teams?",
      answer:
        "All text messages, code attachments, and whiteboard payloads are encrypted locally in your browser using AES-GCM (256-bit key) via the Web Crypto API before transmission over WebSocket or REST. The server stores ciphertext and cannot inspect message bodies.",
    },
    {
      question: "Which GitHub webhook events are supported?",
      answer:
        "Pulse supports pull request updates, issue creation, workflow run failures, deployment alerts, release tags, and security advisory notifications. Webhooks are cryptographically signed using your repository secret.",
    },
    {
      question: "How do WebRTC voice rooms handle restricted corporate firewalls?",
      answer:
        "Voice rooms utilize WebRTC with DTLS-SRTP encryption. Connections negotiate standard STUN/TURN fallback relays so team members behind restrictive NATs and enterprise firewalls can connect seamlessly.",
    },
    {
      question: "What happens if a user loses their local encryption keys?",
      answer:
        "Encryption keys are stored in browser IndexedDB. Because the server does not hold decryption keys, users should export an emergency recovery bundle. Resetting credentials without a recovery bundle will prevent access to historical ciphertext.",
    },
  ];

  return (
    <div className="w-full text-[var(--pulse-text)]">
      {/* 1. HERO SECTION */}
      <section className="relative pt-6 sm:pt-10 lg:pt-14 pb-14 sm:pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center flex flex-col items-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--pulse-primary)]/30 bg-[var(--pulse-primary-soft)] px-4 py-1.5 text-xs font-semibold text-[var(--pulse-primary-hover)] backdrop-blur-md mb-6">
              <Terminal className="h-3.5 w-3.5" />
              <span>Engineered for software development teams</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[var(--pulse-text)] leading-[1.15] sm:leading-[1.1]">
              Private collaboration for engineering teams—with GitHub activity, team chat, and voice rooms in one workspace.
            </h1>

            <p className="mt-5 text-base sm:text-lg lg:text-xl text-[var(--pulse-text-secondary)] font-normal max-w-2xl leading-relaxed">
              Pulse gives software development teams a focused space for code discussions, incident response, voice standups, and client-encrypted file sharing.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 w-full sm:w-auto">
              <Link to="/register" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="w-full sm:w-auto min-h-[48px] px-8 bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-bold rounded-xl shadow-lg shadow-[var(--pulse-primary)]/25 cursor-pointer border-none flex items-center justify-center gap-2 text-base"
                >
                  <span>Create a workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#demo" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto min-h-[48px] px-7 border-[var(--pulse-border)] bg-[var(--pulse-surface)] text-[var(--pulse-text)] hover:bg-[var(--pulse-surface-hover)] font-semibold rounded-xl cursor-pointer text-base"
                >
                  View demo
                </Button>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-[var(--pulse-text-muted)]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[var(--pulse-primary)]" />
                Free for small teams
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[var(--pulse-primary)]" />
                GitHub webhook integration
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[var(--pulse-primary)]" />
                Client-side message encryption
              </span>
            </div>
          </div>

          {/* 4. REAL PRODUCT PREVIEW */}
          <div className="mt-12 sm:mt-16 lg:mt-20">
            <ProductPreview />
          </div>
        </div>
      </section>

      {/* 5. THREE CORE BENEFITS */}
      <section id="benefits" className="py-16 sm:py-24 border-t border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-12 sm:mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--pulse-primary-hover)]">
              Core Capabilities
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--pulse-text)]">
              Built specifically for engineering workflows
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--pulse-text-secondary)]">
              Stop context switching between disconnected chat tools, incident trackers, and meeting links.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {coreBenefits.map((benefit, idx) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={idx}
                  className="group relative rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-6 sm:p-8 transition-all duration-300 hover:border-[var(--pulse-primary)]/40 hover:bg-[var(--pulse-surface-hover)] hover:-translate-y-1 shadow-xs hover:shadow-md flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] group-hover:scale-110 transition-transform">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="text-[11px] font-mono font-medium px-2.5 py-1 rounded-full bg-[var(--pulse-surface-elevated)] border border-[var(--pulse-border-subtle)] text-[var(--pulse-text-muted)]">
                        {benefit.badge}
                      </span>
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--pulse-text)]">
                      {benefit.title}
                    </h3>
                    <p className="mt-2 text-sm text-[var(--pulse-text-secondary)] leading-relaxed">
                      {benefit.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. HOW IT WORKS */}
      <section id="how-it-works" className="py-16 sm:py-24 border-t border-[var(--pulse-border-subtle)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-12 sm:mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--pulse-primary-hover)]">
              Workflow
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--pulse-text)]">
              Set up in three simple steps
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--pulse-text-secondary)]">
              Designed for fast developer onboarding without complex server management.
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

      {/* 7. SECURITY DISCLOSURE */}
      <SecurityDisclosure />

      {/* 8. DEVELOPER INTEGRATIONS SECTION */}
      <section id="integrations" className="py-16 sm:py-24 border-t border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--pulse-primary-hover)]">
              Developer Ecosystem
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--pulse-text)]">
              Deep GitHub Integration
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--pulse-text-secondary)]">
              Connect your repositories to route pull request notifications, failed CI runs, and release updates into context-specific threads.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <div className="p-5 rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]">
              <GitBranch className="h-6 w-6 text-teal-500 mb-3" />
              <h3 className="font-bold text-base text-[var(--pulse-text)]">PR Lifecycle Tracking</h3>
              <p className="text-xs text-[var(--pulse-text-secondary)] mt-1 leading-relaxed">
                Receive notifications when reviews are requested, commits are pushed, or changes are merged.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]">
              <Cpu className="h-6 w-6 text-amber-500 mb-3" />
              <h3 className="font-bold text-base text-[var(--pulse-text)]">CI/CD & Incident Alerts</h3>
              <p className="text-xs text-[var(--pulse-text-secondary)] mt-1 leading-relaxed">
                Automatically ping #incidents on failed workflow runs with direct links to the failing job logs.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] sm:col-span-2 lg:col-span-1">
              <Zap className="h-6 w-6 text-indigo-500 mb-3" />
              <h3 className="font-bold text-base text-[var(--pulse-text)]">Cryptographic Verification</h3>
              <p className="text-xs text-[var(--pulse-text-secondary)] mt-1 leading-relaxed">
                All incoming GitHub webhooks are verified with HMAC-SHA256 signatures before routing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 9. TRANSPARENT PRICING */}
      <section id="pricing" className="py-16 sm:py-24 border-t border-[var(--pulse-border-subtle)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-12 sm:mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--pulse-primary-hover)]">
              Simple Pricing
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--pulse-text)]">
              Predictable plans for teams of any size
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--pulse-text-secondary)]">
              No hidden fees. Every tier includes full client-side message encryption.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {pricingTiers.map((tier, idx) => (
              <div
                key={idx}
                className={`rounded-3xl border p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 ${
                  tier.highlight
                    ? "border-[var(--pulse-primary)] bg-[var(--pulse-surface-elevated)] shadow-xl relative ring-1 ring-[var(--pulse-primary)]/40"
                    : "border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] shadow-xs"
                }`}
              >
                <div>
                  {tier.highlight && (
                    <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--pulse-primary)] text-white mb-4">
                      Most Popular
                    </span>
                  )}
                  <h3 className="font-display text-xl font-bold text-[var(--pulse-text)]">{tier.name}</h3>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="font-display text-4xl font-extrabold text-[var(--pulse-text)]">{tier.price}</span>
                    <span className="text-xs text-[var(--pulse-text-muted)] font-medium">/ {tier.period}</span>
                  </div>
                  <p className="mt-2 text-xs text-[var(--pulse-text-secondary)]">{tier.description}</p>

                  <div className="mt-6 pt-6 border-t border-[var(--pulse-border-subtle)] space-y-3">
                    {tier.features.map((feat, fIdx) => (
                      <div key={fIdx} className="flex items-center gap-2.5 text-xs text-[var(--pulse-text)]">
                        <CheckCircle2 className="h-4 w-4 text-[var(--pulse-primary)] shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-8 pt-4">
                  <Link to="/register" className="w-full">
                    <Button
                      variant={tier.highlight ? "default" : "outline"}
                      className={`w-full min-h-[48px] rounded-xl font-bold text-sm cursor-pointer ${
                        tier.highlight
                          ? "bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white border-none shadow-md shadow-[var(--pulse-primary)]/20"
                          : "border-[var(--pulse-border)] bg-[var(--pulse-surface)] text-[var(--pulse-text)] hover:bg-[var(--pulse-surface-hover)]"
                      }`}
                    >
                      {tier.cta}
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. FAQ SECTION */}
      <section id="faq" className="py-16 sm:py-24 border-t border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/40">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--pulse-primary-hover)]">
              FAQ
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--pulse-text)]">
              Frequently asked engineering questions
            </h2>
          </div>

          <div className="space-y-4">
            {engineeringFaqs.map((faq, idx) => (
              <details
                key={idx}
                className="group rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-4 sm:p-6 transition hover:shadow-xs"
              >
                <summary className="flex cursor-pointer items-center justify-between text-sm sm:text-base font-bold text-[var(--pulse-text)] gap-4 select-none">
                  <span>{faq.question}</span>
                  <ChevronDown className="h-4 w-4 text-[var(--pulse-primary-hover)] transition-transform group-open:rotate-180 shrink-0" />
                </summary>
                <p className="mt-3 text-xs sm:text-sm text-[var(--pulse-text-secondary)] leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 11. FINAL CALL-TO-ACTION */}
      <section className="py-16 sm:py-24 border-t border-[var(--pulse-border-subtle)]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--pulse-text)]">
            Ready to upgrade your team's collaboration?
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[var(--pulse-text-secondary)] max-w-xl mx-auto">
            Experience real-time engineering chat, GitHub activity streaming, and voice rooms with client-side encryption.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full sm:w-auto min-h-[48px] px-8 bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-bold rounded-xl shadow-lg shadow-[var(--pulse-primary)]/25 cursor-pointer border-none flex items-center justify-center gap-2 text-base"
              >
                <span>Create a workspace</span>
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
