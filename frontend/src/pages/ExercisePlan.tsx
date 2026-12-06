import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Dumbbell, UtensilsCrossed, Brain, Activity, Sunrise, Moon, Timer, FileDown } from "lucide-react";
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
  },
  {
    icon: Dumbbell,
    title: "Exercise Plans",
    description: "Build guided movement routines",
    to: "/wellness/exercise-plan",
    active: true,
  },
  {
    icon: Brain,
    title: "Mental Health",
    description: "Support emotional wellbeing",
    to: "/wellness/mental-health",
  },
] as const;

const speciesOptions = ["Dog", "Cat", "Horse", "Bird", "Rabbit", "Small mammal", "Exotic / Other"] as const;
const intensityLevels = ["Therapeutic / Rehab", "Everyday balance", "High energy", "Performance / Working"] as const;
const goalOptions = ["Weight control", "Strength & mobility", "Cardio endurance", "Cognitive enrichment"] as const;

type ExercisePlanResult = {
  summary: string;
  warmup: string;
  blocks: { title: string; duration: string; description: string; drills: string[] }[];
  recovery: string;
  monitoring: string;
  notes: string[];
};

type ExercisePlanHistory = {
  id: string;
  created_at: string;
  pet_name: string | null;
  plan_data: ExercisePlanResult;
  form_snapshot: typeof initialExerciseForm;
};

const initialExerciseForm = {
  name: "",
  species: "",
  age: "",
  weight: "",
  breed: "",
  intensity: "",
  goal: "",
  restrictions: "",
  favoritePlay: "",
  environment: "",
};

const DEFAULT_PROFILE_ID = SITE_CONFIG.defaultProfileId;

