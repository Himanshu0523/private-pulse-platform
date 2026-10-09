const { TestHttpClient, calculateMetrics, createMockAuthToken } = require('../lib/client');

async function testWorkspaceLoad(baseUrl = 'http://localhost:5000', options = {}) {
  const concurrency = options.concurrency || 20;
  const totalIterations = options.iterations || 100;
  const authToken = options.authToken || createMockAuthToken();

  console.log(`\n🏢 [Workspace & Integrations Load Test] Testing workspace features in depth...`);
  console.log(`   Target: ${baseUrl} | Concurrency: ${concurrency} | Iterations: ${totalIterations}`);

  const results = {
    workspaces: { durations: [], success: 0, fail: 0, rateLimited: 0 },
    catalog: { durations: [], success: 0, fail: 0, rateLimited: 0 },
    knowledge: { durations: [], success: 0, fail: 0, rateLimited: 0 },
  };

  const startTime = Date.now();

  const runTask = async () => {
    const client = new TestHttpClient(baseUrl);
    await client.fetchCsrf();
    if (authToken) {
      client.authToken = authToken;
    }

    // 1. Integration Catalog
    const catRes = await client.request('GET', '/api/integrations/catalog');
    results.catalog.durations.push(catRes.durationMs);
    if (catRes.status === 200 || catRes.status === 304 || catRes.status === 401) {
      results.catalog.success++;
    } else if (catRes.status === 429) {
      results.catalog.rateLimited++;
      results.catalog.success++;
    } else {
      results.catalog.fail++;
    }

    // 2. Workspaces
    const wsRes = await client.request('GET', '/api/workspaces');
    results.workspaces.durations.push(wsRes.durationMs);
    if (wsRes.status === 200 || wsRes.status === 304 || wsRes.status === 401) {
      results.workspaces.success++;
    } else if (wsRes.status === 429) {
      results.workspaces.rateLimited++;
      results.workspaces.success++;
    } else {
      results.workspaces.fail++;
    }

    // 3. Knowledge
    const knRes = await client.request('GET', '/api/knowledge');
    results.knowledge.durations.push(knRes.durationMs);
    if (knRes.status === 200 || knRes.status === 304 || knRes.status === 401) {
      results.knowledge.success++;
    } else if (knRes.status === 429) {
      results.knowledge.rateLimited++;
      results.knowledge.success++;
    } else {
      results.knowledge.fail++;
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
    feature: 'Workspace & Integrations',
    elapsedSec: Number(elapsedSec.toFixed(2)),
    catalog: {
      ...calculateMetrics(results.catalog.durations),
      success: results.catalog.success,
      rateLimited: results.catalog.rateLimited,
      fail: results.catalog.fail,
    },
    workspaces: {
      ...calculateMetrics(results.workspaces.durations),
      success: results.workspaces.success,
      rateLimited: results.workspaces.rateLimited,
      fail: results.workspaces.fail,
    },
    knowledge: {
      ...calculateMetrics(results.knowledge.durations),
      success: results.knowledge.success,
      rateLimited: results.knowledge.rateLimited,
      fail: results.knowledge.fail,
    },
  };
}

if (require.main === module) {
  testWorkspaceLoad().then((res) => {
    console.log(JSON.stringify(res, null, 2));
  });
}

module.exports = testWorkspaceLoad;
