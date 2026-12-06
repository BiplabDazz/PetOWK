import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { UtensilsCrossed, Dumbbell, Brain, FileDown } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePetProfiles } from "@/hooks/usePetProfiles";
import {
  deriveMonthsValueFromAge,
  formatPetOptionLabel,
  petTypeToSpeciesOption,
  sanitizeFileName,
} from "@/lib/petProfileHelpers";
import { plansApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useUserProfile } from "@/hooks/useUserProfile";
import { getPlanLimits, normalizePlanName } from "@/lib/planLimits";
import { drawPdfReportHeader, loadLogoDataUrl, normalizePdfText } from "@/lib/pdfExport";
import { SITE_CONFIG } from "@/lib/siteConfig";

const wellnessTools = [
  {
    icon: UtensilsCrossed,
    title: "Diet Plans",
    description: "Generate personalized diet plans",
    to: "/wellness/diet-plan",
    active: true,
  },
  {
    icon: Dumbbell,
    title: "Exercise Plans",
    description: "Create custom fitness routines",
    to: "/wellness/exercise-plan",
  },
  {
    icon: Brain,
    title: "Mental Health",
    description: "Support emotional wellbeing",
    to: "/wellness/mental-health",
  },
] as const;

const speciesOptions = ["Dog", "Cat", "Bird", "Rabbit", "Horse", "Reptile", "Small mammal", "Exotic / Other"] as const;
const activityLevels = ["Low / Therapeutic", "Moderate", "Active", "Performance"] as const;

type DietPlanResult = {
  summary: string;
  macros: { label: string; value: string; detail: string }[];
  meals: { title: string; description: string; items: string[] }[];
  hydration: string;
  tips: string[];
};

type DietPlanHistory = {
  id: string;
  created_at: string;
  pet_name: string | null;
  plan_data: DietPlanResult;
  form_snapshot: typeof initialDietForm;
};

const initialDietForm = {
  name: "",
  species: "",
  breed: "",
  age: "",
  activity: "",
  weight: "",
  conditions: "",
  allergies: "",
  currentDiet: "",
};

const DEFAULT_PROFILE_ID = SITE_CONFIG.defaultProfileId;

