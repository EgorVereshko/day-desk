const actionDateTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatActionDateTime(value: string): string {
  return actionDateTimeFormatter.format(new Date(value));
}
