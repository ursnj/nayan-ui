import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { request as httpRequest } from 'node:http';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { test } from 'node:test';
import { Pool } from 'pg';
import { io } from 'socket.io-client';

test('authenticated clients exchange durable chat events over WebSocket', { timeout: 35000 }, async (context) => {
  assert.ok(process.env.DATABASE_URL, 'Start PostgreSQL and set DATABASE_URL before running the integration test.');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const name = 'relay_test_' + randomBytes(8).toString('hex');
  const {
    rows: [{ quoted }]
  } = await pool.query('SELECT quote_ident($1) AS quoted', [name]);
  await pool.query('CREATE SCHEMA ' + quoted);
  let child;
  async function stop() {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
  }
  context.after(async () => {
    await stop();
    await pool.query('DROP SCHEMA ' + quoted + ' CASCADE');
    await pool.end();
  });

  const portFinder = createServer();
  portFinder.listen(0, '127.0.0.1');
  await once(portFinder, 'listening');
  const port = portFinder.address().port;
  await new Promise((resolve) => portFinder.close(resolve));
  const endpoint = 'http://127.0.0.1:' + port;

  async function start() {
    child = spawn(process.execPath, ['dist/main.js'], {
      env: { ...process.env, CHAT_HOST: '127.0.0.1', CHAT_PORT: String(port), PGOPTIONS: '-c search_path=' + name },
      stdio: ['ignore', 'ignore', 'inherit']
    });
    for (let i = 0; i < 80; i++) {
      if (
        await fetch(endpoint + '/health')
          .then((response) => response.ok)
          .catch(() => false)
      )
        return;
      assert.equal(child.exitCode, null, 'Server exited before becoming healthy');
      await sleep(100);
    }
    assert.fail('Server did not become healthy');
  }

  function open(token, options = {}) {
    const socket = io(endpoint, { transports: ['websocket'], reconnection: false, autoConnect: false, auth: { token }, ...options });
    context.after(() => socket.disconnect());
    return socket;
  }

  async function connect(token) {
    const socket = open(token);
    const connected = once(socket, 'connect');
    socket.connect();
    await connected;
    return socket;
  }

  const send = (socket, event, data) => socket.timeout(3500).emitWithAck(event, data);
  function post(path, body, token) {
    return fetch(endpoint + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify(body)
    });
  }

  const password = randomBytes(18).toString('hex');
  async function register(username, name) {
    const response = await post('/auth/register', { username, password, name });
    assert.equal(response.status, 201);
    return response.json();
  }

  await start();
  const empty = open(undefined);
  const rejected = once(empty, 'connect_error');
  empty.connect();
  assert.equal((await rejected)[0].message, 'UNAUTHORIZED');
  const blocked = await new Promise((resolve, reject) => {
    const upgrade = httpRequest(
      endpoint + '/socket.io/?EIO=4&transport=websocket',
      {
        headers: {
          Origin: 'https://untrusted.invalid',
          Connection: 'Upgrade',
          Upgrade: 'websocket',
          'Sec-WebSocket-Version': '13',
          'Sec-WebSocket-Key': randomBytes(16).toString('base64')
        }
      },
      async (response) => {
        const chunks = [];
        for await (const chunk of response) chunks.push(chunk);
        resolve({ status: response.statusCode, body: Buffer.concat(chunks).toString() });
      }
    );
    upgrade.on('upgrade', (_response, socket) => {
      socket.destroy();
      reject(new Error('Server accepted a disallowed origin'));
    });
    upgrade.on('error', reject).end();
  });
  assert.deepEqual(blocked, { status: 400, body: 'Forbidden' });

  const alex = await register('alex', 'Alex Morgan');
  const maya = await register('maya', 'Maya Chen');
  const jordan = await register('jordan', 'Jordan Lee');
  assert.equal((await post('/auth/login', { username: 'alex', password: 'incorrect long password' })).status, 401);

  const a = await connect(alex.token);
  const b = await connect(maya.token);
  const outsider = await connect(jordan.token);
  const changed = once(b, 'chat:changed');
  const room = await send(a, 'chat:create', { members: ['maya'] });
  assert.equal(room.ok, true);
  await changed;
  const roomId = room.data.roomId;
  assert.equal((await send(outsider, 'chat:send', { id: 'jordan:intrude', roomId, body: 'Blocked' })).code, 'REJECTED');
  assert.deepEqual((await send(outsider, 'chat:sync', { after: 0 })).data.rooms, []);
  const typing = once(b, 'chat:typing');
  assert.equal((await send(a, 'chat:typing', { roomId })).ok, true);
  assert.deepEqual((await typing)[0], { roomId, account: 'alex' });

  const incoming = once(b, 'chat:changed');
  const payload = { id: 'alex:one', roomId, sender: 'maya', body: 'Hello over WebSocket' };
  const accepted = await send(a, 'chat:send', payload);
  assert.equal(accepted.data.sender, 'alex');
  await incoming;
  assert.deepEqual(await send(a, 'chat:send', payload), accepted);
  assert.equal((await send(a, 'chat:send', { ...payload, body: 'Different' })).code, 'REJECTED');
  const initial = await send(b, 'chat:sync', { after: 0 });
  assert.deepEqual(initial.data.messages, [accepted.data]);
  assert.deepEqual((await send(b, 'chat:sync', { after: initial.data.cursor })).data.messages, []);
  assert.equal((await send(a, 'chat:create', { name: 'Team', members: ['maya', 'jordan'] })).ok, true);

  const loggedOut = once(outsider, 'disconnect');
  assert.equal((await post('/auth/logout', {}, jordan.token)).status, 204);
  await loggedOut;
  await stop();
  await start();
  const reconnected = await connect(maya.token);
  const afterRestart = await send(reconnected, 'chat:sync', { after: 0 });
  assert.deepEqual(afterRestart.data.messages, [accepted.data]);
  assert.equal(afterRestart.data.rooms.length, 2);
});
