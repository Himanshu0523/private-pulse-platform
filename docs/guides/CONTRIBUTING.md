# Contributing to Pulse

Thank you for your interest in contributing to **Pulse**! Pulse is an open-source real-time collaboration platform designed specifically for engineering teams, providing client-side encrypted chat, GitHub event feeds, and WebRTC voice channels.

## Development Workflow

### 1. Prerequisites
- **Node.js**: v18.x or v20.x LTS
- **MongoDB**: v6.0+ (Local or Atlas)
- **Redis**: v7.0+ (Local or Redis Cloud)
- **C++ Build Tools**: (Required for compiling native `mediasoup` workers if modifying SFU code)
  - Windows: `npm install --global windows-build-tools` or Visual Studio C++ build tools
  - macOS / Linux: `build-essential`, `python3`, `make`, `gcc`/`clang`

### 2. Local Setup
```bash
# Clone the repository
git clone https://github.com/Himanshu0523/private-pulse-platform.git
cd private-pulse-platform

# Install server dependencies
cd server
npm install
cp .env.example .env

# Install client dependencies
cd ../client
npm install
cp .env.example .env
```

### 3. Running Locally
In two separate terminals:

```bash
# Terminal 1: Backend API & SFU (Port 5000)
cd server
npm run dev

# Terminal 2: Vite React Frontend (Port 5173)
cd client
npm run dev
```

### 4. Running Tests
We enforce testing for authentication, authorization, messaging, and webhook handlers.

```bash
# Backend unit & integration test suites
cd server
npm test

# Client component tests
cd client
npm test
```

## Pull Request Guidelines

1. **Feature Branches**: Branch off `main` using descriptive names (`feat/github-actions-stream`, `fix/token-rotation-race`).
2. **Code Style**:
   - Client: React 18 functional components with hooks, Tailwind CSS utility classes adhering to the unified design scale.
   - Server: Express middleware architecture, standard service/controller patterns, Zod or Joi validation schemas.
3. **Security Standards**:
   - Never log plain message content, passwords, or raw cryptographic keys.
   - All external inputs must be validated at runtime.
   - Avoid speculative cryptographic claims; clearly differentiate transport encryption (TLS/WSS) from client-side encrypted payloads (AES-GCM).
4. **Commit Conventions**: Use Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`).
