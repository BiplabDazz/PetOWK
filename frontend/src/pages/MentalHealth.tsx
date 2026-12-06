import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Brain, UtensilsCrossed, Dumbbell, Coffee, Moon, MessageCircleHeart, FileDown } from "lucide-react";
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
  },
  {
    icon: Brain,
    title: "Mental Health",
    description: "Support emotional wellbeing",
    to: "/wellness/mental-health",
    active: true,
  },
] as const;

const speciesOptions = ["Dog", "Cat", "Bird", "Horse", "Rabbit", "Small mammal", "Exotic / Other"] as const;
const temperamentOptions = ["Calm observer", "Sensitive / anxious", "High-energy explorer", "Reactive or fearful"] as const;
const stressSignals = ["Vocalization", "Pacing", "Refusal to eat", "Self-grooming", "Aggression", "Hiding"] as const;

type SupportPlan = {
  summary: string;
  morning: string[];
  midDay: string[];
  evening: string[];
  interventions: { title: string; detail: string }[];
  monitoring: string;
  escalation: string;
};

type MentalPlanHistory = {
  id: string;
  created_at: string;
  pet_name: string | null;
  plan_data: SupportPlan;
  form_snapshot: typeof initialMentalForm;
};
const initialMentalForm = {
  name: "",
  species: "",
  age: "",
  temperament: "",
  primaryTriggers: "",
  environment: "",
  routineChanges: "",
  socialization: "",
  medications: "",
  sleepQuality: "",
  stressSignal: "",
};

const DEFAULT_PROFILE_ID = SITE_CONFIG.defaultProfileId;

