import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  RefreshCw,
  Settings2,
  Sun,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  getCurrentWeather,
  getWeatherSettings,
  refreshCurrentWeather,
  saveWeatherCity,
} from "../../services/weatherApi";
import type { WeatherCity, WeatherSnapshot } from "../../types/weather";
import { formatCity, WeatherCityPicker } from "../WeatherCityPicker/WeatherCityPicker";
import "./WeatherCard.css";

function describeWeather(code: number): string {
  if (code === 0) return "Ясно";
  if (code === 1) return "Преимущественно ясно";
  if (code === 2) return "Переменная облачность";
  if (code === 3) return "Облачно";
  if (code === 45 || code === 48) return "Туман";
  if (code >= 51 && code <= 57) return "Морось";
  if (code >= 61 && code <= 67) return "Дождь";
  if (code >= 71 && code <= 77) return "Снег";
  if (code >= 80 && code <= 82) return "Ливень";
  if (code === 85 || code === 86) return "Снегопад";
  if (code >= 95) return "Гроза";
  return "Погодные условия";
}

function WeatherIcon({ code, isDay }: { code: number; isDay: boolean }) {
  if (code === 0) return isDay ? <Sun /> : <Cloud />;
  if (code <= 2) return <CloudSun />;
  if (code === 45 || code === 48) return <CloudFog />;
  if (code >= 71 && code <= 86) return <CloudSnow />;
  if (code >= 95) return <CloudLightning />;
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return <CloudRain />;
  return <Cloud />;
}

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `Обновлено в ${new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)}`;
}

export function WeatherCard() {
  const [city, setCity] = useState<WeatherCity | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const hasWeatherRef = useRef(false);

  const loadSettings = useCallback(async () => {
    setSettingsLoading(true);
    setSettingsError(null);
    try {
      const savedCity = await getWeatherSettings();
      setCity(savedCity);
      setWeather(null);
      hasWeatherRef.current = false;
    } catch (error: unknown) {
      setSettingsError(error instanceof Error ? error.message : "Не удалось загрузить город.");
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const updateWeather = useCallback(async (force = false) => {
    if (!city || requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    setWeatherError(null);
    setIsLoading(!hasWeatherRef.current);
    setIsRefreshing(hasWeatherRef.current);
    try {
      const nextWeather = force
        ? await refreshCurrentWeather(controller.signal)
        : await getCurrentWeather(controller.signal);
      if (!controller.signal.aborted) {
        setWeather(nextWeather);
        hasWeatherRef.current = true;
      }
    } catch (error: unknown) {
      if (!controller.signal.aborted) {
        setWeatherError(error instanceof Error ? error.message : "Не удалось загрузить погоду.");
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }
  }, [city]);

  useEffect(() => {
    if (settingsLoading || !city) return;
    void updateWeather();
    const interval = window.setInterval(() => void updateWeather(), 15 * 60 * 1000);
    return () => {
      window.clearInterval(interval);
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [city, settingsLoading, updateWeather]);

  const handleSelectCity = async (selectedCity: WeatherCity) => {
    const savedCity = await saveWeatherCity(selectedCity);
    requestRef.current?.abort();
    requestRef.current = null;
    setCity(savedCity);
    setWeather(null);
    hasWeatherRef.current = false;
    setWeatherError(null);
    setSettingsError(null);
    setIsPickerOpen(false);
  };

  const content = settingsLoading || isLoading ? (
    <p className="weather-card-status" role="status">
      {settingsLoading ? "Загружаем настройки…" : "Загружаем погоду…"}
    </p>
  ) : weather ? (
    <div className="weather-card-data">
      <WeatherIcon code={weather.current.weatherCode} isDay={weather.current.isDay} />
      <div className="weather-card-main">
        <strong className="weather-card-temperature">
          {Math.round(weather.current.temperature)}°
        </strong>
        <span className="weather-card-condition">
          {describeWeather(weather.current.weatherCode)}
        </span>
        <span className="weather-card-city">{city ? formatCity(city) : ""}</span>
      </div>
      <div className="weather-card-details">
        <span>Ощущается как {Math.round(weather.current.apparentTemperature)}°</span>
        <span>Ветер {Math.round(weather.current.windSpeed)} км/ч</span>
      </div>
      {weather.stale && (
        <span className="weather-card-stale" role="status">
          Показан последний сохранённый прогноз
        </span>
      )}
      {weather.updatedAt && (
        <span className="weather-card-updated">{formatUpdatedAt(weather.updatedAt)}</span>
      )}
    </div>
  ) : (
    <div className="weather-card-empty">
      <CloudSun aria-hidden="true" />
      <span>{city ? "Погода пока недоступна" : "Выбери город для прогноза"}</span>
    </div>
  );

  return (
    <section className="weather-card" aria-label="Погода">
      <div className="weather-card-heading">
        <p className="section-kicker">ПОГОДА</p>
        <div className="weather-card-actions">
          {city && (
            <button
              type="button"
              className="weather-icon-button"
              aria-label="Обновить погоду"
              title="Обновить погоду"
              onClick={() => void updateWeather(true)}
              disabled={isLoading || isRefreshing}
            >
              <RefreshCw className={isRefreshing ? "is-spinning" : ""} size={15} />
            </button>
          )}
          <button
            type="button"
            className="weather-icon-button"
            aria-label={city ? "Изменить город" : "Выбрать город"}
            title={city ? "Изменить город" : "Выбрать город"}
            onClick={() => setIsPickerOpen(true)}
          >
            <Settings2 size={16} />
          </button>
        </div>
      </div>
      {settingsError ? (
        <div className="weather-card-error" role="alert">
          <span>{settingsError}</span>
          <button type="button" onClick={() => void loadSettings()}>Повторить</button>
        </div>
      ) : (
        content
      )}
      {weatherError && !settingsError && (
        <p className="weather-card-error" role="alert">
          {weatherError}
          {weather && <span> · сохранённый прогноз остаётся доступен</span>}
        </p>
      )}
      {city && isRefreshing && (
        <span className="weather-refresh-status" role="status">Обновляем…</span>
      )}
      {isPickerOpen && (
        <WeatherCityPicker
          onClose={() => setIsPickerOpen(false)}
          onSelect={handleSelectCity}
        />
      )}
    </section>
  );
}