const DietPlan = () => {
  const [generating, setGenerating] = useState(false);
  const [plan, setPlan] = useState<DietPlanResult | null>(null);
  const [formData, setFormData] = useState(initialDietForm);
  const [selectedPetId, setSelectedPetId] = useState("manual");
  const { user } = useAuth();
  const { profile } = useUserProfile();
  const profileId = user?.id ?? DEFAULT_PROFILE_ID;
  const planLimits = getPlanLimits(normalizePlanName(profile?.plan));
  const { pets } = usePetProfiles();
  const [histories, setHistories] = useState<DietPlanHistory[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (selectedPetId !== "manual" && !pets.some((pet) => pet.id === selectedPetId)) {
      setSelectedPetId("manual");
    }
  }, [pets, selectedPetId]);

  useEffect(() => {
    if (!planLimits.allowPdfPlans) return;
    const fetchHistory = async () => {
      const data = (await plansApi.listDiet(profileId, 6)) as Array<{
        id: string;
        created_at: string;
        pet_name: string | null;
        plan_data: DietPlanResult;
        form_snapshot: typeof initialDietForm;
      }>;
      if (data) {
        setHistories(
          data.map((record) => ({
            id: record.id,
            created_at: record.created_at,
            pet_name: record.pet_name,
            plan_data: record.plan_data,
            form_snapshot: record.form_snapshot ?? initialDietForm,
          })),
        );
      }
    };
    fetchHistory();
  }, [planLimits.allowPdfPlans, profileId]);

  const handleChange = (key: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handlePetPresetChange = (value: string) => {
    setSelectedPetId(value);
    if (value === "manual") {
      return;
    }
    const preset = pets.find((pet) => pet.id === value);
    if (!preset) return;
    setFormData((prev) => ({
      ...prev,
      name: preset.name,
      species: petTypeToSpeciesOption(preset.type),
      breed: preset.breed,
      age: deriveMonthsValueFromAge(preset.age),
      conditions: preset.notes ?? prev.conditions,
    }));
  };

  const handleGenerate = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGenerating(true);

    setTimeout(() => {
      const friendlyName = formData.name || "your companion";
      const descriptor = formData.species ? `${formData.species.toLowerCase()} partner` : "pet";
      const generatedPlan: DietPlanResult = {
        summary: `Template outline for ${friendlyName} (${descriptor}): nutrient ratios, portion sizes, and any supplements must be confirmed by a licensed veterinarian for your pet's species and health history.`,
        macros: [
          {
            label: "Species-Appropriate Protein",
            value: "Vet Review",
            detail: "Protein source and percentage vary widely across carnivores, omnivores, and herbivores.",
          },
          {
            label: "Balanced Fats",
            value: "Vet Review",
            detail: "Essential fatty acid ratios depend on species, age, and pancreatic/GI history.",
          },
          {
            label: "Carbohydrates / Forage",
            value: "Vet Review",
            detail: "Digestible carbs or hay/forage proportions should match species biology.",
          },
          {
            label: "Fiber & Micronutrients",
            value: "Vet Review",
            detail: "Vitamins, minerals, and fiber require complete-diet formulation review.",
          },
        ],
        meals: [
          {
            title: "Morning Routine (Template)",
            description: "Consistent feeding window using a vet-approved base diet.",
            items: [
              "Measured portion of species-appropriate complete diet",
              "Fresh, clean water check",
              "Log appetite and stool consistency before adjustments",
            ],
          },
          {
            title: "Midday Sustain (Template)",
            description: "Portion-controlled enrichment without exceeding daily calories.",
            items: [
              "Portion reserved from daily food allowance for puzzle feeders",
              "Vet-approved, species-safe single-ingredient treat (if appropriate)",
              "Quiet digestion rest period after active play",
            ],
          },
          {
            title: "Evening Recovery (Template)",
            description: "Steady evening meal and hydration check.",
            items: [
              "Measured evening portion per veterinary caloric target",
              "Any prescribed medications or supplements only as directed by your vet",
              "Avoid unvetted herbs, broths, or dairy/milk additives without vet approval",
            ],
          },
        ],
        hydration:
          "Ensure continuous access to clean, fresh water. Fluid intake targets vary by species, diet moisture, and kidney/cardiac status—confirm targets with your veterinarian.",
        tips: [
          "[VET REVIEW REQUIRED] Have a veterinarian or board-certified veterinary nutritionist review this template before changing your pet's diet.",
          "Transition any approved food gradually over 5-7 days to monitor for GI upset.",
          "Do not introduce botanicals, essential oils, raw diets, or supplements without veterinary guidance.",
        ],
      };
      setPlan(generatedPlan);
      const entry = {
        id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Date.now().toString(),
        created_at: new Date().toISOString(),
        pet_name: formData.name || null,
        plan_data: generatedPlan,
        form_snapshot: formData,
      };
      setHistories((prev) => [entry, ...prev].slice(0, 6));
      setIsSaving(true);
      plansApi
        .saveDiet(profileId, {
          pet_name: formData.name || null,
          plan_data: generatedPlan,
          form_snapshot: formData,
        })
        .finally(() => setIsSaving(false));
      setGenerating(false);
    }, 800);
  };

  const handleExportPdf = async () => {
    if (!plan) return;
    const { jsPDF } = await import("jspdf");
    const logoData = await loadLogoDataUrl();
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 18;

    const primary: [number, number, number] = [30, 35, 70];
    const accent: [number, number, number] = [210, 65, 40];
    const muted: [number, number, number] = [60, 60, 60];

    let y = drawPdfReportHeader(
      doc,
      logoData,
      "Template Planner (Demo - Vet Review Required)",
      margin,
      26,
    );

    const checkPageBreak = () => {
      if (y > 275) {
        doc.addPage();
        y = 26;
      }
    };

    const addDivider = (offset = 10) => {
      doc.setDrawColor(210, 210, 210);
      doc.line(margin, y, pageWidth - margin, y);
      y += offset;
    };

    const addHeading = (
      text: string,
      size = 16,
      color: [number, number, number] = primary,
      bold = true,
      topGap = 0,
    ) => {
      y += topGap;
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setTextColor(...color);
      doc.setFontSize(size);
      doc.text(text, margin, y);
      y += size > 16 ? 10 : 8;
      checkPageBreak();
    };

    const addParagraph = (
      text: string,
      size = 11.5,
      color: [number, number, number] = primary,
    ) => {
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...color);
      doc.setFontSize(size);
      const lines = doc.splitTextToSize(normalizePdfText(text), pageWidth - margin * 2) as string[];
      lines.forEach((line) => {
        doc.text(line, margin, y);
        y += 6;
        checkPageBreak();
      });
      y += 2;
    };

    const addBullets = (items: string[]) => {
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...primary);
      doc.setFontSize(11);
      items.forEach((item) => {
        const clean = normalizePdfText(item);
        const lines = doc.splitTextToSize(clean, pageWidth - margin * 2 - 6) as string[];
        doc.text(`- ${lines[0]}`, margin, y);
        lines.slice(1).forEach((ln) => {
          y += 6;
          doc.text(ln, margin + 6, y);
        });
        y += 8;
        checkPageBreak();
      });
    };

    // Patient summary band (two rows to surface age/weight cleanly)
    const bandHeight = 76;
    const bandWidth = pageWidth - margin * 2;
    doc.setDrawColor(225, 230, 238);
    doc.setFillColor(248, 249, 252);
    doc.roundedRect(margin, y, bandWidth, bandHeight, 12, 12, "FD");

    const row1 = [
      { label: "Patient", value: formData.name || "Not specified" },
      { label: "Species", value: formData.species || "Not specified" },
      { label: "Breed", value: formData.breed || "Not specified" },
    ];
    const row2 = [
      { label: "Age", value: formData.age ? `${formData.age} mo` : "Not specified" },
      { label: "Weight", value: formData.weight ? `${formData.weight} kg` : "Not specified" },
      { label: "Activity", value: formData.activity || "Not specified" },
    ];

    const drawRow = (items: { label: string; value: string }[], rowY: number) => {
      const colWidth = (bandWidth - 24) / items.length;
      items.forEach((item, idx) => {
        const x = margin + 16 + idx * colWidth;
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...primary);
        doc.setFontSize(11.5);
        doc.text(item.label, x, rowY);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...muted);
        doc.setFontSize(11.3);
        const valueLines = doc.splitTextToSize(item.value, colWidth - 10) as string[];
        doc.text(valueLines, x, rowY + 8);
      });
    };

    drawRow(row1, y + 18);
    // subtle separator line between rows
    doc.setDrawColor(220, 225, 232);
    doc.line(margin + 12, y + 32, margin + bandWidth - 12, y + 32);
    drawRow(row2, y + 46);
    y += bandHeight + 8;

    // Sections
    addHeading("Assessment & Goal", 13, primary, true);
    addParagraph(plan.summary);
    addDivider();

    addHeading("Macro Targets", 13, primary, true);
    addBullets(plan.macros.map((m) => `${m.label} (${m.value}): ${m.detail}`));
    addDivider();

    addHeading("Daily Feeding Protocol", 13, primary, true);
    plan.meals.forEach((meal) => {
      addHeading(meal.title, 12, accent, true);
      addParagraph(meal.description, 11, muted);
      addBullets(meal.items);
    });
    addDivider();

    addHeading("Hydration", 13, primary, true);
    addParagraph(plan.hydration, 11, muted);

    addHeading("Monitoring & Follow-up", 13, primary, true);
    addBullets(plan.tips);

    // Disclaimer
    y += 4;
    addDivider(12);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(...accent);
    doc.text("IMPORTANT VETERINARY DISCLAIMER", margin + 4, y);
    y += 8;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...muted);
    doc.setFontSize(9.5);
    const disclaimer =
      "This report is generated from a deterministic educational wellness template based on data provided by the user (not live AI inference). It is intended for educational and wellness planning purposes only and is not a medical diagnosis or prescription. Always consult your veterinarian before making significant changes to your pet's health regime.";
    doc.text(doc.splitTextToSize(disclaimer, pageWidth - margin * 2), margin, y);
    y += 14;

    // Footer
    const pageInfo = `PetOWK Open Source | Page ${doc.getCurrentPageInfo().pageNumber} of ${doc.getNumberOfPages()} | ${SITE_CONFIG.appDomain}`;
    doc.setFontSize(8.5);
    doc.setTextColor(120, 120, 120);
    doc.text(pageInfo, pageWidth / 2 - doc.getTextWidth(pageInfo) / 2, y);

    doc.save(`petowk-diet-plan-${sanitizeFileName(formData.name || "pet")}.pdf`);
  };

  if (!planLimits.allowPdfPlans) {
    return (
      <div className="min-h-screen bg-muted/20 px-4 py-16">
        <Card className="mx-auto max-w-xl p-8 text-center">
          <CardHeader>
            <CardTitle>Upgrade to Guardian</CardTitle>
            <CardDescription>
              PDF health plans are available on Guardian or The Pack. Upgrade to unlock diet, exercise, and mental
              health plans.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="rounded-full">
              <Link to="/#pricing">View plans</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="bg-[var(--hero-gradient)]/30 py-16">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.4em] text-muted-foreground">
            Template Wellness Planner (Demo)
          </p>
          <h1 className="mt-2 text-4xl font-bold text-foreground">Diet Plan Generator</h1>
          <p className="mt-3 max-w-3xl text-lg text-muted-foreground">
            Template-based meal planning outline (not live AI inference). Use this structured worksheet with your
            veterinarian to confirm species-appropriate calories, nutrients, and sensitivities.
          </p>
        </div>

        {histories.length > 0 && (
          <Card className="rounded-[2rem] border border-border/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-foreground">Recent plans</CardTitle>
              <CardDescription>Plans persist in your account database so you can revisit or re-export anytime.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {histories.map((entry) => (
                <div key={entry.id} className="rounded-2xl border border-border/60 bg-[var(--card-gradient)] p-4">
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>{entry.pet_name ?? "Unnamed companion"}</span>
                    <span>{new Date(entry.created_at).toLocaleString()}</span>
                  </div>
                  <p className="mt-2 text-base font-semibold text-foreground">
                    {entry.plan_data.summary.slice(0, 80)}...
                  </p>
                  <div className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
                    <span>{entry.form_snapshot.species || "Species not set"}</span>
                    <span>
                      {entry.form_snapshot.age ? `${entry.form_snapshot.age} mo` : "Age not set"}
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <div className="grid gap-3 rounded-[2rem] border border-border/60 bg-white/70 p-4 shadow-lg shadow-[var(--accent-glow)] sm:grid-cols-3">
          {wellnessTools.map((tool) => {
            const isActive = "active" in tool && tool.active;
            return (
              <Link
                key={tool.title}
                to={tool.to}
                className={`rounded-[1.6rem] border px-4 py-5 text-left transition ${
                  isActive
                    ? "border-primary/70 bg-gradient-to-b from-white to-primary/5 shadow-md"
                    : "border-border/70 bg-white/60 text-muted-foreground"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`rounded-2xl p-3 ${isActive ? "bg-primary/10 text-primary" : "bg-muted text-foreground/80"}`}>
                    <tool.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-foreground">{tool.title}</p>
                    <p className="text-sm">{tool.description}</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <Card className="rounded-[2rem] border border-border/60 bg-white/80 shadow-xl">
          <CardHeader className="space-y-2 border-b border-border/60">
            <CardTitle className="text-2xl font-semibold text-foreground">Create a template diet outline for your pet</CardTitle>
            <CardDescription>Fill in wellness basics to format a structured diet worksheet for veterinary review.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 sm:p-8">
            <form className="space-y-8" onSubmit={handleGenerate}>
              {pets.length > 0 && (
                <div className="space-y-2 rounded-2xl border border-dashed border-border/70 bg-white/70 p-4">
                  <Label>Use saved pet (optional)</Label>
                  <Select value={selectedPetId} onValueChange={handlePetPresetChange}>
                    <SelectTrigger className="rounded-2xl border-2 border-border/60 bg-white/80 py-6">
                      <SelectValue placeholder="Choose a saved pet" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual entry</SelectItem>
                      {pets.map((pet) => (
                        <SelectItem key={pet.id} value={pet.id}>
                          {formatPetOptionLabel(pet)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Selecting a saved pet pre-fills name, species, breed, and age. You can still adjust any field below.
                  </p>
                </div>
              )}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Pet Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Max, Luna"
                    value={formData.name}
                    onChange={(event) => handleChange("name", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Species</Label>
                  <Select value={formData.species} onValueChange={(value) => handleChange("species", value)}>
                    <SelectTrigger className="rounded-2xl border-2 border-border/60 bg-white/80 py-6">
                      <SelectValue placeholder="Select species" />
                    </SelectTrigger>
                    <SelectContent>
                      {speciesOptions.map((species) => (
                        <SelectItem key={species} value={species}>
                          {species}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="breed">Breed</Label>
                  <Input
                    id="breed"
                    placeholder="e.g., Golden Retriever, Persian"
                    value={formData.breed}
                    onChange={(event) => handleChange("breed", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Activity Level</Label>
                  <Select value={formData.activity} onValueChange={(value) => handleChange("activity", value)}>
                    <SelectTrigger className="rounded-2xl border-2 border-border/60 bg-white/80 py-6">
                      <SelectValue placeholder="Select activity level" />
                    </SelectTrigger>
                    <SelectContent>
                      {activityLevels.map((level) => (
                        <SelectItem key={level} value={level}>
                          {level}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="age">Age (months)</Label>
                  <Input
                    id="age"
                    type="number"
                    min="0"
                    placeholder="e.g., 24"
                    value={formData.age}
                    onChange={(event) => handleChange("age", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="e.g., 15.5"
                    value={formData.weight}
                    onChange={(event) => handleChange("weight", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="conditions">Health Conditions</Label>
                  <Textarea
                    id="conditions"
                      placeholder="Any known health conditions, medications, or concerns..."
                    value={formData.conditions}
                    onChange={(event) => handleChange("conditions", event.target.value)}
                    className="min-h-[110px] rounded-3xl border-2 border-border/60 bg-white/80"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="diet">Current Diet</Label>
                  <Textarea
                    id="diet"
                    placeholder="e.g., dry kibble, raw food, mixed"
                    value={formData.currentDiet}
                    onChange={(event) => handleChange("currentDiet", event.target.value)}
                    className="min-h-[110px] rounded-3xl border-2 border-border/60 bg-white/80"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="allergies">Allergies or sensitivities</Label>
                  <Input
                    id="allergies"
                    placeholder="e.g., chicken, dairy, grains"
                    value={formData.allergies}
                    onChange={(event) => handleChange("allergies", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={generating || isSaving}
                className="w-full rounded-full bg-secondary px-6 py-6 text-base font-semibold text-secondary-foreground shadow-lg hover:bg-secondary/90"
              >
                {generating ? "Building plan..." : isSaving ? "Saving plan..." : "Generate Diet Plan"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {plan && (
          <Card className="rounded-[2rem] border border-border/60 bg-[var(--card-gradient)] shadow-xl">
            <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <CardTitle className="text-2xl font-semibold text-foreground">Personalized outline</CardTitle>
                <CardDescription>{plan.summary}</CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                className="rounded-full border-border px-5 py-5 text-sm font-semibold"
                onClick={handleExportPdf}
              >
                <FileDown className="mr-2 h-4 w-4" />
                Export PDF
              </Button>
            </CardHeader>
            <CardContent className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {plan.macros.map((macro) => (
                  <div key={macro.label} className="rounded-2xl border border-border/60 bg-white/80 p-4">
                    <p className="text-sm font-semibold text-muted-foreground">{macro.label}</p>
                    <p className="text-3xl font-bold text-foreground">{macro.value}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{macro.detail}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {plan.meals.map((meal) => (
                  <div key={meal.title} className="rounded-2xl border border-border/60 bg-white/90 p-5">
                    <p className="text-sm font-semibold text-primary/80">{meal.title}</p>
                    <p className="text-base font-semibold text-foreground">{meal.description}</p>
                    <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                      {meal.items.map((item) => (
                        <li key={item} className="flex gap-2">
                          <span className="text-primary">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-border/60 bg-white/90 p-5">
                <p className="text-sm font-semibold text-primary/80">Hydration</p>
                <p className="mt-1 text-base text-foreground">{plan.hydration}</p>
              </div>

              <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-5">
                <p className="text-sm font-semibold text-primary">Actionable tips</p>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  {plan.tips.map((tip) => (
                    <li key={tip} className="flex gap-2">
                      <span className="text-primary">↺</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
          <p className="font-semibold">Important Disclaimer</p>
          <p className="mt-1">
            This template planner does not use live AI inference and does not replace licensed veterinary care.
            Information provided is for educational planning only. Consult your veterinarian for diagnostics, emergency
            care, or before adjusting diets, medications, or supplements.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DietPlan;
