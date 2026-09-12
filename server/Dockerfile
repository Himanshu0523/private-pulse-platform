# ==============================================================================
# PULSE PLATFORM BACKEND — DOCKERFILE
# ==============================================================================
FROM node:20-bookworm-slim AS base

# Install build dependencies for native C++ compilation (Mediasoup & Argon2)
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy dependency specifications
COPY package*.json ./
COPY patch-mediasoup.js ./

# Install dependencies and build native addons
RUN npm install --no-audit && \
    node patch-mediasoup.js || true

# Copy source code
COPY . .

# Expose HTTP API, WebSocket, and Mediasoup SFU RTC ports
EXPOSE 5000
EXPOSE 10000-10100/udp

# Default command
CMD ["npm", "run", "dev"]
