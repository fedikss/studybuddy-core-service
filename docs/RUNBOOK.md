# Запуск и эксплуатация: core-service

## Локально
```bash
npm start            # порт 4002
curl http://localhost:4002/health
```

## Настройки (переменные окружения)
AUTH_URL — адрес auth-service; INTERNAL_KEY — ключ для служебных вызовов; DATA_FILE — файл с данными; PORT — порт (4002).

## Проверка перед PR
```bash
npm run lint && npm test
```

## Docker
```bash
docker build -t studybuddy-core-service .
docker run --rm -p 4002:4002 studybuddy-core-service
```
Контейнер сам проверяет `/health` (healthcheck в Dockerfile).
