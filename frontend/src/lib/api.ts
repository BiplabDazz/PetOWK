import { PET_STORAGE_KEY } from "@/lib/petProfileHelpers";
import { INTEGRATIONS } from "@/lib/siteConfig";

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
export const isApiConfigured = Boolean(API_BASE_URL);
export const isLocalDemoMode = !isApiConfigured;

const LEGACY_LOCAL_USERS_KEY = "petowk_auth_users";
const DEMO_USERS_KEY = "petowk_demo_profiles";
const LOCAL_SESSION_KEY = "petowk_auth_session";
const LOCAL_PROFILE_PREFIX = "petowk_profile";
const LOCAL_DIET_PREFIX = "petowk_diet_plans";
const LOCAL_EXERCISE_PREFIX = "petowk_exercise_plans";
const LOCAL_MENTAL_PREFIX = "petowk_mental_plans";
const SESSION_STORAGE_KEY = "petowk_chat_sessions";
const SESSION_MESSAGES_PREFIX = "petowk_chat_session_messages";

export type AppUser = {
  id: string;
  email: string;
  full_name?: string | null;
  role?: string | null;
};

export type ProfilePreferences = {
  notifications?: boolean;
  autoSync?: boolean;
  darkMode?: boolean;
};

export type UserProfile = {
  id: string;
  full_name: string | null;
  plan: string | null;
  preferences: ProfilePreferences | null;
};

export type StoredSession = {
  id: string;
  title: string;
  pet_id: string;
  mode: string;
  last_activity: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
};

export type BlogPostRecord = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  status: string;
  cover_image: string | null;
  tags: string[] | null;
  updated_at: string | null;
  created_at: string | null;
  author_name?: string | null;
  author_role?: string | null;
};

export type BillingInterval = "month" | "year";

export type BillingIntervalPricing = {
  amount: number;
  currency: string;
  display: Record<string, number | null>;
};

export type BillingPlan = {
  name: "Pet Pal" | "Guardian" | "The Pack";
  free: boolean;
  intervals: Record<BillingInterval, BillingIntervalPricing>;
};

export type BillingPlansResponse = {
  payment_enabled: boolean;
  base_currency: string;
  display_currencies: string[];
  fx_rates: Record<string, number>;
  plans: BillingPlan[];
};

export type ContactPayload = {
  name: string;
  email: string;
  organization?: string;
  message: string;
};

export type BillingAddress = {
  business_name?: string;
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  country?: string;
  postal_code?: string;
};

export type BillingProfileResponse = {
  gstin?: string;
  billing_address?: BillingAddress;
  state_code?: string;
  country_code?: string;
};

export type InvoiceRecord = {
  id: string;
  amount: number;
  currency: string;
  tax_amount: number;
  status: string;
  invoice_url: string | null;
  issued_at: string;
  invoice_number?: string | null;
};

export type BillingStatusResponse = {
  payment_enabled: boolean;
  plan: string;
  subscription: {
    id: string;
    plan_name: string;
    interval: BillingInterval;
    status: string;
    currency: string;
    amount: number;
    current_period_end: string | null;
    razorpay_subscription_id: string | null;
  } | null;
};

const readLocal = <T>(key: string, fallback: T): T => {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const writeLocal = (key: string, value: unknown) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
};

// Purge any legacy localStorage records that previously stored plaintext passwords.
const clearLegacyPasswordStorage = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(LEGACY_LOCAL_USERS_KEY);
};

