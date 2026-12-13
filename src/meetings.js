'use strict';

const MIN_MINUTES = 30;
const MAX_MINUTES = 180;
const CANCEL_BEFORE_HOURS = 2;

const overlaps = (a, b) => a.start < b.end && b.start < a.end;

/**
 * Создаёт занятие. Бросает ошибку, если интервал некорректен
 * или у одного из участников уже есть занятие в это время.
 */
function createMeeting(existing, request) {
  const start = new Date(request.start);
  const end = new Date(request.end);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) throw new Error('Некорректная дата');
  if (end <= start) throw new Error('Окончание должно быть позже начала');
  const minutes = (end - start) / 60000;
  if (minutes < MIN_MINUTES || minutes > MAX_MINUTES) {
    throw new Error(`Длительность занятия: от ${MIN_MINUTES} до ${MAX_MINUTES} минут`);
  }
  if (request.teacherId === request.learnerId) throw new Error('Нельзя записаться к самому себе');

  const people = [request.teacherId, request.learnerId];
  const busy = existing.some(
    (m) =>
      m.status === 'planned' &&
      people.some((id) => m.teacherId === id || m.learnerId === id) &&
      overlaps({ start: new Date(m.start), end: new Date(m.end) }, { start, end }),
  );
  if (busy) throw new Error('Это время уже занято');

  return {
    id: `m${existing.length + 1}`,
    teacherId: request.teacherId,
    learnerId: request.learnerId,
    topic: request.topic || '',
    start: start.toISOString(),
    end: end.toISOString(),
    status: 'planned',
  };
}

/** Отменяет занятие не позднее чем за 2 часа до начала. Возвращает новый список. */
function cancelMeeting(meetings, id, now = new Date()) {
  const meeting = meetings.find((m) => m.id === id);
  if (!meeting) throw new Error('Занятие не найдено');
  if (meeting.status === 'cancelled') throw new Error('Занятие уже отменено');
  if (new Date(meeting.start) - now < CANCEL_BEFORE_HOURS * 3600 * 1000) {
    throw new Error(`Отмена возможна не позднее чем за ${CANCEL_BEFORE_HOURS} ч до начала`);
  }
  return meetings.map((m) => (m.id === id ? { ...m, status: 'cancelled' } : m));
}

module.exports = { createMeeting, cancelMeeting };
