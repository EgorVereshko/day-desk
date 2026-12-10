import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Plus } from "lucide-react";
import { calendarDays } from "../../data/dashboard";
import { Card } from "../Card/Card";
import "./CalendarCard.css";

const weekdays = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];

export function CalendarCard() {
  return (
    <Card className="calendar-card" id="calendar" aria-label="Календарь">
      <div className="section-heading calendar-heading">
        <div>
          <p className="section-kicker">ТВОЁ ВРЕМЯ</p>
          <h2><CalendarDays size={19} strokeWidth={1.7} /> Декабрь <span>2026</span></h2>
        </div>
        <div className="month-arrows" aria-hidden="true">
          <ChevronLeft size={17} />
          <ChevronRight size={17} />
        </div>
      </div>

      <div className="calendar-grid" aria-label="Декабрь 2026">
        {weekdays.map((day) => <span className="weekday" key={day}>{day}</span>)}
        {calendarDays.map((date, index) => (
          <span
            className={[
              "calendar-day",
              date.muted ? "is-muted" : "",
              date.selected ? "is-selected" : "",
              date.marked ? "has-event" : "",
            ].filter(Boolean).join(" ")}
            key={`${date.day}-${index}`}
            aria-current={date.selected ? "date" : undefined}
          >
            {date.day}
          </span>
        ))}
      </div>

      <div className="calendar-agenda">
        <div className="agenda-title">
          <div><span className="agenda-indicator" /> <strong>Сегодня</strong> <span>· 2 события</span></div>
          <Plus size={16} aria-hidden="true" />
        </div>
        <div className="agenda-event">
          <time>09:30</time>
          <span className="event-line event-lilac" />
          <span>Планирование недели</span>
        </div>
        <div className="agenda-event">
          <time>18:00</time>
          <span className="event-line event-peach" />
          <span>Йога для себя</span>
          <Clock3 size={13} className="event-clock" aria-hidden="true" />
        </div>
      </div>
    </Card>
  );
}
