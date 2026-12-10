export type WeatherCity = {
  id: number;
  name: string;
  admin1: string | null;
  country: string;
  countryCode: string | null;
  latitude: number;
  longitude: number;
  timezone: string | null;
};

export type WeatherSnapshot = {
  current: {
    temperature: number;
    apparentTemperature: number;
    relativeHumidity: number;
    weatherCode: number;
    windSpeed: number;
    isDay: boolean;
  };
  updatedAt: string;
  stale: boolean;
};

export type WeatherSettingsRow = {
  id: number;
  city_id: number;
  name: string;
  admin1: string | null;
  country: string;
  country_code: string | null;
  latitude: number;
  longitude: number;
  timezone: string | null;
  updated_at: string;
};
