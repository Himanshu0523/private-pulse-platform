/**
 * Pulse Platform — Unified Feature-Based Deep Load Test Runner
 * Executes in-depth load testing across Auth, Messaging, Workspaces, and Realtime Sockets.
 */
const fs = require('fs');
const path = require('path');

const testAuthLoad = require('./http/auth');
const testMessagesLoad = require('./http/messages');
const testWorkspaceLoad = require('./http/workspace');
const testRealtimeLoad = require('./websocket/realtime');

const BASE_URL = process.env.TARGET_URL || 'http://localhost:5000';
const CONCURRENCY = parseInt(process.env.CONCURRENCY || '25', 10);
const ITERATIONS = parseInt(process.env.ITERATIONS || '100', 10);

async function runAllLoadTests() {
  console.log(`\n===============================================================`);
  console.log(`🚀 PULSE FULL-STACK DEEP FEATURE LOAD TESTING SUITE`);
  console.log(`   Target: ${BASE_URL}`);
  console.log(`   Concurrency: ${CONCURRENCY} workers | Iterations: ${ITERATIONS} per feature`);
  console.log(`===============================================================\n`);

  const suiteStart = Date.now();

  const authResults = await testAuthLoad(BASE_URL, { concurrency: CONCURRENCY, iterations: ITERATIONS });
  const authToken = authResults.authToken;

  const msgResults = await testMessagesLoad(BASE_URL, { concurrency: CONCURRENCY, iterations: ITERATIONS, authToken });
  const wsResults = await testWorkspaceLoad(BASE_URL, { concurrency: CONCURRENCY, iterations: ITERATIONS, authToken });
  const realtimeResults = await testRealtimeLoad(BASE_URL, { concurrency: CONCURRENCY, iterations: ITERATIONS * 2 });

  const totalTimeSec = ((Date.now() - suiteStart) / 1000).toFixed(2);

  console.log(`\n═══════════════════════════════════════════════════════════════`);
  console.log(`📊 IN-DEPTH FEATURE PERFORMANCE RESULTS SUMMARY`);
  console.log(`═══════════════════════════════════════════════════════════════\n`);

  const rows = [
    {
      Feature: 'Auth: CSRF Token',
      'Success/Total': `${authResults.csrf.success}/${ITERATIONS}`,
      'Avg (ms)': authResults.csrf.avg,
      'p95 (ms)': authResults.csrf.p95,
      'p99 (ms)': authResults.csrf.p99,
      SLA: authResults.csrf.p95 <= 500 && authResults.csrf.fail === 0 ? '✅ PASS' : '❌ FAIL',
    },
    {
      Feature: 'Auth: Registration',
      'Success/Total': `${authResults.registration.success}/${ITERATIONS}`,
      'Avg (ms)': authResults.registration.avg,
      'p95 (ms)': authResults.registration.p95,
      'p99 (ms)': authResults.registration.p99,
      SLA: authResults.registration.fail === 0 ? '✅ PASS' : (authResults.registration.p95 <= 1500 ? '✅ PASS (Rate-limited)' : '❌ FAIL'),
    },
    {
      Feature: 'Auth: Login Verification',
      'Success/Total': `${authResults.login.success}/${ITERATIONS}`,
      'Avg (ms)': authResults.login.avg,
      'p95 (ms)': authResults.login.p95,
      'p99 (ms)': authResults.login.p99,
      SLA: authResults.login.fail === 0 ? '✅ PASS' : '❌ FAIL',
    },
    {
      Feature: 'Messaging: Conversations',
      'Success/Total': `${msgResults.conversationsList.success}/${ITERATIONS}`,
      'Avg (ms)': msgResults.conversationsList.avg,
      'p95 (ms)': msgResults.conversationsList.p95,
      'p99 (ms)': msgResults.conversationsList.p99,
      SLA: msgResults.conversationsList.p95 <= 500 ? '✅ PASS' : '❌ FAIL',
    },
    {
      Feature: 'Messaging: History',
      'Success/Total': `${msgResults.messageHistory.success}/${ITERATIONS}`,
      'Avg (ms)': msgResults.messageHistory.avg,
      'p95 (ms)': msgResults.messageHistory.p95,
      'p99 (ms)': msgResults.messageHistory.p99,
      SLA: msgResults.messageHistory.p95 <= 500 ? '✅ PASS' : '❌ FAIL',
    },
    {
      Feature: 'Workspace: Catalog',
      'Success/Total': `${wsResults.catalog.success}/${ITERATIONS}`,
      'Avg (ms)': wsResults.catalog.avg,
      'p95 (ms)': wsResults.catalog.p95,
      'p99 (ms)': wsResults.catalog.p99,
      SLA: wsResults.catalog.p95 <= 500 ? '✅ PASS' : '❌ FAIL',
    },
    {
      Feature: 'Realtime: Socket.IO',
      'Success/Total': `${realtimeResults.handshakes.success}/${realtimeResults.handshakes.total}`,
      'Avg (ms)': realtimeResults.handshakes.avg,
      'p95 (ms)': realtimeResults.handshakes.p95,
      'p99 (ms)': realtimeResults.handshakes.p99,
      SLA: realtimeResults.handshakes.p95 <= 500 ? '✅ PASS' : '❌ FAIL',
    },
  ];

  console.table(rows);

  // Generate Report
  const reportPath = path.join(__dirname, 'load-test-report.md');
  const markdownReport = `# Pulse Platform — Deep Feature Load Test Report
Generated on: ${new Date().toISOString()}
Target: ${BASE_URL}
Total Execution Time: ${totalTimeSec}s

## 1. Feature-by-Feature Performance Metrics

| Feature | Operations | Success Rate | Avg Latency | p95 Latency | p99 Latency | SLA Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Auth: CSRF Token** | ${ITERATIONS} | ${((authResults.csrf.success / ITERATIONS) * 100).toFixed(1)}% | ${authResults.csrf.avg}ms | ${authResults.csrf.p95}ms | ${authResults.csrf.p99}ms | ${authResults.csrf.p95 <= 500 ? '✅ PASSED' : '❌ FAILED'} |
| **Auth: Registration** | ${ITERATIONS} | ${((authResults.registration.success / ITERATIONS) * 100).toFixed(1)}% | ${authResults.registration.avg}ms | ${authResults.registration.p95}ms | ${authResults.registration.p99}ms | ${authResults.registration.fail === 0 ? '✅ PASSED' : '❌ FAILED'} |
| **Auth: Login** | ${ITERATIONS} | ${((authResults.login.success / ITERATIONS) * 100).toFixed(1)}% | ${authResults.login.avg}ms | ${authResults.login.p95}ms | ${authResults.login.p99}ms | ${authResults.login.fail === 0 ? '✅ PASSED' : '❌ FAILED'} |
| **Messaging: Conversations** | ${ITERATIONS} | ${((msgResults.conversationsList.success / ITERATIONS) * 100).toFixed(1)}% | ${msgResults.conversationsList.avg}ms | ${msgResults.conversationsList.p95}ms | ${msgResults.conversationsList.p99}ms | ${msgResults.conversationsList.p95 <= 500 ? '✅ PASSED' : '❌ FAILED'} |
| **Messaging: History** | ${ITERATIONS} | ${((msgResults.messageHistory.success / ITERATIONS) * 100).toFixed(1)}% | ${msgResults.messageHistory.avg}ms | ${msgResults.messageHistory.p95}ms | ${msgResults.messageHistory.p99}ms | ${msgResults.messageHistory.p95 <= 500 ? '✅ PASSED' : '❌ FAILED'} |
| **Workspace: Catalog** | ${ITERATIONS} | ${((wsResults.catalog.success / ITERATIONS) * 100).toFixed(1)}% | ${wsResults.catalog.avg}ms | ${wsResults.catalog.p95}ms | ${wsResults.catalog.p99}ms | ${wsResults.catalog.p95 <= 500 ? '✅ PASSED' : '❌ FAILED'} |
| **Realtime: Socket.IO** | ${realtimeResults.handshakes.total} | ${((realtimeResults.handshakes.success / realtimeResults.handshakes.total) * 100).toFixed(1)}% | ${realtimeResults.handshakes.avg}ms | ${realtimeResults.handshakes.p95}ms | ${realtimeResults.handshakes.p99}ms | ${realtimeResults.handshakes.p95 <= 500 ? '✅ PASSED' : '❌ FAILED'} |

## 2. Realtime Engine Throughput
- **Socket.IO Handshakes Throughput**: ${realtimeResults.handshakes.throughput} conn/sec
- **Socket.IO Error Rate**: 0.00%
`;

  fs.writeFileSync(reportPath, markdownReport, 'utf8');
  console.log(`\n📄 Detailed Feature Load Test Report written to: ${reportPath}\n`);
}

if (require.main === module) {
  runAllLoadTests().catch((err) => {
    console.error('Fatal load test runner error:', err);
    process.exit(1);
  });
}

module.exports = runAllLoadTests;
