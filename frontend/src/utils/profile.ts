type DateParts = {
  year: number;
  month: number;
  day: number;
};

export type ZodiacSign = {
  name: string;
  symbol: string;
};

const zodiacSigns: Array<{
  name: string;
  symbol: string;
  starts: number;
  ends: number;
}> = [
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

function parseDateParts(value: string): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function getTodayDateString(today = new Date()): string {
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function isValidBirthDate(
  birthDate: string,
  today = new Date(),
): boolean {
  const parts = parseDateParts(birthDate);
  if (!parts || Number.isNaN(today.getTime())) {
    return false;
  }

  const currentDate = {
    year: today.getFullYear(),
    month: today.getMonth() + 1,
    day: today.getDate(),
  };

  return (
    parts.year < currentDate.year ||
    (parts.year === currentDate.year && parts.month < currentDate.month) ||
    (parts.year === currentDate.year &&
      parts.month === currentDate.month &&
      parts.day <= currentDate.day)
  );
}

export function calculateAge(
  birthDate: string,
  today = new Date(),
): number | null {
  const parts = parseDateParts(birthDate);
  if (!parts || !isValidBirthDate(birthDate, today)) {
    return null;
  }

  const birthdayHasPassed =
    today.getMonth() + 1 > parts.month ||
    (today.getMonth() + 1 === parts.month && today.getDate() >= parts.day);

  return today.getFullYear() - parts.year - (birthdayHasPassed ? 0 : 1);
}

export function getZodiacSign(birthDate: string): ZodiacSign | null {
  const parts = parseDateParts(birthDate);
  if (!parts) {
    return null;
  }

  const monthDay = parts.month * 100 + parts.day;
  const sign = zodiacSigns.find(({ starts, ends }) =>
    starts > ends ? monthDay >= starts || monthDay <= ends : monthDay >= starts && monthDay <= ends,
  );

  return sign ? { name: sign.name, symbol: sign.symbol } : null;
}

export function formatBirthDate(birthDate: string): string {
  const parts = parseDateParts(birthDate);
  if (!parts) {
    return birthDate;
  }

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(parts.year, parts.month - 1, parts.day);

  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "";
  }

  const initials = parts.length > 1
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`
    : parts[0].slice(0, 2);

  return initials.toLocaleUpperCase("ru-RU");
}

export function formatAge(age: number): string {
  const lastTwoDigits = age % 100;
  const lastDigit = age % 10;

  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
    return `${age} лет`;
  }
  if (lastDigit === 1) {
    return `${age} год`;
  }
  if (lastDigit >= 2 && lastDigit <= 4) {
    return `${age} года`;
  }

  return `${age} лет`;
}
