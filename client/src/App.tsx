import { useEffect, useState } from "react";

type HealthResponse = {
  status: string;
};

export function App() {
  const [apiStatus, setApiStatus] = useState("Проверка...");

  useEffect(() => {
    fetch("/api/health")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.json() as Promise<HealthResponse>;
      })
      .then((data) => setApiStatus(data.status))
      .catch((error: unknown) => {
        setApiStatus(
          error instanceof Error ? `Ошибка: ${error.message}` : "Ошибка подключения",
        );
      });
  }, []);

  return (
    <main>
      <h1>Личный календарь и новости</h1>
      <p>Статус API: {apiStatus}</p>
    </main>
  );
}
