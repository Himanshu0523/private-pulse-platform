import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import {
  MessageCircle,
  Video,
  Pencil,
  Users,
  Bell,
  Shield,
  Send,
  Sparkles,
  ChevronRight,
  Server,
  Layers,
} from "lucide-react";

// ---------- Local sub‑components ----------

// const FeatureCard = ({ icon: Icon, title, description }) => (
//   <div className="group rounded-2xl border border-border/50 bg-surface/50 p-6 backdrop-blur-sm transition hover:scale-[1.02] hover:shadow-primary/20">
//     <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-3 text-primary">
//       <Icon className="h-6 w-6" />
//     </div>
//     <h3 className="text-lg font-semibold text-text">{title}</h3>
//     <p className="mt-1 text-muted">{description}</p>
//   </div>
// );

// function FeatureCard({ icon: Icon, title, description }) {
//   return (
//     <div className="group flex flex-col items-center rounded-2xl border border-white/5 bg-white/[0.02] p-8 text-center backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-white/10 hover:bg-white/[0.05] hover:shadow-2xl">
//       {/* Centered Icon */}
//       <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800/50 transition-transform duration-300 group-hover:scale-110">
//         <Icon className="h-6 w-6 text-emerald-400 group-hover:text-emerald-300" />
//       </div>

//       <h3 className="mb-3 text-lg font-semibold text-white">
//         {title}
//       </h3>

//       <p className="text-sm leading-relaxed text-slate-400">
//         {description}
//       </p>
//     </div>
//   );
// }

function FeatureCard({ icon: Icon, title, description }) {
  return (
    <div className="group flex flex-col items-center rounded-2xl border border-white/5 bg-white/[0.02] p-8 text-center backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-white/10 hover:bg-white/[0.05] hover:shadow-2xl">
      {/* Centered Icon */}
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800/50 transition-transform duration-300 group-hover:scale-110">
        <Icon className="h-6 w-6 text-emerald-400 group-hover:text-emerald-300" />
      </div>

      <h3 className="mb-3 text-lg font-semibold text-white">{title}</h3>

      <p className="text-sm leading-relaxed text-slate-400">{description}</p>
    </div>
  );
}

