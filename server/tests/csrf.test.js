const request = require('supertest');
const express = require('express');
const cookieParser = require('cookie-parser');
const { generateCsrfToken, verifyCsrfToken, CSRF_COOKIE_NAME } = require('../src/middleware/csrf.middleware');

describe('CSRF Middleware Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use(generateCsrfToken);
    app.use(verifyCsrfToken);

    // Test routes
    app.get('/api/test-safe', (req, res) => {
      res.json({ success: true, method: 'GET' });
    });

    app.post('/api/test-mutate', (req, res) => {
      res.json({ success: true, method: 'POST', data: req.body });
    });

    app.post('/api/webhooks/stripe', (req, res) => {
      res.json({ success: true, webhook: true });
    });
  });

  it('allows safe GET requests and attaches CSRF cookie', async () => {
    const res = await request(app).get('/api/test-safe');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies.some((c) => c.includes(CSRF_COOKIE_NAME))).toBe(true);
  });

  it('blocks POST requests when CSRF token is missing', async () => {
    const res = await request(app).post('/api/test-mutate').send({ key: 'val' });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('CSRF_TOKEN_MISSING');
  });

  it('blocks POST requests when CSRF header does not match cookie', async () => {
    const getRes = await request(app).get('/api/test-safe');
    const cookieHeader = getRes.headers['set-cookie'];

    const res = await request(app)
      .post('/api/test-mutate')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', 'invalid-token-value-1234567890abcdef')
      .send({ key: 'val' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('CSRF_TOKEN_INVALID');
  });

  it('allows POST requests when valid CSRF cookie and matching header are provided', async () => {
    const getRes = await request(app).get('/api/test-safe');
    const cookieHeader = getRes.headers['set-cookie'];

    // Extract token value from cookie
    const tokenMatch = cookieHeader[0].match(/csrfToken=([^;]+)/);
    const validToken = tokenMatch[1];

    const res = await request(app)
      .post('/api/test-mutate')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', validToken)
      .send({ key: 'val' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.key).toBe('val');
  });

  it('bypasses CSRF checks for webhook endpoints', async () => {
    const res = await request(app)
      .post('/api/webhooks/stripe')
      .send({ event: 'payment_intent.succeeded' });

    expect(res.status).toBe(200);
    expect(res.body.webhook).toBe(true);
  });
});
