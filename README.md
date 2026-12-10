# DayDesk

DayDesk — персональное пространство с календарём, привычками, русскоязычными новостями и погодой.

## Запуск

Требуется Node.js и npm.

```sh
npm install
npm run dev
```

В режиме разработки frontend и backend запускаются одной командой. Vite перенаправляет `/api` запросы на Express. Данные профиля, календаря, привычек и выбранного города хранятся в SQLite-файле `backend/data/app.sqlite` (или в пути из `DATABASE_PATH`).

Для production-сборки и проверок:

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

Прогноз погоды и поиск городов используют бесплатный Open-Meteo API.
