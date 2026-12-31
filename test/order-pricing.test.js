import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {join} from 'node:path';
import test, {after, before} from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dbPath = join(root, 'test', `.order-pricing-${process.pid}.db`);
let child;
let baseUrl;
let output = '';

async function availablePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const {port} = server.address();
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  return port;
}

before(async () => {
  const port = await availablePort();
  baseUrl = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, [join(root, 'server.js')], {
    cwd: root,
    env: {...process.env, PORT: String(port), DB_PATH: dbPath},
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));

  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error(`Server exited early:\n${output}`);
    try {
      const response = await fetch(`${baseUrl}/api/orders`);
      if (response.ok) return;
    } catch {}
    await delay(50);
  }

  throw new Error(`Server did not start:\n${output}`);
});

after(async () => {
  if (child && child.exitCode === null) {
    child.kill();
    await once(child, 'exit');
  }
  await Promise.all(
    [dbPath, `${dbPath}-wal`, `${dbPath}-shm`].map((path) => rm(path, {force: true})),
  );
});

test('a 5 kg wash-dry order stores the 10% discount shown in the preview', async () => {
  const response = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({
      customer: 'Regression customer',
      phone: '0901999888',
      service: 'wash_dry',
      weight: 5,
    }),
  });

  assert.equal(response.status, 201);
  const order = await response.json();
  assert.equal(order.total, 90_000);
});
