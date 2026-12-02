const assert = require('node:assert/strict');
const test = require('node:test');
const { parseEnvironment } = require('../dist/config/env.validation');

const validEnvironment = {
  NODE_ENV: 'test',
  PORT: '5000',
  CLIENT_URL: 'http://localhost:8081',
  DATABASE_URL: 'postgresql://app:password@localhost:5432/app_test',
  DIRECT_URL: 'postgresql://app:password@localhost:5432/app_test',
  JWT_SECRET: 'test-only-secret-that-is-at-least-32-characters',
  JWT_EXPIRES_IN: '1h',
  ML_SERVICE_URL: 'http://localhost:8001',
  UPLOADS_DIR: './uploads',
  SUPER_ADMIN_EMAIL: 'admin@example.test',
};

test('parses valid environment and uses safe non-secret defaults', () => {
  const parsed = parseEnvironment(validEnvironment);
  assert.equal(parsed.PORT, 5000);
  assert.equal(parsed.SMTP_PORT, 587);
  assert.equal(parsed.SMTP_USER, undefined);
});

test('rejects missing required secrets', () => {
  const { JWT_SECRET, DATABASE_URL, ...incomplete } = validEnvironment;
  assert.throws(() => parseEnvironment(incomplete), /JWT_SECRET|DATABASE_URL/);
});

test('rejects short JWT secrets, invalid ports, and non-PostgreSQL database URLs', () => {
  assert.throws(() => parseEnvironment({ ...validEnvironment, JWT_SECRET: 'short' }), /JWT_SECRET/);
  assert.throws(() => parseEnvironment({ ...validEnvironment, JWT_SECRET: 'replace-this-with-a-random-secret-at-least-32-characters' }), /JWT_SECRET/);
  assert.throws(() => parseEnvironment({ ...validEnvironment, JWT_EXPIRES_IN: 'forever' }), /JWT_EXPIRES_IN/);
  assert.throws(() => parseEnvironment({ ...validEnvironment, PORT: '70000' }), /PORT/);
  assert.throws(() => parseEnvironment({ ...validEnvironment, DATABASE_URL: 'https://db.example.test' }), /DATABASE_URL/);
});

test('requires SMTP credentials as a pair', () => {
  assert.throws(() => parseEnvironment({ ...validEnvironment, SMTP_USER: 'mailer@example.test' }), /SMTP_USER and SMTP_PASS/);
});