# DayDesk

DayDesk — персональный портал с календарём, привычками и новостями. Данные профиля,
привычек, оценок публикаций, истории развлечений и выбранного города хранятся в SQLite.

## Возможности

- Профиль с датой рождения, возрастом, знаком зодиака и интересами.
- Календарь с общей выбранной датой и список привычек с выполнением и историей.
- Русскоязычные новости из RSS, обновление ленты и рекомендации по интересам и оценкам.
- Гороскоп для знака профиля и ежедневная установка для выбранной даты. Гороскоп —
  развлекательный контент, а не достоверный прогноз.
- Виртуальная колода Таро из 78 карт и шестигранный кубик: результаты и история
  сохраняются в SQLite, историю каждого инструмента можно очистить отдельно.
- Поиск города и текущая погода Open-Meteo. Город сохраняется, прогноз обновляется
  автоматически каждые 15 минут; ключ API не нужен.

## Технологии

- Frontend: React, TypeScript, Vite, CSS, Lucide React.
- Backend: Node.js, Express, TypeScript, Zod.
- Хранение: SQLite через `better-sqlite3`.
- Проверки: Vitest и ESLint.
- Новости: RSS-источники; состояние доступности источников и кэширование обрабатываются
  backend.

## Требования

- Node.js 22.9 или новее.
- npm 10 или новее.

## Установка и окружение

В корне проекта выполните:

```sh
npm ci
```

Файл `.env` необязателен. Чтобы изменить настройки, скопируйте `.env.example` в `.env`
(в PowerShell: `Copy-Item .env.example .env`) и задайте нужные значения:

```dotenv
PORT=3000
HOST=127.0.0.1
DATABASE_PATH=./data/app.sqlite
```

Относительный `DATABASE_PATH` разрешается относительно папки `backend`. При первом
запуске backend создаёт каталог, SQLite-файл и необходимые таблицы. Файлы базы данных
исключены из Git.

Приложение рассчитано на одного локального пользователя и не содержит аутентификации.
По умолчанию backend доступен только на `127.0.0.1`. Не публикуйте его напрямую в
интернет; для доступа извне потребуются firewall и защищённый reverse proxy.

## Разработка

```sh
npm run dev
```

Команда запускает Express на `http://127.0.0.1:3000` и Vite на
`http://127.0.0.1:5173`. Vite проксирует запросы `/api` на backend. Если порт Vite
занят, он выберет следующий свободный порт.

## API

Все API-маршруты используют префикс `/api`; в production frontend и API работают
с одного origin.

| API | Назначение |
|---|---|
| `GET /api/health`, `GET/PUT /api/profile` | Проверка backend и профиль |
| `GET/POST /api/habits`, `PUT/DELETE /api/habits/:id` | Список и CRUD привычек |
| `GET /api/habits/completions`, `POST /api/habits/:id/completions`, `DELETE /api/habits/:id/completions/:date`, `GET /api/habits/:id/history` | Выполнение привычек и история |
| `GET /api/horoscope?date=YYYY-MM-DD`, `GET /api/daily-affirmation?date=YYYY-MM-DD` | Контент для выбранной даты |
| `GET /api/news`, `GET /api/news/sources`, `POST /api/news/refresh` | Лента и RSS-источники |
| `GET /api/news/feedback`, `GET /api/news/preferences`, `POST /api/news/:id/feedback`, `POST /api/news/reset-personalization` | Оценки и персонализация новостей |
| `POST /api/tarot/draw`, `GET/DELETE /api/tarot/history` | Вытягивание карты и история |
| `POST /api/dice/roll`, `GET/DELETE /api/dice/history` | Бросок кубика и история |
| `GET /api/weather/cities`, `GET/PUT /api/weather/settings`, `GET /api/weather`, `POST /api/weather/refresh` | Поиск города, настройки и прогноз |

Формы и API проверяют входные данные; API также ограничивает частоту запросов.

## Проверки и сборка

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

`npm run typecheck` проверяет типы обоих workspaces. `npm run lint` проверяет frontend,
backend и backend-тесты. `npm test` запускает Vitest для frontend и backend.
`npm run build` собирает frontend и компилирует backend.

## Production

После установки зависимостей выполните:

```sh
npm run build
npm start
```

Express обслуживает API и собранный `frontend/dist` на
`http://127.0.0.1:3000`. Production-запуск предполагает предварительно созданную
сборку. Порт, адрес привязки и путь к SQLite можно настроить через `.env`.

## Структура проекта

```text
frontend/
  src/components/   React-компоненты; каждый в своей папке с TSX и CSS
  src/hooks/        хуки состояния
  src/services/     клиентские API-запросы
  src/styles/       общие стили
  src/types/        типы frontend
  src/utils/        вспомогательные функции
backend/
  src/config/       конфигурации источников и контента
  src/db/           создание и обновление схем SQLite
  src/middleware/   middleware, включая ограничение частоты API
  src/routes/       HTTP API
  src/services/     бизнес-логика и интеграции
  src/types/        типы backend
  src/utils/        валидация и вспомогательные функции
  test/             unit- и интеграционные тесты
```
