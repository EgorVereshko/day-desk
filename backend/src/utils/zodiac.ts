import { isValidDateKey } from "./habitValidation.js";

export type ZodiacSign = {
  name: string;
  symbol: string;
};

const zodiacSigns: Array<ZodiacSign & { starts: number; ends: number }> = [
  { name: "Овен", symbol: "♈", starts: 321, ends: 419 },
  { name: "Телец", symbol: "♉", starts: 420, ends: 520 },
  { name: "Близнецы", symbol: "♊", starts: 521, ends: 620 },
  { name: "Рак", symbol: "♋", starts: 621, ends: 722 },
  { name: "Лев", symbol: "♌", starts: 723, ends: 822 },
  { name: "Дева", symbol: "♍", starts: 823, ends: 922 },
  { name: "Весы", symbol: "♎", starts: 923, ends: 1022 },
  { name: "Скорпион", symbol: "♏", starts: 1023, ends: 1121 },
  { name: "Стрелец", symbol: "♐", starts: 1122, ends: 1221 },
  { name: "Козерог", symbol: "♑", starts: 1222, ends: 119 },
  { name: "Водолей", symbol: "♒", starts: 120, ends: 218 },
  { name: "Рыбы", symbol: "♓", starts: 219, ends: 320 },
];

export function getZodiacSign(birthDate: string): ZodiacSign | null {
  if (!isValidDateKey(birthDate)) {
    return null;
  }

  const [, monthText, dayText] = birthDate.split("-");
  const monthDay = Number(monthText) * 100 + Number(dayText);
  const sign = zodiacSigns.find(({ starts, ends }) =>
    starts > ends
      ? monthDay >= starts || monthDay <= ends
      : monthDay >= starts && monthDay <= ends,
  );

  return sign ? { name: sign.name, symbol: sign.symbol } : null;
}
