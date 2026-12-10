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
