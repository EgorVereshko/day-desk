import { useCallback, useEffect, useState } from "react";
import type { Profile, ProfileInput } from "../types/profile";
import {
  getProfile as requestProfile,
  saveProfile as requestSaveProfile,
} from "../services/profileApi";

function getErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return "Не удалось связаться с сервером. Проверь соединение и попробуй снова.";
  }

  return error instanceof Error
    ? error.message
    : "Произошла неизвестная ошибка. Попробуй ещё раз.";
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const reloadProfile = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      setProfile(await requestProfile());
    } catch (error: unknown) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadProfile();
  }, [reloadProfile]);

  const save = useCallback(async (input: ProfileInput): Promise<boolean> => {
    setIsSaving(true);
    setSaveError(null);

    try {
      setProfile(await requestSaveProfile(input));
      return true;
    } catch (error: unknown) {
      setSaveError(getErrorMessage(error));
      return false;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const clearSaveError = useCallback(() => setSaveError(null), []);

  return {
    profile,
    isLoading,
    isSaving,
    loadError,
    saveError,
    reloadProfile,
    save,
    clearSaveError,
  };
}
