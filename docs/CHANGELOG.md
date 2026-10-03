# Changelog

All notable changes to the **Pulse** platform will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2026-10-03

### Added
- **1-Click Reviewer Demo Mode**: Added instant evaluation bypass button on login modal populated with `alex.vance@pulse.dev`.
- **Engineering-First Landing Page**: Redesigned public page highlighting developer workflows, GitHub webhook event streams, and patch preview.
- **Formal Documentation Suite**: Added `ARCHITECTURE.md`, `SECURITY.md`, `THREAT-MODEL.md`, `DEPLOYMENT.md`, and `CONTRIBUTING.md`.
- **Accessibility Hardening**: Minimum touch target size enforced to 44px, `:focus-visible` keyboard rings, and semantic heading hierarchy.

### Changed
- Refactored cryptographic copy to clearly describe client-side Web Crypto AES-GCM message encryption and DTLS-SRTP WebRTC audio routing.
- Default theme configured as clean light mode across `:root`.

## [1.1.0] - 2026-09-15

### Added
- **Mediasoup C++ Native SFU Worker Pool**: Replaced peer-to-peer mesh WebRTC with high-efficiency selective forwarding unit for audio/video channels.
- **Token Family Rotation**: Implemented lineage tracking with automatic reuse detection and Redis multi-session revocation.
- **GitHub Inbound Webhooks**: HMAC-SHA256 signature verification and BullMQ async worker queues for CI/CD alerts.

## [1.0.0] - 2026-08-01

### Added
- Initial release of Pulse real-time workspace chat with Socket.IO, Express 5, and MongoDB.
- Basic user authentication with Argon2id and JWT cookies.
