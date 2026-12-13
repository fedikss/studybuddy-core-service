'use strict';

const LEVELS = ['beginner', 'intermediate', 'advanced'];
const FORMATS = ['video', 'chat'];
const SLOT_RE = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)-([01]\d|2[0-3])$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkSkills(list, field, errors) {
  if (!Array.isArray(list) || list.length === 0) {
    errors.push(`Поле ${field} должно содержать хотя бы один предмет`);
    return;
  }
  list.forEach((item, i) => {
    if (!item || typeof item.subject !== 'string' || !item.subject.trim()) {
      errors.push(`${field}[${i}]: не указан предмет`);
    }
    if (!LEVELS.includes(item && item.level)) {
      errors.push(`${field}[${i}]: уровень должен быть одним из ${LEVELS.join(', ')}`);
    }
  });
}

/**
 * Проверяет профиль пользователя.
 * @returns {string[]} список ошибок (пустой, если профиль корректен)
 */
function validateProfile(profile) {
  if (!profile || typeof profile !== 'object') return ['Профиль должен быть объектом'];
  const errors = [];
  if (typeof profile.name !== 'string' || !profile.name.trim()) errors.push('Не указано имя');
  if (typeof profile.email !== 'string' || !EMAIL_RE.test(profile.email)) errors.push('Некорректный e-mail');
  checkSkills(profile.teach, 'teach', errors);
  checkSkills(profile.learn, 'learn', errors);
  if (!Array.isArray(profile.slots) || profile.slots.length === 0) {
    errors.push('Укажите хотя бы один свободный слот');
  } else {
    profile.slots.forEach((slot) => {
      if (!SLOT_RE.test(slot)) errors.push(`Некорректный слот "${slot}" (формат Mon-18)`);
    });
  }
  if (profile.formats !== undefined) {
    if (!Array.isArray(profile.formats) || profile.formats.some((f) => !FORMATS.includes(f))) {
      errors.push(`Формат занятий: допустимо ${FORMATS.join(', ')}`);
    }
  }
  return errors;
}

module.exports = { validateProfile, LEVELS, FORMATS };
