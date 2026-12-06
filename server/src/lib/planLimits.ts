import { query } from "../db";

export type PlanName = "Pet Pal" | "Guardian" | "The Pack" | "Guardian Free";
export type ChatMode = "food" | "nutrition" | "symptoms";

export type PlanLimits = {
  maxPets: number | "unlimited";
  chatHistoryDays: number | "unlimited" | 0;
  allowPdfPlans: boolean;
  allowedModes: ChatMode[];
};

const PLAN_LIMITS: Record<PlanName, PlanLimits> = {
  "Pet Pal": {
    maxPets: 1,
    chatHistoryDays: 0,
    allowPdfPlans: false,
    allowedModes: ["food"],
  },
  Guardian: {
    maxPets: 3,
    chatHistoryDays: 30,
    allowPdfPlans: true,
    allowedModes: ["food", "nutrition", "symptoms"],
  },
  "The Pack": {
    maxPets: "unlimited",
    chatHistoryDays: "unlimited",
    allowPdfPlans: true,
    allowedModes: ["food", "nutrition", "symptoms"],
  },
  "Guardian Free": {
    maxPets: 1,
    chatHistoryDays: 0,
    allowPdfPlans: false,
    allowedModes: ["food"],
  },
};

export const normalizePlanName = (value?: string | null): PlanName => {
  const raw = (value ?? "").trim().toLowerCase();
  if (raw === "guardian") return "Guardian";
  if (raw === "the pack") return "The Pack";
  return "Pet Pal";
};

export const getPlanLimits = (plan?: string | null): PlanLimits =>
  PLAN_LIMITS[normalizePlanName(plan)];

export const getProfilePlanLimits = async (profileId: string): Promise<PlanLimits> => {
  const result = await query("select plan from profiles where id = $1", [profileId]);
  const plan = (result.rows[0]?.plan as string | undefined) ?? "Pet Pal";
  return getPlanLimits(plan);
};

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isValidUuid = (value: string) => UUID_REGEX.test(value);
export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
