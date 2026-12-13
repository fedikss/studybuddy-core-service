'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateProfile } = require('../src/profile');

const valid = {
  name: 'Алина Смирнова',
  email: 'alina@edu.hse.ru',
  teach: [{ subject: 'Python', level: 'advanced' }],
  learn: [{ subject: 'Математический анализ', level: 'beginner' }],
  slots: ['Mon-18', 'Wed-19'],
  formats: ['video', 'chat'],
};

test('корректный профиль проходит проверку', () => {
  assert.deepEqual(validateProfile(valid), []);
});

test('пустое имя и плохой e-mail дают ошибки', () => {
  const errors = validateProfile({ ...valid, name: '  ', email: 'не-почта' });
  assert.equal(errors.length, 2);
});

test('нужен хотя бы один предмет в teach и learn', () => {
  const errors = validateProfile({ ...valid, teach: [], learn: [] });
  assert.equal(errors.length, 2);
});

test('слот должен быть в формате День-Час', () => {
  const errors = validateProfile({ ...valid, slots: ['Mon-25', 'Funday-10'] });
  assert.equal(errors.length, 2);
});

test('не-объект возвращает ошибку', () => {
  assert.deepEqual(validateProfile(null), ['Профиль должен быть объектом']);
});

test('неизвестный уровень отклоняется', () => {
  const errors = validateProfile({ ...valid, teach: [{ subject: 'Python', level: 'guru' }] });
  assert.equal(errors.length, 1);
});

test('неизвестный формат занятий отклоняется', () => {
  assert.equal(validateProfile({ ...valid, formats: ['smoke-signals'] }).length, 1);
});
