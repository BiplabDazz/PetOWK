import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi, type AppUser } from "@/lib/api";

type AuthContextValue = {
  user: AppUser | null;
  session: AppUser | null;
  loading: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  authUnavailable: boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [session, setSession] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const refreshSession = useCallback(async () => {
    setLoading(true);
    try {
      const current = await authApi.getSession();
      setSession(current);
      setUser(current);
    } catch {
      setSession(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const signOut = async () => {
    await authApi.signOut();
    setUser(null);
    setSession(null);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      loading,
      authModalOpen,
      openAuthModal: () => setAuthModalOpen(true),
      closeAuthModal: () => setAuthModalOpen(false),
      signOut,
      refreshSession,
      authUnavailable: false,
    }),
    [authModalOpen, loading, refreshSession, session, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
};