const ExercisePlan = () => {
  const [generating, setGenerating] = useState(false);
  const [plan, setPlan] = useState<ExercisePlanResult | null>(null);
  const [formData, setFormData] = useState(initialExerciseForm);
  const [selectedPetId, setSelectedPetId] = useState("manual");
  const { user } = useAuth();
  const { profile } = useUserProfile();
  const profileId = user?.id ?? DEFAULT_PROFILE_ID;
  const planLimits = getPlanLimits(normalizePlanName(profile?.plan));
  const { pets } = usePetProfiles();
  const [histories, setHistories] = useState<ExercisePlanHistory[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (selectedPetId !== "manual" && !pets.some((pet) => pet.id === selectedPetId)) {
      setSelectedPetId("manual");
    }
  }, [pets, selectedPetId]);

  useEffect(() => {
    if (!planLimits.allowPdfPlans) return;
    const fetchHistory = async () => {
      const data = (await plansApi.listExercise(profileId, 6)) as Array<{
        id: string;
        created_at: string;
        pet_name: string | null;
        plan_data: ExercisePlanResult;
        form_snapshot: typeof initialExerciseForm;
      }>;
      if (data) {
        setHistories(
          data.map((record) => ({
            id: record.id,
            created_at: record.created_at,
            pet_name: record.pet_name,
            plan_data: record.plan_data,
            form_snapshot: record.form_snapshot ?? initialExerciseForm,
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
    if (value === "manual") return;
    const preset = pets.find((pet) => pet.id === value);
    if (!preset) return;
    setFormData((prev) => ({
      ...prev,
      name: preset.name,
      species: petTypeToSpeciesOption(preset.type),
      breed: preset.breed,
      age: deriveMonthsValueFromAge(preset.age),
      restrictions: preset.notes ?? prev.restrictions,
    }));
  };

  const handleGenerate = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGenerating(true);

    setTimeout(() => {
      const subject = formData.name ? `${formData.name}'s` : "Your pet's";
      const generatedPlan: ExercisePlanResult = {
        summary: `Template movement outline for ${subject} (${formData.intensity || "everyday balance"} profile). Exercise duration, surface type, and intensity must be reviewed by a veterinarian for your pet's species, age, and medical history.`,
        warmup:
          "2-5 minutes of gentle, low-impact acclimation appropriate to your pet's species before active movement.",
        blocks: [
          {
            title: "Low-Impact Mobility (Template)",
            duration: "Vet-Approved",
            description: "Gentle range-of-motion and posture work matched to joint and medical notes.",
            drills: [
              "Controlled slow walking or species-appropriate exploration on non-slip surfaces",
              "Short, supervised balance or targeting cues if cleared by a veterinarian",
            ],
          },
          {
            title: "Paced Activity (Template)",
            duration: "Vet-Approved",
            description: "Duration and intensity must be scaled to species, age, fitness, and climate.",
            drills: [
              "Short play or movement intervals with frequent rest breaks",
              "Stop immediately if panting heavily, limping, or showing fatigue",
            ],
          },
          {
            title: "Mental Enrichment (Template)",
            duration: "5-10 min",
            description: "Low-strain cognitive stimulation to complement physical activity.",
            drills: [
              "Species-safe foraging or puzzle toy",
              "Calm scent or target training",
            ],
          },
        ],
        recovery:
          "Gradual cool-down rest and access to fresh water. Avoid giving unvetted electrolyte broths or dairy additives without veterinary guidance.",
        monitoring:
          "Monitor breathing rate, gait, appetite, and delayed stiffness after activity. Contact a veterinarian if distress or lameness persists.",
        notes: [
          "[VET REVIEW REQUIRED] Confirm activity intensity and duration with your veterinarian, especially for puppies/kittens, seniors, brachycephalic breeds, horses, birds, or exotic pets.",
          "Avoid hot pavement, extreme humidity, and slippery flooring.",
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
        .saveExercise(profileId, {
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
    let y = drawPdfReportHeader(
      doc,
      logoData,
      "Template Planner (Demo - Vet Review Required)",
      margin,
    );

    const checkPageBreak = () => {
      if (y > 280) {
        doc.addPage();
        y = 24;
      }
    };

    const addParagraph = (text: string) => {
      const lines = doc.splitTextToSize(normalizePdfText(text), pageWidth - margin * 2) as string[];
      lines.forEach((line) => {
        doc.text(line, margin, y);
        y += 6;
        checkPageBreak();
      });
      y += 2;
    };

    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 35, 70);
    doc.setFontSize(16);
    doc.text("Exercise Plan", margin, y);
    y += 10;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    doc.setFontSize(11);
    [
      `Pet: ${formData.name || "Not specified"}`,
      `Species: ${formData.species || "Not specified"}`,
      `Breed: ${formData.breed || "Not specified"}`,
      `Age (months): ${formData.age || "Not specified"}`,
      `Goal: ${formData.goal || "Not specified"}`,
      `Intensity: ${formData.intensity || "Not specified"}`,
    ].forEach((line) => addParagraph(line));

    addParagraph(plan.summary);

    doc.setFontSize(14);
    doc.text("Warmup", margin, y);
    y += 8;
    doc.setFontSize(12);
    addParagraph(plan.warmup);

    doc.setFontSize(14);
    doc.text("Training Blocks", margin, y);
    y += 8;
    doc.setFontSize(12);
    plan.blocks.forEach((block) => {
      addParagraph(`${block.title} (${block.duration}) - ${block.description}`);
      block.drills.forEach((drill) => addParagraph(`- ${drill}`));
      y += 2;
    });

    doc.setFontSize(14);
    doc.text("Monitoring", margin, y);
    y += 8;
    doc.setFontSize(12);
    addParagraph(plan.monitoring);

    doc.setFontSize(14);
    doc.text("Recovery", margin, y);
    y += 8;
    doc.setFontSize(12);
    addParagraph(plan.recovery);

    doc.setFontSize(14);
    doc.text("Ongoing Notes", margin, y);
    y += 8;
    doc.setFontSize(12);
    plan.notes.forEach((note) => addParagraph(`- ${note}`));

    y += 4;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("DISCLAIMER", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    addParagraph(
      "Generated from a deterministic educational template (not live AI inference). Consult a licensed veterinarian before starting or modifying any exercise routine.",
    );

    doc.save(`petowk-exercise-plan-${sanitizeFileName(formData.name || "pet")}.pdf`);
  };

  if (!planLimits.allowPdfPlans) {
    return (
      <div className="min-h-screen bg-muted/20 px-4 py-16">
        <Card className="mx-auto max-w-xl p-8 text-center">
          <CardHeader>
            <CardTitle>Upgrade to Guardian</CardTitle>
            <CardDescription>
              PDF health plans are available on Guardian or The Pack. Upgrade to unlock exercise routines and exports.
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
          <h1 className="mt-2 text-4xl font-bold text-foreground">Exercise Plan Generator</h1>
          <p className="mt-3 max-w-3xl text-lg text-muted-foreground">
            Template-based activity planning worksheet (not live AI inference). Review exercise duration, mobility
            limits, and medical notes with your veterinarian before starting a routine.
          </p>
        </div>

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
            <CardTitle className="text-2xl font-semibold text-foreground">Define your pet’s activity profile</CardTitle>
            <CardDescription>Movement targets adjust based on age, weight, and any medical notes.</CardDescription>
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
                    Loading a pet pre-fills essential profile details while keeping the rest editable.
                  </p>
                </div>
              )}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Pet Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Nova, Milo"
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
                  <Label htmlFor="breed">Breed / type</Label>
                  <Input
                    id="breed"
                    placeholder="e.g., Border Collie, Maine Coon"
                    value={formData.breed}
                    onChange={(event) => handleChange("breed", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Intensity profile</Label>
                  <Select value={formData.intensity} onValueChange={(value) => handleChange("intensity", value)}>
                    <SelectTrigger className="rounded-2xl border-2 border-border/60 bg-white/80 py-6">
                      <SelectValue placeholder="Select intensity" />
                    </SelectTrigger>
                    <SelectContent>
                      {intensityLevels.map((level) => (
                        <SelectItem key={level} value={level}>
                          {level}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Primary goal</Label>
                  <Select value={formData.goal} onValueChange={(value) => handleChange("goal", value)}>
                    <SelectTrigger className="rounded-2xl border-2 border-border/60 bg-white/80 py-6">
                      <SelectValue placeholder="Choose goal" />
                    </SelectTrigger>
                    <SelectContent>
                      {goalOptions.map((goal) => (
                        <SelectItem key={goal} value={goal}>
                          {goal}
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
                    placeholder="e.g., 30"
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
                    placeholder="e.g., 20.5"
                    value={formData.weight}
                    onChange={(event) => handleChange("weight", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="restrictions">Medical notes or restrictions</Label>
                  <Textarea
                    id="restrictions"
                    placeholder="e.g., hip dysplasia, heart murmur, heat sensitivity"
                    value={formData.restrictions}
                    onChange={(event) => handleChange("restrictions", event.target.value)}
                    className="min-h-[110px] rounded-3xl border-2 border-border/60 bg-white/80"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="favorite">Preferred play or enrichment</Label>
                  <Textarea
                    id="favorite"
                    placeholder="e.g., scent work, agility, swimming, flirt pole"
                    value={formData.favoritePlay}
                    onChange={(event) => handleChange("favoritePlay", event.target.value)}
                    className="min-h-[110px] rounded-3xl border-2 border-border/60 bg-white/80"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="environment">Environment / climate notes</Label>
                  <Input
                    id="environment"
                    placeholder="e.g., indoor apartment, humid tropics, snowy winters"
                    value={formData.environment}
                    onChange={(event) => handleChange("environment", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={generating || isSaving}
                className="w-full rounded-full bg-secondary px-6 py-6 text-base font-semibold text-secondary-foreground shadow-lg hover:bg-secondary/90"
              >
                {generating ? "Assembling routine..." : isSaving ? "Saving plan..." : "Generate Exercise Plan"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {plan && (
          <Card className="rounded-[2rem] border border-border/60 bg-[var(--card-gradient)] shadow-xl">
            <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <CardTitle className="text-2xl font-semibold text-foreground">Personalized movement stack</CardTitle>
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
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="rounded-2xl border border-border/60 bg-white/90 p-5">
                  <div className="flex items-center gap-2 text-primary">
                    <Sunrise className="h-5 w-5" />
                    <p className="text-sm font-semibold uppercase">Warmup</p>
                  </div>
                  <p className="mt-2 text-base text-foreground">{plan.warmup}</p>
                </div>
                <div className="rounded-2xl border border-border/60 bg-white/90 p-5">
                  <div className="flex items-center gap-2 text-primary">
                    <Timer className="h-5 w-5" />
                    <p className="text-sm font-semibold uppercase">Monitoring</p>
                  </div>
                  <p className="mt-2 text-base text-foreground">{plan.monitoring}</p>
                </div>
                <div className="rounded-2xl border border-border/60 bg-white/90 p-5">
                  <div className="flex items-center gap-2 text-primary">
                    <Moon className="h-5 w-5" />
                    <p className="text-sm font-semibold uppercase">Recovery</p>
                  </div>
                  <p className="mt-2 text-base text-foreground">{plan.recovery}</p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {plan.blocks.map((block) => (
                  <div key={block.title} className="rounded-2xl border border-border/60 bg-white/95 p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-primary/80">{block.title}</p>
                      <span className="text-xs font-semibold text-muted-foreground">{block.duration}</span>
                    </div>
                    <p className="mt-1 text-base font-semibold text-foreground">{block.description}</p>
                    <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                      {block.drills.map((drill) => (
                        <li key={drill} className="flex gap-2">
                          <Activity className="mt-0.5 h-4 w-4 text-primary" />
                          <span>{drill}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-5">
                <p className="text-sm font-semibold text-primary">Ongoing notes</p>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  {plan.notes.map((note) => (
                    <li key={note} className="flex gap-2">
                      <span className="text-primary">↺</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
          <p className="font-semibold">Movement Disclaimer</p>
          <p className="mt-1">
            Exercise insights are educational and should be cleared with your veterinarian or certified rehab specialist. Stop
            activity immediately if your animal shows distress, lameness, or abnormal vitals.
          </p>
        </div>

        {histories.length > 0 && (
          <Card className="rounded-[2rem] border border-border/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-foreground">Recent exercise protocols</CardTitle>
              <CardDescription>Stored securely in your account database for quick reference.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {histories.map((entry) => (
                <div key={entry.id} className="rounded-2xl border border-border/60 bg-[var(--card-gradient)] p-4">
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>{entry.pet_name ?? "Unnamed companion"}</span>
                    <span>{new Date(entry.created_at).toLocaleString()}</span>
                  </div>
                  <p className="mt-2 text-base font-semibold text-foreground">
                    Goal: {entry.form_snapshot.goal || "Not specified"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {entry.plan_data.summary.slice(0, 90)}...
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default ExercisePlan;
