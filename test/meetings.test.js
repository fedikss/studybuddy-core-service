'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createMeeting, cancelMeeting } = require('../src/meetings');

const base = { teacherId: 'u2', learnerId: 'u1', topic: 'Python', start: '2026-11-05T19:00:00Z', end: '2026-11-05T20:00:00Z' };

test('создаёт занятие со статусом planned', () => {
  const m = createMeeting([], base);
  assert.equal(m.status, 'planned');
  assert.equal(m.id, 'm1');
});

test('отклоняет пересечение по времени у любого участника', () => {
  const first = createMeeting([], base);
  assert.throws(() => createMeeting([first], { ...base, teacherId: 'u9', start: '2026-11-05T19:30:00Z', end: '2026-11-05T20:30:00Z' }), /занято/);
});

test('допускает занятия подряд без пересечения', () => {
  const first = createMeeting([], base);
  const second = createMeeting([first], { ...base, start: '2026-11-05T20:00:00Z', end: '2026-11-05T21:00:00Z' });
  assert.equal(second.id, 'm2');
});

test('проверяет длительность и порядок дат', () => {
  assert.throws(() => createMeeting([], { ...base, end: '2026-11-05T19:10:00Z' }), /Длительность/);
  assert.throws(() => createMeeting([], { ...base, end: '2026-11-05T18:00:00Z' }), /позже/);
  assert.throws(() => createMeeting([], { ...base, teacherId: 'u1' }), /самому себе/);
});

test('отмена за 2 часа и более разрешена, позже — нет', () => {
  const m = createMeeting([], base);
  const ok = cancelMeeting([m], 'm1', new Date('2026-11-05T10:00:00Z'));
  assert.equal(ok[0].status, 'cancelled');
  assert.throws(() => cancelMeeting([m], 'm1', new Date('2026-11-05T17:30:00Z')), /не позднее/);
  assert.throws(() => cancelMeeting(ok, 'm1', new Date('2026-11-05T10:00:00Z')), /уже отменено/);
});
