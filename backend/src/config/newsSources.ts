import type { NewsSourceConfig } from "../types/news.js";

export const NEWS_SOURCES: NewsSourceConfig[] = [
  {
    id: "ria-general",
    name: "РИА Новости",
    url: "https://ria.ru/export/rss2/archive/index.xml",
    category: "general",
  },
  {
    id: "interfax-general",
    name: "Интерфакс",
    url: "https://www.interfax.ru/rss",
    category: "general",
  },
  {
    id: "lenta-general",
    name: "Lenta.ru",
    url: "https://lenta.ru/rss/news",
    category: "general",
  },
  {
    id: "habr-technology",
    name: "Хабр",
    url: "https://habr.com/ru/rss/articles/?fl=ru",
    category: "technology",
  },
  {
    id: "ixbt-technology",
    name: "iXBT.com",
    url: "https://www.ixbt.com/export/news/rss.xml",
    category: "technology",
  },
  {
    id: "nplus1-science",
    name: "N + 1",
    url: "https://nplus1.ru/rss",
    category: "science",
  },
  {
    id: "gazeta-science",
    name: "Газета.Ru",
    url: "https://www.gazeta.ru/export/rss/science.xml",
    category: "science",
  },
  {
    id: "vedomosti-economics",
    name: "Ведомости",
    url: "https://www.vedomosti.ru/rss/rubric/economics",
    category: "business",
  },
  {
    id: "gazeta-business",
    name: "Газета.Ru",
    url: "https://www.gazeta.ru/export/rss/business.xml",
    category: "business",
  },
  {
    id: "gazeta-politics",
    name: "Газета.Ru",
    url: "https://www.gazeta.ru/export/rss/politics.xml",
    category: "world",
  },
  {
    id: "sport-express",
    name: "Спорт-Экспресс",
    url: "https://www.sport-express.ru/services/materials/news/se/",
    category: "sports",
  },
  {
    id: "gazeta-sports",
    name: "Газета.Ru",
    url: "https://www.gazeta.ru/export/rss/sport.xml",
    category: "sports",
  },
  {
    id: "gazeta-culture",
    name: "Газета.Ru",
    url: "https://www.gazeta.ru/export/rss/culture.xml",
    category: "culture",
  },
  {
    id: "stopgame-games",
    name: "StopGame",
    url: "https://rss.stopgame.ru/rss_all.xml",
    category: "games",
  },
  {
    id: "vademec-health",
    name: "Vademecum",
    url: "https://vademec.ru/news/rss/",
    category: "health",
  },
  {
    id: "garant-education",
    name: "Гарант — Образование",
    url: "https://edu.garant.ru/rss/",
    category: "education",
  },
  {
    id: "kinopoisk-cinema",
    name: "КиноПоиск",
    url: "https://www.kinopoisk.ru/news.rss",
    category: "cinema",
  },
  {
    id: "darkside-music",
    name: "DARKSIDE.ru",
    url: "http://www.darkside.ru/news/rss/",
    category: "music",
  },
  {
    id: "votpusk-travel",
    name: "В ОТПУСК.РУ",
    url: "https://www.votpusk.ru/news.xml",
    category: "travel",
  },
];
