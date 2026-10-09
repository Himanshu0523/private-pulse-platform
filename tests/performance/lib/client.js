const http = require('http');
const path = require('path');

let jwtUtils = null;
try {
  jwtUtils = require('../../server/src/utils/jwt');
} catch (e) {
  try {
    jwtUtils = require(path.join(__dirname, '../../../server/src/utils/jwt'));
  } catch (err) {}
}

function createMockAuthToken(userId = '507f1f77bcf86cd799439011') {
  try {
    if (jwtUtils && jwtUtils.createAccessToken) {
      return jwtUtils.createAccessToken(userId);
    }
  } catch (err) {}
  return null;
}

class TestHttpClient {
  constructor(baseUrl = 'http://localhost:5000') {
    this.baseUrl = baseUrl;
    this.parsedUrl = new URL(baseUrl);
    this.cookies = [];
    this.csrfToken = null;
    this.authToken = null;
  }

  async request(method, path, body = null, headers = {}) {
    const start = process.hrtime.bigint();
    const reqHeaders = { ...headers };

    if (this.csrfToken) {
      reqHeaders['x-csrf-token'] = this.csrfToken;
    }
    if (this.authToken) {
      reqHeaders['authorization'] = `Bearer ${this.authToken}`;
    }
    if (this.cookies.length > 0) {
      reqHeaders['cookie'] = this.cookies.join('; ');
    }

    let payload = null;
    if (body) {
      payload = typeof body === 'string' ? body : JSON.stringify(body);
      reqHeaders['content-type'] = 'application/json';
      reqHeaders['content-length'] = Buffer.byteLength(payload);
    }

    return new Promise((resolve) => {
      const req = http.request(
        {
          hostname: this.parsedUrl.hostname,
          port: this.parsedUrl.port || 5000,
          path,
          method,
          headers: reqHeaders,
          timeout: 10000,
        },
        (res) => {
          let rawData = '';
          if (res.headers['set-cookie']) {
            this.cookies = res.headers['set-cookie'].map((c) => c.split(';')[0]);
          }

          res.on('data', (chunk) => {
            rawData += chunk;
          });

          res.on('end', () => {
            const end = process.hrtime.bigint();
            const durationMs = Number(end - start) / 1e6;
            let json = null;
            try {
              json = JSON.parse(rawData);
            } catch (e) {}

            resolve({
              status: res.statusCode,
              headers: res.headers,
              body: json || rawData,
              durationMs,
            });
          });
        }
      );

      req.on('error', (err) => {
        const end = process.hrtime.bigint();
        resolve({
          status: 0,
          error: err.message,
          durationMs: Number(end - start) / 1e6,
        });
      });

      req.on('timeout', () => {
        req.destroy();
        resolve({
          status: 408,
          error: 'Request Timeout',
          durationMs: 10000,
        });
      });

      if (payload) {
        req.write(payload);
      }
      req.end();
    });
  }

  async fetchCsrf() {
    const res = await this.request('GET', '/api/csrf-token');
    if (res.body?.csrfToken) {
      this.csrfToken = res.body.csrfToken;
    }
    return res;
  }
}

function calculateMetrics(durations) {
  if (!durations.length) {
    return { avg: 0, p50: 0, p95: 0, p99: 0, min: 0, max: 0 };
  }
  const sorted = [...durations].sort((a, b) => a - b);
  const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
  const p50 = sorted[Math.floor(sorted.length * 0.5)] || 0;
  const p95 = sorted[Math.floor(sorted.length * 0.95)] || 0;
  const p99 = sorted[Math.floor(sorted.length * 0.99)] || 0;
  return {
    avg: Number(avg.toFixed(2)),
    p50: Number(p50.toFixed(2)),
    p95: Number(p95.toFixed(2)),
    p99: Number(p99.toFixed(2)),
    min: Number(sorted[0].toFixed(2)),
    max: Number(sorted[sorted.length - 1].toFixed(2)),
  };
}

module.exports = {
  TestHttpClient,
  calculateMetrics,
  createMockAuthToken,
};
