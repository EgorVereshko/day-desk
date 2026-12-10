import type { InterestCategory } from "../types/profile.js";
import type { NewsCategory } from "../types/news.js";

export type NewsInterestRule = {
  categories: readonly NewsCategory[];
  keywords: readonly string[];
};

export const NEWS_INTEREST_RULES: Record<InterestCategory, NewsInterestRule> = {
  "Технологии": {
    categories: ["technology"],
    keywords: [
      "технолог",
      "it",
      "гаджет",
      "искусственн интеллект",
      "нейросет",
      "смартфон",
      "программирован",
      "программное обеспеч",
    ],
  },
  "Наука": {
    categories: ["science"],
    keywords: ["наук", "исследован", "космос", "учен", "открыти", "эксперимент", "космическ"],
  },
  "Спорт": {
    categories: ["sports"],
    keywords: ["футбол", "хоккей", "теннис", "матч", "турнир", "спортсмен", "чемпионат"],
  },
  "Бизнес": {
    categories: ["business"],
    keywords: ["экономик", "финанс", "компан", "рынок", "инвестиц", "бизнес", "выручк"],
  },
  "Культура": {
    categories: ["culture"],
    keywords: ["искусств", "литератур", "театр", "выставк", "культур", "музе"],
  },
  "Игры": {
    categories: [],
    keywords: ["видеоигр", "киберспорт", "гейм", "playstation", "xbox", "steam", "игров"],
  },
  "Здоровье": {
    categories: [],
    keywords: ["здоров", "медицин", "врач", "болезн", "лечение", "пациент", "клиник"],
  },
  "Образование": {
    categories: [],
    keywords: ["образован", "обучен", "университет", "школ", "курс", "студент", "учеб"],
  },
  "Политика": {
    categories: ["world"],
    keywords: ["политик", "выбор", "правительств", "парламент", "президент", "санкц"],
  },
  "Кино": {
    categories: [],
    keywords: ["фильм", "кино", "сериал", "режиссер", "премьера", "кинематограф"],
  },
  "Музыка": {
    categories: [],
    keywords: ["музык", "пев", "певиц", "концерт", "альбом", "исполнител", "групп"],
  },
  "Путешествия": {
    categories: [],
    keywords: ["путешеств", "туризм", "турист", "отдых", "курорт", "направлен", "рейс"],
  },
};
