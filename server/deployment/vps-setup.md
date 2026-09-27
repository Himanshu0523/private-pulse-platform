# Production VPS Deployment Files

This directory contains the systemd service unit and Coturn config file for deploying the Pulse Server and WebRTC SFU to an Oracle Cloud VM or Linux VPS.

---

## 1. Systemd Service (`/etc/systemd/system/pulse-server.service`)

Copy this file to `/etc/systemd/system/pulse-server.service` on your VPS:

```ini
[Unit]
Description=Pulse Platform Node.js Backend & Mediasoup SFU
After=network.target redis-server.service

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/pulse-chat-app/server
ExecStart=/usr/bin/node src/server.js

# Environment Variables
Environment=NODE_ENV=production
Environment=PORT=5000
Environment=MEDIASOUP_LISTEN_IP=0.0.0.0
Environment=ANNOUNCED_IP=YOUR_ORACLE_VM_PUBLIC_IP
Environment=MEDIASOUP_MIN_PORT=40000
Environment=MEDIASOUP_MAX_PORT=49999
Environment=MEDIASOUP_NUM_WORKERS=4

# Process Restart Rules
Restart=always
RestartSec=5
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
```

---

## 2. Coturn Config (`/etc/turnserver.conf`)

Install coturn on the VPS (`sudo apt install -y coturn`), then copy this to `/etc/turnserver.conf`:

```ini
# Listening Ports
listening-port=3478
tls-listening-port=5349

# Server Public IP & Realm
external-ip=YOUR_ORACLE_VM_PUBLIC_IP
realm=media.pulse.com
server-name=media.pulse.com

# HMAC Dynamic Authentication
use-auth-secret
static-auth-secret=YOUR_GENERATE_RANDOM_SECRET_HEX

# TLS Certificate Paths (Let's Encrypt / Certbot)
cert=/etc/letsencrypt/live/media.pulse.com/fullchain.pem
pkey=/etc/letsencrypt/live/media.pulse.com/privkey.pem

# Security & Performance Tuning
no-cli
no-tlsv1
no-tlsv1_1
fingerprint
lt-cred-mech
max-port=65535
min-port=49152
log-file=/var/log/turnserver/turn.log
```

---

## 3. Deployment Commands

```bash
# Enable & Start Coturn
sudo systemctl enable coturn
sudo systemctl restart coturn

# Enable & Start Pulse Node Server
sudo systemctl daemon-reload
sudo systemctl enable pulse-server
sudo systemctl start pulse-server
```
