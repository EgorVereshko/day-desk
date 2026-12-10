import { ArrowUpRight, Check, Leaf } from "lucide-react";
import { habits } from "../../data/dashboard";
import { Card } from "../Card/Card";
import "./HabitsCard.css";

export function HabitsCard() {
  const completed = habits.filter((habit) => habit.done).length;

  return (
    <Card className="habits-card" id="habits" aria-label="Привычки на сегодня">
      <div className="section-heading">
        <div>
          <p className="section-kicker">МАЛЕНЬКИЕ ШАГИ</p>
          <h2><Leaf size={19} strokeWidth={1.7} /> Привычки</h2>
        </div>
        <ArrowUpRight size={17} className="subtle-arrow" aria-hidden="true" />
      </div>

      <div className="habit-summary">
        <div className="habit-progress"><span style={{ width: `${(completed / habits.length) * 100}%` }} /></div>
        <span>{completed} из {habits.length} сегодня</span>
      </div>

      <ul className="habit-list">
        {habits.map((habit) => (
          <li className="habit-item" key={habit.title}>
            <span className={`habit-check ${habit.done ? "is-done" : ""}`}>
              {habit.done && <Check size={13} strokeWidth={2.2} />}
            </span>
            <span className="habit-copy">
              <strong>{habit.title}</strong>
              <small>{habit.detail}</small>
            </span>
            <span className={`habit-state ${habit.done ? "is-done" : ""}`}>
              {habit.done ? "готово" : "план"}
            </span>
          </li>
        ))}
      </ul>

      <div className="habit-footer">
        <span>Тихо и последовательно — тоже прогресс.</span>
        <span className="habit-sparkle" aria-hidden="true">✳</span>
      </div>
    </Card>
  );
}
