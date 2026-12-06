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
  const raw = (value ?? "").trim();
  if (!raw) return "Pet Pal";
  const lowered = raw.toLowerCase();
  if (lowered === "pet pal") return "Pet Pal";
  if (lowered === "guardian") return "Guardian";
  if (lowered === "the pack") return "The Pack";
  if (lowered === "guardian free") return "Pet Pal";
  return "Pet Pal";
};

export const getPlanLimits = (plan?: string | null): PlanLimits =>
  PLAN_LIMITS[normalizePlanName(plan)];

export const formatPlanLabel = (plan?: string | null) => normalizePlanName(plan);
