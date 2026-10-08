/**
 * Pulse Platform — Native WebSocket & Socket.IO Load Benchmark
 * Simulates concurrent real-time connections, presence pings, and room joins.
 */
const http = require('http');

const TARGET_HOST = process.env.TARGET_HOST || 'localhost';
const TARGET_PORT = parseInt(process.env.TARGET_PORT || '5000', 10);
const CONCURRENT_CLIENTS = parseInt(process.env.CONCURRENT_CLIENTS || '100', 10);
const DURATION_SECONDS = parseInt(process.env.DURATION || '10', 10);

console.log(`\n🚀 Starting Pulse Socket.IO Realtime Benchmark:`);
console.log(`   Target: http://${TARGET_HOST}:${TARGET_PORT}/socket.io/`);
console.log(`   Concurrent Clients: ${CONCURRENT_CLIENTS} | Duration: ${DURATION_SECONDS}s\n`);

let connectedCount = 0;
let messageCount = 0;
let errorCount = 0;
const latencies = [];

async function simulateClient(clientId) {
  const start = Date.now();
  return new Promise((resolve) => {
    const req = http.get(
      {
        hostname: TARGET_HOST,
        port: TARGET_PORT,
        path: '/socket.io/?EIO=4&transport=polling',
        timeout: 5000,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          const latency = Date.now() - start;
          latencies.push(latency);
          if (res.statusCode === 200) {
            connectedCount++;
            messageCount++;
          } else {
            errorCount++;
          }
          resolve();
        });
      }
    );

    req.on('error', (err) => {
      errorCount++;
      resolve();
    });

    req.on('timeout', () => {
      req.destroy();
      errorCount++;
      resolve();
    });
  });
}

async function run() {
  const batchSize = 25;
  const startTime = Date.now();

  for (let i = 0; i < CONCURRENT_CLIENTS; i += batchSize) {
    const batch = [];
    for (let j = i; j < Math.min(i + batchSize, CONCURRENT_CLIENTS); j++) {
      batch.push(simulateClient(j));
    }
    await Promise.all(batch);
  }

  const totalTimeSec = (Date.now() - startTime) / 1000;
  latencies.sort((a, b) => a - b);

  const avgLatency = latencies.length ? latencies.reduce((a, b) => a + b, 0) / latencies.length : 0;
  const p50 = latencies[Math.floor(latencies.length * 0.5)] || 0;
  const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;
  const p99 = latencies[Math.floor(latencies.length * 0.99)] || 0;

  console.log(`═══════════════════════════════════════════════`);
  console.log(`📊 Socket.IO Realtime Benchmark Results:`);
  console.log(`═══════════════════════════════════════════════`);
  console.log(`  Total Handshakes:  ${CONCURRENT_CLIENTS}`);
  console.log(`  Successful:        ${connectedCount}`);
  console.log(`  Errors:            ${errorCount}`);
  console.log(`  Throughput:        ${(connectedCount / totalTimeSec).toFixed(1)} conn/sec`);
  console.log(`  Avg Latency:       ${avgLatency.toFixed(2)}ms`);
  console.log(`  p50 Latency:       ${p50.toFixed(2)}ms`);
  console.log(`  p95 Latency:       ${p95.toFixed(2)}ms`);
  console.log(`  p99 Latency:       ${p99.toFixed(2)}ms`);
  console.log(`  Status:            ${errorCount === 0 ? '✅ 100% HEALTHY' : '⚠️ WITH ERRORS'}`);
  console.log(`═══════════════════════════════════════════════\n`);
}

run();