export const apiFetch = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
      ...(init?.headers ?? {}),
    },
    cache: init?.cache ?? "no-store",
    credentials: "include",
  });
  if (!response.ok) {
    const errorText = await response.text();
    let message = errorText || `Request failed with ${response.status}`;
    try {
      const parsed = JSON.parse(errorText) as { error?: string };
      if (parsed?.error) message = parsed.error;
    } catch {
      /* keep raw text */
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
};

const randomId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Date.now().toString();

const getDemoProfiles = (): AppUser[] => {
  clearLegacyPasswordStorage();
  return readLocal<AppUser[]>(DEMO_USERS_KEY, []);
};

const setDemoProfiles = (users: AppUser[]) => {
  clearLegacyPasswordStorage();
  writeLocal(DEMO_USERS_KEY, users);
};

const setLocalSession = (user: AppUser | null) => {
  if (!user) {
    if (typeof window !== "undefined") {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    }
    return;
  }
  writeLocal(LOCAL_SESSION_KEY, user);
};

const getLocalSession = (): AppUser | null => {
  clearLegacyPasswordStorage();
  return readLocal<AppUser | null>(LOCAL_SESSION_KEY, null);
};

export const authApi = {
  async getSession(): Promise<AppUser | null> {
    if (!isApiConfigured) {
      return getLocalSession();
    }
    const data = await apiFetch<{ user: AppUser | null }>("/auth/session");
    return data.user ?? null;
  },
  async signIn(email: string, password?: string, fullName?: string): Promise<AppUser> {
    if (!isApiConfigured) {
      // Browser-local demo mode: never store or verify passwords in localStorage.
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail) {
        throw new Error("Email is required for demo sign-in.");
      }
      const profiles = getDemoProfiles();
      let match = profiles.find((user) => user.email.toLowerCase() === normalizedEmail);
      if (!match) {
        match = {
          id: randomId(),
          email: normalizedEmail,
          full_name: fullName?.trim() || normalizedEmail.split("@")[0],
          role: "user",
        };
        setDemoProfiles([...profiles, match]);
      }
      setLocalSession(match);
      return match;
    }
    const data = await apiFetch<{ user: AppUser }>("/auth/signin", {
      method: "POST",
      body: JSON.stringify({ email, password: password ?? "" }),
    });
    return data.user;
  },
  async signUp(email: string, password?: string, fullName?: string): Promise<AppUser> {
    if (!isApiConfigured) {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail) {
        throw new Error("Email is required for demo profile creation.");
      }
      const profiles = getDemoProfiles();
      const exists = profiles.some((user) => user.email.toLowerCase() === normalizedEmail);
      if (exists) {
        throw new Error("Demo profile already exists for this email. Use Sign in instead.");
      }
      const demoUser: AppUser = {
        id: randomId(),
        email: normalizedEmail,
        full_name: fullName?.trim() || normalizedEmail.split("@")[0],
        role: "user",
      };
      setDemoProfiles([...profiles, demoUser]);
      setLocalSession(demoUser);
      return demoUser;
    }
    const data = await apiFetch<{ user: AppUser }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password: password ?? "", full_name: fullName }),
    });
    return data.user;
  },
  async signOut(): Promise<void> {
    if (!isApiConfigured) {
      setLocalSession(null);
      return;
    }
    await apiFetch("/auth/signout", { method: "POST" });
  },
  async requestPasswordReset(email: string): Promise<void> {
    if (!isApiConfigured || !INTEGRATIONS.passwordReset) {
      throw new Error(
        "Automated password recovery is not enabled in this open-source build. Ask an administrator to issue a reset.",
      );
    }
    await apiFetch("/auth/password/request", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },
  async resetPassword(token: string, password: string): Promise<void> {
    if (!isApiConfigured || !INTEGRATIONS.passwordReset) {
      throw new Error(
        "Automated password recovery is not enabled in this open-source build. Ask an administrator to reset your password.",
      );
    }
    await apiFetch("/auth/password/reset", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    });
  },
};

export const profileApi = {
  async getProfile(userId: string, email?: string | null): Promise<UserProfile> {
    if (!isApiConfigured) {
      const key = `${LOCAL_PROFILE_PREFIX}:${userId}`;
      const existing = readLocal<UserProfile | null>(key, null);
      if (existing) return existing;
      const defaults: UserProfile = {
        id: userId,
        full_name: email?.split("@")[0] ?? null,
        plan: "Pet Pal",
        preferences: { notifications: true, autoSync: true, darkMode: false },
      };
      writeLocal(key, defaults);
      return defaults;
    }
    return apiFetch<UserProfile>("/profiles/me");
  },
  async updateProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile> {
    if (!isApiConfigured) {
      const key = `${LOCAL_PROFILE_PREFIX}:${userId}`;
      const existing = readLocal<UserProfile | null>(key, null);
      const merged: UserProfile = {
        id: userId,
        full_name: updates.full_name ?? existing?.full_name ?? null,
        plan: existing?.plan ?? "Pet Pal",
        preferences: {
          ...(existing?.preferences ?? { notifications: true, autoSync: true, darkMode: false }),
          ...(updates.preferences ?? {}),
        },
      };
      writeLocal(key, merged);
      return merged;
    }
    return apiFetch<UserProfile>("/profiles/me", {
      method: "PUT",
      body: JSON.stringify({
        full_name: updates.full_name,
        preferences: updates.preferences,
      }),
    });
  },
};

export const petsApi = {
  async list(profileId: string) {
    if (!isApiConfigured) {
      const key = profileId ? `${PET_STORAGE_KEY}:${profileId}` : PET_STORAGE_KEY;
      return readLocal<unknown[]>(key, []);
    }
    return apiFetch<unknown[]>(`/pets?profile_id=${encodeURIComponent(profileId)}`);
  },
  async replace(profileId: string, pets: unknown[]) {
    if (!isApiConfigured) {
      const key = profileId ? `${PET_STORAGE_KEY}:${profileId}` : PET_STORAGE_KEY;
      writeLocal(key, pets);
      return;
    }
    await apiFetch(`/pets?profile_id=${encodeURIComponent(profileId)}`, {
      method: "PUT",
      body: JSON.stringify({ pets }),
    });
  },
};

