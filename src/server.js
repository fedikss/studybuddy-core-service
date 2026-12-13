'use strict';

const { createService, HttpError } = require('../shared/http');
const { createClient } = require('../shared/client');
const { internalKey } = require('../shared/internal');
const { createStore } = require('./store');
const { registerRoutes } = require('./api');
const { validateProfile } = require('./profile');
const pkg = require('../package.json');

/**
 * Core-сервис: профили, поиск партнёров, календарь, занятия, чат, отзывы, жалобы, админка.
 * Доступен только шлюзу (проверка x-internal-key) — пользователь сюда напрямую не ходит.
 *
 * @param {{ store?: object, accounts?: object, authUrl?: string, now?: () => Date }} options
 *   accounts — клиент auth-сервиса ({ setStatus }); в тестах подменяется заглушкой.
 */
function createServer(options = {}) {
  const store = options.store || createStore({ now: options.now });
  const accounts =
    options.accounts ||
    (() => {
      const client = createClient(options.authUrl || process.env.AUTH_URL || 'http://localhost:4001', { internalKey: internalKey() });
      return {
        async setStatus(id, status) {
          const { status: code, data } = await client.patch(`/internal/accounts/${id}`, { status });
          if (code >= 400) {
            throw new HttpError(code === 404 ? 502 : code, data.error || 'Ошибка auth-сервиса');
          }
        },
      };
    })();
  const svc = createService({ name: 'core-service', version: pkg.version });

  // Публичная проверка формата профиля (используется формой регистрации через шлюз)
  svc.route('POST', '/api/profiles/validate', ({ body }) => {
    const errors = validateProfile(body);
    return { payload: { valid: errors.length === 0, errors } };
  });

  registerRoutes(store, { route: svc.route, now: options.now, accounts });
  return svc.server;
}

module.exports = { createServer };
