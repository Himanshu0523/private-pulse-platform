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
  GitBranch,
  Key,
  Zap,
} from "lucide-react";

export const HERO_CONTENT = {
  badge: "Mediasoup SFU · Socket.IO · Redis Pub/Sub",
  titlePart1: "A real‑time collaboration stack",
  titleHighlight: "built for developers.",
  description:
    "Deploy chat, voice/video, whiteboard, and E2EE into your app with a single Node.js server. Open source, horizontally scalable.",
  codeSnippet: `import { io } from "socket.io-client";

const socket = io("https://your-server.com", {
  auth: { token: jwtToken },
});

// Join room & send encrypted message
socket.emit("join-room", roomCode);
socket.emit("send-message", {
  conversationId: "67a1b...",
  content: encryptedPayload,
});`,
  featurePills: [
    { icon: GitBranch, label: "MIT Licensed" },
    { icon: Key, label: "JWT + Refresh" },
    { icon: Lock, label: "AES‑256‑GCM + ECDH" },
    { icon: Zap, label: "Simulcast (720p/360p)" },
  ],
};

export const CORE_FEATURES = [
  {
    icon: MessageCircle,
    title: "WebSocket Messaging",
    description:
      "Socket.IO‑powered messaging with acknowledgments, delivery receipts, and offline message queuing.",
  },
  {
    icon: Video,
    title: "Mediasoup SFU",
    description:
      "Selective Forwarding Unit for multi‑party video/audio with simulcast, SVC, and bandwidth estimation.",
  },
  {
    icon: Pencil,
    title: "Collaborative Canvas",
    description:
      "Real‑time synchronized drawing using shared data channels and operational transforms.",
  },
  {
    icon: Users,
    title: "Rooms & Channels",
    description:
      "Create public/private rooms, manage participants, and broadcast targeted events.",
  },
  {
    icon: Bell,
    title: "Push & In‑App Notifications",
    description:
      "Real‑time alerts via WebSockets, with FCM/APNs integration for offline delivery.",
  },
  {
    icon: Shield,
    title: "End‑to‑End Encryption",
    description:
      "Client‑side AES‑256‑GCM encryption with ECDH key exchange – server stores only ciphertext.",
  },
];

export const GETTING_STARTED_STEPS = [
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
];

export const ARCHITECTURE_CARDS = [
  {
    type: "terminal",
    title: "Node.js Server",
    badges: ["Express 5", "Socket.IO", "Mediasoup"],
  },
  {
    type: "server",
    title: "Data & State",
    badges: ["MongoDB Atlas", "GridFS", "Redis"],
  },
  {
    type: "cloud",
    title: "Infrastructure",
    badges: ["Docker", "Prometheus", "TURN/STUN"],
  },
];

export const ADVANCED_FEATURES = [
  {
    icon: Lock,
    title: "E2EE Payload Encryption",
    description:
      "AES‑256‑GCM client‑side encryption with ECDH key exchange – zero‑knowledge on the server.",
  },
  {
    icon: Bot,
    title: "AI Summarization & Search",
    description:
      "REST endpoints to summarize threads and perform natural language search across your data.",
  },
  {
    icon: BookOpen,
    title: "Knowledge Base API",
    description:
      "Create, tag, and query team documentation with full‑text search and role‑based access.",
  },
  {
    icon: Clock,
    title: "Scheduled Message Delivery",
    description:
      "Set future delivery timestamps – messages remain encrypted until dispatch.",
  },
  {
    icon: Paintbrush,
    title: "Whiteboard Data Channel",
    description:
      "Sync drawing strokes via Socket.IO, with undo/redo and multi‑cursor awareness.",
  },
  {
    icon: UserCheck,
    title: "Live Presence",
    description:
      "Online/Away/Busy/Offline status via Redis heartbeat, broadcast in real‑time.",
  },
  {
    icon: LinkIcon,
    title: "Rich Link Previews",
    description:
      "Automatically unfurl GitHub, YouTube, Figma, and Jira links into rich preview cards.",
  },
  {
    icon: Users,
    title: "Workspace Multi‑Tenancy",
    description:
      "Isolate data per workspace with admin/moderator/member roles and scoped channels.",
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
    question: "Is my data encrypted end‑to‑end?",
    answer:
      "Yes. Messages are encrypted with AES‑256‑GCM on the client using keys exchanged via ECDH. The server only stores ciphertext and has no access to plaintext. Signaling and WebRTC media are encrypted via DTLS‑SRTP and TLS.",
  },
  {
    question: "Can I self‑host Pulse?",
    answer:
      "Absolutely. Pulse is a single Node.js process that you can run on your own infrastructure. You just need MongoDB and Redis. The code is MIT licensed.",
  },
  {
    question: "How many participants can join a video call?",
    answer:
      "With Mediasoup SFU and simulcast (720p/360p/180p), we comfortably support 50–100 participants per room. Exact limits depend on server CPU and bandwidth.",
  },
  {
    question: "Where are uploaded files stored?",
    answer:
      "Files are stored in MongoDB GridFS by default. You can swap to Amazon S3 or any S3‑compatible storage by changing the storage adapter.",
  },
];