export const chatApi = {
  async listSessions(profileId: string, limit = 12): Promise<StoredSession[]> {
    if (!isApiConfigured) {
      const key = profileId ? `${SESSION_STORAGE_KEY}:${profileId}` : SESSION_STORAGE_KEY;
      const sessions = readLocal<StoredSession[]>(key, []);
      return sessions
        .slice()
        .sort((a, b) => (a.last_activity < b.last_activity ? 1 : -1))
        .slice(0, limit);
    }
    return apiFetch<StoredSession[]>(`/chat/sessions?profile_id=${encodeURIComponent(profileId)}&limit=${limit}`);
  },
  async createSession(payload: {
    profile_id: string;
    pet_id: string;
    mode: string;
    title: string;
  }): Promise<StoredSession> {
    if (!isApiConfigured) {
      const entry: StoredSession = {
        id: randomId(),
        title: payload.title,
        pet_id: payload.pet_id,
        mode: payload.mode,
        last_activity: new Date().toISOString(),
      };
      const key = `${SESSION_STORAGE_KEY}:${payload.profile_id}`;
      const existing = readLocal<StoredSession[]>(key, []);
      const updated = [entry, ...existing.filter((item) => item.id !== entry.id)];
      writeLocal(key, updated);
      return entry;
    }
    return apiFetch<StoredSession>("/chat/sessions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateSession(profileId: string, sessionId: string, lastActivity: string) {
    if (!isApiConfigured) {
      const key = `${SESSION_STORAGE_KEY}:${profileId}`;
      const sessions = readLocal<StoredSession[]>(key, []);
      const updated = sessions.map((session) =>
        session.id === sessionId ? { ...session, last_activity: lastActivity } : session,
      );
      writeLocal(key, updated);
      return;
    }
    await apiFetch(`/chat/sessions/${sessionId}`, {
      method: "PATCH",
      body: JSON.stringify({ last_activity: lastActivity }),
    });
  },
  async getMessages(sessionId: string): Promise<ChatMessage[]> {
    if (!isApiConfigured) {
      const key = `${SESSION_MESSAGES_PREFIX}:${sessionId}`;
      return readLocal<ChatMessage[]>(key, []);
    }
    return apiFetch<ChatMessage[]>(`/chat/sessions/${sessionId}/messages`);
  },
  async appendMessage(sessionId: string, message: ChatMessage) {
    if (!isApiConfigured) {
      const key = `${SESSION_MESSAGES_PREFIX}:${sessionId}`;
      const existing = readLocal<ChatMessage[]>(key, []);
      existing.push(message);
      writeLocal(key, existing);
      return;
    }
    await apiFetch(`/chat/sessions/${sessionId}/messages`, {
      method: "POST",
      body: JSON.stringify(message),
    });
  },
};

const listPlan = (key: string, limit: number) =>
  readLocal<
    Array<{
      id: string;
      created_at: string;
      pet_name: string | null;
      plan_data: unknown;
      form_snapshot: unknown;
    }>
  >(key, [])
    .slice()
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, limit);

