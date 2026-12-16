'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createStore } = require('../src/store');

let hasSqlite = true;
try {
  require('node:sqlite');
} catch {
  hasSqlite = false;
}
const sqlite = { skip: hasSqlite ? false : 'нужен Node 22.5+ (node:sqlite)' };
const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sb-core-')), 'db', 'core.sqlite');

test('без файла хранилище работает в памяти', () => {
  const store = createStore();
  assert.ok(store.users.length > 0);
  store.save();
});

test('SQLite: занятия, чат, отзывы и изменения профиля переживают перезапуск', sqlite, () => {
  const file = tmp();
  const a = createStore({ file });
  const user = a.users.find((u) => u.id === 'u1');
  user.about = 'Сохранено в БД';
  a.meetings.push({ id: a.nextId('m', a.meetings), hostId: 'u1', guestId: 'u2' });
  a.messages.push({ id: a.nextId('c', a.messages), seq: 1, meetingId: 'm1', authorId: 'u1', text: 'привет', at: '2026-01-01T00:00:00.000Z' });
  a.reviews.push({ id: a.nextId('v', a.reviews), meetingId: 'm1' });
  const reportsBefore = a.reports.length;
  a.reports.pop();
  a.save();
  a.close();

  const b = createStore({ file });
  assert.equal(b.users.find((u) => u.id === 'u1').about, 'Сохранено в БД');
  assert.equal(b.meetings.length, 1);
  assert.equal(b.messages[0].text, 'привет');
  assert.equal(b.reviews.length, 1);
  assert.equal(b.reports.length, reportsBefore - 1, 'удаление тоже сохраняется');
  b.close();
});

test('SQLite: порядок записей сохраняется', sqlite, () => {
  const file = tmp();
  const a = createStore({ file });
  for (let i = 1; i <= 5; i++) a.messages.push({ id: a.nextId('c', a.messages), seq: i, text: `m${i}` });
  a.save();
  a.close();
  const b = createStore({ file });
  assert.deepEqual(b.messages.map((m) => m.text), ['m1', 'm2', 'm3', 'm4', 'm5']);
  b.close();
});

test('SQLite: внешние ключи — удаление пользователя каскадно удаляет его занятия и сообщения', sqlite, () => {
  const file = tmp();
  const a = createStore({ file });
  a.meetings.push({ id: 'm1', teacherId: 'u1', learnerId: 'u2' });
  a.messages.push({ id: 'c1', seq: 1, meetingId: 'm1', authorId: 'u1', text: 'привет' });
  a.save();
  a.users.splice(a.users.findIndex((u) => u.id === 'u2'), 1);
  a.save();
  a.close();
  const b = createStore({ file });
  assert.equal(b.meetings.length, 0, 'занятие удалено вместе с участником');
  assert.equal(b.messages.length, 0, 'сообщения удалены вместе с занятием');
  b.close();
});

test('SQLite: ссылка на несуществующего пользователя отклоняется базой', sqlite, () => {
  const a = createStore({ file: tmp() });
  a.meetings.push({ id: 'm9', teacherId: 'u1', learnerId: 'нет-такого' });
  assert.throws(() => a.save(), /FOREIGN KEY/);
  a.close();
});

test('SQLite: база прежней версии (без столбцов-ссылок) мигрирует автоматически', sqlite, () => {
  const { DatabaseSync } = require('node:sqlite');
  const file = tmp();
  const first = createStore({ file });
  first.meetings.push({ id: 'm1', teacherId: 'u1', learnerId: 'u2' });
  first.save();
  first.close();
  // имитируем старую схему: таблица meetings без столбцов teacherId/learnerId
  const db = new DatabaseSync(file);
  db.exec('DROP TABLE meetings; DROP TABLE messages; DROP TABLE reviews; CREATE TABLE meetings (id TEXT PRIMARY KEY, seq INTEGER NOT NULL, data TEXT NOT NULL)');
  db.prepare('INSERT INTO meetings (id, seq, data) VALUES (?, ?, ?)').run('m1', 0, JSON.stringify({ id: 'm1', teacherId: 'u1', learnerId: 'u2' }));
  db.close();
  const migrated = createStore({ file });
  assert.equal(migrated.meetings.length, 1);
  migrated.users.splice(migrated.users.findIndex((u) => u.id === 'u2'), 1);
  migrated.save();
  migrated.close();
  assert.equal(createStore({ file }).meetings.length, 0, 'после миграции работает каскадное удаление');
});
