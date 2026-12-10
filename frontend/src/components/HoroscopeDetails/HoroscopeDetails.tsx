import type { Horoscope } from "../../types/dailyContent";
import "./HoroscopeDetails.css";

type HoroscopeDetailsProps = {
  horoscope: Horoscope;
};

const details = [
  { key: "mood", label: "Общее настроение" },
  { key: "workAndStudy", label: "Работа и учёба" },
  { key: "relationships", label: "Отношения" },
  { key: "wellbeing", label: "Самочувствие" },
] as const;

export function HoroscopeDetails({ horoscope }: HoroscopeDetailsProps) {
  return (
    <>
      <div className="horoscope-details">
        {details.map(({ key, label }) => (
          <section className="horoscope-detail" key={key}>
            <h3>{label}</h3>
            <p>{horoscope[key]}</p>
          </section>
        ))}
      </div>
      <div className="horoscope-advice">
        <span>Совет дня</span>
        <p>{horoscope.advice}</p>
      </div>
      <p className="horoscope-disclaimer">{horoscope.disclaimer}</p>
    </>
  );
}
