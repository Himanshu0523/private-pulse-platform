const http = require('http');
const { calculateMetrics } = require('../lib/client');

async function testRealtimeLoad(targetUrl = 'http://localhost:5000', options = {}) {
  const concurrency = options.concurrency || 50;
  const totalIterations = options.iterations || 200;
  const parsed = new URL(targetUrl);

  console.log(`\n⚡ [Realtime Socket.IO Load Test] Testing Socket.IO connections & events...`);
  console.log(`   Target: ${targetUrl}/socket.io/ | Concurrency: ${concurrency} | Iterations: ${totalIterations}`);

  const durations = [];
  let successfulHandshakes = 0;
  let errors = 0;

  const startTime = Date.now();

  const simulateSocket = () => {
    return new Promise((resolve) => {
      const start = Date.now();
      const req = http.get(
        {
          hostname: parsed.hostname,
          port: parsed.port || 5000,
          path: '/socket.io/?EIO=4&transport=polling',
          timeout: 5000,
        },
        (res) => {
          let data = '';
          res.on('data', (c) => (data += c));
          res.on('end', () => {
            const duration = Date.now() - start;
            durations.push(duration);
            if (res.statusCode === 200) {
              successfulHandshakes++;
            } else {
              errors++;
            }
            resolve();
          });
        }
      );

      req.on('error', () => {
        errors++;
        resolve();
      });

      req.on('timeout', () => {
        req.destroy();
        errors++;
        resolve();
      });
    });
  };

  const tasks = Array.from({ length: totalIterations }, () => simulateSocket);

  for (let i = 0; i < tasks.length; i += concurrency) {
    await Promise.all(tasks.slice(i, i + concurrency).map((fn) => fn()));
  }

  const elapsedSec = (Date.now() - startTime) / 1000;

  return {
    feature: 'Realtime Socket.IO',
    elapsedSec: Number(elapsedSec.toFixed(2)),
    handshakes: {
      ...calculateMetrics(durations),
      total: totalIterations,
      success: successfulHandshakes,
      errors,
      throughput: Number((successfulHandshakes / elapsedSec).toFixed(1)),
    },
  };
}

if (require.main === module) {
  testRealtimeLoad().then((res) => {
    console.log(JSON.stringify(res, null, 2));
  });
}

module.exports = testRealtimeLoad;
