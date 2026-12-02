const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');

const server = spawn(process.execPath, ['dist/server.js'], {
  env: process.env,
  stdio: 'inherit',
});

async function waitForHealth() {
  const healthUrl = `http://127.0.0.1:${process.env.PORT}/api/health`;
  const deadline = Date.now() + 20000;

  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Backend exited before becoming healthy (exit ${server.exitCode})`);
    }

    try {
      const response = await fetch(healthUrl);
      if (response.ok) {
        const body = await response.json();
        assert.equal(body.status, 'online');
        return;
      }
    } catch {}

    await new Promise(resolve => setTimeout(resolve, 500));
  }

  throw new Error('Backend did not become healthy within 20 seconds');
}

waitForHealth()
  .then(() => console.log('Backend and PostgreSQL integration smoke passed.'))
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => server.kill('SIGTERM'));