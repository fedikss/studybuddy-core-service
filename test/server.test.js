'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../src/server');
const { createStore } = require('../src/store');

const KEY = { 'x-internal-key': 'dev-internal-key' };

async function start(t, accounts = { async setStatus() {} }) {
  const server = createServer({ store: createStore(), accounts });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const { port } = server.address();
  return async (method, path, body, headers = {}) => {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  };
}

const as = (id) => ({ ...KEY, 'x-user-id': id });

test('core недоступен без внутреннего ключа', async (t) => {
  const call = await start(t);
  assert.equal((await call('GET', '/api/me', undefined, { 'x-user-id': 'u1' })).status, 403);
  assert.equal((await call('GET', '/api/me', undefined, KEY)).status, 401, 'без x-user-id личность неизвестна');
  const me = await call('GET', '/api/me', undefined, as('u1'));
  assert.equal(me.status, 200);
  assert.equal(me.body.id, 'u1');
  assert.equal(me.body.passHash, undefined);
});

test('внутренний вызов: создание профиля и откат', async (t) => {
  const call = await start(t);
  const profile = { id: 'u50', name: 'Тест', email: 't@t.ru', teach: [{ subject: 'Go', level: 'advanced' }], learn: [{ subject: 'Rust', level: 'beginner' }], slots: ['Mon-18'], formats: ['chat'] };
  assert.equal((await call('POST', '/internal/profiles', profile)).status, 403);
  const created = await call('POST', '/internal/profiles', profile, KEY);
  assert.equal(created.status, 201);
  assert.equal(created.body.status, 'pending');
  assert.equal((await call('POST', '/internal/profiles', profile, KEY)).status, 409);
  assert.equal((await call('DELETE', '/internal/profiles/u50', undefined, KEY)).status, 200);
  assert.equal((await call('GET', '/api/me', undefined, as('u50'))).status, 401);
});

test('блокировка пользователя синхронизируется с auth-сервисом', async (t) => {
  const calls = [];
  const call = await start(t, { async setStatus(id, status) { calls.push([id, status]); } });
  const r = await call('PATCH', '/api/admin/users/u2', { status: 'blocked' }, { ...KEY, 'x-user-id': 'admin' });
  assert.equal(r.status, 200);
  assert.deepEqual(calls, [['u2', 'blocked']]);
});

test('если auth недоступен, статус пользователя не меняется', async (t) => {
  const { HttpError } = require('../shared/http');
  const call = await start(t, { async setStatus() { throw new HttpError(502, 'Сервис временно недоступен'); } });
  const admin = { ...KEY, 'x-user-id': 'admin' };
  assert.equal((await call('PATCH', '/api/admin/users/u2', { status: 'blocked' }, admin)).status, 502);
  const list = await call('GET', '/api/admin/users?status=blocked', undefined, admin);
  assert.deepEqual(list.body.users.map((u) => u.id), ['u7']);
});

test('некорректный JSON — 400, а не 500', async (t) => {
  const call = await start(t);
  const r = await call('POST', '/api/profiles/validate', '{oops');
  assert.equal(r.status, 400);
  assert.equal(r.body.error, 'Некорректный JSON');
});

test('POST /api/profiles/validate находит ошибки', async (t) => {
  const call = await start(t);
  const r = await call('POST', '/api/profiles/validate', { name: '' });
  assert.equal(r.body.valid, false);
  assert.ok(r.body.errors.length > 0);
});
