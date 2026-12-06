import { useCallback, useEffect, useState } from "react";
import { profileApi, type UserProfile, type ProfilePreferences } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const DEFAULT_PREFS: Required<ProfilePreferences> = {
  notifications: true,
  autoSync: true,
  darkMode: false,
};

export const useUserProfile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshProfile = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = options?.silent ?? false;
      if (!user) {
        setProfile(null);
        return;
      }
      if (!silent) {
        setLoading(true);
      }
      setError(null);
      try {
        const data = await profileApi.getProfile(user.id, user.email);
        setProfile({
          ...data,
          preferences: { ...DEFAULT_PREFS, ...(data.preferences ?? {}) },
        });
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Failed to load profile");
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [user],
  );

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    if (!user) return;
    const handleFocus = () => refreshProfile({ silent: true });
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        refreshProfile({ silent: true });
      }
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refreshProfile, user]);

  const updateProfile = async (updates: {
    full_name?: string;
    plan?: string;
    preferences?: ProfilePreferences;
  }) => {
    if (!user) return;
    setSaving(true);
    setError(null);
    try {
      await profileApi.updateProfile(user.id, updates);
      await refreshProfile();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update profile");
    } finally {
      setSaving(false);
    }
  };

  return {
    profile,
    loading,
    saving,
    error,
    updateProfile,
  };
};
