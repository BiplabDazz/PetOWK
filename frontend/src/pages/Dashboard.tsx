import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { useUserProfile } from "@/hooks/useUserProfile";
import {
  API_BASE_URL,
  billingApi,
  chatApi,
  isApiConfigured,
  petsApi,
  plansApi,
  type BillingStatusResponse,
} from "@/lib/api";
import { getPlanLimits, normalizePlanName } from "@/lib/planLimits";
import { drawPdfReportHeader, loadLogoDataUrl, normalizePdfText } from "@/lib/pdfExport";
import { INTEGRATIONS, SITE_CONFIG } from "@/lib/siteConfig";
import { Activity, Bell, PenLine, Sparkles } from "lucide-react";

type DashboardPet = {
  id: string;
  name: string;
  breed: string;
  age: string;
  emoji?: string | null;
  focus?: string | null;
  healthScore?: number | null;
};

type PlanDataPayload = {
  summary?: string;
  macros?: Array<{ label: string; value: string; detail: string }>;
  meals?: Array<{ title: string; description: string; items?: string[] }>;
  hydration?: string;
  tips?: string[];
  warmup?: string;
  blocks?: Array<{ title: string; duration: string; description: string; drills?: string[] }>;
  recovery?: string;
  monitoring?: string;
  notes?: string[];
  morning?: string[];
  midDay?: string[];
  evening?: string[];
  interventions?: Array<{ title: string; detail: string }>;
  escalation?: string;
};

type FormSnapshotPayload = {
  name?: string;
  breed?: string;
  age?: string;
};

type RawPetRecord = {
  id: string;
  name: string;
  breed: string;
  age: string;
  emoji?: string | null;
  focus?: string | null;
  health_score?: number | null;
};

type RawPlanRecord = {
  id: string;
  created_at: string;
  plan_data?: PlanDataPayload;
  form_snapshot?: FormSnapshotPayload;
};

type PlanReport = {
  id: string;
  created_at: string;
  title: string;
  summary: string;
  kind: "diet" | "exercise" | "mental";
  plan_data: PlanDataPayload;
  form_snapshot?: FormSnapshotPayload;
};

type BillingProfile = {
  gstin?: string;
  billing_address?: {
    business_name?: string;
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    country?: string;
    postal_code?: string;
  };
  state_code?: string;
  country_code?: string;
};

