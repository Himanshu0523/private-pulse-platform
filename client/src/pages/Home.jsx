import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import {
  MessageCircle,
  Video,
  Pencil,
  Users,
  Bell,
  Shield,
  Sparkles,
  ChevronRight,
  Server,
  Layers,
  Lock,
  Bot,
  BookOpen,
  Clock,
  Paintbrush,
  Database,
  Cloud,
  Cpu,
  Terminal,
  GitBranch,
  Key,
  Zap,
  Link as LinkIcon,
  UserCheck,
  Globe,
} from "lucide-react";

// ---------- FeatureCard Component ----------
function FeatureCard({ icon: Icon, title, description }) {
  return (
    <div className="group flex flex-col items-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-surface/90 dark:bg-surface2/60 p-8 text-center backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:bg-surface dark:hover:bg-surface2 hover:shadow-xl shadow-sm">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 transition-transform duration-300 group-hover:scale-110 group-hover:bg-emerald-500/20">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mb-2 text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">{description}</p>
    </div>
  );
}

// ---------- PulseDivider ----------
const PulseDivider = () => {
  const forwardPath = "M0 30 L100 30 L120 30 L140 10 L160 50 L180 30 L200 30 L300 30 L400 30 L420 30 L440 5 L460 55 L480 30 L500 30 L600 30 L700 30 L720 30 L740 10 L760 50 L780 30 L800 30 L900 30 L1000 30 L1020 30 L1040 5 L1060 55 L1080 30 L1100 30 L1200 30";
  const reversePath = " L1100 30 L1080 30 L1060 55 L1040 5 L1020 30 L1000 30 L900 30 L800 30 L780 30 L760 50 L740 10 L720 30 L700 30 L600 30 L500 30 L480 30 L460 55 L440 5 L420 30 L400 30 L300 30 L200 30 L180 30 L160 50 L140 10 L120 30 L100 30 L0 30";
  const infiniteLoopPath = forwardPath + reversePath;

  return (
    <div className="py-8 relative mx-auto flex h-16 w-full items-center justify-center overflow-hidden bg-background px-5 md:px-10">
      <svg
        viewBox="0 0 1200 60"
        className="w-full text-emerald-500/25 dark:text-emerald-400/20"
        preserveAspectRatio="xMidYMid meet"
      >
        <path
          d={forwardPath}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="animate-pulse"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          r="4"
          className="fill-emerald-500 dark:fill-emerald-400"
          style={{ filter: "drop-shadow(0px 0px 6px #10b981)" }}
        >
          <animateMotion dur="8s" repeatCount="indefinite" path={infiniteLoopPath} />
        </circle>
      </svg>
    </div>
  );
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-text">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden py-12 sm:py-20 lg:py-24">
        <div className="absolute inset-0 -z-10 opacity-15 dark:opacity-25 bg-[url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%22currentColor%22 fill-opacity=%220.15%22%3E%3Cpath d=%22M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] bg-[length:60px_60px]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl border border-slate-200 dark:border-slate-800 bg-surface/95 dark:bg-surface2/70 p-6 sm:p-10 lg:p-12 backdrop-blur-2xl shadow-2xl">
            <div className="grid gap-10 lg:grid-cols-12 items-center relative z-10">
              {/* Left Column - Content */}
              <div className="lg:col-span-7 text-center lg:text-left flex flex-col items-center lg:items-start">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-300 shadow-sm backdrop-blur-md">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  Mediasoup SFU · Socket.IO · Redis Pub/Sub
                </div>

                <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50 sm:text-5xl lg:text-6xl leading-[1.15]">
                  A real‑time collaboration stack{" "}
                  <br className="hidden sm:block" />
                  <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 dark:from-emerald-400 dark:via-teal-300 dark:to-emerald-300 bg-clip-text text-transparent">
                    built for developers.
                  </span>
                </h1>

                <p className="mt-5 text-base sm:text-lg font-medium text-slate-700 dark:text-slate-300 lg:max-w-xl leading-relaxed">
                  Deploy chat, voice/video, whiteboard, and E2EE into your app with a single Node.js server. Open source, horizontally scalable.
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-4 lg:justify-start w-full sm:w-auto">
                  <Link to="/register" className="w-full sm:w-auto">
                    <Button
                      size="lg"
                      className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white font-bold shadow-lg shadow-emerald-600/30 hover:shadow-emerald-600/40 hover:-translate-y-0.5 transition-all px-7 py-3.5 rounded-xl cursor-pointer"
                    >
                      Get started free
                    </Button>
                  </Link>
                  <Link to="/login" className="w-full sm:w-auto">
                    <Button
                      variant="outline"
                      size="lg"
                      className="w-full sm:w-auto border-slate-300 dark:border-slate-700 bg-surface dark:bg-surface2/80 text-slate-900 dark:text-slate-100 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 shadow-sm hover:shadow-md transition-all px-7 py-3.5 rounded-xl cursor-pointer"
                    >
                      View documentation
                    </Button>
                  </Link>
                </div>

                {/* Feature Pills */}
                <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 lg:justify-start">
                  <span className="flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700/80 bg-surface dark:bg-surface2/80 px-3.5 py-1.5 shadow-xs hover:shadow-sm transition-all">
                    <GitBranch className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> MIT Licensed
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700/80 bg-surface dark:bg-surface2/80 px-3.5 py-1.5 shadow-xs hover:shadow-sm transition-all">
                    <Key className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> JWT + HTTP‑Only Refresh
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700/80 bg-surface dark:bg-surface2/80 px-3.5 py-1.5 shadow-xs hover:shadow-sm transition-all">
                    <Lock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> AES‑256‑GCM + ECDH
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700/80 bg-surface dark:bg-surface2/80 px-3.5 py-1.5 shadow-xs hover:shadow-sm transition-all">
                    <Zap className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Simulcast (720p/360p/180p)
                  </span>
                </div>
              </div>

              {/* Right Column - Code Example */}
              <div className="lg:col-span-5 flex justify-center items-center w-full px-2 sm:px-4">
                <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 dark:bg-slate-950 shadow-2xl overflow-hidden">
                  <div className="flex items-center gap-1.5 px-4 py-2 border-b border-slate-800">
                    <span className="h-3 w-3 rounded-full bg-red-500/80" />
                    <span className="h-3 w-3 rounded-full bg-yellow-500/80" />
                    <span className="h-3 w-3 rounded-full bg-green-500/80" />
                    <span className="ml-2 text-xs text-slate-500 font-mono">terminal — client.js</span>
                  </div>
                  <pre className="p-4 text-xs sm:text-sm font-mono text-emerald-400 leading-relaxed overflow-x-auto">
                    <code>{`import { io } from "socket.io-client";

const socket = io("https://your-server.com", {
  auth: { token: jwtToken },
});

// Join a room and send encrypted message
socket.emit("join-room", roomCode);
socket.emit("send-message", {
  conversationId: "67a1b...",
  content: encryptedPayload,   // AES-256-GCM
});`}</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* FEATURES SECTION */}
      <section id="features" className="py-20 text-center">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
            Core real‑time primitives
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base font-medium text-slate-600 dark:text-slate-400">
            Everything you need to build chat, voice/video, and collaborative apps.
          </p>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={MessageCircle}
              title="WebSocket Messaging"
              description="Socket.IO‑powered messaging with acknowledgments, delivery receipts, and offline message queuing."
            />
            <FeatureCard
              icon={Video}
              title="Mediasoup SFU"
              description="Selective Forwarding Unit for multi‑party video/audio with simulcast, SVC, and bandwidth estimation."
            />
            <FeatureCard
              icon={Pencil}
              title="Collaborative Canvas"
              description="Real‑time synchronized drawing using shared data channels and operational transforms."
            />
            <FeatureCard
              icon={Users}
              title="Rooms & Channels"
              description="Create public/private rooms, manage participants, and broadcast targeted events."
            />
            <FeatureCard
              icon={Bell}
              title="Push & In‑App Notifications"
              description="Real‑time alerts via WebSockets, with FCM/APNs integration for offline delivery."
            />
            <FeatureCard
              icon={Shield}
              title="End‑to‑End Encryption"
              description="Client‑side AES‑256‑GCM encryption with ECDH key exchange – server stores only ciphertext."
            />
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* HOW IT WORKS (Developer Steps) */}
      <section className="bg-surface2/50 dark:bg-surface2/30 border-y border-border/50 py-20 text-center">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
            Get started in under a minute
          </h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-3">
            {[
              {
                step: "01",
                title: "Install & configure",
                desc: "Clone the repo, run npm install, and set your .env variables.",
              },
              {
                step: "02",
                title: "Connect your clients",
                desc: "Use the Socket.IO client and REST API to join rooms and send messages.",
              },
              {
                step: "03",
                title: "Extend & scale",
                desc: "Add custom handlers, deploy behind a load balancer, and horizontally scale with Redis.",
              },
            ].map((item) => (
              <div key={item.step} className="relative rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-surface dark:bg-surface2/60 p-6 shadow-xs">
                <div className="text-5xl font-extrabold text-emerald-600/30 dark:text-emerald-400/30">
                  {item.step}
                </div>
                <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-slate-100">{item.title}</h3>
                <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-400">{item.desc}</p>
                {item.step !== "03" && (
                  <ChevronRight className="absolute -right-4 top-1/2 hidden -translate-y-1/2 text-slate-400 dark:text-slate-600 sm:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* ECOSYSTEM / ARCHITECTURE */}
      <section className="py-20 text-center">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
            Architecture overview
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base font-medium text-slate-600 dark:text-slate-400">
            A modular monolith that scales horizontally when you need it.
          </p>

          <div className="mt-12 grid items-center gap-8 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-surface dark:bg-surface2/60 p-6 backdrop-blur-sm transition hover:shadow-xl hover:border-emerald-500/40 shadow-sm">
              <Terminal className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
              <h3 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">Node.js Server</h3>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 dark:bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Express 5</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 dark:bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Socket.IO</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 dark:bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Mediasoup</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-surface dark:bg-surface2/60 p-6 backdrop-blur-sm transition hover:shadow-xl hover:border-emerald-500/40 shadow-sm">
              <Server className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
              <h3 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">Data & State</h3>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 dark:bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">MongoDB Atlas</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 dark:bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">GridFS</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 dark:bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Redis</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-surface dark:bg-surface2/60 p-6 backdrop-blur-sm transition hover:shadow-xl hover:border-emerald-500/40 shadow-sm">
              <Cloud className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
              <h3 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">Infrastructure</h3>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 dark:bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Docker</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 dark:bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Prometheus</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 dark:bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">TURN/STUN</span>
              </div>
            </div>
          </div>

          {/* Scaling callout */}
          <div className="mt-10 flex justify-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-surface dark:bg-surface2/80 px-5 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 shadow-sm">
              <Layers className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Mediasoup worker pool · Simulcast 720p/360p/180p · Redis adapter for horizontal scaling
            </div>
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* ADVANCED MODULES (with new features) */}
      <section id="advanced-features" className="py-20 text-center">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
              Built‑in advanced modules
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base font-medium text-slate-600 dark:text-slate-400">
              Pre‑built features that speed up development.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={Lock}
              title="E2EE Payload Encryption"
              description="AES‑256‑GCM client‑side encryption with ECDH key exchange – zero‑knowledge on the server."
            />
            <FeatureCard
              icon={Bot}
              title="AI Summarization & Search"
              description="REST endpoints to summarize threads and perform natural language search across your data."
            />
            <FeatureCard
              icon={BookOpen}
              title="Knowledge Base API"
              description="Create, tag, and query team documentation with full‑text search and role‑based access."
            />
            <FeatureCard
              icon={Clock}
              title="Scheduled Message Delivery"
              description="Set future delivery timestamps – messages remain encrypted until dispatch."
            />
            <FeatureCard
              icon={Paintbrush}
              title="Whiteboard Data Channel"
              description="Sync drawing strokes via Socket.IO, with undo/redo and multi‑cursor awareness."
            />
            <FeatureCard
              icon={UserCheck}
              title="Live Presence"
              description="Online/Away/Busy/Offline status via Redis heartbeat, broadcast in real‑time."
            />
            <FeatureCard
              icon={LinkIcon}
              title="Rich Link Previews"
              description="Automatically unfurl GitHub, YouTube, Figma, and Jira links into rich preview cards."
            />
            <FeatureCard
              icon={Users}
              title="Workspace Multi‑Tenancy"
              description="Isolate data per workspace with admin/moderator/member roles and scoped channels."
            />
            {/* New row's extra card on larger screens */}
            <div className="sm:col-span-2 lg:col-span-1" /> {/* placeholder for grid alignment if needed, or remove */}
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* TECH STACK */}
      <section className="bg-surface2/50 dark:bg-surface2/30 border-y border-border/50 py-20 text-center">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
            Production‑grade tooling
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base font-medium text-slate-600 dark:text-slate-400">
            The same technologies used by high‑scale real‑time applications.
          </p>

          <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col items-center gap-4">
              <div className="rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 p-3">
                <Cpu className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100">Frontend</h3>
              <div className="flex flex-wrap justify-center gap-2">
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">React 19</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Vite 8</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">TailwindCSS 4</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Zustand</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">React Query</span>
              </div>
            </div>

            <div className="flex flex-col items-center gap-4">
              <div className="rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 p-3">
                <Server className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100">Backend & Real‑time</h3>
              <div className="flex flex-wrap justify-center gap-2">
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Node.js</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Express 5</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Socket.IO 4</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Mediasoup</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">JWT</span>
              </div>
            </div>

            <div className="flex flex-col items-center gap-4">
              <div className="rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 p-3">
                <Database className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100">Data & Storage</h3>
              <div className="flex flex-wrap justify-center gap-2">
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">MongoDB Atlas</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">GridFS</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Redis</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Web Crypto</span>
              </div>
            </div>

            <div className="flex flex-col items-center gap-4">
              <div className="rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 p-3">
                <Cloud className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100">DevOps</h3>
              <div className="flex flex-wrap justify-center gap-2">
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Winston</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Morgan</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Prometheus</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">Rate Limit</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* FAQ — now technical and honest */}
      <section className="bg-surface2/50 dark:bg-surface2/30 border-t border-border/50 py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-center text-slate-900 dark:text-slate-100 sm:text-4xl">
            Frequently asked questions
          </h2>
          <div className="mt-10 space-y-4">
            <details className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-surface dark:bg-surface2/60 p-6 backdrop-blur-sm transition hover:shadow-md shadow-xs">
              <summary className="flex cursor-pointer items-center justify-between text-lg font-bold text-slate-900 dark:text-slate-100">
                Is my data encrypted end‑to‑end?
                <span className="ml-4 text-emerald-600 dark:text-emerald-400 transition-transform group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                Yes. Messages are encrypted with AES‑256‑GCM on the client using keys exchanged via ECDH. The server only stores ciphertext and has no access to plaintext. Signaling and WebRTC media are encrypted via DTLS‑SRTP and TLS.
              </p>
            </details>

            <details className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-surface dark:bg-surface2/60 p-6 backdrop-blur-sm transition hover:shadow-md shadow-xs">
              <summary className="flex cursor-pointer items-center justify-between text-lg font-bold text-slate-900 dark:text-slate-100">
                Can I self‑host Pulse?
                <span className="ml-4 text-emerald-600 dark:text-emerald-400 transition-transform group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                Absolutely. Pulse is a single Node.js process that you can run on your own infrastructure. You just need MongoDB and Redis. The code is MIT licensed.
              </p>
            </details>

            <details className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-surface dark:bg-surface2/60 p-6 backdrop-blur-sm transition hover:shadow-md shadow-xs">
              <summary className="flex cursor-pointer items-center justify-between text-lg font-bold text-slate-900 dark:text-slate-100">
                How many participants can join a video call?
                <span className="ml-4 text-emerald-600 dark:text-emerald-400 transition-transform group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                With Mediasoup SFU and simulcast (720p/360p/180p), we comfortably support 50–100 participants per room. Exact limits depend on server CPU and bandwidth.
              </p>
            </details>

            <details className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-surface dark:bg-surface2/60 p-6 backdrop-blur-sm transition hover:shadow-md shadow-xs">
              <summary className="flex cursor-pointer items-center justify-between text-lg font-bold text-slate-900 dark:text-slate-100">
                Where are uploaded files stored?
                <span className="ml-4 text-emerald-600 dark:text-emerald-400 transition-transform group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                Files are stored in MongoDB GridFS by default. You can swap to Amazon S3 or any S3‑compatible storage by changing the storage adapter.
              </p>
            </details>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-20 text-center">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
            Start building real‑time today.
          </h2>
          <p className="mt-4 text-lg font-medium text-slate-600 dark:text-slate-400">
            Open source, MIT licensed, and ready for production. Be among the first teams on Pulse.
          </p>
          <div className="mt-8">
            <Link to="/register">
              <Button
                size="lg"
                className="bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white font-bold shadow-lg shadow-emerald-600/30 hover:shadow-emerald-600/40 hover:-translate-y-0.5 transition-all px-8 py-4 rounded-xl cursor-pointer"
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