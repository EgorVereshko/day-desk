import { CalendarDays, MoonStar, RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import type { Profile } from "../../types/profile";
import type { Horoscope } from "../../types/dailyContent";
import { getHoroscope } from "../../services/dailyContentApi";
import { formatDateLabel, getDateKey } from "../../utils/calendar";
import { Card } from "../Card/Card";
import { HoroscopeDetails } from "../HoroscopeDetails/HoroscopeDetails";
import "./HoroscopeCard.css";

type HoroscopeCardProps = {
  profile: Profile | null;
  selectedDate: string;
  onEditProfile: () => void;
};

export function HoroscopeCard({
  profile,
  selectedDate,
  onEditProfile,
}: HoroscopeCardProps) {
  const [horoscope, setHoroscope] = useState<Horoscope | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const birthDate = profile?.birthDate ?? null;

  useEffect(() => {
    if (!birthDate) {
      setHoroscope(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setIsLoading(true);
    setError(null);

    void getHoroscope(selectedDate, controller.signal)
      .then((result) => {
        if (active) {
          setHoroscope(result);
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setHoroscope(null);
          setError(
            reason instanceof Error
              ? reason.message
              : "Не удалось получить гороскоп. Попробуй ещё раз.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [birthDate, retry, selectedDate]);

  const isToday = selectedDate === getDateKey(new Date());

  return (
    <Card className="horoscope-card" aria-labelledby="horoscope-title">
      <div className="horoscope-card-heading">
        <div className="horoscope-card-label">
          <span className="horoscope-card-icon" aria-hidden="true">
            <MoonStar size={16} strokeWidth={1.7} />
          </span>
          <p className="section-kicker">РАЗВЛЕКАТЕЛЬНЫЙ ГОРОСКОП</p>
          <Sparkles size={14} className="horoscope-card-sparkle" aria-hidden="true" />
        </div>
        <span className="horoscope-date">
          <CalendarDays size={12} aria-hidden="true" />
          {isToday ? "Сегодня" : formatDateLabel(selectedDate)}
        </span>
      </div>

      <h2 id="horoscope-title">Твой день под знаком звёзд</h2>

      {!birthDate ? (
        <div className="horoscope-empty">
          <p>Укажи дату рождения в профиле — знак определится автоматически.</p>
          <button type="button" onClick={onEditProfile}>Заполнить профиль</button>
        </div>
      ) : isLoading ? (
        <p className="horoscope-state" role="status">Подбираем гороскоп на выбранную дату…</p>
      ) : error ? (
        <div className="horoscope-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setRetry((current) => current + 1)}>
            <RefreshCw size={13} aria-hidden="true" />
            Попробовать снова
          </button>
          <button className="horoscope-edit-link" type="button" onClick={onEditProfile}>
            Проверить дату рождения в профиле
          </button>
        </div>
      ) : horoscope ? (
        <>
          <p className="horoscope-sign">
            <span aria-hidden="true">{horoscope.sign.symbol}</span>
            {horoscope.sign.name}
            <span className="horoscope-sign-separator">·</span>
            {formatDateLabel(horoscope.date)}
          </p>
          <HoroscopeDetails horoscope={horoscope} />
        </>
      ) : null}
    </Card>
  );
}