type InvoiceEntry = {
  id: string;
  amount: number;
  currency: string;
  tax_amount: number;
  status: string;
  invoice_url: string | null;
  issued_at: string;
  invoice_number?: string | null;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, openAuthModal } = useAuth();
  const { profile, loading: profileLoading, saving: profileSaving, updateProfile } = useUserProfile();
  const planName = normalizePlanName(profile?.plan);
  const planLimits = getPlanLimits(planName);
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    plan: "Pet Pal",
    notifications: true,
    autoSync: true,
  });
  const [pets, setPets] = useState<DashboardPet[]>([]);
  const [reports, setReports] = useState<PlanReport[]>([]);
  const [weeklyChats, setWeeklyChats] = useState(0);
  const [loadingData, setLoadingData] = useState(false);
  const [exportingReportId, setExportingReportId] = useState<string | null>(null);
  const [billingProfile, setBillingProfile] = useState<BillingProfile>({
    gstin: "",
    billing_address: {},
    state_code: "",
    country_code: "IN",
  });
  const [billingStatus, setBillingStatus] = useState<BillingStatusResponse | null>(null);
  const [billingBusy, setBillingBusy] = useState(false);
  const [billingSaving, setBillingSaving] = useState(false);
  const [invoiceList, setInvoiceList] = useState<InvoiceEntry[]>([]);

  useEffect(() => {
    if (profile) {
      setProfileForm({
        fullName: profile.full_name ?? "",
        plan: profile.plan ?? "Pet Pal",
        notifications: profile.preferences?.notifications ?? true,
        autoSync: profile.preferences?.autoSync ?? true,
      });
    }
  }, [profile]);

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      setLoadingData(true);
      try {
        const profileId = user.id;
        const [
          petData,
          dietPlans,
          exercisePlans,
          mentalPlans,
          sessions,
          billingInfo,
          invoices,
          billingStatusResponse,
        ] = await Promise.all([
          petsApi.list(profileId),
          plansApi.listDiet(profileId, 3),
          plansApi.listExercise(profileId, 3),
          plansApi.listMental(profileId, 3),
          chatApi.listSessions(profileId, 50),
          billingApi.getProfile(),
          billingApi.listInvoices(),
          billingApi.status(),
        ]);

        setPets(
          (petData as RawPetRecord[]).map((pet) => ({
            id: pet.id,
            name: pet.name,
            breed: pet.breed,
            age: pet.age,
            emoji: pet.emoji,
            focus: pet.focus ?? "Wellness tracking",
            healthScore: pet.health_score ?? 75,
          })),
        );

        const dietEntries = (dietPlans as RawPlanRecord[]).map((entry) => ({
          id: entry.id,
          created_at: entry.created_at,
          title: "Diet Plan",
          summary: entry.plan_data?.summary ?? "Download the PDF to review the full recommendation.",
          kind: "diet" as const,
          plan_data: entry.plan_data ?? {},
          form_snapshot: entry.form_snapshot,
        }));
        const exerciseEntries = (exercisePlans as RawPlanRecord[]).map((entry) => ({
          id: entry.id,
          created_at: entry.created_at,
          title: "Exercise Plan",
          summary: entry.plan_data?.summary ?? "Download the PDF to review the full recommendation.",
          kind: "exercise" as const,
          plan_data: entry.plan_data ?? {},
          form_snapshot: entry.form_snapshot,
        }));
        const mentalEntries = (mentalPlans as RawPlanRecord[]).map((entry) => ({
          id: entry.id,
          created_at: entry.created_at,
          title: "Mental Health Plan",
          summary: entry.plan_data?.summary ?? "Download the PDF to review the full recommendation.",
          kind: "mental" as const,
          plan_data: entry.plan_data ?? {},
          form_snapshot: entry.form_snapshot,
        }));

        const planEntries = [...dietEntries, ...exerciseEntries, ...mentalEntries]
          .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
          .slice(0, 4);

        setReports(planEntries);
        const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        setWeeklyChats(
          sessions.filter((session) => new Date(session.last_activity).getTime() >= weekAgo).length,
        );
        if (billingInfo) {
          setBillingProfile({
            gstin: billingInfo.gstin ?? "",
            billing_address: billingInfo.billing_address ?? {},
            state_code: billingInfo.state_code ?? "",
            country_code: billingInfo.country_code ?? "IN",
          });
        }
        setInvoiceList((invoices as InvoiceEntry[]) ?? []);
        setBillingStatus(billingStatusResponse ?? null);
      } catch (error) {
        console.error("Failed to load dashboard data", error);
      } finally {
        setLoadingData(false);
      }
    };

    if (user) {
      loadData();
    }
  }, [user]);

  const handleProfileSave = async () => {
    try {
      await updateProfile({
        full_name: profileForm.fullName,
        preferences: {
          notifications: profileForm.notifications,
          autoSync: profileForm.autoSync,
        },
      });
      toast({ title: "Profile updated" });
    } catch {
      toast({
        title: "Update failed",
        description: "Please try again in a moment.",
        variant: "destructive",
      });
    }
  };

  const handleBillingSave = async () => {
    try {
      setBillingSaving(true);
      await billingApi.updateProfile({
        gstin: billingProfile.gstin,
        billing_address: billingProfile.billing_address,
        state_code: billingProfile.state_code,
        country_code: billingProfile.country_code,
      });
      toast({ title: "Billing details saved" });
    } catch (error) {
      toast({
        title: "Billing update failed",
        description: error instanceof Error ? error.message : "Please try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setBillingSaving(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!billingStatus?.subscription) {
      toast({ title: "No subscription", description: "You don't have an active subscription." });
      return;
    }
    try {
      setBillingBusy(true);
      await billingApi.cancel();
      const status = await billingApi.status();
      setBillingStatus(status);
      toast({ title: "Subscription cancelled", description: "Your plan will revert to Pet Pal." });
    } catch (error) {
      toast({
        title: "Cancel failed",
        description: error instanceof Error ? error.message : "Unable to cancel subscription.",
        variant: "destructive",
      });
    } finally {
      setBillingBusy(false);
    }
  };

  const handleUpgrade = () => {
    window.location.href = "/#pricing";
  };

  const launchMode = (mode: "food" | "nutrition" | "symptoms") => {
    navigate("/chat", { state: { presetMode: mode } });
  };

  const handleDownloadReport = async (report: PlanReport) => {
    try {
      if (!planLimits.allowPdfPlans) {
        toast({
          title: "Upgrade required",
          description: "PDF exports are available on Guardian or The Pack plans.",
        });
        return;
      }
      setExportingReportId(report.id);
      const { jsPDF } = await import("jspdf");
      const logoData = await loadLogoDataUrl();
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 18;
      let y = drawPdfReportHeader(
        doc,
        logoData,
        "Template Plan (Educational Only - Vet Review Required)",
        margin,
      );

      const checkPageBreak = () => {
        if (y > 280) {
          doc.addPage();
          y = 24;
        }
      };

      const addHeading = (text: string) => {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30, 35, 70);
        doc.setFontSize(13);
        doc.text(text, margin, y);
        y += 8;
        checkPageBreak();
      };

      const addParagraph = (text: string) => {
        const lines = doc.splitTextToSize(normalizePdfText(text), pageWidth - margin * 2) as string[];
        doc.setFont("helvetica", "normal");
        doc.setTextColor(60, 60, 60);
        doc.setFontSize(11);
        lines.forEach((line) => {
          doc.text(line, margin, y);
          y += 6;
          checkPageBreak();
        });
        y += 2;
      };

      const addList = (items: string[]) => {
        items.forEach((item) => {
          addParagraph(`- ${item}`);
        });
      };

      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 35, 70);
      doc.setFontSize(16);
      doc.text(report.title, margin, y);
      y += 10;

      const form = report.form_snapshot ?? {};
      const petLine = `Pet: ${form.name || "Not specified"} (${form.breed || "Unknown"}, ${form.age || "N/A"})`;
      addParagraph(petLine);

      const plan = report.plan_data ?? {};
      if (plan.summary) {
        addHeading("Summary");
        addParagraph(plan.summary);
      }

      if (report.kind === "diet") {
        if (Array.isArray(plan.macros)) {
          addHeading("Macro Targets");
          addList(plan.macros.map((macro) => `${macro.label} (${macro.value}): ${macro.detail}`));
        }
        if (Array.isArray(plan.meals)) {
          addHeading("Meals");
          plan.meals.forEach((meal) => {
            addHeading(meal.title);
            addParagraph(meal.description);
            addList(meal.items ?? []);
          });
        }
        if (plan.hydration) {
          addHeading("Hydration");
          addParagraph(plan.hydration);
        }
        if (Array.isArray(plan.tips)) {
          addHeading("Actionable Tips");
          addList(plan.tips);
        }
      }

      if (report.kind === "exercise") {
        if (plan.warmup) {
          addHeading("Warmup");
          addParagraph(plan.warmup);
        }
        if (Array.isArray(plan.blocks)) {
          addHeading("Training Blocks");
          plan.blocks.forEach((block) => {
            addHeading(`${block.title} (${block.duration})`);
            addParagraph(block.description);
            addList(block.drills ?? []);
          });
        }
        if (plan.recovery) {
          addHeading("Recovery");
          addParagraph(plan.recovery);
        }
        if (plan.monitoring) {
          addHeading("Monitoring");
          addParagraph(plan.monitoring);
        }
        if (Array.isArray(plan.notes)) {
          addHeading("Notes");
          addList(plan.notes);
        }
      }

      if (report.kind === "mental") {
        if (Array.isArray(plan.morning)) {
          addHeading("Morning Routine");
          addList(plan.morning);
        }
        if (Array.isArray(plan.midDay)) {
          addHeading("Midday Rituals");
          addList(plan.midDay);
        }
        if (Array.isArray(plan.evening)) {
          addHeading("Evening Wind Down");
          addList(plan.evening);
        }
        if (Array.isArray(plan.interventions)) {
          addHeading("Interventions");
          plan.interventions.forEach((entry) => {
            addParagraph(`${entry.title}: ${entry.detail}`);
          });
        }
        if (plan.monitoring) {
          addHeading("Monitoring");
          addParagraph(plan.monitoring);
        }
        if (plan.escalation) {
          addHeading("Escalation");
          addParagraph(plan.escalation);
        }
      }

      const fileName = `petowk-${report.kind}-${report.id}.pdf`;
      doc.save(fileName);
      toast({ title: "PDF exported", description: "Saved to your device." });
    } catch (error) {
      console.error("Failed to export PDF", error);
      toast({
        title: "Export failed",
        description: "Unable to create PDF. Please retry.",
        variant: "destructive",
      });
    } finally {
      setExportingReportId(null);
    }
  };

  const greeting = profileForm.fullName ? profileForm.fullName.split(" ")[0] : user?.email?.split("@")[0];

  const stats = useMemo(
    () => [
      { label: "Active pets", value: pets.length, hint: "Unlimited included in your plan" },
      { label: "AI consults this week", value: weeklyChats, hint: "Chats logged in the past 7 days" },
      { label: "Saved plans", value: reports.length, hint: "Most recent template plan exports" },
    ],
    [pets.length, weeklyChats, reports.length],
  );

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/20 px-4 text-center">
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold text-foreground">Sign in to view your dashboard</h1>
          <p className="text-muted-foreground">Create an account to sync pets, preferences, and personalized plans.</p>
          <Button onClick={openAuthModal}>Sign in</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 bg-muted/20 px-4 py-10 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <Card className="rounded-[2rem] border-border/60 bg-background/80 p-8 shadow-xl">
          <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">Dashboard</p>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Welcome back, {greeting ?? "Guardian"}</h1>
              <p className="text-sm text-muted-foreground">
                {loadingData ? "Loading your latest wellness data…" : "Your pets are thriving with PetOWK."}
              </p>
            </div>
            <Button className="rounded-full" onClick={() => launchMode("symptoms")}>
              Launch AI Vet
            </Button>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {stats.map((stat) => (
              <Card key={stat.label} className="border-border/70 bg-background/60 p-4 text-sm">
                <p className="text-muted-foreground">{stat.label}</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.hint}</p>
              </Card>
            ))}
          </div>
        </Card>
        <Card className="rounded-[2rem] border-border/60 bg-background/80 p-6 shadow-xl">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarFallback>{greeting?.slice(0, 2)?.toUpperCase()}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm text-muted-foreground">Plan</p>
              <p className="text-lg font-semibold text-foreground">{planName}</p>
            </div>
          </div>
          <div className="mt-4 space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center justify-between">
              <span>Notifications</span>
              <Switch
                checked={profileForm.notifications}
                onCheckedChange={(value) => setProfileForm((prev) => ({ ...prev, notifications: value }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <span>Auto-sync records</span>
              <Switch
                checked={profileForm.autoSync}
                onCheckedChange={(value) => setProfileForm((prev) => ({ ...prev, autoSync: value }))}
              />
            </div>
          </div>
          <Button className="mt-6 w-full" onClick={handleProfileSave} disabled={profileSaving}>
            <Sparkles className="mr-2 h-4 w-4" />
            {profileSaving ? "Saving…" : "Save preferences"}
          </Button>
          <div className="mt-6 rounded-2xl border border-border/60 bg-background/60 p-4 text-sm text-muted-foreground">
            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Subscription</p>
            {billingStatus?.payment_enabled === false && (
              <p className="mt-2 text-sm">Payments are not configured yet.</p>
            )}
            {billingStatus?.subscription ? (
              <div className="mt-2 space-y-2 text-sm text-foreground">
                <div className="flex items-center justify-between">
                  <span>Status</span>
                  <span className="font-medium">{billingStatus.subscription.status}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Interval</span>
                  <span className="font-medium">{billingStatus.subscription.interval}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Amount</span>
                  <span className="font-medium">
                    {(billingStatus.subscription.amount / 100).toFixed(2)} {billingStatus.subscription.currency}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Renews</span>
                  <span className="font-medium">
                    {billingStatus.subscription.current_period_end
                      ? new Date(billingStatus.subscription.current_period_end).toLocaleDateString()
                      : "-"}
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm">No active subscription.</p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              <Button size="sm" variant="outline" onClick={handleUpgrade}>
                {planName === "Pet Pal" ? "Upgrade plan" : "Change plan"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleCancelSubscription}
                disabled={!billingStatus?.subscription || billingBusy}
              >
                {billingBusy ? "Cancelling..." : "Cancel subscription"}
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <Card className="rounded-[2rem] border-border/60 bg-background/80 p-6 shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.4em] text-muted-foreground">Pet health records</p>
              <h2 className="text-xl font-semibold text-foreground">Your companions</h2>
            </div>
            <Button variant="outline" onClick={() => launchMode("nutrition")}>
              Add new pet
            </Button>
          </div>
          <div className="mt-6 space-y-4">
            {pets.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border/70 px-4 py-6 text-sm text-muted-foreground">
                No pets on file yet. Visit the chat to add your first companion.
              </p>
            ) : (
              pets.map((pet) => (
                <Card key={pet.id} className="border-border/60 bg-background/60 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        {pet.breed} · {pet.age}
                      </p>
                      <h3 className="text-lg font-semibold text-foreground">
                        {pet.emoji ?? "🐾"} {pet.name}
                      </h3>
                    </div>
                    <Badge variant="secondary" className="gap-1">
                      <Activity className="h-3.5 w-3.5" />
                      Score {pet.healthScore ?? 75}%
                    </Badge>
                  </div>
                  <div className="mt-3">
                    <Progress value={pet.healthScore ?? 75} />
                    <p className="mt-2 text-sm text-muted-foreground">Focus: {pet.focus}</p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Button variant="outline" size="sm" onClick={() => launchMode("symptoms")}>
                      View log
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => launchMode("food")}>
                      Export summary
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </Card>

        <Card className="rounded-[2rem] border-border/60 bg-background/80 p-6 shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.4em] text-muted-foreground">Recent reports</p>
              <h2 className="text-xl font-semibold text-foreground">Template plan exports</h2>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate("/dashboard")}>
              Refresh
            </Button>
          </div>
          <div className="mt-4 space-y-4">
            {reports.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border/70 px-4 py-6 text-sm text-muted-foreground">
                Generate a diet, exercise, or mental health plan to see it here.
              </p>
            ) : (
              reports.map((report) => (
                <div key={report.id} className="rounded-2xl border border-border/60 bg-background/60 p-4">
                  <p className="text-xs text-muted-foreground">
                    {new Date(report.created_at).toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  <p className="text-base font-semibold text-foreground">{report.title}</p>
                  <p className="text-sm text-muted-foreground">{report.summary}</p>
                  <div className="mt-3 flex gap-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadReport(report)}
                      disabled={exportingReportId === report.id || !planLimits.allowPdfPlans}
                    >
                      {exportingReportId === report.id
                        ? "Exporting..."
                        : planLimits.allowPdfPlans
                        ? "Download PDF"
                        : "Upgrade to export"}
                    </Button>
                    <Button asChild variant="ghost" size="sm">
                      <a href={`mailto:${SITE_CONFIG.contactEmail}?subject=PetOWK%20Report`}>Share with vet</a>
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card className="rounded-[2rem] border-border/60 bg-background/80 p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <PenLine className="h-6 w-6 text-primary" />
          <div>
            <h2 className="text-xl font-semibold text-foreground">Profile preferences</h2>
            <p className="text-sm text-muted-foreground">Update your name and plan to personalize future guidance.</p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-foreground">Name</label>
            <Input
              className="mt-2"
              value={profileForm.fullName}
              onChange={(event) => setProfileForm((prev) => ({ ...prev, fullName: event.target.value }))}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Plan</label>
            <div className="mt-2 rounded-md border border-border/60 bg-background/60 px-3 py-2 text-sm text-foreground">
              {planName}
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Bell className="h-4 w-4" />
            Alerts {profileForm.notifications ? "enabled" : "muted"}
          </div>
        </div>
        <div className="mt-6 flex gap-3">
          <Button onClick={handleProfileSave} disabled={profileSaving || profileLoading}>
            Save profile
          </Button>
          <Button variant="ghost" onClick={() => launchMode("nutrition")}>
            Launch AI Vet
          </Button>
        </div>
      </Card>

      <Card className="rounded-[2rem] border-border/60 bg-background/80 p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <PenLine className="h-6 w-6 text-primary" />
          <div>
            <h2 className="text-xl font-semibold text-foreground">Billing &amp; GST (Optional Integration)</h2>
            <p className="text-sm text-muted-foreground">
              {INTEGRATIONS.billing
                ? "Store GST details for invoices and compliance."
                : "Billing and GST endpoints are not enabled in this open-source release."}
            </p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-foreground">GSTIN</label>
            <Input
              className="mt-2"
              value={billingProfile.gstin ?? ""}
              onChange={(event) =>
                setBillingProfile((prev) => ({ ...prev, gstin: event.target.value }))
              }
              placeholder="22AAAAA0000A1Z5"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Business name</label>
            <Input
              className="mt-2"
              value={billingProfile.billing_address?.business_name ?? ""}
              onChange={(event) =>
                setBillingProfile((prev) => ({
                  ...prev,
                  billing_address: { ...prev.billing_address, business_name: event.target.value },
                }))
              }
              placeholder="Example Pet Care Org"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Address line 1</label>
            <Input
              className="mt-2"
              value={billingProfile.billing_address?.line1 ?? ""}
              onChange={(event) =>
                setBillingProfile((prev) => ({
                  ...prev,
                  billing_address: { ...prev.billing_address, line1: event.target.value },
                }))
              }
              placeholder="Street, building"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Address line 2</label>
            <Input
              className="mt-2"
              value={billingProfile.billing_address?.line2 ?? ""}
              onChange={(event) =>
                setBillingProfile((prev) => ({
                  ...prev,
                  billing_address: { ...prev.billing_address, line2: event.target.value },
                }))
              }
              placeholder="Area, landmark"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">City</label>
            <Input
              className="mt-2"
              value={billingProfile.billing_address?.city ?? ""}
              onChange={(event) =>
                setBillingProfile((prev) => ({
                  ...prev,
                  billing_address: { ...prev.billing_address, city: event.target.value },
                }))
              }
              placeholder="Your City"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">State</label>
            <Input
              className="mt-2"
              value={billingProfile.billing_address?.state ?? ""}
              onChange={(event) =>
                setBillingProfile((prev) => ({
                  ...prev,
                  billing_address: { ...prev.billing_address, state: event.target.value },
                }))
              }
              placeholder="Your State"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Country</label>
            <Input
              className="mt-2"
              value={billingProfile.billing_address?.country ?? ""}
              onChange={(event) =>
                setBillingProfile((prev) => ({
                  ...prev,
                  billing_address: { ...prev.billing_address, country: event.target.value },
                }))
              }
              placeholder="Your Country"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Postal code</label>
            <Input
              className="mt-2"
              value={billingProfile.billing_address?.postal_code ?? ""}
              onChange={(event) =>
                setBillingProfile((prev) => ({
                  ...prev,
                  billing_address: { ...prev.billing_address, postal_code: event.target.value },
                }))
              }
              placeholder="00000"
            />
          </div>
        </div>
        <div className="mt-6 flex gap-3">
          <Button onClick={handleBillingSave} disabled={billingSaving || !INTEGRATIONS.billing}>
            {billingSaving ? "Saving..." : INTEGRATIONS.billing ? "Save billing details" : "Billing Disabled"}
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              setBillingProfile({
                gstin: "",
                billing_address: {},
                state_code: "",
                country_code: "IN",
              })
            }
          >
            Clear
          </Button>
        </div>
        <div className="mt-8">
          <h3 className="text-lg font-semibold text-foreground">Invoices</h3>
          <p className="text-sm text-muted-foreground">Download your latest invoices.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="pb-2">Invoice</th>
                  <th className="pb-2">Amount</th>
                  <th className="pb-2">Tax</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2">Date</th>
                  <th className="pb-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoiceList.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-muted-foreground">
                      No invoices yet.
                    </td>
                  </tr>
                )}
                {invoiceList.map((invoice) => (
                  <tr key={invoice.id} className="border-t border-border/50">
                    <td className="py-3">{invoice.invoice_number ?? "-"}</td>
                    <td className="py-3">
                      {(invoice.amount / 100).toFixed(2)} {invoice.currency}
                    </td>
                    <td className="py-3">
                      {(invoice.tax_amount / 100).toFixed(2)} {invoice.currency}
                    </td>
                    <td className="py-3">{invoice.status}</td>
                    <td className="py-3 text-muted-foreground">
                      {invoice.issued_at ? new Date(invoice.issued_at).toLocaleDateString() : "-"}
                    </td>
                    <td className="py-3">
                      {isApiConfigured ? (
                        <div className="flex flex-wrap gap-3 text-sm">
                          <a
                            className="text-primary underline"
                            href={`${API_BASE_URL}/billing/invoices/${invoice.id}/view`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            View
                          </a>
                          <a
                            className="text-primary underline"
                            href={`${API_BASE_URL}/billing/invoices/${invoice.id}/download`}
                            rel="noreferrer"
                          >
                            Download
                          </a>
                          {invoice.invoice_url && (
                            <a className="text-primary underline" href={invoice.invoice_url} target="_blank" rel="noreferrer">
                              Provider
                            </a>
                          )}
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Dashboard;
