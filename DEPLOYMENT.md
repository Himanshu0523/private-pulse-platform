# Production Deployment Runbook

This runbook provides instructions for deploying Pulse in production using Docker Compose, containerized services, and reverse proxy infrastructure.

---

## 1. Prerequisites

- **Host OS**: Linux (Ubuntu 22.04 LTS recommended) or Docker Desktop for Windows/macOS.
- **Docker Engine**: Version 24.0+ & Docker Compose v2.20+.
- **Hardware Minimum**: 2 vCPUs, 4 GB RAM, 20 GB disk.
- **Network Ports**:
  - `80/tcp` / `443/tcp`: HTTPS Reverse Proxy (Caddy / Nginx)
  - `5000/tcp`: Backend API & WebSocket Gateway
  - `5173/tcp`: Frontend Web Client (Development)
  - `40000-40100/udp`: Mediasoup WebRTC RTC Port Range
  - `3478/tcp+udp`: STUN / TURN Server (coturn)

---

## 2. Environment Configuration

Copy the sample environment file and configure production secrets:

```bash
cp server/.env.example server/.env
```

### Essential Production Variables

| Variable | Description | Example |
|---|---|---|
| `NODE_ENV` | Runtime environment | `production` |
| `PORT` | API & WebSocket port | `5000` |
| `CLIENT_URL` | Allowed origin for CORS & Cookies | `https://pulse.yourdomain.com` |
| `MONGO_URI` | MongoDB connection string | `mongodb://mongo:27017/pulse` |
| `REDIS_URL` | Redis connection URL | `redis://redis:6379` |
| `JWT_SECRET` | Secret key for signing access tokens | `<64-byte random hex>` |
| `MEDIASOUP_LISTEN_IP` | Server IP for RTP listeners | `0.0.0.0` |
| `MEDIASOUP_ANNOUNCED_IP` | Public IP for external WebRTC clients | `203.0.113.1` |
| `RTC_MIN_PORT` | Mediasoup RTC port range minimum | `40000` |
| `RTC_MAX_PORT` | Mediasoup RTC port range maximum | `40100` |

---

## 3. Docker Compose Orchestration

Start the entire platform including MongoDB, Redis, API, and Client:

```bash
docker compose up -d --build
```

### Checking Service Health

```bash
# Verify running containers
docker compose ps

# Check API health endpoint
curl -f http://localhost:5000/api/health

# Inspect backend logs
docker compose logs -f server
```

---

## 4. Mediasoup SFU & TURN Configuration

For WebRTC audio and video rooms to function across restrictive corporate firewalls and symmetric NATs, deploy a `coturn` server:

```ini
# /etc/turnserver.conf
listening-port=3478
tls-listening-port=5349
realm=pulse.yourdomain.com
fingerprint
lt-cred-mech
user=pulseuser:pulseturnsecret
cert=/etc/letsencrypt/live/pulse.yourdomain.com/fullchain.pem
pkey=/etc/letsencrypt/live/pulse.yourdomain.com/privkey.pem
```

Configure the TURN credentials in `client/src/constants/webrtc.js`.
