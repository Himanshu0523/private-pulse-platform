import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { ChevronRight, ChevronDown, Server, Layers, Cloud, Terminal, Shield } from "lucide-react";
import { STYLES } from "@/constants/styles";
import veoVideoLoader from "@/asserts/The_Veo_Generation_Prompt__A.mp4";
import aiSummarizeImg from "@/asserts/home/ai_summarize.png";
import blackBgImg from "@/asserts/home/black_bg.png";
import whiteBgImg from "@/asserts/home/white_bg.png";
import {
  HERO_CONTENT,
  CORE_FEATURES,
  GETTING_STARTED_STEPS,
  ARCHITECTURE_CARDS,
  ADVANCED_FEATURES,
  FAQ_ITEMS,
} from "@/constants/content";

// FeatureCard Component
function FeatureCard({ icon: Icon, title, description }) {
  return (
    <div className="group flex flex-col items-center rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-6 sm:p-8 text-center transition-all duration-200 hover:border-[var(--pulse-primary)]/40 hover:bg-[var(--pulse-surface-hover)] shadow-xs">
      <div className="mb-4 sm:mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] transition-transform duration-200 group-hover:scale-105 shrink-0">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className={STYLES.HEADING_H3}>{title}</h3>
      <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--pulse-text-secondary)]">{description}</p>
    </div>
  );
}

// PulseDivider Component
const PulseDivider = () => {
  const forwardPath =
    "M0 30 L100 30 L120 30 L140 10 L160 50 L180 30 L200 30 L300 30 L400 30 L420 30 L440 5 L460 55 L480 30 L500 30 L600 30 L700 30 L720 30 L740 10 L760 50 L780 30 L800 30 L900 30 L1000 30 L1020 30 L1040 5 L1060 55 L1080 30 L1100 30 L1200 30";
  const reversePath =
    " L1100 30 L1080 30 L1060 55 L1040 5 L1020 30 L1000 30 L900 30 L800 30 L780 30 L760 50 L740 10 L720 30 L700 30 L600 30 L500 30 L480 30 L460 55 L440 5 L420 30 L400 30 L300 30 L200 30 L180 30 L160 50 L140 10 L120 30 L100 30 L0 30";
  const infiniteLoopPath = forwardPath + reversePath;

  return (
    <div>
      <svg
        viewBox="0 0 1200 60"
        className="w-full h-full text-[var(--pulse-primary)]/25"
        preserveAspectRatio="xMidYMid meet"
      >
        <path
          d={forwardPath}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          r="4"
          className="fill-[var(--pulse-primary)]"
          style={{ filter: "drop-shadow(0px 0px 6px var(--pulse-primary))" }}
        >
          <animateMotion
            dur="8s"
            repeatCount="indefinite"
            path={infiniteLoopPath}
          />
        </circle>
      </svg>
    </div>
  );
};

