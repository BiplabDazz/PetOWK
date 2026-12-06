import { useEffect, useState } from "react";
import {
  applyThemePalette,
  DEFAULT_SITE_SETTINGS,
  loadSiteSettings,
  subscribeSiteSettings,
  type SiteSettings,
} from "@/lib/siteSettings";

export const useSiteSettings = () => {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    setSettings(loadSiteSettings());
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeSiteSettings((next) => setSettings(next));
    return unsubscribe;
  }, []);

  useEffect(() => {
    applyThemePalette(settings.theme);
  }, [settings.theme]);

  return settings;
};
