export type SiteSettings = {
  heroBadge: string;
  heroHeadline: string;
  heroSubheadline: string;
  primaryCta: string;
  secondaryCta: string;
  sampleQuestion: string;
  sections: {
    stats: boolean;
    modes: boolean;
    pricing: boolean;
    testimonials: boolean;
    wellness: boolean;
    faq: boolean;
    cta: boolean;
  };
  theme: {
    primary: string;
    secondary: string;
    accent: string;
  };
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  heroBadge: "Free Forever Plan Available",
  heroHeadline: "AI-powered insights for nutrition, symptoms, and daily rituals",
  heroSubheadline:
    "PetOWK blends cross-species veterinary wisdom with realtime AI so you instantly know what to feed, how to decode behaviors, and when to escalate care.",
  primaryCta: "Try for Free - No Credit Card",
  secondaryCta: "Book a Consultation",
  sampleQuestion: "Ask PetOWK: Is watermelon safe for my Husky?",
  sections: {
    stats: true,
    modes: true,
    pricing: true,
    testimonials: true,
    wellness: true,
    faq: true,
    cta: true,
  },
  theme: {
    primary: "#F97316",
    secondary: "#22C55E",
    accent: "#0EA5E9",
  },
};

const STORAGE_KEY = "petowk_admin_site_settings";
const EVENT_NAME = "petowk:site-settings";

const mergeSettings = (value: Partial<SiteSettings> | null | undefined): SiteSettings => {
  if (!value) return DEFAULT_SITE_SETTINGS;
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...value,
    sections: {
      ...DEFAULT_SITE_SETTINGS.sections,
      ...(value.sections ?? {}),
    },
    theme: {
      ...DEFAULT_SITE_SETTINGS.theme,
      ...(value.theme ?? {}),
    },
  };
};

export const loadSiteSettings = (): SiteSettings => {
  if (typeof window === "undefined") return DEFAULT_SITE_SETTINGS;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return DEFAULT_SITE_SETTINGS;
  try {
    return mergeSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
};

export const saveSiteSettings = (settings: SiteSettings) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: settings }));
};

export const subscribeSiteSettings = (callback: (settings: SiteSettings) => void) => {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    if (!event.newValue) return;
    try {
      callback(mergeSettings(JSON.parse(event.newValue)));
    } catch {
      callback(DEFAULT_SITE_SETTINGS);
    }
  };
  const handleCustom = (event: Event) => {
    const detail = (event as CustomEvent<SiteSettings>).detail;
    callback(mergeSettings(detail));
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(EVENT_NAME, handleCustom as EventListener);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(EVENT_NAME, handleCustom as EventListener);
  };
};

const toHslString = (hex: string) => {
  const cleaned = hex.trim().replace("#", "");
  if (![3, 6].includes(cleaned.length)) return null;
  const normalized =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((char) => char + char)
          .join("")
      : cleaned;
  const r = parseInt(normalized.slice(0, 2), 16) / 255;
  const g = parseInt(normalized.slice(2, 4), 16) / 255;
  const b = parseInt(normalized.slice(4, 6), 16) / 255;
  if ([r, g, b].some((value) => Number.isNaN(value))) return null;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  const hue = Math.round(h * 360);
  const sat = Math.round(s * 100);
  const light = Math.round(l * 100);
  return `${hue} ${sat}% ${light}%`;
};

export const applyThemePalette = (theme: SiteSettings["theme"]) => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const primary = toHslString(theme.primary);
  const secondary = toHslString(theme.secondary);
  const accent = toHslString(theme.accent);
  if (primary) root.style.setProperty("--primary", primary);
  if (secondary) root.style.setProperty("--secondary", secondary);
  if (accent) root.style.setProperty("--accent", accent);
};