export default function HomePage() {
  const getArchitectureIcon = (type) => {
    switch (type) {
      case "terminal":
        return <Terminal className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-[var(--pulse-primary-hover)]" />;
      case "server":
        return <Server className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-[var(--pulse-primary-hover)]" />;
      case "cloud":
        return <Cloud className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-[var(--pulse-primary-hover)]" />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen pt-14 sm:pt-16">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden py-10 sm:py-16 lg:py-20 px-3 sm:px-6 lg:px-8">
        <style>{`
          @keyframes fade-in-up {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .animate-fade-in-up {
            animation: fade-in-up 0.6s ease-out both;
          }
          @media (prefers-reduced-motion: reduce) {
            .animate-fade-in-up {
              animation: none;
              opacity: 1;
              transform: none;
            }
          }
        `}</style>

        {/* Background pattern */}
        <div className="absolute inset-0 -z-10 opacity-15 dark:opacity-25 bg-[url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%22currentColor%22 fill-opacity=%220.15%22%3E%3Cpath d=%22M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] bg-[length:60px_60px]" />
        <div className="relative mx-auto max-w-7xl">
          <div className="relative rounded-2xl sm:rounded-3xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/60 p-5 sm:p-8 lg:p-12 backdrop-blur-xl shadow-lg">
            <div className="grid gap-8 lg:gap-10 lg:grid-cols-12 items-center relative z-10">
              {/* Left Column - Content */}
              <div className="lg:col-span-7 text-center lg:text-left flex flex-col items-center lg:items-start">
                {/* Badge */}
                <div className="mb-4 sm:mb-6 inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-[var(--pulse-primary)]/30 bg-[var(--pulse-primary-soft)] px-3.5 sm:px-4 py-1.5 text-[11px] sm:text-xs lg:text-sm font-semibold text-[var(--pulse-primary-hover)] shadow-2xs backdrop-blur-md text-center">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--pulse-primary)] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--pulse-primary)]" />
                  </span>
                  <span>Private & encrypted workspace</span>
                </div>

                {/* Headline */}
                <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl xl:text-6xl font-extrabold tracking-tight text-[var(--pulse-text)] leading-[1.2] sm:leading-[1.15] text-balance">
                  {HERO_CONTENT.titlePart1}{" "}
                  <br className="hidden sm:block" />
                  <span className="bg-gradient-to-r from-[var(--pulse-primary-hover)] via-teal-500 to-[var(--pulse-cyan)] bg-clip-text text-transparent block sm:inline mt-1 sm:mt-0">
                    {HERO_CONTENT.titleHighlight}
                  </span>
                </h1>

                {/* Description */}
                <p className="mt-4 sm:mt-5 text-sm sm:text-base lg:text-lg font-medium text-[var(--pulse-text-secondary)] lg:max-w-xl leading-relaxed text-balance">
                  {HERO_CONTENT.description}
                </p>

                {/* CTA Group */}
                <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 sm:gap-4 w-full sm:w-auto">
                  <Link to="/register" className="w-full sm:w-auto">
                    <Button
                      size="lg"
                      className="w-full min-h-[48px] sm:w-auto bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-bold shadow-lg shadow-[var(--pulse-primary)]/25 hover:shadow-[var(--pulse-primary)]/35 transition-all px-7 py-3.5 rounded-xl cursor-pointer text-sm sm:text-base border-none"
                    >
                      Get started free
                    </Button>
                  </Link>
                  <Link to="/register" className="w-full sm:w-auto">
                    <Button
                      variant="outline"
                      size="lg"
                      className="w-full min-h-[48px] sm:w-auto border-[var(--pulse-border)] bg-[var(--pulse-surface)] text-[var(--pulse-text)] font-bold hover:bg-[var(--pulse-surface-hover)] shadow-2xs hover:shadow-xs transition-all px-7 py-3.5 rounded-xl cursor-pointer text-sm sm:text-base"
                    >
                      See how it works
                    </Button>
                  </Link>
                </div>

                {/* Feature Pills */}
                <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4 text-xs font-medium text-[var(--pulse-text-secondary)]">
                  {HERO_CONTENT.featurePills.map((pill, idx) => {
                    const PillIcon = pill.icon;
                    return (
                      <span key={idx} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--pulse-surface-hover)] border border-[var(--pulse-border-subtle)]">
                        <PillIcon className="h-3.5 w-3.5 text-[var(--pulse-primary-hover)]" />
                        {pill.label}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Right Column - Video Loader */}
              <div className="lg:col-span-5 flex justify-center items-center w-full min-w-0">
                <div className="w-full max-w-md rounded-xl sm:rounded-2xl border border-[var(--pulse-border)] bg-[var(--pulse-surface)] shadow-xl sm:shadow-2xl overflow-hidden relative group">
                  <div className="flex items-center gap-1.5 px-3 sm:px-4 py-2 border-b border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-hover)]">
                    <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-red-400/80" />
                    <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 text-[10px] sm:text-xs text-[var(--pulse-text-muted)] font-mono flex items-center gap-1.5">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--pulse-primary)] animate-pulse" />
                      pulse — preview.mp4
                    </span>
                  </div>
                  <div className="relative aspect-video w-full overflow-hidden bg-black flex items-center justify-center">
                    <video
                      src={veoVideoLoader}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover rounded-b-xl sm:rounded-b-2xl"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <PulseDivider />

      {/* FEATURES SECTION */}
      <section id="features" className={STYLES.SECTION}>
        <div className="mx-auto max-w-7xl">
          <h2 className={STYLES.HEADING_H2}>Everything you need to collaborate</h2>
          <p className={STYLES.SUBHEADING}>
            Simple, private tools for teams that value clear communication and privacy.
          </p>

          <div className="mt-8 sm:mt-12 grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_FEATURES.map((feature, idx) => (
              <FeatureCard
                key={idx}
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
              />
            ))}
          </div>

          {/* AI Summarize Showcase Banner */}
          <div className="relative mt-10 sm:mt-14 overflow-hidden rounded-2xl sm:rounded-3xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] backdrop-blur-xl shadow-xl transition-all duration-300 hover:border-[var(--pulse-primary)]/40">
            {/* Theme-aware background images */}
            <div
              className="absolute inset-0 -z-10 bg-cover bg-center opacity-40 dark:hidden"
              style={{ backgroundImage: `url(${whiteBgImg})` }}
            />
            <div
              className="absolute inset-0 -z-10 bg-cover bg-center opacity-30 hidden dark:block"
              style={{ backgroundImage: `url(${blackBgImg})` }}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 items-center p-6 sm:p-8 lg:p-10 gap-8">
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.6 }}
                className="lg:col-span-5 text-center lg:text-left"
              >
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] border border-[var(--pulse-primary)]/20">
                  AI Assistant
                </span>
                <h3 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[var(--pulse-text)] tracking-tight">
                  Catch up in seconds, not minutes
                </h3>
                <p className="mt-3 text-sm sm:text-base leading-relaxed text-[var(--pulse-text-secondary)]">
                  Ask Pulse AI to summarize long message threads, extract key decisions, or surface unanswered questions so you never miss a beat.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-3 text-xs font-semibold text-[var(--pulse-primary-hover)]">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--pulse-primary-soft)] border border-[var(--pulse-primary)]/20">
                    ⚡ Instant catchup
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--pulse-primary-soft)] border border-[var(--pulse-primary)]/20">
                    💬 Thread summaries
                  </span>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="lg:col-span-7 flex justify-center items-center"
              >
                <div className="relative w-full max-w-2xl overflow-hidden rounded-xl sm:rounded-2xl border border-[var(--pulse-border)] bg-[var(--pulse-surface)] shadow-2xl group transition-all duration-500 hover:-translate-y-2 hover:scale-[1.02]">
                  <img
                    src={aiSummarizeImg}
                    alt="AI Thread Summarization Preview"
                    className="w-full h-auto object-cover rounded-xl sm:rounded-2xl transition-transform duration-500 group-hover:scale-[1.02] mix-blend-normal"
                  />
                  <div className="absolute inset-0 pointer-events-none rounded-xl sm:rounded-2xl ring-1 ring-inset ring-[var(--pulse-border-subtle)]" />
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* HOW IT WORKS */}
      <section className={`${STYLES.SECTION_ALT} h-auto`}>
        <div className="mx-auto max-w-5xl">
          <h2 className={STYLES.HEADING_H2}>Simple to start</h2>
          <div className="mt-8 sm:mt-12 grid gap-6 sm:gap-8 grid-cols-1 sm:grid-cols-3">
            {GETTING_STARTED_STEPS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-5 sm:p-6 shadow-2xs sm:shadow-xs flex flex-col items-center text-center backdrop-blur-xl"
              >
                <div className="text-4xl sm:text-5xl font-extrabold text-[var(--pulse-primary)]/30">
                  {item.step}
                </div>
                <h3 className={`mt-2 ${STYLES.HEADING_H3}`}>{item.title}</h3>
                <p className="mt-2 text-xs sm:text-sm font-medium text-[var(--pulse-text-secondary)]">{item.desc}</p>
                {item.step !== "03" && (
                  <>
                    <ChevronRight className="absolute -right-4 top-1/2 hidden -translate-y-1/2 text-[var(--pulse-border)] sm:block h-6 w-6" />
                    <ChevronDown className="mt-4 text-[var(--pulse-primary)]/40 sm:hidden h-5 w-5" />
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* ECOSYSTEM / ARCHITECTURE */}
      <section className={STYLES.SECTION}>
        <div className="mx-auto max-w-5xl">
          <h2 className={STYLES.HEADING_H2}>Built to be dependable</h2>
          <p className={STYLES.SUBHEADING}>
            Fast, reliable infrastructure that keeps your conversations flowing without a hitch.
          </p>

          <div className="mt-8 sm:mt-12 grid gap-6 sm:gap-8 grid-cols-1 md:grid-cols-3">
            {ARCHITECTURE_CARDS.map((card, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-5 sm:p-6 text-center backdrop-blur-xl transition hover:shadow-xl hover:border-[var(--pulse-primary)]/40 shadow-xs sm:shadow-sm"
              >
                {getArchitectureIcon(card.type)}
                <h3 className={`mt-3 sm:mt-4 ${STYLES.HEADING_H3}`}>{card.title}</h3>
                <div className="mt-3 sm:mt-4 flex flex-wrap justify-center gap-1.5 sm:gap-2">
                  {card.badges.map((badge, bIdx) => (
                    <span key={bIdx} className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] border border-[var(--pulse-primary)]/20">
                      {badge}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Scaling callout */}
          <div className="mt-8 sm:mt-10 flex justify-center w-full">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--pulse-border)] bg-[var(--pulse-surface)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--pulse-text-secondary)] shadow-2xs text-center max-w-full flex-wrap justify-center">
              <Layers className="h-4 w-4 text-[var(--pulse-primary-hover)] shrink-0" />
              <span>Encrypted storage · HD video engine · Low-latency network</span>
            </div>
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* ADVANCED MODULES */}
      <section id="advanced-features" className={STYLES.SECTION}>
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 sm:mb-12">
            <h2 className={STYLES.HEADING_H2}>More tools for your team</h2>
            <p className={STYLES.SUBHEADING}>Built-in features designed to simplify daily collaboration.</p>
          </div>

          <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {ADVANCED_FEATURES.map((feature, idx) => (
              <FeatureCard
                key={idx}
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
              />
            ))}
          </div>
        </div>
      </section>

      <PulseDivider />

      <section className="py-12 sm:py-16 px-4">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-center text-[var(--pulse-text)]">
            Frequently asked questions
          </h2>
          <div className="mt-8 sm:mt-10 space-y-3 sm:space-y-4">
            {FAQ_ITEMS.map((faq, idx) => (
              <details
                key={idx}
                className="group rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-4 sm:p-6 backdrop-blur-xl transition hover:shadow-md shadow-2xs sm:shadow-xs"
              >
                <summary className="flex cursor-pointer items-center justify-between text-base sm:text-lg font-bold text-[var(--pulse-text)] gap-4">
                  <span className="flex-1 min-w-0">{faq.question}</span>
                  <span className="text-[var(--pulse-primary-hover)] transition-transform group-open:rotate-180 shrink-0 text-xs sm:text-base">
                    ▼
                  </span>
                </summary>
                <p className="mt-3 sm:mt-4 text-xs sm:text-sm font-medium text-[var(--pulse-text-secondary)] leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className={STYLES.SECTION}>
        <div className="mx-auto max-w-3xl text-center">
          <h2 className={STYLES.HEADING_H2}>Start collaborating today</h2>
          <p className="mt-3 sm:mt-4 text-sm sm:text-base lg:text-lg font-medium text-[var(--pulse-text-secondary)]">
            Private, fast, and simple. Set up your workspace in minutes.
          </p>
          <div className="mt-6 sm:mt-8 flex justify-center w-full">
            <Link to="/register" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full min-h-[48px] sm:w-auto bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-bold shadow-lg shadow-[var(--pulse-primary)]/25 hover:shadow-[var(--pulse-primary)]/35 hover:-translate-y-0.5 transition-all px-8 py-4 rounded-xl cursor-pointer text-sm sm:text-base border-none"
              >
                Get started free
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

