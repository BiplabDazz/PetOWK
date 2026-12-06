import type { Pet } from "@/components/PetManager";

export const PET_STORAGE_KEY = "pets";
export const PET_EVENT_NAME = "petowk:pets-updated";

const petTypeToLabelMap: Record<Pet["type"], string> = {
  dog: "Dog",
  cat: "Cat",
  bird: "Bird",
  rabbit: "Rabbit",
  hamster: "Small mammal",
  fish: "Exotic / Other",
  turtle: "Reptile",
  other: "Exotic / Other",
};

export const petTypeToSpeciesOption = (type: Pet["type"]) => petTypeToLabelMap[type] ?? "Exotic / Other";

export const formatPetOptionLabel = (pet: Pet) => {
  const species = petTypeToSpeciesOption(pet.type);
  const breed = pet.breed ? ` - ${pet.breed}` : "";
  return `${pet.name}${breed} (${species})`;
};

export const deriveMonthsValueFromAge = (age: string) => {
  if (!age) return "";
  const numericMatch = age.match(/[\d.]+/);
  if (!numericMatch) return age;
  const value = parseFloat(numericMatch[0]);
  if (Number.isNaN(value)) {
    return "";
  }
  const lower = age.toLowerCase();
  if (lower.includes("year")) {
    return Math.max(1, Math.round(value * 12)).toString();
  }
  return Math.max(1, Math.round(value)).toString();
};

export const sanitizeFileName = (value: string) => {
  if (!value) return "pet";
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "pet";
};
