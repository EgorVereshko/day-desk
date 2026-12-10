import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { getCalendarDays, getDateKey, formatDateLabel, formatMonth } from "../../utils/calendar";
import { Card } from "../Card/Card";
import "./CalendarCard.css";

const weekdays = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];

type CalendarCardProps = {
  selectedDate: string;
  onSelectedDateChange: (date: string) => void;
};

export function CalendarCard({ selectedDate, onSelectedDateChange }: CalendarCardProps) {
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const todayKey = getDateKey(new Date());
  const days = getCalendarDays(visibleMonth);

  const shiftMonth = (amount: number) => {
    setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + amount, 1));
  };

  const selectDate = (date: Date, dateKey: string) => {
    onSelectedDateChange(dateKey);
    if (date.getMonth() !== visibleMonth.getMonth() || date.getFullYear() !== visibleMonth.getFullYear()) {
      setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    }
  };

  return (
    <Card className="calendar-card" id="calendar" aria-label="Календарь">
      <div className="section-heading calendar-heading">
        <div>
          <p className="section-kicker">ТВОЁ ВРЕМЯ</p>
          <h2><CalendarDays size={19} strokeWidth={1.7} /> {formatMonth(visibleMonth)}</h2>
        </div>
        <div className="calendar-controls">
          <button type="button" className="today-button" onClick={() => {
            const today = new Date();
            setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
            onSelectedDateChange(todayKey);
          }}>
            Сегодня
          </button>
          <div className="month-arrows">
            <button type="button" onClick={() => shiftMonth(-1)} aria-label="Предыдущий месяц">
              <ChevronLeft size={16} />
            </button>
            <button type="button" onClick={() => shiftMonth(1)} aria-label="Следующий месяц">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="calendar-grid" aria-label={formatMonth(visibleMonth)}>
        {weekdays.map((day) => <span className="weekday" key={day}>{day}</span>)}
        {days.map(({ date, dateKey, isCurrentMonth }) => (
          <button
            type="button"
            className={[
              "calendar-day",
              isCurrentMonth ? "" : "is-muted",
              dateKey === selectedDate ? "is-selected" : "",
              dateKey === todayKey ? "is-today" : "",
            ].filter(Boolean).join(" ")}
            key={dateKey}
            aria-current={dateKey === todayKey ? "date" : undefined}
            aria-pressed={dateKey === selectedDate}
            aria-label={formatDateLabel(dateKey)}
            onClick={() => selectDate(date, dateKey)}
          >
            {date.getDate()}
          </button>
        ))}
      </div>

      <div className="calendar-agenda">
        <div className="agenda-title">
          <div>
            <span className={`agenda-indicator${selectedDate === todayKey ? " is-today" : ""}`} />
            <strong>{selectedDate === todayKey ? "Сегодня" : "Выбрано"}</strong>
            <span>· {formatDateLabel(selectedDate)}</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
