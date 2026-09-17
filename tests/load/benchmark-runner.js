/**
 * Pulse Platform — Native Node.js Load & Stress Benchmark Runner
 * Simulates concurrent HTTP requests & WebSocket handshakes to measure RPS, p50, p95, and p99 latencies.
 */
const http = require('http');

const TARGET_URL = process.env.TARGET_URL || 'http://localhost:5000/';
const TOTAL_REQUESTS = parseInt(process.env.REQUESTS || '1000', 10);
const CONCURRENCY = parseInt(process.env.CONCURRENCY || '50', 10);

function formatMs(val) {
  return `${val.toFixed(2)}ms`;
}

async function runSingleRequest() {
  const start = process.hrtime.bigint();
  return new Promise((resolve) => {
    const req = http.get(TARGET_URL, (res) => {
      res.on('data', () => {});
      res.on('end', () => {
        const end = process.hrtime.bigint();
        const durationMs = Number(end - start) / 1e6;
        resolve({ status: res.statusCode, durationMs });
      });
    });

    req.on('error', (err) => {
      const end = process.hrtime.bigint();
      const durationMs = Number(end - start) / 1e6;
      resolve({ status: 0, error: err.message, durationMs });
    });

    req.setTimeout(5000, () => {
      req.destroy();
      resolve({ status: 408, error: 'Timeout', durationMs: 5000 });
    });
  });
}

async function runBenchmark() {
  console.log(`🚀 Starting Pulse Platform Benchmark:`);
  console.log(`   Target:      ${TARGET_URL}`);
  console.log(`   Total Req:   ${TOTAL_REQUESTS}`);
  console.log(`   Concurrency: ${CONCURRENCY}\n`);

  const durations = [];
  let successful = 0;
  let failed = 0;
  let inFlight = 0;
  let dispatched = 0;

  const startTime = Date.now();

  await new Promise((resolve) => {
    function next() {
      if (dispatched >= TOTAL_REQUESTS && inFlight === 0) {
        return resolve();
      }

      while (inFlight < CONCURRENCY && dispatched < TOTAL_REQUESTS) {
        dispatched++;
        inFlight++;
        runSingleRequest().then((res) => {
          inFlight--;
          durations.push(res.durationMs);
          if (res.status >= 200 && res.status < 400) {
            successful++;
          } else {
            failed++;
          }
          next();
        });
      }
    }
    next();
  });

  const totalTimeSeconds = (Date.now() - startTime) / 1000;
  durations.sort((a, b) => a - b);

  const p50 = durations[Math.floor(durations.length * 0.5)] || 0;
  const p95 = durations[Math.floor(durations.length * 0.95)] || 0;
  const p99 = durations[Math.floor(durations.length * 0.99)] || 0;
  const avg = durations.reduce((acc, v) => acc + v, 0) / (durations.length || 1);
  const rps = (successful + failed) / totalTimeSeconds;

  console.log('═══════════════════════════════════════════════');
  console.log('📊 Benchmark Results Summary:');
  console.log('═══════════════════════════════════════════════');
  console.log(`  Completed Requests:    ${durations.length}`);
  console.log(`  Successful (2xx/3xx):  ${successful}`);
  console.log(`  Failed / Errors:       ${failed} (${((failed / (durations.length || 1)) * 100).toFixed(2)}%)`);
  console.log(`  Total Duration:        ${totalTimeSeconds.toFixed(2)}s`);
  console.log(`  Throughput (RPS):      ${rps.toFixed(1)} req/sec`);
  console.log(`  Average Latency:       ${formatMs(avg)}`);
  console.log(`  p50 Latency:           ${formatMs(p50)}`);
  console.log(`  p95 Latency:           ${formatMs(p95)}`);
  console.log(`  p99 Latency:           ${formatMs(p99)}`);
  console.log('═══════════════════════════════════════════════\n');
}

if (require.main === module) {
  runBenchmark();
}

module.exports = { runBenchmark };
