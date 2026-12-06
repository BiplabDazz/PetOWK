import { useEffect, useState } from "react";
import { authApi, isApiConfigured, type AppUser } from "@/lib/api";

export const useAdminAuth = () => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isApiConfigured) {
      setLoading(false);
      return;
    }
    let mounted = true;
    authApi
      .getSession()
      .then((current) => {
        if (!mounted) return;
        if (current && current.role !== "admin") {
          setUser(null);
          return;
        }
        setUser(current);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const signOut = async () => {
    await authApi.signOut();
    setUser(null);
  };

  return {
    user,
    loading,
    apiUnavailable: !isApiConfigured,
    signOut,
  };
};

export default useAdminAuth;
