import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import test, {after, before} from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dbPath = join(root, 'test', `.order-pricing-${process.pid}.db`);
let child;
let baseUrl;
let output = '';

function expectedDate(date, days) {
  const result = new Date(`${date}T00:00:00`);
  result.setDate(result.getDate() + days);
  return `${result.getFullYear()}-${String(result.getMonth() + 1).padStart(2, '0')}-${String(result.getDate()).padStart(2, '0')}`;
}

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
  const database = new DatabaseSync(dbPath);
  database.exec(`CREATE TABLE orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer TEXT, phone TEXT, service TEXT, weight REAL, total INTEGER,
    status TEXT, received_date TEXT, pickup_date TEXT, delivered_date TEXT
  )`);
  database.prepare(`INSERT INTO orders
    (customer, phone, service, weight, total, status, received_date, pickup_date, delivered_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run('Legacy customer', '09019990000', 'wash_dry', 5, 100000, 'received', '2026-12-31', '2027-01-02', null);
  database.close();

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

async function createOrder(order) {
  const response = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify(order),
  });
  assert.equal(response.status, 201);
  return response.json();
}

test('legacy orders survive startup with their price and default to not express', async () => {
  const response = await fetch(`${baseUrl}/api/orders`);
  const orders = await response.json();
  const legacyOrder = orders.find(({customer}) => customer === 'Legacy customer');

  assert.ok(legacyOrder);
  assert.equal(legacyOrder.total, 100_000);
  assert.equal(legacyOrder.pickupDate, '2027-01-02');
  assert.equal(legacyOrder.express, false);
});

test('a 5 kg wash-dry order stores the 10% discount shown in the preview', async () => {
  const order = await createOrder({
    customer: 'Regression customer',
    phone: '0901999888',
    service: 'wash_dry',
    weight: 5,
  });

  assert.equal(order.total, 90_000);
  assert.equal(order.express, false);
  assert.equal(order.pickupDate, expectedDate(order.receivedDate, 2));
});

test('a 3 kg express wash-dry order adds 30% after pricing', async () => {
  const order = await createOrder({
    customer: 'Express three kg',
    phone: '0901999881',
    service: 'wash_dry',
    weight: 3,
    express: true,
  });

  assert.equal(order.total, 78_000);
  assert.equal(order.express, true);
  assert.equal(order.pickupDate, order.receivedDate);
});

test('a 5 kg express wash-dry order discounts before adding the express fee', async () => {
  const order = await createOrder({
    customer: 'Express five kg',
    phone: '0901999882',
    service: 'wash_dry',
    weight: 5,
    express: true,
  });

  assert.equal(order.total, 117_000);
  assert.equal(order.express, true);
  assert.equal(order.pickupDate, order.receivedDate);
});

test('the express flag rejects values other than booleans', async () => {
  const response = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({
      customer: 'Invalid express flag',
      phone: '0901999883',
      service: 'wash_dry',
      weight: 3,
      express: 'true',
    }),
  });

  assert.equal(response.status, 400);
});

test('a fresh database seeds the 5 kg sample using the current price', async () => {
  const freshDbPath = join(root, 'test', `.fresh-seed-${process.pid}.db`);
  const port = await availablePort();
  const freshUrl = `http://127.0.0.1:${port}`;
  const freshServer = spawn(process.execPath, [join(root, 'server.js')], {
    cwd: root,
    env: {...process.env, PORT: String(port), DB_PATH: freshDbPath},
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverOutput = '';
  freshServer.stdout.on('data', (chunk) => (serverOutput += chunk));
  freshServer.stderr.on('data', (chunk) => (serverOutput += chunk));

  try {
    let orders;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (freshServer.exitCode !== null) throw new Error(`Server exited early:\n${serverOutput}`);
      try {
        const response = await fetch(`${freshUrl}/api/orders`);
        if (response.ok) {
          orders = await response.json();
          break;
        }
      } catch {}
      await delay(50);
    }

    assert.ok(orders, `Server did not start:\n${serverOutput}`);
    const sampleOrder = orders.find(({phone}) => phone === '0901000444');
    assert.ok(sampleOrder);
    assert.equal(sampleOrder.total, 90_000);
  } finally {
    if (freshServer.exitCode === null) {
      freshServer.kill();
      await once(freshServer, 'exit');
    }
    await Promise.all(
      [freshDbPath, `${freshDbPath}-wal`, `${freshDbPath}-shm`].map((path) => rm(path, {force: true})),
    );
  }
});

test('an order saved across midnight uses one date for receipt and pickup', async () => {
  const clock = [
    'const OriginalDate = Date;',
    'let calls = 0;',
    'globalThis.Date = class extends OriginalDate {',
    '  constructor(...args) {',
    '    super(...(args.length ? args : [calls++ === 0 ? "2027-01-01T23:59:59" : "2027-01-02T00:00:01"]));',
    '  }',
    '};',
  ].join('\n');
  const preload = 'data:text/javascript,' + encodeURIComponent(clock);

  for (const [express, expectedPickup] of [[true, '2027-01-01'], [false, '2027-01-03']]) {
    const port = await availablePort();
    const address = 'http://127.0.0.1:' + port;
    const server = spawn(process.execPath, ['--import', preload, join(root, 'server.js')], {
      cwd: root,
      env: {...process.env, PORT: String(port), DB_PATH: dbPath},
      stdio: 'ignore',
    });

    try {
      let ready = false;
      for (let attempt = 0; attempt < 100; attempt++) {
        if (server.exitCode !== null) break;
        try {
          if ((await fetch(address + '/api/orders')).ok) {
            ready = true;
            break;
          }
        } catch {}
        await delay(50);
      }
      assert.ok(ready, 'Server with the fixed clock must start');

      const response = await fetch(address + '/api/orders', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({
          customer: 'Midnight regression', phone: '0901999810', service: 'wash_dry', weight: 3, express,
        }),
      });
      assert.equal(response.status, 201);
      const order = await response.json();
      assert.equal(order.receivedDate, '2027-01-01');
      assert.equal(order.pickupDate, expectedPickup, express ? 'express: same day' : 'ordinary: two days later');
    } finally {
      if (server.exitCode === null && server.signalCode === null) {
        const stopped = once(server, 'exit');
        server.kill();
        await stopped;
      }
    }
  }
});
