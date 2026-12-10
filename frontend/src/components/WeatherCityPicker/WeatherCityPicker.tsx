import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { WeatherCity } from "../../types/weather";
import { searchWeatherCities } from "../../services/weatherApi";
import "./WeatherCityPicker.css";

type WeatherCityPickerProps = {
  onClose: () => void;
  onSelect: (city: WeatherCity) => Promise<void>;
};

function formatCity(city: WeatherCity): string {
  return [city.name, city.admin1, city.country].filter(Boolean).join(", ");
}

export function WeatherCityPicker({ onClose, onSelect }: WeatherCityPickerProps) {
  const [query, setQuery] = useState("");
  const [cities, setCities] = useState<WeatherCity[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectError, setSelectError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const normalizedQuery = query.trim();
    if (normalizedQuery.length < 2) {
      setCities([]);
      setIsSearching(false);
      setSearchError(null);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      setIsSearching(true);
      setSearchError(null);
      void searchWeatherCities(normalizedQuery, controller.signal)
        .then(setCities)
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            setSearchError(error instanceof Error ? error.message : "Не удалось найти город.");
            setCities([]);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsSearching(false);
          }
        });
    }, 300);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSaving) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  const handleSelect = async (city: WeatherCity) => {
    setIsSaving(true);
    setSelectError(null);
    try {
      await onSelect(city);
    } catch (error: unknown) {
      setSelectError(error instanceof Error ? error.message : "Не удалось сохранить город.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="weather-picker-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        className="weather-picker-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="weather-picker-title"
      >
        <div className="weather-picker-heading">
          <div>
            <p className="section-kicker">ПОГОДА ДЛЯ ТВОЕГО ГОРОДА</p>
            <h2 id="weather-picker-title">Выбери город</h2>
          </div>
          <button
            className="weather-picker-close"
            type="button"
            aria-label="Закрыть поиск города"
            onClick={onClose}
            disabled={isSaving}
          >
            <X size={18} />
          </button>
        </div>
        <label className="weather-city-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Например, Казань"
            autoFocus
            aria-label="Название города"
            disabled={isSaving}
          />
        </label>
        <div className="weather-city-results" aria-live="polite">
          {query.trim().length < 2 ? (
            <p className="weather-picker-hint">Введи не менее двух букв для поиска.</p>
          ) : isSearching ? (
            <p className="weather-picker-hint" role="status">Ищем города…</p>
          ) : searchError ? (
            <p className="weather-picker-error" role="alert">{searchError}</p>
          ) : cities.length === 0 ? (
            <p className="weather-picker-hint">Города не найдены. Проверь написание.</p>
          ) : (
            <ul>
              {cities.map((city) => (
                <li key={`${city.id}-${city.latitude}-${city.longitude}`}>
                  <button
                    type="button"
                    className="weather-city-option"
                    onClick={() => void handleSelect(city)}
                    disabled={isSaving}
                  >
                    <span className="weather-city-name">{city.name}</span>
                    <span className="weather-city-location">
                      {[city.admin1, city.country].filter(Boolean).join(", ")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {selectError && <p className="weather-picker-error" role="alert">{selectError}</p>}
        {isSaving && <p className="weather-picker-hint" role="status">Сохраняем город…</p>}
      </section>
    </div>
  );
}

export { formatCity };
