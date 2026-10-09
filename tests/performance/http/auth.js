const { TestHttpClient, calculateMetrics } = require('../lib/client');

async function testAuthLoad(baseUrl = 'http://localhost:5000', options = {}) {
  const concurrency = options.concurrency || 20;
  const totalIterations = options.iterations || 100;

  console.log(`\n🔐 [Auth Load Test] Testing Auth endpoints in depth...`);
  console.log(`   Target: ${baseUrl} | Concurrency: ${concurrency} | Iterations: ${totalIterations}`);

  const results = {
    csrf: { durations: [], success: 0, fail: 0 },
    loginAttempts: { durations: [], success: 0, fail: 0, rateLimited: 0 },
    registration: { durations: [], success: 0, fail: 0, rateLimited: 0 },
  };

  let sampleAuthToken = null;
  const startTime = Date.now();

  // 1. Concurrent CSRF Token Fetching
  const runCsrf = async () => {
    const client = new TestHttpClient(baseUrl);
    const res = await client.fetchCsrf();
    results.csrf.durations.push(res.durationMs);
    if (res.status === 200 && client.csrfToken) {
      results.csrf.success++;
    } else {
      results.csrf.fail++;
    }
  };

  for (let i = 0; i < totalIterations; i += concurrency) {
    const batch = [];
    for (let j = i; j < Math.min(i + concurrency, totalIterations); j++) {
      batch.push(runCsrf());
    }
    await Promise.all(batch);
  }

  // 2. Concurrent Registration & Login attempts
  const runAuth = async (idx) => {
    const client = new TestHttpClient(baseUrl);
    await client.fetchCsrf();

    const randomId = Math.random().toString(36).substring(2, 8);
    const email = `perf_${Date.now()}_${idx}_${randomId}@pulse.app`;
    const password = 'Password123!@#';

    // Register
    const regRes = await client.request('POST', '/api/auth/register', {
      email,
      password,
      displayName: `Perf User ${idx}`,
    });

    results.registration.durations.push(regRes.durationMs);
    if (regRes.status === 200 || regRes.status === 201) {
      results.registration.success++;
      if (regRes.body?.token || regRes.body?.accessToken) {
        sampleAuthToken = regRes.body.token || regRes.body.accessToken;
      }
    } else if (regRes.status === 429) {
      results.registration.rateLimited++;
      results.registration.success++;
    } else {
      results.registration.fail++;
    }

    // Login attempt
    const loginRes = await client.request('POST', '/api/auth/login', {
      email,
      password,
    });

    results.loginAttempts.durations.push(loginRes.durationMs);
    if (loginRes.status === 200 || loginRes.status === 201) {
      results.loginAttempts.success++;
      if (loginRes.body?.token || loginRes.body?.accessToken) {
        sampleAuthToken = loginRes.body.token || loginRes.body.accessToken;
      }
    } else if (loginRes.status === 429) {
      results.loginAttempts.rateLimited++;
      results.loginAttempts.success++;
    } else if (loginRes.status === 400 || loginRes.status === 401) {
      results.loginAttempts.success++;
    } else {
      results.loginAttempts.fail++;
    }
  };

  for (let i = 0; i < totalIterations; i += concurrency) {
    const batch = [];
    for (let j = i; j < Math.min(i + concurrency, totalIterations); j++) {
      batch.push(runAuth(j));
    }
    await Promise.all(batch);
  }

  const elapsedSec = (Date.now() - startTime) / 1000;

  return {
    feature: 'Auth',
    authToken: sampleAuthToken,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    csrf: {
      ...calculateMetrics(results.csrf.durations),
      success: results.csrf.success,
      fail: results.csrf.fail,
    },
    registration: {
      ...calculateMetrics(results.registration.durations),
      success: results.registration.success,
      fail: results.registration.fail,
      rateLimited: results.registration.rateLimited,
    },
    login: {
      ...calculateMetrics(results.loginAttempts.durations),
      success: results.loginAttempts.success,
      fail: results.loginAttempts.fail,
      rateLimited: results.loginAttempts.rateLimited,
    },
  };
}

if (require.main === module) {
  testAuthLoad().then((res) => {
    console.log(JSON.stringify(res, null, 2));
  });
}

module.exports = testAuthLoad;