export const plansApi = {
  async listDiet(profileId: string, limit = 6) {
    if (!isApiConfigured) {
      return listPlan(`${LOCAL_DIET_PREFIX}:${profileId}`, limit);
    }
    return apiFetch(`/plans/diet?profile_id=${encodeURIComponent(profileId)}&limit=${limit}`);
  },
  async listExercise(profileId: string, limit = 6) {
    if (!isApiConfigured) {
      return listPlan(`${LOCAL_EXERCISE_PREFIX}:${profileId}`, limit);
    }
    return apiFetch(`/plans/exercise?profile_id=${encodeURIComponent(profileId)}&limit=${limit}`);
  },
  async listMental(profileId: string, limit = 6) {
    if (!isApiConfigured) {
      return listPlan(`${LOCAL_MENTAL_PREFIX}:${profileId}`, limit);
    }
    return apiFetch(`/plans/mental?profile_id=${encodeURIComponent(profileId)}&limit=${limit}`);
  },
  async saveDiet(profileId: string, payload: {
    pet_name: string | null;
    plan_data: unknown;
    form_snapshot: unknown;
  }) {
    if (!isApiConfigured) {
      const key = `${LOCAL_DIET_PREFIX}:${profileId}`;
      const existing = readLocal<unknown[]>(key, []);
      existing.unshift({
        id: randomId(),
        created_at: new Date().toISOString(),
        ...payload,
      });
      writeLocal(key, existing);
      return;
    }
    await apiFetch(`/plans/diet?profile_id=${encodeURIComponent(profileId)}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async saveExercise(profileId: string, payload: {
    pet_name: string | null;
    plan_data: unknown;
    form_snapshot: unknown;
  }) {
    if (!isApiConfigured) {
      const key = `${LOCAL_EXERCISE_PREFIX}:${profileId}`;
      const existing = readLocal<unknown[]>(key, []);
      existing.unshift({
        id: randomId(),
        created_at: new Date().toISOString(),
        ...payload,
      });
      writeLocal(key, existing);
      return;
    }
    await apiFetch(`/plans/exercise?profile_id=${encodeURIComponent(profileId)}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async saveMental(profileId: string, payload: {
    pet_name: string | null;
    plan_data: unknown;
    form_snapshot: unknown;
  }) {
    if (!isApiConfigured) {
      const key = `${LOCAL_MENTAL_PREFIX}:${profileId}`;
      const existing = readLocal<unknown[]>(key, []);
      existing.unshift({
        id: randomId(),
        created_at: new Date().toISOString(),
        ...payload,
      });
      writeLocal(key, existing);
      return;
    }
    await apiFetch(`/plans/mental?profile_id=${encodeURIComponent(profileId)}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export const blogApi = {
  async list(preview = false, limit = 20): Promise<BlogPostRecord[]> {
    if (!isApiConfigured || !INTEGRATIONS.blog) return [];
    const params = new URLSearchParams();
    if (preview) params.set("preview", "1");
    if (limit) params.set("limit", String(limit));
    const query = params.toString();
    return apiFetch<BlogPostRecord[]>(`/blog/posts${query ? `?${query}` : ""}`);
  },
  async get(slug: string, preview = false): Promise<BlogPostRecord> {
    if (!isApiConfigured || !INTEGRATIONS.blog) {
      throw new Error("Blog API is not enabled in this open-source build");
    }
    const params = new URLSearchParams();
    if (preview) params.set("preview", "1");
    const query = params.toString();
    return apiFetch<BlogPostRecord>(`/blog/posts/${encodeURIComponent(slug)}${query ? `?${query}` : ""}`);
  },
};

export const contactApi = {
  async submit(payload: ContactPayload): Promise<{ ok: boolean }> {
    if (!isApiConfigured || !INTEGRATIONS.contact) {
      throw new Error(
        "Contact form submission is not enabled in this open-source build. Please reach out via the email listed on this page.",
      );
    }
    return apiFetch<{ ok: boolean }>("/contact", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export const billingApi = {
  async getPlans(): Promise<BillingPlansResponse> {
    if (!isApiConfigured || !INTEGRATIONS.billing) {
      return {
        payment_enabled: false,
        base_currency: "INR",
        display_currencies: ["INR", "USD", "EUR"],
        fx_rates: {},
        plans: [],
      };
    }
    return apiFetch<BillingPlansResponse>("/billing/plans");
  },
  async checkout(payload: { plan_name: string; interval: BillingInterval }) {
    if (!isApiConfigured || !INTEGRATIONS.billing) {
      throw new Error("Payments are not enabled in this open-source release.");
    }
    return apiFetch<{
      payment_enabled: boolean;
      key_id: string;
      subscription_id: string;
      customer_id: string;
      plan_name: string;
      interval: BillingInterval;
      amount: number;
      currency: string;
    }>("/billing/checkout", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async status(): Promise<BillingStatusResponse> {
    if (!isApiConfigured || !INTEGRATIONS.billing) {
      return { payment_enabled: false, plan: "Pet Pal", subscription: null };
    }
    return apiFetch<BillingStatusResponse>("/billing/status");
  },
  async cancel(): Promise<{ ok: boolean }> {
    if (!isApiConfigured || !INTEGRATIONS.billing) {
      throw new Error("Payments are not enabled in this open-source release.");
    }
    return apiFetch<{ ok: boolean }>("/billing/cancel", { method: "POST" });
  },
  async getProfile(): Promise<BillingProfileResponse> {
    if (!isApiConfigured || !INTEGRATIONS.billing) {
      return { gstin: "", billing_address: {}, state_code: "", country_code: "" };
    }
    return apiFetch<BillingProfileResponse>("/billing/profile");
  },
  async updateProfile(payload: BillingProfileResponse) {
    if (!isApiConfigured || !INTEGRATIONS.billing) {
      throw new Error("Billing profile storage is not enabled in this open-source release.");
    }
    return apiFetch("/billing/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  async listInvoices(): Promise<InvoiceRecord[]> {
    if (!isApiConfigured || !INTEGRATIONS.billing) return [];
    return apiFetch<InvoiceRecord[]>("/billing/invoices");
  },
};