const MentalHealth = () => {
  const [generating, setGenerating] = useState(false);
  const [plan, setPlan] = useState<SupportPlan | null>(null);
  const [formData, setFormData] = useState(initialMentalForm);
  const [selectedPetId, setSelectedPetId] = useState("manual");
  const { user } = useAuth();
  const { profile } = useUserProfile();
  const profileId = user?.id ?? DEFAULT_PROFILE_ID;
  const planLimits = getPlanLimits(normalizePlanName(profile?.plan));
  const { pets } = usePetProfiles();
  const [histories, setHistories] = useState<MentalPlanHistory[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (selectedPetId !== "manual" && !pets.some((pet) => pet.id === selectedPetId)) {
      setSelectedPetId("manual");
    }
  }, [pets, selectedPetId]);

  useEffect(() => {
    if (!planLimits.allowPdfPlans) return;
    const fetchHistory = async () => {
      const data = (await plansApi.listMental(profileId, 6)) as Array<{
        id: string;
        created_at: string;
        pet_name: string | null;
        plan_data: SupportPlan;
        form_snapshot: typeof initialMentalForm;
      }>;
      if (data) {
        setHistories(
          data.map((record) => ({
            id: record.id,
            created_at: record.created_at,
            pet_name: record.pet_name,
            plan_data: record.plan_data,
            form_snapshot: record.form_snapshot ?? initialMentalForm,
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
      age: deriveMonthsValueFromAge(preset.age),
      primaryTriggers: preset.notes ?? prev.primaryTriggers,
    }));
  };

  const handleGenerate = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGenerating(true);
    setTimeout(() => {
      const petName = formData.name || "your pet";
      const generatedPlan: SupportPlan = {
        summary: `Template calm-care worksheet for ${petName} (not live AI inference). Behavioral triggers, diffusers, and calming aids must be reviewed with a veterinarian or credentialed behaviorist.`,
        morning: [
          "Predictable feeding and gentle sensory enrichment appropriate for your pet's species.",
          "Low-stress environmental check (quiet resting zone, safe hiding spots, natural light).",
          "Brief positive-reinforcement routine to anchor the morning schedule.",
        ],
        midDay: [
          "Species-safe puzzle or foraging activity to channel nervous energy.",
          "Short 2-minute confidence-building training with high-value, vet-safe rewards.",
          "Observe and log any pacing, vocalization, or withdrawal triggers.",
        ],
        evening: [
          "Quiet decompression space away from household noise and sudden stimuli.",
          "Gentle, consensual interaction (only if your pet initiates or enjoys touch).",
          "Avoid essential oil diffusers (such as lavender/tea tree) or unvetted herbal remedies, which can be toxic to cats, birds, and small mammals.",
        ],
        interventions: [
          {
            title: "Trigger management",
            detail: "Reduce exposure to known stressors and create a predictable safe retreat.",
          },
          {
            title: "Handling consistency",
            detail: "Align household members on calm, low-pressure handling cues.",
          },
          {
            title: "Vet-approved toolkit [VET REVIEW REQUIRED]",
            detail: "Consult a veterinarian before using calming supplements, pheromone products, or prescription behavior medications.",
          },
        ],
        monitoring:
          "Track appetite, sleep patterns, elimination habits, and stress signal frequency daily.",
        escalation:
          "[VET REVIEW REQUIRED] Sudden behavioral shifts, persistent distress, self-injury, or aggression can indicate underlying pain or medical illness—contact a licensed veterinarian promptly.",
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
        .saveMental(profileId, {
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
    doc.text("Mental Health Plan", margin, y);
    y += 10;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    doc.setFontSize(11);
    [
      `Pet: ${formData.name || "Not specified"}`,
      `Species: ${formData.species || "Not specified"}`,
      `Age (months): ${formData.age || "Not specified"}`,
      `Temperament: ${formData.temperament || "Not specified"}`,
      `Primary stress signal: ${formData.stressSignal || "Not specified"}`,
    ].forEach((line) => addParagraph(line));

    addParagraph(plan.summary);

    const addList = (title: string, entries: string[]) => {
      doc.setFontSize(14);
      doc.text(title, margin, y);
      y += 8;
      doc.setFontSize(12);
      entries.forEach((entry) => addParagraph(`- ${entry}`));
    };

    addList("Morning Rituals", plan.morning);
    addList("Midday Resets", plan.midDay);
    addList("Evening Wind-down", plan.evening);

    doc.setFontSize(14);
    doc.text("Interventions", margin, y);
    y += 8;
    doc.setFontSize(12);
    plan.interventions.forEach((item) => addParagraph(`${item.title}: ${item.detail}`));

    doc.setFontSize(14);
    doc.text("Monitoring", margin, y);
    y += 8;
    doc.setFontSize(12);
    addParagraph(plan.monitoring);

    doc.setFontSize(14);
    doc.text("Escalation guidance", margin, y);
    y += 8;
    doc.setFontSize(12);
    addParagraph(plan.escalation);

    y += 4;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("DISCLAIMER", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    addParagraph(
      "Generated from a deterministic educational template (not live AI inference). Consult a licensed veterinarian or credentialed behaviorist before acting on behavioral guidance.",
    );

    doc.save(`petowk-mental-support-${sanitizeFileName(formData.name || "pet")}.pdf`);
  };

  if (!planLimits.allowPdfPlans) {
    return (
      <div className="min-h-screen bg-muted/20 px-4 py-16">
        <Card className="mx-auto max-w-xl p-8 text-center">
          <CardHeader>
            <CardTitle>Upgrade to Guardian</CardTitle>
            <CardDescription>
              PDF health plans are available on Guardian or The Pack. Upgrade to unlock mental health support plans.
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
          <h1 className="mt-2 text-4xl font-bold text-foreground">Pet Mental Health &amp; Support</h1>
          <p className="mt-3 max-w-3xl text-lg text-muted-foreground">
            Template-based calm-care worksheet (not live AI inference). Use this structured checklist to track
            triggers and consult a veterinarian or behaviorist before trying new interventions.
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
            <CardTitle className="text-2xl font-semibold text-foreground">Tell us about your pet’s emotional profile</CardTitle>
            <CardDescription>We map triggers, routines, and sensory inputs into a calm-care script.</CardDescription>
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
                    Selecting a pet brings in their baseline species, age, and notes to inform the calm-care plan.
                  </p>
                </div>
              )}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Pet Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Willow, Atlas"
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
                  <Label htmlFor="age">Age (months)</Label>
                  <Input
                    id="age"
                    type="number"
                    min="0"
                    placeholder="e.g., 18"
                    value={formData.age}
                    onChange={(event) => handleChange("age", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Temperament</Label>
                  <Select value={formData.temperament} onValueChange={(value) => handleChange("temperament", value)}>
                    <SelectTrigger className="rounded-2xl border-2 border-border/60 bg-white/80 py-6">
                      <SelectValue placeholder="Select temperament" />
                    </SelectTrigger>
                    <SelectContent>
                      {temperamentOptions.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Primary stress signal</Label>
                  <Select value={formData.stressSignal} onValueChange={(value) => handleChange("stressSignal", value)}>
                    <SelectTrigger className="rounded-2xl border-2 border-border/60 bg-white/80 py-6">
                      <SelectValue placeholder="Select signal" />
                    </SelectTrigger>
                    <SelectContent>
                      {stressSignals.map((signal) => (
                        <SelectItem key={signal} value={signal}>
                          {signal}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="environment">Environment</Label>
                  <Input
                    id="environment"
                    placeholder="e.g., urban apartment, multi-pet farm, frequent travel"
                    value={formData.environment}
                    onChange={(event) => handleChange("environment", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="triggers">Known triggers or changes</Label>
                  <Textarea
                    id="triggers"
                    placeholder="e.g., thunderstorms, guests, new baby, travel"
                    value={formData.primaryTriggers}
                    onChange={(event) => handleChange("primaryTriggers", event.target.value)}
                    className="min-h-[110px] rounded-3xl border-2 border-border/60 bg-white/80"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="routine">Recent routine changes</Label>
                  <Textarea
                    id="routine"
                    placeholder="e.g., schedule shifts, diet updates, medical recovery"
                    value={formData.routineChanges}
                    onChange={(event) => handleChange("routineChanges", event.target.value)}
                    className="min-h-[110px] rounded-3xl border-2 border-border/60 bg-white/80"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="social">Socialization support</Label>
                  <Input
                    id="social"
                    placeholder="e.g., daycare 2x/week, limited visitors, other pets"
                    value={formData.socialization}
                    onChange={(event) => handleChange("socialization", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sleep">Sleep quality</Label>
                  <Input
                    id="sleep"
                    placeholder="e.g., restless after 3am, naps calmly"
                    value={formData.sleepQuality}
                    onChange={(event) => handleChange("sleepQuality", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="meds">Medications or supplements</Label>
                  <Input
                    id="meds"
                    placeholder="e.g., trazodone, calming chews, pheromone collar"
                    value={formData.medications}
                    onChange={(event) => handleChange("medications", event.target.value)}
                    className="rounded-2xl border-2 border-border/60 bg-white/80 py-6"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={generating || isSaving}
                className="w-full rounded-full bg-secondary px-6 py-6 text-base font-semibold text-secondary-foreground shadow-lg hover:bg-secondary/90"
              >
                {generating ? "Designing calm plan..." : isSaving ? "Saving plan..." : "Generate Support Plan"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {plan && (
          <Card className="rounded-[2rem] border border-border/60 bg-[var(--card-gradient)] shadow-xl">
            <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <CardTitle className="text-2xl font-semibold text-foreground">Co-regulation itinerary</CardTitle>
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
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-border/60 bg-white/90 p-5">
                  <div className="flex items-center gap-2 text-primary">
                    <Coffee className="h-5 w-5" />
                    <p className="text-sm font-semibold uppercase">Morning</p>
                  </div>
                  <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                    {plan.morning.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-border/60 bg-white/90 p-5">
                  <div className="flex items-center gap-2 text-primary">
                    <MessageCircleHeart className="h-5 w-5" />
                    <p className="text-sm font-semibold uppercase">Midday</p>
                  </div>
                  <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                    {plan.midDay.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-border/60 bg-white/90 p-5">
                  <div className="flex items-center gap-2 text-primary">
                    <Moon className="h-5 w-5" />
                    <p className="text-sm font-semibold uppercase">Evening</p>
                  </div>
                  <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                    {plan.evening.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {plan.interventions.map((intervention) => (
                  <div key={intervention.title} className="rounded-2xl border border-border/60 bg-white/95 p-5">
                    <p className="text-sm font-semibold text-primary/80">{intervention.title}</p>
                    <p className="mt-2 text-sm text-muted-foreground">{intervention.detail}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-border/60 bg-white/95 p-5">
                <p className="text-sm font-semibold text-primary">Monitoring cues</p>
                <p className="mt-2 text-base text-foreground">{plan.monitoring}</p>
              </div>

              <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-5">
                <p className="text-sm font-semibold text-primary">Escalation guidance</p>
                <p className="mt-2 text-base text-foreground">{plan.escalation}</p>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
          <p className="font-semibold">Calm-care Disclaimer</p>
          <p className="mt-1">
            Behavioral insights are for supportive coaching only. If your pet shows self-harm, persistent aggression, or sudden
            neurological changes, contact your veterinarian or emergency clinic immediately.
          </p>
        </div>

        {histories.length > 0 && (
          <Card className="rounded-[2rem] border border-border/60 bg-white/85 shadow-xl">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-foreground">Recent calm-care scripts</CardTitle>
              <CardDescription>Reopen past plans synced with your account.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {histories.map((entry) => (
                <div key={entry.id} className="rounded-2xl border border-border/60 bg-[var(--card-gradient)] p-4">
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>{entry.pet_name ?? "Unnamed companion"}</span>
                    <span>{new Date(entry.created_at).toLocaleString()}</span>
                  </div>
                  <p className="mt-2 text-base font-semibold text-foreground">
                    {entry.plan_data.summary.slice(0, 90)}...
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Temperament: {entry.form_snapshot.temperament || "Not provided"}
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

export default MentalHealth;
