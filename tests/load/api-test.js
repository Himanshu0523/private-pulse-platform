import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 20 },  // Ramp-up to 20 users
    { duration: '30s', target: 100 }, // Sustain 100 virtual users
    { duration: '10s', target: 0 },   // Ramp-down
  ],
  thresholds: {
    http_req_duration: ['p(95)<300', 'p(99)<500'], // 95% under 300ms
    http_req_failed: ['rate<0.01'],                 // Error rate < 1%
  },
};

const BASE_URL = __ENV.TARGET_URL || 'http://localhost:5000';

export default function () {
  // 1. Health check & status
  const resHealth = http.get(`${BASE_URL}/`);
  check(resHealth, {
    'health status is 200': (r) => r.status === 200,
  });

  // 2. Integration Catalog discovery
  const resCatalog = http.get(`${BASE_URL}/api/integrations/catalog`);
  check(resCatalog, {
    'catalog response valid': (r) => r.status === 200 || r.status === 401,
  });

  sleep(1);
}
