# DayDesk

DayDesk — персональное пространство с профилем, календарём, привычками, русскоязычными новостями, персональными рекомендациями, гороскопом, ежедневной установкой, Таро, кубиком и погодой.

## Технологии

- Frontend: React, TypeScript, Vite, CSS, Lucide React.
- Backend: Node.js, Express, TypeScript.
- Хранение: SQLite (`better-sqlite3`).
- Проверки: Vitest, ESLint.
- Погода и поиск городов: бесплатный Open-Meteo API; ключи не нужны.

## Требования

- Node.js 22.9 или новее.
- npm 10 или новее.

## Установка и настройка

```sh
npm ci
```

Скопируй `.env.example` в `.env`, если нужно изменить порт, адрес привязки или путь к SQLite. В примере нет секретов. Значения по умолчанию:

```dotenv
PORT=3000
HOST=127.0.0.1
DATABASE_PATH=./data/app.sqlite
```

Относительный `DATABASE_PATH` задаётся относительно папки `backend`. Таблицы создаются при запуске, файл базы данных автоматически появляется в `backend/data/` и исключён из Git. Не указывай публичный `HOST` без firewall и защищённого reverse proxy: в приложении нет пользовательской аутентификации.

## Разработка

```sh
npm run dev
```

Запускаются Vite на `http://127.0.0.1:5173` и Express на `http://127.0.0.1:3000`. Vite проксирует `/api` на backend. API работает same-origin в production; отдельный CORS-доступ не включён.

## Проверки

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

ESLint проверяет исходники и тесты frontend/backend. Vitest запускает unit- и интеграционные тесты обоих workspaces.

## Production

```sh
npm ci
npm run build
npm start
```

Production-команда запускает Express, который обслуживает собранный `frontend/dist` и API на `http://127.0.0.1:3000`. Для доступа с других устройств можно задать `HOST` через `.env`; наружу приложение следует публиковать только за защищённым reverse proxy и firewall. `npm start` предполагает, что production-сборка уже создана.

## Структура

```text
frontend/
  src/components/   React-компоненты: каждый в своей папке с TSX и CSS
  src/hooks/        хуки состояния
  src/services/     клиентские API-запросы
  src/styles/       общие стили
  src/types/        типы frontend
  src/utils/        календарные и профильные утилиты
backend/
  src/config/       конфигурации контента и источников
  src/db/           аддитивные схемы SQLite
  src/middleware/   API rate limit
  src/routes/       HTTP API
  src/services/     бизнес-логика и интеграции
  src/types/        типы backend
  src/utils/        валидация и вспомогательные функции
  test/             backend unit- и API-тесты
```
