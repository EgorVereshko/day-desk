import { useState } from "react";
import { Dashboard } from "../Dashboard/Dashboard";
import { Header } from "../Header/Header";
import { ProfileForm } from "../ProfileForm/ProfileForm";
import { useProfile } from "../../hooks/useProfile";
import type { ProfileInput } from "../../types/profile";
import { getDateKey } from "../../utils/calendar";
import "./App.css";

export function App() {
  const [selectedDate, setSelectedDate] = useState(() => getDateKey(new Date()));
  const {
    profile,
    isLoading,
    isSaving,
    loadError,
    saveError,
    reloadProfile,
    save,
    clearSaveError,
  } = useProfile();
  const [isEditing, setIsEditing] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const handleSave = async (input: ProfileInput) => {
    if (await save(input)) {
      setIsEditing(false);
      setSaveNotice("Профиль сохранён.");
    }
  };

  if (isLoading) {
    return (
      <main className="app-state">
        <div className="app-state-card" role="status">
          <span className="app-state-spinner" aria-hidden="true" />
          <p>Загружаем твоё пространство…</p>
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="app-state">
        <div className="app-state-card">
          <span className="app-state-symbol" aria-hidden="true">!</span>
          <h1>Не удалось загрузить профиль</h1>
          <p role="alert">{loadError}</p>
          <button className="app-retry-button" onClick={() => void reloadProfile()}>
            Попробовать снова
          </button>
        </div>
      </main>
    );
  }

  return (
    <>
      <Header
        profileName={profile?.name ?? null}
        selectedDate={selectedDate}
        onEditProfile={() => {
          clearSaveError();
          setIsEditing(true);
          setSaveNotice(null);
        }}
      />
      <Dashboard
        profile={profile}
        selectedDate={selectedDate}
        onSelectedDateChange={setSelectedDate}
        onEditProfile={() => {
          clearSaveError();
          setIsEditing(true);
          setSaveNotice(null);
        }}
      />
      {(!profile || isEditing) && (
        <ProfileForm
          key={profile ? profile.id : "new-profile"}
          profile={profile}
          isSaving={isSaving}
          saveError={saveError}
          onSave={handleSave}
          onClose={profile ? () => setIsEditing(false) : undefined}
        />
      )}
      {saveNotice && (
        <div className="profile-save-notice" role="status">
          <span>{saveNotice}</span>
          <button
            type="button"
            aria-label="Закрыть уведомление"
            onClick={() => setSaveNotice(null)}
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
