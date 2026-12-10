export type Horoscope = {
  date: string;
  sign: {
    name: string;
    symbol: string;
  };
  mood: string;
  workAndStudy: string;
  relationships: string;
  wellbeing: string;
  advice: string;
  disclaimer: string;
};

export type DailyAffirmation = {
  date: string;
  text: string;
};
