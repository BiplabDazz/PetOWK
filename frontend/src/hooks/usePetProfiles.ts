import { useCallback, useEffect, useMemo, useState } from "react";
import type { Pet } from "@/components/PetManager";
import { PET_EVENT_NAME, PET_STORAGE_KEY } from "@/lib/petProfileHelpers";
import { useAuth } from "@/context/AuthContext";

export const usePetProfiles = () => {
  const { user } = useAuth();
  const [pets, setPets] = useState<Pet[]>([]);
  const storageKey = useMemo(
    () => (user?.id ? `${PET_STORAGE_KEY}:${user.id}` : PET_STORAGE_KEY),
    [user?.id],
  );
  const loadFromStorage = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) {
        setPets(JSON.parse(stored));
      } else {
        setPets([]);
      }
    } catch (error) {
      console.error("Unable to parse stored pets", error);
      setPets([]);
    }
  }, [storageKey]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    loadFromStorage();

    const handleStorage = (event: StorageEvent) => {
      if (event.key && event.key.startsWith(PET_STORAGE_KEY)) {
        loadFromStorage();
      }
    };

    const handleCustomUpdate = (event: Event) => {
      const custom = event as CustomEvent<Pet[]>;
      if (Array.isArray(custom.detail)) {
        setPets(custom.detail);
      } else {
        loadFromStorage();
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(PET_EVENT_NAME, handleCustomUpdate);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(PET_EVENT_NAME, handleCustomUpdate);
    };
  }, [loadFromStorage]);

  return { pets, refresh: loadFromStorage };
};

export type UsePetProfilesReturn = ReturnType<typeof usePetProfiles>;
