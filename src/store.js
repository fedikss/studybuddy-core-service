'use strict';

const { createState, nextId } = require('../shared/store');
const { PROFILES, ADMIN } = require('../shared/seed');

const DAY_MS = 24 * 3600 * 1000;

/** Связи таблиц (FOREIGN KEY ... ON DELETE CASCADE): занятия → пользователи, чат/отзывы → занятия и пользователи, жалобы → пользователи. */
const SCHEMA = {
  meetings: { refs: { teacherId: 'users', learnerId: 'users' } },
  messages: { refs: { meetingId: 'meetings', authorId: 'users' } },
  reviews: { refs: { meetingId: 'meetings', fromId: 'users', toId: 'users' } },
  reports: { refs: { reporterId: 'users', targetId: 'users' } },
};

/**
 * Хранилище core-сервиса: профили, занятия, сообщения чата, отзывы и жалобы.
 * Пароли здесь не хранятся — это зона ответственности auth-service.
 */
function createStore({ profiles = PROFILES, file = null, now = () => new Date() } = {}) {
  const { state, save, close } = createState(file, () => seed(profiles, now()), SCHEMA);
  return {
    get users() {
      return state.users;
    },
    get meetings() {
      return state.meetings;
    },
    set meetings(list) {
      state.meetings = list;
    },
    get messages() {
      return state.messages;
    },
    get reviews() {
      return state.reviews;
    },
    get reports() {
      return state.reports;
    },
    nextId,
    save,
    close,
  };
}

function seed(profiles, now) {
  const users = profiles.map((p, i) => ({
    goal: 'exam',
    about: '',
    status: 'active',
    role: 'user',
    warnings: 0,
    ratingVotes: 5,
    createdAt: new Date(now.getTime() - (20 - i * 3) * DAY_MS).toISOString(),
    ...p,
  }));
  users.push({
    id: ADMIN.id,
    name: ADMIN.name,
    email: ADMIN.email,
    role: 'admin',
    status: 'active',
    teach: [],
    learn: [],
    slots: [],
    formats: [],
    rating: 0,
    ratingVotes: 0,
    warnings: 0,
    createdAt: new Date(now.getTime() - 30 * DAY_MS).toISOString(),
  });

  const has = (id) => users.some((u) => u.id === id);
  const reports = [];
  if (has('u4') && has('u1')) {
    reports.push({
      id: 'r1',
      reporterId: 'u1',
      targetId: 'u4',
      reason: 'Неявка на занятие',
      text: 'Партнёр не пришёл на согласованное занятие и не ответил в чате.',
      status: 'open',
      resolution: null,
      createdAt: new Date(now.getTime() - 2 * DAY_MS).toISOString(),
    });
  }
  if (has('u5') && has('u2')) {
    reports.push({
      id: 'r2',
      reporterId: 'u2',
      targetId: 'u5',
      reason: 'Грубое общение',
      text: 'Во время занятия партнёр позволял себе грубые высказывания.',
      status: 'open',
      resolution: null,
      createdAt: new Date(now.getTime() - 1 * DAY_MS).toISOString(),
    });
  }
  return { users, meetings: [], messages: [], reviews: [], reports };
}

module.exports = { createStore };