const PulseDivider = () => {
  const forwardPath = "M0 30 L100 30 L120 30 L140 10 L160 50 L180 30 L200 30 L300 30 L400 30 L420 30 L440 5 L460 55 L480 30 L500 30 L600 30 L700 30 L720 30 L740 10 L760 50 L780 30 L800 30 L900 30 L1000 30 L1020 30 L1040 5 L1060 55 L1080 30 L1100 30 L1200 30";
  
  const reversePath = " L1100 30 L1080 30 L1060 55 L1040 5 L1020 30 L1000 30 L900 30 L800 30 L780 30 L760 50 L740 10 L720 30 L700 30 L600 30 L500 30 L480 30 L460 55 L440 5 L420 30 L400 30 L300 30 L200 30 L180 30 L160 50 L140 10 L120 30 L100 30 L0 30";
  
  const infiniteLoopPath = forwardPath + reversePath;

  return (
    <div className="py-30 relative mx-auto flex h-16 w-full items-center justify-center overflow-hidden bg-background px-5 md:px-10">
      <svg 
        viewBox="0 0 1200 60" 
        className="w-full text-primary/20" 
        preserveAspectRatio="xMidYMid meet"
      >
        {/* The faint background line with a subtle breathing pulse */}
        <path
          d={forwardPath}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="animate-pulse"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {/* The glowing "beat" that travels along the path infinitely */}
        <circle 
          r="4" 
          className="fill-primary"
          style={{ filter: 'drop-shadow(0px 0px 6px var(--primary))' }}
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


const messagePool = [
  {
    user: "Ava Morgan",
    text: "Just pushed the new design system. Thoughts?",
    time: "10:32 AM",
  },
  {
    user: "DC",
    text: "Looking crisp. I’ll update the components tonight.",
    time: "10:33 AM",
  },
  {
    user: "Ren",
    text: "Don’t forget the dark mode variants!",
    time: "10:34 AM",
  },
  {
    user: "Ava Morgan",
    text: "Great catch – I’ll add them now.",
    time: "10:35 AM",
  },
  { user: "DC", text: "Also, the whiteboard is live 🎨", time: "10:36 AM" },
];

const LiveChatMockup = () => {

  const [visibleMessages, setVisibleMessages] = useState(
    messagePool.slice(0, 3),
  );
  const [isTyping, setIsTyping] = useState(false);
  const [messageIndex, setMessageIndex] = useState(3);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        const nextMsg = messagePool[messageIndex % messagePool.length];
        setVisibleMessages((prev) => {
          const newMessages = [...prev, nextMsg];
          if (newMessages.length > 5) newMessages.shift();
          return newMessages;
        });
        setMessageIndex((prev) => prev + 1);
      }, 1500);
    }, 5000);
    return () => clearInterval(interval);
  }, [messageIndex]);

  return (
    <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-surface2 px-4 py-3">
        <div className="flex items-center gap-2">
          {/* OS Buttons */}
          <div className="flex gap-1">
            <span className="h-2 w-2 rounded-full bg-red-500" />
            <span className="h-2 w-2 rounded-full bg-yellow-500" />
            <span className="h-2 w-2 rounded-full bg-green-500" />
          </div>
          <span className="ml-2 text-sm font-medium text-text">
            # Pulse Messenger
          </span>
          <span className="flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-primary" />
            Demo Only...
          </span>
        </div>
        <div className="flex gap-1 text-muted">
          <Video className="h-4 w-4" />
          <Users className="h-4 w-4" />
        </div>
      </div>

      {/* Messages */}
      <div className="flex h-64 flex-col justify-end space-y-2 overflow-y-auto bg-background p-4">
        {visibleMessages.map((msg, idx) => (
          <div key={idx} className="flex items-start gap-2.5 animate-fadeIn">
            {/* Kept text-white here since it's on a solid primary gradient */}
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primaryHover text-xs font-bold text-white">
              {msg.user.charAt(0)}
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-semibold text-text">
                  {msg.user}
                </span>
                <span className="text-[10px] text-muted">{msg.time}</span>
              </div>
              <p className="text-sm text-text">{msg.text}</p>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex items-center gap-2.5 animate-fadeIn">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface2 text-xs font-bold text-muted">
              AI
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-surface2 px-3 py-2">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" />
            </div>
          </div>
        )}
      </div>

      {/* Mock Input */}
      <div className="flex items-center gap-2 border-t border-border bg-surface p-3">
        <div className="flex-1 rounded-full bg-surface2 px-4 py-1.5 text-sm text-muted">
          Message #design...
        </div>
        {/* Kept text-white here since the button is solid primary */}
        <button className="rounded-full bg-primary p-1.5 text-white transition hover:bg-primaryHover">
          <Send className="h-4 w-4" />
        </button>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default function HomePage() {
  return (
    <div>
      {/* HERO – using design tokens for background */}

      <section className="relative overflow-hidden py-20 text-center">
        <div className="absolute inset-0 -z-10 opacity-30 bg-[url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%22%23ffffff%22 fill-opacity=%220.05%22%3E%3Cpath d=%22M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] bg-[length:60px_60px]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl border border-white/10 p-8 sm:p-12 backdrop-blur-xl shadow-2xl">
            <div className="grid items-center gap-12 lg:grid-cols-2 lg:text-left relative z-10">
              {/* Left content */}
              <div>
                <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-primary/10 px-4 py-1.5 text-sm font-medium text-emerald-300 backdrop-blur-md">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  Realtime chat · calls · whiteboard
                </div>

                <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl drop-shadow-md">
                  A messenger that <br />
                  <span className="bg-gradient-to-r from-emerald-300 to-emerald-500 bg-clip-text text-transparent drop-shadow-sm">
                    actually keeps up.
                  </span>
                </h1>

                <p className="mt-4 text-lg text-gray-300 lg:max-w-lg drop-shadow-sm">
                  Chat, call, and sketch together in one workspace – powered by
                  WebRTC and designed for teams that move fast.
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
                  <Link to="/register">
                    <Button
                      size="lg"
                      className="bg-emerald-500/80 text-white backdrop-blur-md border border-emerald-400/50 shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:bg-emerald-500 transition-all"
                    >
                      Create your account
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button
                      variant="outline"
                      size="lg"
                      className="border-white/20 bg-transparent text-white backdrop-blur-sm hover:bg-white/10 transition-all"
                    >
                      Open the app
                    </Button>
                  </Link>
                </div>

                {/* Feature Pills */}
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-gray-300 lg:justify-start">
                  <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-transparent px-3 py-1.5 backdrop-blur-md hover:bg-white/5 transition-colors">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-400" /> No
                    credit card
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-transparent px-3 py-1.5 backdrop-blur-md hover:bg-white/5 transition-colors">
                    <Users className="h-3.5 w-3.5 text-emerald-400" /> Group
                    calls
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-transparent px-3 py-1.5 backdrop-blur-md hover:bg-white/5 transition-colors">
                    <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />{" "}
                    Presence & typing
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-transparent px-3 py-1.5 backdrop-blur-md hover:bg-white/5 transition-colors">
                    <Shield className="h-3.5 w-3.5 text-emerald-400" /> File
                    sharing
                  </span>
                </div>
              </div>

              {/* Right – live mockup */}
              <div className="flex justify-center lg:justify-end relative">
                <div className="relative z-10 w-full">
                  <LiveChatMockup />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-slate-950 py-24 sm:py-32">
        {/* Very subtle grid, no glowing backgrounds */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=%2232%22 height=%2232%22 viewBox=%220 0 32 32%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cpath d=%22M32 0H0v32h32V0zM1 1h30v30H1V1z%22 fill=%22%23ffffff%22 fill-opacity=%220.02%22 fill-rule=%22evenodd%22/%3E%3C/svg%3E')] bg-[length:32px_32px]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-16 lg:grid-cols-2">
            {/* --- LEFT CONTENT --- */}
            <div>
              {/* Simple, clean badge matching your screenshot */}
              <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-sm font-medium text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Realtime chat · calls · whiteboard
              </div>

              {/* Crisp typography without drop shadows */}
              <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
                A messenger that <br className="hidden sm:block" />
                <span className="text-emerald-400">actually keeps up.</span>
              </h1>

              <p className="mt-6 max-w-lg text-lg text-slate-400">
                Chat, call, and sketch together in one workspace – powered by
                WebRTC and designed for teams that move fast.
              </p>

              {/* Flat, solid buttons */}
              <div className="mt-8 flex flex-wrap gap-4">
                <Link to="/register">
                  <Button
                    size="lg"
                    className="rounded-lg bg-emerald-600 px-8 font-semibold text-white hover:bg-emerald-500"
                  >
                    Create your account
                  </Button>
                </Link>
                <Link to="/login">
                  <Button
                    variant="outline"
                    size="lg"
                    className="rounded-lg border-slate-700 bg-slate-900/50 px-8 font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
                  >
                    Open the app
                  </Button>
                </Link>
              </div>

              {/* Minimal feature list (No background pills, just text and icons) */}
              <div className="mt-10 flex flex-wrap gap-6 text-sm font-medium text-slate-400">
                <span className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-500" /> No credit
                  card
                </span>
                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-500" /> Group calls
                </span>
                <span className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-emerald-500" />{" "}
                  Presence & typing
                </span>
                <span className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-emerald-500" /> File sharing
                </span>
              </div>
            </div>

            {/* --- RIGHT MOCKUP --- */}
            <div className="relative">
              {/* A simple dark grounding card to hold your mockup cleanly */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-2 shadow-2xl">
                <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                  <LiveChatMockup />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* FEATURES */}
      <section id="features" className="py-20 text-center">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">
            Everything you need to stay in sync
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted">
            Real‑time collaboration tools that feel like you're in the same
            room.
          </p>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={MessageCircle}
              title="Real‑time chat"
              description="Instant messaging with typing indicators, read receipts, and rich emoji support."
            />
            <FeatureCard
              icon={Video}
              title="HD audio & video calls"
              description="Crystal‑clear group calls with screen sharing and noise suppression."
            />
            <FeatureCard
              icon={Pencil}
              title="Collaborative whiteboard"
              description="Sketch, draw, and brainstorm together – all changes appear live."
            />
            <FeatureCard
              icon={Users}
              title="Friends & groups"
              description="Create private channels, group DMs, and manage permissions easily."
            />
            <FeatureCard
              icon={Bell}
              title="In‑app notifications"
              description="Stay informed with smart notifications that don't overwhelm you."
            />
            <FeatureCard
              icon={Shield}
              title="Secure sessions"
              description="End‑to‑end encryption and JWT authentication keep your data safe."
            />
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* HOW IT WORKS */}
      <section className="bg-surface py-20 text-center">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">
            Get talking in under a minute
          </h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-3">
            {[
              {
                step: "01",
                title: "Create an account",
                desc: "Sign up with email or Google – no credit card required.",
              },
              {
                step: "02",
                title: "Add your people",
                desc: "Invite teammates or friends by email or share a link.",
              },
              {
                step: "03",
                title: "Chat, call, sketch",
                desc: "Jump into a channel and start collaborating instantly.",
              },
            ].map((item) => (
              <div key={item.step} className="relative">
                <div className="text-5xl font-bold text-primary/20">
                  {item.step}
                </div>
                <h3 className="mt-2 text-xl font-semibold text-text">
                  {item.title}
                </h3>
                <p className="mt-1 text-muted">{item.desc}</p>
                {item.step !== "03" && (
                  <ChevronRight className="absolute -right-4 top-1/2 hidden -translate-y-1/2 text-muted/30 sm:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* ECOSYSTEM DIAGRAM – animated flow */}
      <section className="py-10 text-center">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">
            The Pulse ecosystem
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted">
            Built for speed, security, and seamless collaboration.
          </p>

          <div className="mt-12 grid items-center gap-8 md:grid-cols-3">
            {/* Node 1 */}
            <div className="rounded-2xl border border-border/50 bg-surface/50 p-6 backdrop-blur-sm transition hover:shadow-primary/20">
              <Users className="mx-auto h-12 w-12 text-primary" />
              <h3 className="mt-4 text-xl font-semibold text-text">
                Your Team
              </h3>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  Invites
                </span>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  Roles
                </span>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  Presence
                </span>
              </div>
            </div>

            {/* Arrow */}
            <div className="hidden md:flex justify-center">
              <div className="relative flex h-12 w-12 items-center justify-center">
                <div
                  className="absolute h-0.5 w-16 bg-primary/30 animate-pulse"
                  style={{ animationDuration: "2s" }}
                />
                <div className="absolute h-3 w-3 rotate-45 border-r-2 border-t-2 border-primary/50" />
              </div>
            </div>

            {/* Node 2 */}
            <div className="rounded-2xl border border-border/50 bg-surface/50 p-6 backdrop-blur-sm transition hover:shadow-primary/20">
              <Server className="mx-auto h-12 w-12 text-primary" />
              <h3 className="mt-4 text-xl font-semibold text-text">
                Real‑time Engine
              </h3>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  WebRTC
                </span>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  JWT auth
                </span>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  Low latency
                </span>
              </div>
            </div>

            {/* Arrow */}
            <div className="hidden md:flex justify-center">
              <div className="relative flex h-12 w-12 items-center justify-center">
                <div
                  className="absolute h-0.5 w-16 bg-primary/30 animate-pulse"
                  style={{ animationDuration: "2s", animationDelay: "0.5s" }}
                />
                <div className="absolute h-3 w-3 rotate-45 border-r-2 border-t-2 border-primary/50" />
              </div>
            </div>

            {/* Node 3 */}
            <div className="rounded-2xl border border-border/50 bg-surface/50 p-6 backdrop-blur-sm transition hover:shadow-primary/20">
              <Layers className="mx-auto h-12 w-12 text-primary" />
              <h3 className="mt-4 text-xl font-semibold text-text">
                Collaboration Hub
              </h3>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  Synced strokes
                </span>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  File sharing
                </span>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  Reactions
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PulseDivider />

      {/* FAQ ACCORDION */}
      <section className="bg-surface py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold tracking-tight text-center text-text sm:text-4xl">
            Frequently asked questions
          </h2>
          <div className="mt-8 space-y-4">
            <details className="group rounded-2xl border border-border/50 bg-surface/50 p-6 backdrop-blur-sm transition hover:shadow-primary/20">
              <summary className="flex cursor-pointer items-center justify-between text-lg font-semibold text-text">
                Is Pulse free during preview?
                <span className="ml-4 text-primary transition-transform group-open:rotate-180">
                  ▼
                </span>
              </summary>
              <p className="mt-4 text-muted">
                Yes! Pulse is completely free while we're in preview. No credit
                card required – just sign up and start collaborating.
              </p>
            </details>

            <details className="group rounded-2xl border border-border/50 bg-surface/50 p-6 backdrop-blur-sm transition hover:shadow-primary/20">
              <summary className="flex cursor-pointer items-center justify-between text-lg font-semibold text-text">
                Can I make group calls with screen sharing?
                <span className="ml-4 text-primary transition-transform group-open:rotate-180">
                  ▼
                </span>
              </summary>
              <p className="mt-4 text-muted">
                Absolutely. Pulse supports group video calls with up to 10
                participants, screen sharing, and noise suppression – all
                powered by WebRTC.
              </p>
            </details>

            <details className="group rounded-2xl border border-border/50 bg-surface/50 p-6 backdrop-blur-sm transition hover:shadow-primary/20">
              <summary className="flex cursor-pointer items-center justify-between text-lg font-semibold text-text">
                Can I use the whiteboard during a call?
                <span className="ml-4 text-primary transition-transform group-open:rotate-180">
                  ▼
                </span>
              </summary>
              <p className="mt-4 text-muted">
                Yes – the collaborative whiteboard works in real‑time alongside
                your call. Sketch, draw, and annotate while you talk.
              </p>
            </details>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-20 text-center">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">
            Bring the conversation home.
          </h2>
          <p className="mt-4 text-lg text-muted">
            Join hundreds of teams already using Pulse to stay connected.
          </p>
          <div className="mt-8">
            <Link to="/register">
              <Button
                size="lg"
                className="bg-primary text-white shadow-primary/30 shadow-lg hover:bg-primaryHover"
              >
                Create your account
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
