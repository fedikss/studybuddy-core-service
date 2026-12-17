'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { scorePair, rank } = require('../src/matching');

const alina = {
  id: 'u1', name: 'Алина', rating: 4.8,
  teach: [{ subject: 'Python', level: 'advanced' }],
  learn: [{ subject: 'Математический анализ', level: 'beginner' }],
  slots: ['Mon-18', 'Wed-19', 'Sat-12'], formats: ['video', 'chat'],
};
const maxim = {
  id: 'u2', name: 'Максим', rating: 4.9,
  teach: [{ subject: 'Математический анализ', level: 'advanced' }],
  learn: [{ subject: 'Python', level: 'beginner' }],
  slots: ['Mon-18', 'Wed-19', 'Sat-12'], formats: ['video'],
};

test('взаимный обмен с общими слотами даёт высокое совпадение', () => {
  const r = scorePair(alina, maxim);
  assert.ok(r.percent >= 90, `ожидали >= 90, получили ${r.percent}`);
  assert.deepEqual(r.commonSlots, ['Mon-18', 'Wed-19', 'Sat-12']);
});

test('себя подбирать нельзя', () => {
  assert.equal(scorePair(alina, alina), null);
});

test('без общих слотов партнёр не подходит', () => {
  assert.equal(scorePair(alina, { ...maxim, slots: ['Tue-10'] }), null);
});

test('партнёр без нужного предмета не подходит', () => {
  assert.equal(scorePair(alina, { ...maxim, teach: [{ subject: 'Английский', level: 'advanced' }] }), null);
});

test('rank сортирует по убыванию оценки и ограничивает выдачу', () => {
  const weak = { ...maxim, id: 'u3', name: 'Слабый', rating: 1, learn: [{ subject: 'Химия', level: 'beginner' }], slots: ['Mon-18'], formats: ['chat'] };
  const list = rank(alina, [weak, maxim, alina], 1);
  assert.equal(list.length, 1);
  assert.equal(list[0].candidateId, 'u2');
  assert.equal(rank(alina, [weak, maxim]).length, 2);
});

test('предметы сравниваются без учёта регистра и пробелов', () => {
  const m = { ...maxim, teach: [{ subject: '  математический АНАЛИЗ ', level: 'advanced' }] };
  assert.ok(scorePair(alina, m));
});

test('мягкий режим: кандидат без общих предметов и слотов не отсекается, но ниже по оценке', () => {
  const stranger = { ...maxim, id: 'u9', teach: [{ subject: 'Английский', level: 'advanced' }], slots: ['Tue-10'] };
  assert.equal(scorePair(alina, stranger), null);
  const loose = scorePair(alina, stranger, { strict: false });
  assert.ok(loose);
  assert.equal(loose.subjectMatch, false);
  assert.deepEqual(loose.commonSlots, []);
  const list = rank(alina, [stranger, maxim], 10, { strict: false });
  assert.deepEqual(list.map((x) => x.candidateId), [maxim.id, 'u9']);
  assert.equal(scorePair(alina, alina, { strict: false }), null);
});
