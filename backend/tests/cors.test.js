const request = require('supertest');
const { app } = require('../src/server');

describe('CORS Configuration Tests', () => {
  test('OPTIONS preflight request from http://localhost:3000 returns correct Access-Control-Allow-Origin', async () => {
    const res = await request(app)
      .options('/api/v1/auth/login')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'POST');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  test('POST request from http://localhost:3000 returns correct Access-Control-Allow-Origin header', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:3000')
      .send({ email: 'nonexistent@leadpilot.com', password: 'wrong' });

    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  test('OPTIONS preflight request from http://localhost:5173 returns correct Access-Control-Allow-Origin', async () => {
    const res = await request(app)
      .options('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  test('POST request from http://localhost:5173 returns correct Access-Control-Allow-Origin header', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .send({ email: 'nonexistent@leadpilot.com', password: 'wrong' });

    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  test('Request from disallowed origin does not include access-control-allow-origin header matching the disallowed origin', async () => {
    const res = await request(app)
      .get('/health')
      .set('Origin', 'http://malicious-origin.com');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
