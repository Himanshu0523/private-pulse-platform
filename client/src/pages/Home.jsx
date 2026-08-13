import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { ChevronRight, ChevronDown, Server, Layers, Cloud, Cpu, Terminal, Database } from "lucide-react";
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
  TECH_STACK_CATEGORIES,
  FAQ_ITEMS,
} from "@/constants/content";

// ---------- FeatureCard Component ----------
function FeatureCard({ icon: Icon, title, description }) {
  return (
    <div className="group flex flex-col items-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-surface/90 dark:bg-surface2/60 p-6 sm:p-8 text-center backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:bg-surface dark:hover:bg-surface2 hover:shadow-xl shadow-xs sm:shadow-sm">
      <div className="mb-4 sm:mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 transition-transform duration-300 group-hover:scale-110 group-hover:bg-emerald-500/20 shrink-0">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className={STYLES.HEADING_H3}>{title}</h3>
      <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">{description}</p>
    </div>
  );
}

// ---------- PulseDivider Component ----------
const PulseDivider = () => {
  const forwardPath =
    "M0 30 L100 30 L120 30 L140 10 L160 50 L180 30 L200 30 L300 30 L400 30 L420 30 L440 5 L460 55 L480 30 L500 30 L600 30 L700 30 L720 30 L740 10 L760 50 L780 30 L800 30 L900 30 L1000 30 L1020 30 L1040 5 L1060 55 L1080 30 L1100 30 L1200 30";
  const reversePath =
    " L1100 30 L1080 30 L1060 55 L1040 5 L1020 30 L1000 30 L900 30 L800 30 L780 30 L760 50 L740 10 L720 30 L700 30 L600 30 L500 30 L480 30 L460 55 L440 5 L420 30 L400 30 L300 30 L200 30 L180 30 L160 50 L140 10 L120 30 L100 30 L0 30";
  const infiniteLoopPath = forwardPath + reversePath;

  return (
    <div >
      <svg
        viewBox="0 0 1200 60"
        className="w-full h-full text-emerald-500/25 dark:text-emerald-400/20"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Static pulse line */}
        <path
          d={forwardPath}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Animated dot following the line */}
        <circle
          r="4"
          className="fill-emerald-500 dark:fill-emerald-400"
          style={{ filter: "drop-shadow(0px 0px 6px #10b981)" }}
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
        return <Terminal className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-emerald-600 dark:text-emerald-400" />;
      case "server":
        return <Server className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-emerald-600 dark:text-emerald-400" />;
      case "cloud":
        return <Cloud className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-emerald-600 dark:text-emerald-400" />;
      default:
        return null;
    }
  };
  const getTechIcon = (type) => {
    switch (type) {
      case "cpu":
        return <Cpu className="h-7 w-7 sm:h-8 sm:w-8 text-emerald-600 dark:text-emerald-400" />;
      case "server":
        return <Server className="h-7 w-7 sm:h-8 sm:w-8 text-emerald-600 dark:text-emerald-400" />;
      case "database":
        return <Database className="h-7 w-7 sm:h-8 sm:w-8 text-emerald-600 dark:text-emerald-400" />;
      case "cloud":
        return <Cloud className="h-7 w-7 sm:h-8 sm:w-8 text-emerald-600 dark:text-emerald-400" />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden py-8 sm:py-16 lg:py-24 px-3 sm:px-6 lg:px-8">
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
          <div className="relative rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-surface/95 dark:bg-surface2/70 p-4 sm:p-8 lg:p-12 backdrop-blur-2xl shadow-xl sm:shadow-2xl">
            <div className="grid gap-8 lg:gap-10 lg:grid-cols-12 items-center relative z-10">
              {/* Left Column - Content */}
              <div className="lg:col-span-7 text-center lg:text-left flex flex-col items-center lg:items-start">
                {/* Badge */}
                <div
                  className="animate-fade-in-up mb-4 sm:mb-6 inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs lg:text-sm font-bold text-emerald-800 dark:text-emerald-300 shadow-xs backdrop-blur-md text-center"
                  style={{ animationDelay: "0.1s" }}
                >
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  <span>{HERO_CONTENT.badge}</span>
                </div>

                {/* Headline */}
                <h1
                  className="animate-fade-in-up font-display text-2xl sm:text-4xl lg:text-5xl xl:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.2] sm:leading-[1.15] text-balance"
                  style={{ animationDelay: "0.2s" }}
                >
                  {HERO_CONTENT.titlePart1}{" "}
                  <br className="hidden sm:block" />
                  <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 dark:from-emerald-400 dark:via-teal-300 dark:to-emerald-300 bg-clip-text text-transparent block sm:inline mt-1 sm:mt-0">
                    {HERO_CONTENT.titleHighlight}
                  </span>
                </h1>

                {/* Description */}
                <p
                  className="animate-fade-in-up mt-4 sm:mt-5 text-sm sm:text-base lg:text-lg font-medium text-slate-700 dark:text-slate-300 lg:max-w-xl leading-relaxed text-balance"
                  style={{ animationDelay: "0.3s" }}
                >
                  {HERO_CONTENT.description}
                </p>

                {/* CTA Group */}
                <div
                  className="animate-fade-in-up mt-6 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 sm:gap-4 w-full sm:w-auto"
                  style={{ animationDelay: "0.4s" }}
                >
                  <Link to="/register" className="w-full sm:w-auto">
                    <Button
                      size="lg"
                      className="w-full min-h-[48px] sm:w-auto bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white font-bold shadow-lg shadow-emerald-600/30 hover:shadow-emerald-600/40 hover:-translate-y-0.5 transition-all px-7 py-3.5 rounded-xl cursor-pointer text-sm sm:text-base"
                    >
                      Get started free
                    </Button>
                  </Link>
                  <Link to="/docs" className="w-full sm:w-auto">
                    <Button
                      variant="outline"
                      size="lg"
                      className="w-full min-h-[48px] sm:w-auto border-slate-300 dark:border-slate-700 bg-surface dark:bg-surface2/80 text-slate-900 dark:text-slate-100 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 shadow-xs hover:shadow-md transition-all px-7 py-3.5 rounded-xl cursor-pointer text-sm sm:text-base"
                    >
                      View documentation
                    </Button>
                  </Link>
                </div>

                {/* Feature Pills */}
                <div
                  className="animate-fade-in-up mt-6 sm:mt-8 flex flex-wrap items-center justify-center gap-2 text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-200 lg:justify-start w-full"
                  style={{ animationDelay: "0.5s" }}
                >
                  {HERO_CONTENT.featurePills.map((pill, idx) => {
                    const IconComponent = pill.icon;
                    return (
                      <span key={idx} className={STYLES.FEATURE_PILL}>
                        <IconComponent className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />{" "}
                        {pill.label}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Right Column - Video Loader */}
              <div
                className="animate-fade-in-up lg:col-span-5 flex justify-center items-center w-full min-w-0"
                style={{ animationDelay: "0.6s" }}
              >
                <div className="w-full max-w-md rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 dark:bg-slate-950 shadow-xl sm:shadow-2xl overflow-hidden relative group">
                  <div className="flex items-center gap-1.5 px-3 sm:px-4 py-2 border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-xs">
                    <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-red-500/80" />
                    <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-yellow-500/80" />
                    <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-green-500/80" />
                    <span className="ml-2 text-[10px] sm:text-xs text-slate-400 font-mono flex items-center gap-1.5">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      pulse — veo_loader.mp4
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
          <h2 className={STYLES.HEADING_H2}>Core real‑time primitives</h2>
          <p className={STYLES.SUBHEADING}>
            Everything you need to build chat, voice/video, and collaborative apps.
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
          <div className="relative mt-10 sm:mt-14 overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-surface/90 dark:bg-surface2/60 backdrop-blur-md shadow-xl transition-all duration-300 hover:border-emerald-500/40">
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
              <div className="lg:col-span-5 text-center lg:text-left">
                <span className={STYLES.BADGE_EMERALD}>
                  AI-Powered Intelligence
                </span>
                <h3 className="mt-3 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                  Smart AI Thread Summarization
                </h3>
                <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
                  Catch up on key takeaways instantly. Our integrated AI model analyzes long conversations, extracts key action items, and generates concise summaries with custom prompts.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/20 backdrop-blur-sm">
                    ⚡ Instant Catchup
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/20 backdrop-blur-sm">
                    🤖 LLM Prompt Tuning
                  </span>
                </div>
              </div>
              <div className="lg:col-span-7 flex justify-center items-center">
                <div className="relative w-full max-w-2xl overflow-hidden rounded-xl sm:rounded-2xl border border-slate-700/50 bg-slate-950 shadow-2xl group">
                  <img
                    src={aiSummarizeImg}
                    alt="AI Thread Summarization Preview"
                    className="w-full h-auto object-cover rounded-xl sm:rounded-2xl transition-transform duration-500 group-hover:scale-[1.02] mix-blend-normal"
                  />
                  {/* Subtle edge overlay matching theme background */}
                  <div className="absolute inset-0 pointer-events-none rounded-xl sm:rounded-2xl ring-1 ring-inset ring-slate-800/40" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* HOW IT WORKS (Developer Steps) */}
      <section className={`${STYLES.SECTION_ALT} h-auto`}>
        <div className="mx-auto max-w-5xl">
          <h2 className={STYLES.HEADING_H2}>Get started in under a minute</h2>
          <div className="mt-8 sm:mt-12 grid gap-6 sm:gap-8 grid-cols-1 sm:grid-cols-3">
            {GETTING_STARTED_STEPS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-surface dark:bg-surface2/60 p-5 sm:p-6 shadow-2xs sm:shadow-xs flex flex-col items-center"
              >
                <div className="text-4xl sm:text-5xl font-extrabold text-emerald-600/30 dark:text-emerald-400/30">
                  {item.step}
                </div>
                <h3 className={`mt-2 ${STYLES.HEADING_H3}`}>{item.title}</h3>
                <p className="mt-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400">{item.desc}</p>
                {item.step !== "03" && (
                  <>
                    <ChevronRight className="absolute -right-4 top-1/2 hidden -translate-y-1/2 text-slate-400 dark:text-slate-600 sm:block h-6 w-6" />
                    <ChevronDown className="mt-4 text-emerald-500/40 dark:text-emerald-400/40 sm:hidden h-5 w-5" />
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
          <h2 className={STYLES.HEADING_H2}>Architecture overview</h2>
          <p className={STYLES.SUBHEADING}>
            A modular monolith that scales horizontally when you need it.
          </p>

          <div className="mt-8 sm:mt-12 grid gap-6 sm:gap-8 grid-cols-1 md:grid-cols-3">
            {ARCHITECTURE_CARDS.map((card, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-surface dark:bg-surface2/60 p-5 sm:p-6 backdrop-blur-sm transition hover:shadow-xl hover:border-emerald-500/40 shadow-xs sm:shadow-sm"
              >
                {getArchitectureIcon(card.type)}
                <h3 className={`mt-3 sm:mt-4 ${STYLES.HEADING_H3}`}>{card.title}</h3>
                <div className="mt-3 sm:mt-4 flex flex-wrap justify-center gap-1.5 sm:gap-2">
                  {card.badges.map((badge, bIdx) => (
                    <span key={bIdx} className={STYLES.BADGE_EMERALD}>
                      {badge}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Scaling callout */}
          <div className="mt-8 sm:mt-10 flex justify-center w-full">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-surface dark:bg-surface2/80 px-4 py-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 shadow-2xs text-center max-w-full flex-wrap justify-center">
              <Layers className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Mediasoup worker pool · Simulcast 720p/360p · Redis adapter</span>
            </div>
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* ADVANCED MODULES */}
      <section id="advanced-features" className={STYLES.SECTION}>
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 sm:mb-12">
            <h2 className={STYLES.HEADING_H2}>Built‑in advanced modules</h2>
            <p className={STYLES.SUBHEADING}>Pre‑built features that speed up development.</p>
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

      <section className="bg-surface2/50 dark:bg-surface2/30 border-t border-border/50 py-12 sm:py-16 lg:py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-center text-slate-900 dark:text-slate-100">
            Frequently asked questions
          </h2>
          <div className="mt-8 sm:mt-10 space-y-3 sm:space-y-4">
            {FAQ_ITEMS.map((faq, idx) => (
              <details
                key={idx}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-surface dark:bg-surface2/60 p-4 sm:p-6 backdrop-blur-sm transition hover:shadow-md shadow-2xs sm:shadow-xs"
              >
                <summary className="flex cursor-pointer items-center justify-between text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 gap-4">
                  <span className="flex-1 min-w-0">{faq.question}</span>
                  <span className="text-emerald-600 dark:text-emerald-400 transition-transform group-open:rotate-180 shrink-0 text-xs sm:text-base">
                    ▼
                  </span>
                </summary>
                <p className="mt-3 sm:mt-4 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className={STYLES.SECTION}>
        <div className="mx-auto max-w-3xl">
          <h2 className={STYLES.HEADING_H2}>Start building real‑time today.</h2>
          <p className="mt-3 sm:mt-4 text-sm sm:text-base lg:text-lg font-medium text-slate-600 dark:text-slate-400">
            Open source, MIT licensed, and ready for production. Be among the first teams on Pulse.
          </p>
          <div className="mt-6 sm:mt-8 flex justify-center w-full">
            <Link to="/register" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full min-h-[48px] sm:w-auto bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white font-bold shadow-lg shadow-emerald-600/30 hover:shadow-emerald-600/40 hover:-translate-y-0.5 transition-all px-8 py-4 rounded-xl cursor-pointer text-sm sm:text-base"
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
