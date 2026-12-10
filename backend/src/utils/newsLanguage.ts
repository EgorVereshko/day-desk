import { franc } from "franc-min";

const russianWords = new Set([
  "был",
  "была",
  "были",
  "будет",
  "будут",
  "вопрос",
  "заявил",
  "заявила",
  "заявили",
  "который",
  "которая",
  "которые",
  "которых",
  "победу",
  "рассказал",
  "рассказала",
  "сообщил",
  "сообщила",
  "сейчас",
  "что",
  "это",
  "россии",
  "российский",
  "российская",
  "российские",
]);

export function isRussianText(value: string): boolean {
  const text = value.normalize("NFKC");
  const letters = text.match(/\p{L}/gu) ?? [];
  const cyrillicLetters = text.match(/\p{Script=Cyrillic}/gu) ?? [];
  if (
    cyrillicLetters.length < 8 ||
    cyrillicLetters.length / letters.length < 0.6 ||
    /[іїєґў]/iu.test(text)
  ) {
    return false;
  }

  if (franc(text, { minLength: 10 }) === "rus") {
    return true;
  }

  const words = text.toLocaleLowerCase("ru-RU").match(/\p{L}+/gu) ?? [];
  return words.some((word) => russianWords.has(word));
}
