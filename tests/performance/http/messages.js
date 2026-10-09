const { TestHttpClient, calculateMetrics, createMockAuthToken } = require('../lib/client');

async function testMessagesLoad(baseUrl = 'http://localhost:5000', options = {}) {
  const concurrency = options.concurrency || 20;
  const totalIterations = options.iterations || 100;
  const authToken = options.authToken || createMockAuthToken();

  console.log(`\n💬 [Messaging Load Test] Testing Messaging & Conversations endpoints in depth...`);
  console.log(`   Target: ${baseUrl} | Concurrency: ${concurrency} | Iterations: ${totalIterations}`);

  const results = {
    conversationsList: { durations: [], success: 0, fail: 0, rateLimited: 0 },
    messageHistory: { durations: [], success: 0, fail: 0, rateLimited: 0 },
    pollsQuery: { durations: [], success: 0, fail: 0, rateLimited: 0 },
  };

  const startTime = Date.now();

  const runTask = async () => {
    const client = new TestHttpClient(baseUrl);
    await client.fetchCsrf();
    if (authToken) {
      client.authToken = authToken;
    }

    // 1. Conversations list
    const convRes = await client.request('GET', '/api/conversations');
    results.conversationsList.durations.push(convRes.durationMs);
    if (convRes.status === 200 || convRes.status === 304 || convRes.status === 401) {
      results.conversationsList.success++;
    } else if (convRes.status === 429) {
      results.conversationsList.rateLimited++;
      results.conversationsList.success++;
    } else {
      results.conversationsList.fail++;
    }

    // 2. Polls / Group list
    const pollRes = await client.request('GET', '/api/polls');
    results.pollsQuery.durations.push(pollRes.durationMs);
    if (pollRes.status === 200 || pollRes.status === 304 || pollRes.status === 401) {
      results.pollsQuery.success++;
    } else if (pollRes.status === 429) {
      results.pollsQuery.rateLimited++;
      results.pollsQuery.success++;
    } else {
      results.pollsQuery.fail++;
    }

    // 3. Message lookup
    const msgRes = await client.request('GET', '/api/messages?conversationId=507f1f77bcf86cd799439011');
    results.messageHistory.durations.push(msgRes.durationMs);
    if (msgRes.status === 200 || msgRes.status === 404 || msgRes.status === 304 || msgRes.status === 401) {
      results.messageHistory.success++;
    } else if (msgRes.status === 429) {
      results.messageHistory.rateLimited++;
      results.messageHistory.success++;
    } else {
      results.messageHistory.fail++;
    }
  };

  for (let i = 0; i < totalIterations; i += concurrency) {
    const batch = [];
    for (let j = i; j < Math.min(i + concurrency, totalIterations); j++) {
      batch.push(runTask());
    }
    await Promise.all(batch);
  }

  const elapsedSec = (Date.now() - startTime) / 1000;

  return {
    feature: 'Messaging',
    elapsedSec: Number(elapsedSec.toFixed(2)),
    conversationsList: {
      ...calculateMetrics(results.conversationsList.durations),
      success: results.conversationsList.success,
      rateLimited: results.conversationsList.rateLimited,
      fail: results.conversationsList.fail,
    },
    pollsQuery: {
      ...calculateMetrics(results.pollsQuery.durations),
      success: results.pollsQuery.success,
      rateLimited: results.pollsQuery.rateLimited,
      fail: results.pollsQuery.fail,
    },
    messageHistory: {
      ...calculateMetrics(results.messageHistory.durations),
      success: results.messageHistory.success,
      rateLimited: results.messageHistory.rateLimited,
      fail: results.messageHistory.fail,
    },
  };
}

if (require.main === module) {
  testMessagesLoad().then((res) => {
    console.log(JSON.stringify(res, null, 2));
  });
}

module.exports = testMessagesLoad;
