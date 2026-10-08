/**
 * Pulse Platform — Scalability & Break-Point Benchmark Runner
 * Supports single-pass benchmarks & multi-stage stress testing with breaking point detection.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const TARGET_URL = process.env.TARGET_URL || 'http://localhost:5000/';
const MODE = process.argv.includes('--stress') || process.env.STRESS_TEST === 'true' ? 'stress' : 'single';

// Single run options
const SINGLE_TOTAL_REQUESTS = parseInt(process.env.REQUESTS || '1000', 10);
const SINGLE_CONCURRENCY = parseInt(process.env.CONCURRENCY || '50', 10);

// Stress test stages: [concurrency, requestsPerStage]
const STRESS_STAGES = [
  { concurrency: 20, requests: 500 },
  { concurrency: 100, requests: 1000 },
  { concurrency: 250, requests: 1500 },
  { concurrency: 500, requests: 2000 },
  { concurrency: 1000, requests: 3000 },
  { concurrency: 2000, requests: 4000 }
];

// Performance SLAs
const MAX_ALLOWED_ERROR_RATE = parseFloat(process.env.MAX_ERROR_RATE || '1.0'); // 1%
const MAX_ALLOWED_P95_MS = parseFloat(process.env.MAX_P95_MS || '500'); // 500ms

function formatMs(val) {
  return `${val.toFixed(2)}ms`;
}

async function runSingleRequest(url) {
  const start = process.hrtime.bigint();
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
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

async function runStageBenchmark(targetUrl, totalRequests, concurrency) {
  const durations = [];
  let successful = 0;
  let failed = 0;
  let inFlight = 0;
  let dispatched = 0;

  const startTime = Date.now();

  await new Promise((resolve) => {
    function next() {
      if (dispatched >= totalRequests && inFlight === 0) {
        return resolve();
      }

      while (inFlight < concurrency && dispatched < totalRequests) {
        dispatched++;
        inFlight++;
        runSingleRequest(targetUrl).then((res) => {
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

  const errorRate = (failed / (durations.length || 1)) * 100;
  const p50 = durations[Math.floor(durations.length * 0.5)] || 0;
  const p95 = durations[Math.floor(durations.length * 0.95)] || 0;
  const p99 = durations[Math.floor(durations.length * 0.99)] || 0;
  const avg = durations.reduce((acc, v) => acc + v, 0) / (durations.length || 1);
  const rps = (successful + failed) / (totalTimeSeconds || 1);

  const passedSla = errorRate <= MAX_ALLOWED_ERROR_RATE && p95 <= MAX_ALLOWED_P95_MS;

  return {
    concurrency,
    totalRequests: durations.length,
    successful,
    failed,
    errorRate,
    totalTimeSeconds,
    rps,
    avg,
    p50,
    p95,
    p99,
    passedSla
  };
}

function generateMarkdownReport(results, breakingPoint) {
  let md = `# 📊 Pulse Platform Scalability & Load Benchmark Report\n\n`;
  md += `**Target URL:** \`${TARGET_URL}\`  \n`;
  md += `**Test Mode:** \`${MODE.toUpperCase()}\`  \n`;
  md += `**SLO Constraints:** Error Rate ≤ ${MAX_ALLOWED_ERROR_RATE}%, p95 Latency ≤ ${MAX_ALLOWED_P95_MS}ms\n\n`;

  md += `| Concurrency | Total Requests | Throughput (RPS) | Avg Latency | p50 | p95 | p99 | Error Rate | SLA Status |\n`;
  md += `| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n`;

  for (const r of results) {
    const statusIcon = r.passedSla ? '✅ PASS' : '❌ FAIL';
    md += `| ${r.concurrency} | ${r.totalRequests} | ${r.rps.toFixed(1)} req/s | ${formatMs(r.avg)} | ${formatMs(r.p50)} | ${formatMs(r.p95)} | ${formatMs(r.p99)} | ${r.errorRate.toFixed(2)}% | ${statusIcon} |\n`;
  }

  md += `\n---\n`;
  if (breakingPoint) {
    md += `### ⚠️ Breaking Point Detected\n`;
    md += `The system degraded or exceeded SLO boundaries at **${breakingPoint.concurrency} concurrent connections** (${breakingPoint.rps.toFixed(1)} RPS, p95: ${formatMs(breakingPoint.p95)}, Error Rate: ${breakingPoint.errorRate.toFixed(2)}%).\n`;
  } else {
    md += `### ✅ Sustainable Load Capacity Confirmed\n`;
    md += `Pulse Platform sustained all test stages within configured SLAs.\n`;
  }

  return md;
}

async function runBenchmark() {
  console.log(`🚀 Starting Pulse Platform Load Benchmark [Mode: ${MODE.toUpperCase()}]:`);
  console.log(`   Target: ${TARGET_URL}`);

  const results = [];
  let breakingPoint = null;

  if (MODE === 'single') {
    console.log(`   Requests: ${SINGLE_TOTAL_REQUESTS} | Concurrency: ${SINGLE_CONCURRENCY}\n`);
    const res = await runStageBenchmark(TARGET_URL, SINGLE_TOTAL_REQUESTS, SINGLE_CONCURRENCY);
    results.push(res);

    console.log('═══════════════════════════════════════════════');
    console.log('📊 Single Benchmark Results Summary:');
    console.log('═══════════════════════════════════════════════');
    console.log(`  Requests:       ${res.totalRequests}`);
    console.log(`  Successful:     ${res.successful}`);
    console.log(`  Failed/Errors:  ${res.failed} (${res.errorRate.toFixed(2)}%)`);
    console.log(`  Throughput:     ${res.rps.toFixed(1)} req/sec`);
    console.log(`  Avg Latency:    ${formatMs(res.avg)}`);
    console.log(`  p50 Latency:    ${formatMs(res.p50)}`);
    console.log(`  p95 Latency:    ${formatMs(res.p95)}`);
    console.log(`  p99 Latency:    ${formatMs(res.p99)}`);
    console.log(`  SLA Gate:       ${res.passedSla ? '✅ PASSED' : '❌ FAILED'}`);
    console.log('═══════════════════════════════════════════════\n');

    if (!res.passedSla) {
      breakingPoint = res;
    }
  } else {
    console.log(`   Ramping through ${STRESS_STAGES.length} stress stages...\n`);

    for (const stage of STRESS_STAGES) {
      console.log(`⏳ Executing Stage — Concurrency: ${stage.concurrency} | Total Req: ${stage.requests}...`);
      const res = await runStageBenchmark(TARGET_URL, stage.requests, stage.concurrency);
      results.push(res);

      console.log(`   ➜ Throughput: ${res.rps.toFixed(1)} req/s | p95: ${formatMs(res.p95)} | Error Rate: ${res.errorRate.toFixed(2)}% | SLA: ${res.passedSla ? '✅ PASS' : '❌ FAIL'}`);

      if (!res.passedSla && !breakingPoint) {
        breakingPoint = res;
        console.log(`   ⚠️ Break-point reached at ${stage.concurrency} concurrency! Continuing to measure degradation profile...`);
      }
    }
  }

  // Generate and save report
  const reportMd = generateMarkdownReport(results, breakingPoint);
  const reportPath = path.join(__dirname, 'load-test-report.md');
  fs.writeFileSync(reportPath, reportMd);
  console.log(`\n📄 Benchmark report saved to: ${reportPath}`);

  // Write to GitHub Step Summary if running inside GitHub Actions
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, reportMd);
  }

  // Exit code for CI enforcement
  const hasFailedSla = results.some((r) => !r.passedSla);
  if (MODE === 'single' && hasFailedSla) {
    console.error(`❌ Load benchmark failed SLA constraints (p95 > ${MAX_ALLOWED_P95_MS}ms or Error Rate > ${MAX_ALLOWED_ERROR_RATE}%). Exiting with code 1.`);
    process.exit(1);
  }
}

if (require.main === module) {
  runBenchmark();
}

module.exports = { runBenchmark };

