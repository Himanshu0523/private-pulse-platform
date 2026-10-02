import {
  MessageCircle,
  Video,
  Pencil,
  Users,
  Bell,
  Shield,
  Lock,
  Bot,
  BookOpen,
  Clock,
  Paintbrush,
  UserCheck,
  Link as LinkIcon,
  Layers,
  Zap,
} from "lucide-react";

export const HERO_CONTENT = {
  badge: "Private & end-to-end encrypted",
  titlePart1: "Chat, call, and create together,",
  titleHighlight: "all in one private space.",
  description:
    "Everything your team needs to message instantly, meet over crisp video, brainstorm on a shared whiteboard, and store key decisions.",
  featurePills: [
    { icon: Shield, label: "Private & encrypted" },
    { icon: Video, label: "HD video calls" },
    { icon: Pencil, label: "Live whiteboard" },
    { icon: Zap, label: "Instant delivery" },
  ],
};

export const CORE_FEATURES = [
  {
    icon: MessageCircle,
    title: "Messages that arrive instantly",
    description:
      "Fast, reliable messaging for 1-on-1 and team chats with typing indicators and read receipts.",
  },
  {
    icon: Video,
    title: "Crystal-clear group calls",
    description:
      "Audio and video calls that stay smooth and crisp, no matter how many people join.",
  },
  {
    icon: Pencil,
    title: "A whiteboard you share live",
    description:
      "Sketch ideas, draw diagrams, and collaborate on a shared canvas in real time.",
  },
  {
    icon: Users,
    title: "Workspaces & channels",
    description:
      "Organize your team by project, topic, or department with dedicated channels.",
  },
  {
    icon: Bell,
    title: "Stay in the loop",
    description:
      "Get notified about mentions and direct messages without getting overwhelmed by noise.",
  },
  {
    icon: Shield,
    title: "Private by design",
    description:
      "Your messages and files are encrypted so only you and your recipients can read them.",
  },
];

export const GETTING_STARTED_STEPS = [
  {
    step: "01",
    title: "Create your workspace",
    desc: "Set up a private space for your team or project in seconds.",
  },
  {
    step: "02",
    title: "Invite your people",
    desc: "Share a simple link to bring your teammates and friends onboard.",
  },
  {
    step: "03",
    title: "Start talking",
    desc: "Send messages, launch a quick video call, or collaborate live.",
  },
];

export const ARCHITECTURE_CARDS = [
  {
    type: "terminal",
    title: "Real-Time Engine",
    badges: ["Instant messaging", "Live presence", "Sub-second sync"],
  },
  {
    type: "server",
    title: "Media & Storage",
    badges: ["HD video streams", "Encrypted files", "Cloud backup"],
  },
  {
    type: "cloud",
    title: "Security & Cloud",
    badges: ["Zero-knowledge encryption", "Role permissions", "99.9% Uptime"],
  },
];

export const ADVANCED_FEATURES = [
  {
    icon: Lock,
    title: "End-to-end encryption",
    description:
      "Private encryption ensures only the people in your chat can read your messages.",
  },
  {
    icon: Bot,
    title: "AI summary & search",
    description:
      "Ask Pulse AI to summarize long threads or find key decisions in seconds.",
  },
  {
    icon: BookOpen,
    title: "Team knowledge base",
    description:
      "Keep important decisions, guides, and notes saved and searchable in one place.",
  },
  {
    icon: Clock,
    title: "Scheduled messages",
    description:
      "Draft messages now and schedule them to send when your team is online.",
  },
  {
    icon: Paintbrush,
    title: "Live whiteboard",
    description:
      "Brainstorm together using a live canvas with multi-cursor awareness and undo.",
  },
  {
    icon: UserCheck,
    title: "Active status",
    description:
      "See who is online, away, or on a call at a glance with live status indicators.",
  },
  {
    icon: LinkIcon,
    title: "Rich link previews",
    description:
      "Automatically preview links from Figma, GitHub, YouTube, and other tools.",
  },
  {
    icon: Users,
    title: "Multiple workspaces",
    description:
      "Keep separate spaces for different projects, clients, or communities.",
  },
];

export const TECH_STACK_CATEGORIES = [
  {
    type: "cpu",
    title: "Frontend",
    technologies: ["React 19", "Vite 8", "TailwindCSS 4", "Zustand", "React Query"],
  },
  {
    type: "server",
    title: "Backend & Real‑time",
    technologies: ["Node.js", "Express 5", "Socket.IO 4", "Mediasoup", "JWT"],
  },
  {
    type: "database",
    title: "Data & Storage",
    technologies: ["MongoDB Atlas", "GridFS", "Redis", "Web Crypto"],
  },
  {
    type: "cloud",
    title: "DevOps",
    technologies: ["Winston", "Morgan", "Prometheus", "Rate Limit"],
  },
];

export const FAQ_ITEMS = [
  {
    question: "Is my data encrypted end-to-end?",
    answer:
      "Yes. Private messages and shared files are encrypted before leaving your device. Only you and the intended recipients have the keys to read them.",
  },
  {
    question: "Can anyone at Pulse read my messages?",
    answer:
      "No. Encryption happens right on your device before sending. Pulse cannot read your conversations or access your shared files.",
  },
  {
    question: "How many people can join a video call?",
    answer:
      "Pulse supports up to 100 people in a single video room with crisp HD video and clear audio.",
  },
  {
    question: "Where are my uploaded files stored?",
    answer:
      "Files are encrypted and stored safely. Only members of the chat where the file was shared can open and view them.",
  },
];

