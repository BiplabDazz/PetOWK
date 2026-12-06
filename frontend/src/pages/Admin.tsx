import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  UserRound,
  Users,
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { useToast } from "@/hooks/use-toast";
import {
  approveAdminRequest,
  fetchAdminAccessRequests,
  fetchAdminActivity,
  fetchAdminContactMessages,
  fetchAdminMetrics,
  fetchAdminInvoices,
  fetchAdminPayments,
  fetchAdminSubscriptions,
  fetchAdminUsers,
  cancelAdminSubscription,
  createAdminInvoice,
  deleteAdminInvoice,
  updateAdminInvoice,
  updateAdminContactMessage,
  invokeAdminAction,
  rejectAdminRequest,
  type AdminAccessRequest,
  type AdminAction,
  type AdminInvoice,
  type AdminMetrics,
  type AdminPayment,
  type AdminSubscription,
  type AdminUserRow,
  type ContactMessage,
} from "@/lib/adminApi";
import { API_BASE_URL, blogApi, type BlogPostRecord, isApiConfigured } from "@/lib/api";
import { INTEGRATIONS } from "@/lib/siteConfig";
import {
  DEFAULT_SITE_SETTINGS,
  loadSiteSettings,
  saveSiteSettings,
  type SiteSettings,
} from "@/lib/siteSettings";
import { renderMarkdownToHtml } from "@/lib/markdown";

type BlogFormState = {
  title: string;
  excerpt: string;
  content: string;
  coverImage: string;
  tagsInput: string;
  status: "draft" | "published";
};

type BlogEntry = BlogFormState & {
  id: string;
  slug: string;
  tags: string[];
  author: string;
  updated_at: string;
};

type AiSettings = {
  model: string;
  maxWords: string;
  enforceModes: boolean;
  tone: string;
  guardrails: string;
};

const defaultForm: BlogFormState = {
  title: "",
  excerpt: "",
  content: "",
  coverImage: "",
  tagsInput: "",
  status: "draft",
};

const MAX_COVER_IMAGE_SIZE = 2 * 1024 * 1024;

const DEFAULT_AI_SETTINGS: AiSettings = {
  model: "gpt-oss:latest",
  maxWords: "120",
  enforceModes: true,
  tone: "Calm, professional, concise",
  guardrails:
    "Stay within the selected mode. Ask for missing pet details. Highlight urgent symptoms and advise a vet when necessary.",
};

const parseTags = (value: string) =>
  value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

const toBlogEntry = (post: BlogPostRecord): BlogEntry => ({
  id: post.id,
  slug: post.slug,
  title: post.title,
  excerpt: post.excerpt ?? "",
  content: post.content ?? "",
  coverImage: post.cover_image ?? "",
  tagsInput: (post.tags ?? []).join(", "),
  tags: post.tags ?? [],
  status: (post.status ?? "draft") as BlogFormState["status"],
  author: post.author_name ?? "PetOWK Admin",
  updated_at: post.updated_at ?? post.created_at ?? new Date().toISOString(),
});

const emptyMetrics = {
  total_users: 0,
  weekly_chats: 0,
  diet_plans: 0,
  new_signups: 0,
};

const Admin = () => {
  const { user, loading, signOut } = useAdminAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const previewMode = !isApiConfigured;
  const previewAdminUser = useMemo(() => ({ id: "preview", email: "preview@example.com" }), []);
  const adminUser = user ?? (previewMode ? previewAdminUser : null);

  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [activity, setActivity] = useState<Array<{ date: string; total_chats: number; active_users: number }>>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [userStatus, setUserStatus] = useState("all");
  const [accessRequests, setAccessRequests] = useState<AdminAccessRequest[]>([]);
  const [planDrafts, setPlanDrafts] = useState<Record<string, string>>({});
  const [planSaving, setPlanSaving] = useState<Record<string, boolean>>({});

  const [posts, setPosts] = useState<BlogEntry[]>([]);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [blogForm, setBlogForm] = useState<BlogFormState>(defaultForm);
  const [blogMessage, setBlogMessage] = useState<string | null>(null);
  const [blogLoading, setBlogLoading] = useState(false);
  const [blogEditorMode, setBlogEditorMode] = useState<"write" | "preview">("write");

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [siteSavedAt, setSiteSavedAt] = useState<string | null>(null);

  const [aiSettings, setAiSettings] = useState<AiSettings>(DEFAULT_AI_SETTINGS);
  const [aiSavedAt, setAiSavedAt] = useState<string | null>(null);
  const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([]);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [invoices, setInvoices] = useState<AdminInvoice[]>([]);
  const [invoiceForm, setInvoiceForm] = useState({
    email: "",
    amount: "",
    tax_amount: "",
    currency: "INR",
    status: "issued",
    invoice_number: "",
    invoice_url: "",
    plan_name: "",
    interval: "month",
  });
  const [invoiceEdits, setInvoiceEdits] = useState<Record<string, Record<string, string>>>({});
  const [invoiceSavingMap, setInvoiceSavingMap] = useState<Record<string, boolean>>({});
  const [invoiceSaving, setInvoiceSaving] = useState(false);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [contactStatus, setContactStatus] = useState("all");
  const [contactUpdatingMap, setContactUpdatingMap] = useState<Record<string, boolean>>({});

  const blogPreviewHtml = useMemo(() => renderMarkdownToHtml(blogForm.content), [blogForm.content]);

  useEffect(() => {
    if (!loading && !adminUser && !previewMode) {
      navigate("/admin/login");
    }
  }, [adminUser, loading, previewMode, navigate]);

  useEffect(() => {
    if (!adminUser || previewMode) return;
    const load = async () => {
      const [
        metricsData,
        activityData,
        userData,
        accessData,
        postData,
        subscriptionData,
        paymentData,
        invoiceData,
        contactData,
      ] = await Promise.all([
        fetchAdminMetrics(),
        fetchAdminActivity(),
        fetchAdminUsers(),
        fetchAdminAccessRequests(),
        blogApi.list(true, 50).catch(() => []),
        fetchAdminSubscriptions(),
        fetchAdminPayments(),
        fetchAdminInvoices(),
        fetchAdminContactMessages(),
      ]);
      if (metricsData) setMetrics(metricsData);
      if (activityData) setActivity(activityData);
      if (userData) setUsers(userData);
      if (accessData) setAccessRequests(accessData);
      if (postData && postData.length) {
        setPosts(postData.map(toBlogEntry));
      }
      setSubscriptions(subscriptionData ?? []);
      setPayments(paymentData ?? []);
      setInvoices(invoiceData ?? []);
      setContactMessages(contactData ?? []);
    };
    load();
  }, [adminUser, previewMode]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setSiteSettings(loadSiteSettings());
    const savedAi = window.localStorage.getItem("petowk_admin_ai_settings");
    if (savedAi) {
      try {
        setAiSettings(JSON.parse(savedAi));
      } catch {
        setAiSettings(DEFAULT_AI_SETTINGS);
      }
    }
  }, []);

  const metricsDisplay = metrics ?? emptyMetrics;
  const activityDisplay = activity;
  const userRows = users;
  const requestRows = accessRequests;
  const contactRows = contactMessages;

  const chartData = useMemo(
    () =>
      activityDisplay.map((entry) => ({
        date: new Date(entry.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        chats: entry.total_chats,
        users: entry.active_users,
      })),
    [activityDisplay],
  );

  const filteredUsers = useMemo(() => {
    return userRows.filter((account) => {
      const emailValue = String(account?.email ?? "");
      const matchesSearch = emailValue.toLowerCase().includes(userSearch.toLowerCase());
      const matchesStatus = userStatus === "all" || account?.status === userStatus;
      return matchesSearch && matchesStatus;
    });
  }, [userRows, userSearch, userStatus]);

  const filteredContactMessages = useMemo(() => {
    if (contactStatus === "all") return contactRows;
    return contactRows.filter((message) => message.status === contactStatus);
  }, [contactRows, contactStatus]);

  useEffect(() => {
    setPlanDrafts((prev) => {
      const next = { ...prev };
      userRows.forEach((account) => {
        if (!next[account.id]) {
          next[account.id] = account.plan ?? "Pet Pal";
        }
      });
      return next;
    });
  }, [userRows]);

  const handleUserAction = async (
    type: "send_reset" | "ban_user" | "delete_user",
    payload: { email?: string; userId?: string },
  ) => {
    if (previewMode) {
      toast({
        title: "Preview mode",
        description: "Connect the admin API to run live user actions.",
      });
      return;
    }
    try {
      const actionPayload = { type, ...payload } as AdminAction;
      const response = await invokeAdminAction(actionPayload);
      if (type === "send_reset" && response?.token) {
        try {
          await navigator.clipboard.writeText(response.token);
          toast({
            title: "Reset token copied",
            description: "Share this token with the user to reset their password.",
          });
        } catch {
          toast({
            title: "Reset token generated",
            description: `Token: ${response.token}`,
          });
        }
        return;
      }
      if (type === "send_reset") {
        toast({
          title: "Reset email sent",
          description: "The user will receive a password reset email shortly.",
        });
        return;
      }
      toast({ title: "Action queued", description: "The request was sent to the admin service." });
    } catch (error) {
      toast({
        title: "Action failed",
        description: error instanceof Error ? error.message : "Unable to perform action.",
        variant: "destructive",
      });
    }
  };

  const handlePlanUpdate = async (userId: string) => {
    const plan = planDrafts[userId] ?? "Pet Pal";
    setPlanSaving((prev) => ({ ...prev, [userId]: true }));
    try {
      await invokeAdminAction({ type: "set_plan", userId, plan });
      setUsers((prev) =>
        prev.map((account) => (account.id === userId ? { ...account, plan } : account)),
      );
      toast({ title: "Plan updated", description: `${plan} applied.` });
    } catch (error) {
      toast({
        title: "Plan update failed",
        description: error instanceof Error ? error.message : "Unable to update plan.",
        variant: "destructive",
      });
    } finally {
      setPlanSaving((prev) => ({ ...prev, [userId]: false }));
    }
  };

  const handleExportCsv = () => {
    const headers = ["Email", "Plan", "Status", "Last Active"];
    const escapeCsv = (value: string) => {
      const escaped = value.replace(/"/g, '""');
      return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
    };
    const rows = filteredUsers.map((account) => [
      escapeCsv(String(account.email ?? "")),
      escapeCsv(String(account.plan ?? "")),
      escapeCsv(String(account.status ?? "")),
      escapeCsv(account.last_active ? new Date(account.last_active).toLocaleString() : ""),
    ]);
    const content = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `petowk-users-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: "CSV exported", description: "Saved to your device." });
  };

  const handleMaintenanceMode = () => {
    toast({
      title: "Maintenance mode",
      description: "Wire this to the backend to enable site-wide maintenance.",
    });
  };

  const handleSelectPost = (post: BlogEntry) => {
    setSelectedPostId(post.id);
    setBlogForm({
      title: post.title,
      excerpt: post.excerpt,
      content: post.content,
      coverImage: post.coverImage ?? "",
      tagsInput: post.tags?.join(", ") ?? "",
      status: post.status,
    });
    setBlogEditorMode("write");
  };

  const handleCoverUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Unsupported file",
        description: "Please select an image file (PNG, JPG, or WEBP).",
        variant: "destructive",
      });
      event.target.value = "";
      return;
    }
    if (file.size > MAX_COVER_IMAGE_SIZE) {
      toast({
        title: "Image too large",
        description: "Please upload a cover image under 2 MB.",
        variant: "destructive",
      });
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setBlogForm((prev) => ({ ...prev, coverImage: reader.result as string }));
      }
    };
    reader.onerror = () => {
      toast({
        title: "Upload failed",
        description: "We couldn't read that file. Please try another image.",
        variant: "destructive",
      });
    };
    reader.readAsDataURL(file);
  };

  const handleBlogSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBlogLoading(true);
    setBlogMessage(null);
    try {
      const tags = parseTags(blogForm.tagsInput ?? "");
      let savedPost: BlogPostRecord | null = null;
      if (isApiConfigured) {
        const response = await fetch(
          selectedPostId ? `${API_BASE_URL}/admin/posts/${selectedPostId}` : `${API_BASE_URL}/admin/posts`,
          {
            method: selectedPostId ? "PUT" : "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "XMLHttpRequest",
            },
            credentials: "include",
          body: JSON.stringify({
            title: blogForm.title,
            excerpt: blogForm.excerpt,
            content: blogForm.content,
            status: blogForm.status,
            author_id: adminUser?.id,
            cover_image: blogForm.coverImage || null,
            tags,
          }),
          },
        );
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(errorText || "Failed to save post.");
        }
        savedPost = (await response.json()) as BlogPostRecord;
      }
      const nextPost: BlogEntry = savedPost
        ? toBlogEntry(savedPost)
        : {
            id: selectedPostId ?? `post-${Date.now()}`,
            slug: blogForm.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-+|-+$/g, ""),
            title: blogForm.title,
            excerpt: blogForm.excerpt,
            content: blogForm.content,
            coverImage: blogForm.coverImage,
            tagsInput: blogForm.tagsInput,
            tags,
            status: blogForm.status,
            author: "PetOWK Admin",
            updated_at: new Date().toISOString(),
          };
      setPosts((prev) => {
        const existing = prev.find((entry) => entry.id === nextPost.id);
        if (!existing) return [nextPost, ...prev];
        return prev.map((entry) => (entry.id === nextPost.id ? nextPost : entry));
      });
      setBlogForm(defaultForm);
      setSelectedPostId(null);
      setBlogEditorMode("write");
      setBlogMessage(selectedPostId ? "Post updated." : "Post saved.");
    } catch (error) {
      setBlogMessage(error instanceof Error ? error.message : "Failed to save post.");
    } finally {
      setBlogLoading(false);
    }
  };

  const handlePreviewPost = (post: BlogEntry) => {
    if (previewMode) {
      toast({
        title: "Preview unavailable",
        description: "Connect the API to preview drafts.",
      });
      return;
    }
    if (!post.slug) {
      toast({ title: "Missing slug", description: "Save the post first to generate a preview link." });
      return;
    }
    window.open(`/blog/${post.slug}?preview=1`, "_blank", "noopener");
  };

  const handleSaveSite = () => {
    saveSiteSettings(siteSettings);
    setSiteSavedAt(new Date().toLocaleString());
  };

  const handleSaveAi = () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("petowk_admin_ai_settings", JSON.stringify(aiSettings));
      setAiSavedAt(new Date().toLocaleString());
    }
  };

  const handleCreateInvoice = async () => {
    if (previewMode) {
      toast({
        title: "Preview mode",
        description: "Connect the admin API to issue invoices.",
      });
      return;
    }
    if (!invoiceForm.email || !invoiceForm.amount) {
      toast({
        title: "Missing fields",
        description: "Email and amount are required.",
        variant: "destructive",
      });
      return;
    }
    setInvoiceSaving(true);
    try {
      const created = await createAdminInvoice({
        email: invoiceForm.email,
        amount: Number(invoiceForm.amount),
        tax_amount: invoiceForm.tax_amount ? Number(invoiceForm.tax_amount) : 0,
        currency: invoiceForm.currency,
        status: invoiceForm.status,
        invoice_number: invoiceForm.invoice_number || undefined,
        invoice_url: invoiceForm.invoice_url || undefined,
        plan_name: invoiceForm.plan_name || undefined,
        interval: invoiceForm.plan_name ? invoiceForm.interval : undefined,
      });
      setInvoices((prev) => [created, ...prev]);
      setInvoiceForm({
        email: "",
        amount: "",
        tax_amount: "",
        currency: "INR",
        status: "issued",
        invoice_number: "",
        invoice_url: "",
        plan_name: "",
        interval: "month",
      });
      toast({ title: "Invoice issued", description: "Test invoice created." });
    } catch (error) {
      toast({
        title: "Failed to issue invoice",
        description: error instanceof Error ? error.message : "Unable to create invoice.",
        variant: "destructive",
      });
    } finally {
      setInvoiceSaving(false);
    }
  };

  const handleCancelSubscription = async (subscriptionId: string) => {
    if (previewMode) {
      toast({ title: "Preview mode", description: "Connect the admin API to cancel subscriptions." });
      return;
    }
    try {
      await cancelAdminSubscription(subscriptionId);
      setSubscriptions((prev) =>
        prev.map((sub) => (sub.id === subscriptionId ? { ...sub, status: "cancelled" } : sub)),
      );
      toast({ title: "Subscription cancelled", description: "User moved to Pet Pal." });
    } catch (error) {
      toast({
        title: "Cancel failed",
        description: error instanceof Error ? error.message : "Unable to cancel subscription.",
        variant: "destructive",
      });
    }
  };

  const handleInvoiceEdit = (id: string, field: string, value: string) => {
    setInvoiceEdits((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? {}), [field]: value },
    }));
  };

  const handleInvoiceSave = async (invoiceId: string) => {
    if (previewMode) {
      toast({ title: "Preview mode", description: "Connect the admin API to edit invoices." });
      return;
    }
    const draft = invoiceEdits[invoiceId];
    if (!draft) return;
    setInvoiceSavingMap((prev) => ({ ...prev, [invoiceId]: true }));
    try {
      const updated = await updateAdminInvoice(invoiceId, {
        amount: draft.amount ? Number(draft.amount) : undefined,
        tax_amount: draft.tax_amount ? Number(draft.tax_amount) : undefined,
        currency: draft.currency || undefined,
        status: draft.status || undefined,
        invoice_number: draft.invoice_number || undefined,
        invoice_url: draft.invoice_url || undefined,
      });
      setInvoices((prev) => prev.map((inv) => (inv.id === invoiceId ? { ...inv, ...updated } : inv)));
      setInvoiceEdits((prev) => {
        const next = { ...prev };
        delete next[invoiceId];
        return next;
      });
      toast({ title: "Invoice updated" });
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Unable to update invoice.",
        variant: "destructive",
      });
    } finally {
      setInvoiceSavingMap((prev) => ({ ...prev, [invoiceId]: false }));
    }
  };

  const handleInvoiceDelete = async (invoiceId: string) => {
    if (previewMode) {
      toast({ title: "Preview mode", description: "Connect the admin API to delete invoices." });
      return;
    }
    try {
      await deleteAdminInvoice(invoiceId);
      setInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId));
      toast({ title: "Invoice deleted" });
    } catch (error) {
      toast({
        title: "Delete failed",
        description: error instanceof Error ? error.message : "Unable to delete invoice.",
        variant: "destructive",
      });
    }
  };

  const contactStatusVariant = (status: string): "default" | "secondary" | "outline" => {
    if (status === "new") return "default";
    if (status === "read") return "secondary";
    if (status === "resolved") return "outline";
    return "secondary";
  };

  const handleContactStatusUpdate = async (messageId: string, status: string) => {
    if (previewMode) {
      toast({ title: "Preview mode", description: "Connect the admin API to manage support." });
      return;
    }
    setContactUpdatingMap((prev) => ({ ...prev, [messageId]: true }));
    try {
      const updated = await updateAdminContactMessage(messageId, status);
      setContactMessages((prev) => prev.map((item) => (item.id === messageId ? updated : item)));
      toast({ title: "Message updated", description: `Marked as ${status}.` });
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Unable to update message.",
        variant: "destructive",
      });
    } finally {
      setContactUpdatingMap((prev) => ({ ...prev, [messageId]: false }));
    }
  };

  if (loading && !previewMode) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Checking admin credentials...</p>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/20 px-4 text-center">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Admin access required</h1>
          <p className="mt-2 text-muted-foreground">Sign in with an approved admin account.</p>
          <Button className="mt-4" onClick={() => navigate("/admin/login")}>
            Sign in
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b border-border/60 bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">PetOWK Command</p>
            <h1 className="text-xl font-bold text-foreground">Admin control center</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-foreground">{adminUser.email}</p>
              <p className="text-xs text-muted-foreground">Role: admin</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => signOut().then(() => navigate("/admin/login"))}>
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-10">
        {previewMode && (
          <Card className="border border-dashed border-border/60 bg-background/80 p-4 text-sm text-muted-foreground">
            Preview mode: API not configured. Changes are saved locally in this browser only.
          </Card>
        )}

        <Tabs defaultValue="overview" className="grid gap-8 lg:grid-cols-[240px,1fr]">
          <TabsList className="flex h-fit flex-col gap-2 rounded-3xl border border-border/50 bg-background/80 p-3">
            <TabsTrigger value="overview" className="w-full justify-start gap-2 rounded-2xl">
              <LayoutDashboard className="h-4 w-4" /> Overview
            </TabsTrigger>
            <TabsTrigger value="users" className="w-full justify-start gap-2 rounded-2xl">
              <Users className="h-4 w-4" /> Users
            </TabsTrigger>
            <TabsTrigger value="requests" className="w-full justify-start gap-2 rounded-2xl">
              <ShieldCheck className="h-4 w-4" /> Access requests
            </TabsTrigger>
            <TabsTrigger value="content" className="w-full justify-start gap-2 rounded-2xl">
              <FileText className="h-4 w-4" /> Content
            </TabsTrigger>
            <TabsTrigger value="site" className="w-full justify-start gap-2 rounded-2xl">
              <Sliders className="h-4 w-4" /> Site controls
            </TabsTrigger>
            <TabsTrigger value="ai" className="w-full justify-start gap-2 rounded-2xl">
              <Activity className="h-4 w-4" /> AI vet settings
            </TabsTrigger>
            <TabsTrigger value="support" className="w-full justify-start gap-2 rounded-2xl">
              <Mail className="h-4 w-4" /> Support
            </TabsTrigger>
            <TabsTrigger value="billing" className="w-full justify-start gap-2 rounded-2xl">
              <CreditCard className="h-4 w-4" /> Billing
            </TabsTrigger>
            <TabsTrigger value="settings" className="w-full justify-start gap-2 rounded-2xl">
              <Settings className="h-4 w-4" /> System
            </TabsTrigger>
          </TabsList>

          <div className="space-y-6">
            <TabsContent value="overview" className="space-y-6">
              <div className="grid gap-4 md:grid-cols-4">
                {[
                  { label: "Total users", value: metricsDisplay.total_users, icon: Users },
                  { label: "Weekly chats", value: metricsDisplay.weekly_chats, icon: Activity },
                  { label: "Diet plans", value: metricsDisplay.diet_plans, icon: BookOpen },
                  { label: "New signups", value: metricsDisplay.new_signups, icon: UserRound },
                ].map((card) => (
                  <Card key={card.label} className="flex items-center justify-between rounded-3xl border-border/50 p-5">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">{card.label}</p>
                      <p className="mt-2 text-3xl font-bold text-foreground">{card.value ?? "--"}</p>
                    </div>
                    <div className="rounded-2xl bg-primary/10 p-3 text-primary">
                      <card.icon className="h-6 w-6" />
                    </div>
                  </Card>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-[1.6fr,1fr]">
                <Card className="rounded-3xl border-border/50 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Engagement pulse</p>
                      <h2 className="text-xl font-semibold text-foreground">Chats and active users</h2>
                    </div>
                    <Badge variant="secondary">Last 7 days</Badge>
                  </div>
                  <div className="mt-6 h-64">
                    {chartData.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                        No activity data yet.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <XAxis dataKey="date" stroke="#999" />
                          <YAxis stroke="#999" />
                          <Tooltip />
                          <Line type="monotone" dataKey="chats" stroke="#f97316" strokeWidth={2} dot={false} />
                          <Line type="monotone" dataKey="users" stroke="#22c55e" strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </Card>

                <Card className="rounded-3xl border-border/50 p-6">
                  <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Quick actions</p>
                  <h3 className="mt-2 text-xl font-semibold text-foreground">Jump to the front lines</h3>
                  <div className="mt-4 space-y-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background/70 p-3">
                      <ShieldCheck className="h-5 w-5 text-primary" />
                      Review security alerts
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background/70 p-3">
                      <AlertTriangle className="h-5 w-5 text-primary" />
                      Monitor at-risk chats
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background/70 p-3">
                      <Mail className="h-5 w-5 text-primary" />
                      Reply to support tickets
                    </div>
                  </div>
                  <div className="mt-5 flex flex-col gap-3">
                    <Button asChild className="rounded-full">
                      <Link to="/">Open public site</Link>
                    </Button>
                    <Button asChild variant="outline" className="rounded-full">
                      <Link to="/blog">View blog</Link>
                    </Button>
                  </div>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="users" className="space-y-6">
              <Card className="rounded-3xl border-border/60 p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-semibold text-foreground">User directory</h3>
                    <p className="text-sm text-muted-foreground">Manage guardians and enforce account policies.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={userSearch}
                        onChange={(event) => setUserSearch(event.target.value)}
                        placeholder="Search email"
                        className="pl-9"
                      />
                    </div>
                    <Select value={userStatus} onValueChange={setUserStatus}>
                      <SelectTrigger className="w-[160px]">
                        <SelectValue placeholder="Filter status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="paused">Paused</SelectItem>
                        <SelectItem value="banned">Banned</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="outline" onClick={handleExportCsv}>
                      <ShieldCheck className="mr-2 h-4 w-4" /> Export CSV
                    </Button>
                  </div>
                </div>
                <div className="mt-6 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-muted-foreground">
                        <th className="pb-2">Email</th>
                        <th className="pb-2">Plan</th>
                        <th className="pb-2">Status</th>
                        <th className="pb-2">Last active</th>
                        <th className="pb-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-muted-foreground">
                            No users match your filters.
                          </td>
                        </tr>
                      )}
                      {filteredUsers.map((account) => (
                        <tr key={account.id} className="border-t border-border/50">
                          <td className="py-3 font-medium">{account.email}</td>
                          <td className="py-3">
                            <Select
                              value={planDrafts[account.id] ?? account.plan ?? "Pet Pal"}
                              onValueChange={(value) =>
                                setPlanDrafts((prev) => ({ ...prev, [account.id]: value }))
                              }
                            >
                              <SelectTrigger className="w-[160px]">
                                <SelectValue placeholder="Set plan" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Pet Pal">Pet Pal</SelectItem>
                                <SelectItem value="Guardian">Guardian</SelectItem>
                                <SelectItem value="The Pack">The Pack</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="py-3">
                            <Badge variant={account.status === "active" ? "secondary" : "destructive"}>
                              {account.status ?? "unknown"}
                            </Badge>
                          </td>
                          <td className="py-3 text-muted-foreground">
                            {account.last_active ? new Date(account.last_active).toLocaleString() : "-"}
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleUserAction("send_reset", { email: account.email })}
                              >
                                Reset
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={
                                  planSaving[account.id] ||
                                  (planDrafts[account.id] ?? account.plan ?? "Pet Pal") ===
                                    (account.plan ?? "Pet Pal")
                                }
                                onClick={() => handlePlanUpdate(account.id)}
                              >
                                {planSaving[account.id] ? "Saving..." : "Save plan"}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleUserAction("ban_user", { userId: account.id })}
                              >
                                Ban
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleUserAction("delete_user", { userId: account.id })}
                              >
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="requests" className="space-y-6">
              {!INTEGRATIONS.adminAccessRequests && (
                <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  Admin access requests integration is disabled in this open-source build. Promote admins directly via
                  SQL as documented in README.md.
                </Card>
              )}
              <Card className="rounded-3xl border-border/60 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-semibold text-foreground">Admin access requests</h3>
                    <p className="text-sm text-muted-foreground">
                      Review and approve staff admin access requests.
                    </p>
                  </div>
                  <Badge variant="secondary">
                    {requestRows.filter((req) => req.status === "pending").length} pending
                  </Badge>
                </div>
                <div className="mt-6 space-y-4">
                  {requestRows.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No access requests yet.</p>
                  ) : (
                    requestRows.map((request) => (
                      <div
                        key={request.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-background/70 p-4"
                      >
                        <div>
                          <p className="text-sm font-semibold text-foreground">{request.email}</p>
                          <p className="text-xs text-muted-foreground">
                            Requested {new Date(request.requested_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={request.status === "pending" ? "secondary" : "outline"}>
                            {request.status}
                          </Badge>
                          {request.status === "pending" && (
                            <>
                              <Button
                                size="sm"
                                onClick={async () => {
                                  if (previewMode) {
                                    toast({
                                      title: "Preview mode",
                                      description: "Connect the admin API to approve requests.",
                                    });
                                    return;
                                  }
                                  await approveAdminRequest(request.id);
                                  setAccessRequests((prev) =>
                                    prev.map((item) =>
                                      item.id === request.id ? { ...item, status: "approved" } : item,
                                    ),
                                  );
                                }}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  if (previewMode) {
                                    toast({
                                      title: "Preview mode",
                                      description: "Connect the admin API to reject requests.",
                                    });
                                    return;
                                  }
                                  await rejectAdminRequest(request.id);
                                  setAccessRequests((prev) =>
                                    prev.map((item) =>
                                      item.id === request.id ? { ...item, status: "rejected" } : item,
                                    ),
                                  );
                                }}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="content" className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-[1.2fr,1fr]">
                <Card className="rounded-3xl border-border/60 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-semibold text-foreground">Write a post</h3>
                      <p className="text-sm text-muted-foreground">Publish updates to the PetOWK knowledge base.</p>
                    </div>
                    <Button asChild variant="secondary" className="rounded-full">
                      <Link to="/blog">
                        View blog <ArrowUpRight className="ml-1 h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                  <form className="mt-6 space-y-4" onSubmit={handleBlogSubmit}>
                    <div className="space-y-2">
                      <Label htmlFor="title">Title</Label>
                      <Input
                        id="title"
                        value={blogForm.title}
                        onChange={(event) => setBlogForm((prev) => ({ ...prev, title: event.target.value }))}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="excerpt">Excerpt</Label>
                      <Input
                        id="excerpt"
                        value={blogForm.excerpt}
                        onChange={(event) => setBlogForm((prev) => ({ ...prev, excerpt: event.target.value }))}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="coverImage">Cover image</Label>
                      <p className="text-xs text-muted-foreground">Upload a cover image or paste a URL.</p>
                      <div className="grid gap-3">
                        <Input
                          id="coverImage"
                          value={blogForm.coverImage}
                          onChange={(event) => setBlogForm((prev) => ({ ...prev, coverImage: event.target.value }))}
                          placeholder="https://example.com/hero.jpg"
                        />
                        <div className="flex flex-wrap items-center gap-3">
                          <Input id="coverUpload" type="file" accept="image/*" onChange={handleCoverUpload} />
                          {blogForm.coverImage && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setBlogForm((prev) => ({ ...prev, coverImage: "" }))}
                            >
                              Remove image
                            </Button>
                          )}
                        </div>
                        {blogForm.coverImage && (
                          <div className="overflow-hidden rounded-2xl border border-border/60">
                            <img
                              src={blogForm.coverImage}
                              alt="Cover preview"
                              className="h-48 w-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="tagsInput">Tags (comma separated)</Label>
                      <Input
                        id="tagsInput"
                        value={blogForm.tagsInput}
                        onChange={(event) => setBlogForm((prev) => ({ ...prev, tagsInput: event.target.value }))}
                        placeholder="nutrition, wellness, behavior"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label htmlFor="content">Content (Markdown supported)</Label>
                        <div className="flex items-center gap-2 text-xs">
                          <Button
                            type="button"
                            variant={blogEditorMode === "write" ? "secondary" : "ghost"}
                            size="sm"
                            onClick={() => setBlogEditorMode("write")}
                          >
                            Write
                          </Button>
                          <Button
                            type="button"
                            variant={blogEditorMode === "preview" ? "secondary" : "ghost"}
                            size="sm"
                            onClick={() => setBlogEditorMode("preview")}
                          >
                            Preview
                          </Button>
                        </div>
                      </div>
                      {blogEditorMode === "write" ? (
                        <Textarea
                          id="content"
                          value={blogForm.content}
                          onChange={(event) => setBlogForm((prev) => ({ ...prev, content: event.target.value }))}
                          className="min-h-[220px]"
                          required
                        />
                      ) : (
                        <div className="rounded-2xl border border-border/60 bg-background/60 p-4 text-sm">
                          {blogForm.content.trim() ? (
                            <div
                              className="prose prose-neutral max-w-none"
                              dangerouslySetInnerHTML={{ __html: blogPreviewHtml }}
                            />
                          ) : (
                            <p className="text-muted-foreground">Nothing to preview yet.</p>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <Label className="text-sm font-medium">Status</Label>
                      <select
                        className="rounded-xl border border-border/60 bg-background px-3 py-2 text-sm"
                        value={blogForm.status}
                        onChange={(event) =>
                          setBlogForm((prev) => ({ ...prev, status: event.target.value as BlogFormState["status"] }))
                        }
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                      </select>
                      {blogMessage && <p className="text-sm text-muted-foreground">{blogMessage}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <Button type="submit" disabled={blogLoading}>
                        {blogLoading ? "Saving..." : selectedPostId ? "Update post" : "Save post"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setBlogForm(defaultForm);
                          setSelectedPostId(null);
                          setBlogEditorMode("write");
                        }}
                      >
                        New draft
                      </Button>
                    </div>
                  </form>
                </Card>

                <Card className="rounded-3xl border-border/60 p-6">
                  <h3 className="text-xl font-semibold text-foreground">Post library</h3>
                  <p className="text-sm text-muted-foreground">Track drafts, published content, and upcoming ideas.</p>
                  <div className="mt-4 space-y-3">
                    {posts.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No posts yet. Draft your first update to publish.</p>
                    ) : (
                      posts.map((post) => (
                        <div key={post.id} className="rounded-2xl border border-border/60 bg-background/70 p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-semibold text-foreground">{post.title}</p>
                              <p className="text-xs text-muted-foreground">{post.excerpt}</p>
                            </div>
                            <Badge variant={post.status === "published" ? "secondary" : "outline"}>{post.status}</Badge>
                          </div>
                          <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                            <span>{post.author}</span>
                            <span>{new Date(post.updated_at).toLocaleDateString()}</span>
                          </div>
                          <div className="mt-3 flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => handleSelectPost(post)}>
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handlePreviewPost(post)}
                            >
                              Preview
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="site" className="space-y-6">
              <Card className="rounded-3xl border-border/60 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-semibold text-foreground">Homepage controls</h3>
                    <p className="text-sm text-muted-foreground">Edit hero copy, CTAs, and section visibility.</p>
                  </div>
                  <Badge variant="secondary">Homepage</Badge>
                </div>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Hero badge</Label>
                    <Input
                      value={siteSettings.heroBadge}
                      onChange={(event) =>
                        setSiteSettings((prev) => ({ ...prev, heroBadge: event.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Primary CTA</Label>
                    <Input
                      value={siteSettings.primaryCta}
                      onChange={(event) =>
                        setSiteSettings((prev) => ({ ...prev, primaryCta: event.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Hero headline</Label>
                    <Input
                      value={siteSettings.heroHeadline}
                      onChange={(event) =>
                        setSiteSettings((prev) => ({ ...prev, heroHeadline: event.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Hero subheadline</Label>
                    <Textarea
                      value={siteSettings.heroSubheadline}
                      onChange={(event) =>
                        setSiteSettings((prev) => ({ ...prev, heroSubheadline: event.target.value }))
                      }
                      className="min-h-[120px]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Secondary CTA</Label>
                    <Input
                      value={siteSettings.secondaryCta}
                      onChange={(event) =>
                        setSiteSettings((prev) => ({ ...prev, secondaryCta: event.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Sample question</Label>
                    <Input
                      value={siteSettings.sampleQuestion}
                      onChange={(event) =>
                        setSiteSettings((prev) => ({ ...prev, sampleQuestion: event.target.value }))
                      }
                    />
                  </div>
                </div>
              </Card>

              <Card className="rounded-3xl border-border/60 p-6">
                <h3 className="text-xl font-semibold text-foreground">Section toggles</h3>
                <p className="text-sm text-muted-foreground">Control which modules are visible on the homepage.</p>
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {(
                    [
                      { key: "stats", label: "Stats" },
                      { key: "modes", label: "AI Vet modes" },
                      { key: "pricing", label: "Pricing" },
                      { key: "testimonials", label: "Testimonials" },
                      { key: "wellness", label: "Wellness sections" },
                      { key: "faq", label: "FAQ" },
                      { key: "cta", label: "Final CTA" },
                    ] as const
                  ).map((item) => (
                    <div key={item.key} className="flex items-center justify-between rounded-2xl border border-border/60 p-4">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{item.label}</p>
                        <p className="text-xs text-muted-foreground">Toggle visibility on the homepage.</p>
                      </div>
                      <Switch
                        checked={siteSettings.sections[item.key]}
                        onCheckedChange={(value) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            sections: { ...prev.sections, [item.key]: value },
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="rounded-3xl border-border/60 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-semibold text-foreground">Theme palette</h3>
                    <p className="text-sm text-muted-foreground">Store the brand colors used across the UI.</p>
                  </div>
                  <Badge variant="outline">Design tokens</Badge>
                </div>
                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  {(
                    [
                      { key: "primary", label: "Primary" },
                      { key: "secondary", label: "Secondary" },
                      { key: "accent", label: "Accent" },
                    ] as const
                  ).map((item) => (
                    <div key={item.key} className="space-y-2">
                      <Label>{item.label}</Label>
                      <Input
                        value={siteSettings.theme[item.key]}
                        onChange={(event) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, [item.key]: event.target.value },
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Button onClick={handleSaveSite}>Save site settings</Button>
                  {siteSavedAt && <span className="text-sm text-muted-foreground">Saved {siteSavedAt}</span>}
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="ai" className="space-y-6">
              <Card className="rounded-3xl border-border/60 p-6">
                <div className="flex items-center gap-3">
                  <Activity className="h-5 w-5 text-primary" />
                  <div>
                    <h3 className="text-xl font-semibold text-foreground">AI vet defaults</h3>
                    <p className="text-sm text-muted-foreground">Tune the model, guardrails, and response length.</p>
                  </div>
                </div>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Model</Label>
                    <Input
                      value={aiSettings.model}
                      onChange={(event) => setAiSettings((prev) => ({ ...prev, model: event.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Max words per response</Label>
                    <Input
                      value={aiSettings.maxWords}
                      onChange={(event) => setAiSettings((prev) => ({ ...prev, maxWords: event.target.value }))}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Preferred tone</Label>
                    <Input
                      value={aiSettings.tone}
                      onChange={(event) => setAiSettings((prev) => ({ ...prev, tone: event.target.value }))}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-border/60 p-4 md:col-span-2">
                    <div>
                      <p className="text-sm font-semibold text-foreground">Enforce mode guardrails</p>
                      <p className="text-xs text-muted-foreground">Prevents cross-topic responses.</p>
                    </div>
                    <Switch
                      checked={aiSettings.enforceModes}
                      onCheckedChange={(value) => setAiSettings((prev) => ({ ...prev, enforceModes: value }))}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Guardrails prompt</Label>
                    <Textarea
                      value={aiSettings.guardrails}
                      onChange={(event) => setAiSettings((prev) => ({ ...prev, guardrails: event.target.value }))}
                      className="min-h-[120px]"
                    />
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Button onClick={handleSaveAi}>Save AI settings</Button>
                  {aiSavedAt && <span className="text-sm text-muted-foreground">Saved {aiSavedAt}</span>}
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="billing" className="space-y-6">
              {!INTEGRATIONS.billing && (
                <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  Billing, subscriptions, and invoice endpoints are optional integrations and are disabled in this
                  open-source release. Use the Users tab to assign plans manually.
                </Card>
              )}
              <Card className="rounded-3xl border-border/60 p-6">
                <h3 className="text-xl font-semibold text-foreground">Subscriptions</h3>
                <p className="text-sm text-muted-foreground">Track active and cancelled subscriptions.</p>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-muted-foreground">
                        <th className="pb-2">Email</th>
                        <th className="pb-2">Plan</th>
                        <th className="pb-2">Interval</th>
                        <th className="pb-2">Status</th>
                        <th className="pb-2">Amount</th>
                        <th className="pb-2">GSTIN</th>
                        <th className="pb-2">Renewal</th>
                        <th className="pb-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subscriptions.length === 0 && (
                        <tr>
                          <td colSpan={8} className="py-6 text-center text-muted-foreground">
                            No subscriptions yet.
                          </td>
                        </tr>
                      )}
                      {subscriptions.map((sub) => (
                        <tr key={sub.id} className="border-t border-border/50">
                          <td className="py-3 font-medium">{sub.email}</td>
                          <td className="py-3">{sub.plan_name}</td>
                          <td className="py-3">{sub.interval}</td>
                          <td className="py-3">{sub.status}</td>
                          <td className="py-3">
                            {sub.amount ? `${(sub.amount / 100).toFixed(2)} ${sub.currency}` : "-"}
                          </td>
                          <td className="py-3">{sub.gstin ?? "-"}</td>
                          <td className="py-3 text-muted-foreground">
                            {sub.current_period_end ? new Date(sub.current_period_end).toLocaleDateString() : "-"}
                          </td>
                          <td className="py-3 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCancelSubscription(sub.id)}
                              disabled={sub.status === "cancelled"}
                            >
                              Cancel
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Card className="rounded-3xl border-border/60 p-6">
                <h3 className="text-xl font-semibold text-foreground">Issue test invoice</h3>
                <p className="text-sm text-muted-foreground">Create a manual invoice for billing QA.</p>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Email</Label>
                    <Input
                      value={invoiceForm.email}
                      onChange={(event) => setInvoiceForm((prev) => ({ ...prev, email: event.target.value }))}
                      placeholder="user@example.com"
                    />
                  </div>
                  <div>
                    <Label>Amount (major)</Label>
                    <Input
                      value={invoiceForm.amount}
                      onChange={(event) => setInvoiceForm((prev) => ({ ...prev, amount: event.target.value }))}
                      placeholder="1999"
                    />
                  </div>
                  <div>
                    <Label>Tax (major)</Label>
                    <Input
                      value={invoiceForm.tax_amount}
                      onChange={(event) => setInvoiceForm((prev) => ({ ...prev, tax_amount: event.target.value }))}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label>Currency</Label>
                    <Select
                      value={invoiceForm.currency}
                      onValueChange={(value) => setInvoiceForm((prev) => ({ ...prev, currency: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Currency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INR">INR</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Status</Label>
                    <Select
                      value={invoiceForm.status}
                      onValueChange={(value) => setInvoiceForm((prev) => ({ ...prev, status: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="issued">issued</SelectItem>
                        <SelectItem value="paid">paid</SelectItem>
                        <SelectItem value="void">void</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Plan</Label>
                    <Select
                      value={invoiceForm.plan_name}
                      onValueChange={(value) => setInvoiceForm((prev) => ({ ...prev, plan_name: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select plan" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">None</SelectItem>
                        <SelectItem value="Pet Pal">Pet Pal</SelectItem>
                        <SelectItem value="Guardian">Guardian</SelectItem>
                        <SelectItem value="The Pack">The Pack</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Interval</Label>
                    <Select
                      value={invoiceForm.interval}
                      onValueChange={(value) => setInvoiceForm((prev) => ({ ...prev, interval: value }))}
                      disabled={!invoiceForm.plan_name}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Interval" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="month">month</SelectItem>
                        <SelectItem value="year">year</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Invoice number</Label>
                    <Input
                      value={invoiceForm.invoice_number}
                      onChange={(event) => setInvoiceForm((prev) => ({ ...prev, invoice_number: event.target.value }))}
                      placeholder="INV-1001"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Invoice URL</Label>
                    <Input
                      value={invoiceForm.invoice_url}
                      onChange={(event) => setInvoiceForm((prev) => ({ ...prev, invoice_url: event.target.value }))}
                      placeholder="https://..."
                    />
                  </div>
                </div>
                <div className="mt-5">
                  <Button onClick={handleCreateInvoice} disabled={invoiceSaving}>
                    {invoiceSaving ? "Issuing..." : "Issue invoice"}
                  </Button>
                </div>
              </Card>

              <Card className="rounded-3xl border-border/60 p-6">
                <h3 className="text-xl font-semibold text-foreground">Invoices</h3>
                <p className="text-sm text-muted-foreground">GST-ready invoice records.</p>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-muted-foreground">
                        <th className="pb-2">Email</th>
                        <th className="pb-2">Plan</th>
                        <th className="pb-2">Interval</th>
                        <th className="pb-2">Amount</th>
                        <th className="pb-2">Tax</th>
                        <th className="pb-2">Currency</th>
                        <th className="pb-2">Status</th>
                        <th className="pb-2">Invoice #</th>
                        <th className="pb-2">Invoice URL</th>
                        <th className="pb-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.length === 0 && (
                        <tr>
                          <td colSpan={10} className="py-6 text-center text-muted-foreground">
                            No invoices yet.
                          </td>
                        </tr>
                      )}
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="border-t border-border/50">
                          <td className="py-3 font-medium">{inv.email}</td>
                          <td className="py-3">{inv.plan_name ?? "-"}</td>
                          <td className="py-3">{inv.interval ?? "-"}</td>
                          <td className="py-3">
                            <Input
                              className="w-[120px]"
                              value={
                                invoiceEdits[inv.id]?.amount ??
                                (inv.amount ? (inv.amount / 100).toFixed(2) : "")
                              }
                              onChange={(event) => handleInvoiceEdit(inv.id, "amount", event.target.value)}
                            />
                          </td>
                          <td className="py-3">
                            <Input
                              className="w-[120px]"
                              value={
                                invoiceEdits[inv.id]?.tax_amount ??
                                (inv.tax_amount ? (inv.tax_amount / 100).toFixed(2) : "")
                              }
                              onChange={(event) => handleInvoiceEdit(inv.id, "tax_amount", event.target.value)}
                            />
                          </td>
                          <td className="py-3">
                            <Input
                              className="w-[90px]"
                              value={invoiceEdits[inv.id]?.currency ?? inv.currency ?? ""}
                              onChange={(event) => handleInvoiceEdit(inv.id, "currency", event.target.value)}
                            />
                          </td>
                          <td className="py-3">
                            <Input
                              className="w-[120px]"
                              value={invoiceEdits[inv.id]?.status ?? inv.status ?? ""}
                              onChange={(event) => handleInvoiceEdit(inv.id, "status", event.target.value)}
                            />
                          </td>
                          <td className="py-3">
                            <Input
                              className="w-[140px]"
                              value={invoiceEdits[inv.id]?.invoice_number ?? inv.invoice_number ?? ""}
                              onChange={(event) => handleInvoiceEdit(inv.id, "invoice_number", event.target.value)}
                              placeholder="INV-1001"
                            />
                          </td>
                          <td className="py-3">
                            <Input
                              value={invoiceEdits[inv.id]?.invoice_url ?? inv.invoice_url ?? ""}
                              onChange={(event) => handleInvoiceEdit(inv.id, "invoice_url", event.target.value)}
                              placeholder="https://..."
                            />
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex flex-wrap justify-end gap-2">
                              <Button asChild size="sm" variant="ghost">
                                <a
                                  href={`${API_BASE_URL}/admin/billing/invoices/${inv.id}/view`}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  View
                                </a>
                              </Button>
                              <Button asChild size="sm" variant="ghost">
                                <a
                                  href={`${API_BASE_URL}/admin/billing/invoices/${inv.id}/download`}
                                  rel="noreferrer"
                                >
                                  Download
                                </a>
                              </Button>
                              {inv.invoice_url && (
                                <Button asChild size="sm" variant="ghost">
                                  <a href={inv.invoice_url} target="_blank" rel="noreferrer">
                                    Provider
                                  </a>
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleInvoiceSave(inv.id)}
                                disabled={invoiceSavingMap[inv.id]}
                              >
                                {invoiceSavingMap[inv.id] ? "Saving..." : "Save"}
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleInvoiceDelete(inv.id)}
                              >
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Card className="rounded-3xl border-border/60 p-6">
                <h3 className="text-xl font-semibold text-foreground">Payments</h3>
                <p className="text-sm text-muted-foreground">Latest payment events.</p>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-muted-foreground">
                        <th className="pb-2">Email</th>
                        <th className="pb-2">Plan</th>
                        <th className="pb-2">Interval</th>
                        <th className="pb-2">Amount</th>
                        <th className="pb-2">Status</th>
                        <th className="pb-2">Paid at</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-muted-foreground">
                            No payments yet.
                          </td>
                        </tr>
                      )}
                      {payments.map((pay) => (
                        <tr key={pay.id} className="border-t border-border/50">
                          <td className="py-3 font-medium">{pay.email ?? "-"}</td>
                          <td className="py-3">{pay.plan_name ?? "-"}</td>
                          <td className="py-3">{pay.interval ?? "-"}</td>
                          <td className="py-3">
                            {pay.amount ? `${(pay.amount / 100).toFixed(2)} ${pay.currency}` : "-"}
                          </td>
                          <td className="py-3">{pay.status}</td>
                          <td className="py-3 text-muted-foreground">
                            {pay.paid_at ? new Date(pay.paid_at).toLocaleString() : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="support" className="space-y-6">
              {!INTEGRATIONS.contact && (
                <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  Contact inbox endpoints are not enabled in this open-source release.
                </Card>
              )}
              <Card className="rounded-3xl border-border/60 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-semibold text-foreground">Contact inbox</h3>
                    <p className="text-sm text-muted-foreground">New contact submissions from the website.</p>
                  </div>
                  <Badge variant="secondary">
                    {contactRows.filter((message) => message.status !== "resolved").length} open
                  </Badge>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Select value={contactStatus} onValueChange={setContactStatus}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All statuses</SelectItem>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="read">Read</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                  <span className="text-xs text-muted-foreground">
                    Showing {filteredContactMessages.length} of {contactRows.length}
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {filteredContactMessages.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No contact submissions yet.</p>
                  ) : (
                    filteredContactMessages.map((message) => (
                      <div key={message.id} className="rounded-2xl border border-border/60 bg-background/70 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <p className="text-sm font-semibold text-foreground">
                              {message.name}
                              {message.organization ? ` · ${message.organization}` : ""}
                            </p>
                            <p className="text-xs text-muted-foreground">{message.email}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1 text-xs text-muted-foreground">
                            <Badge variant={contactStatusVariant(message.status)}>{message.status}</Badge>
                            <span>{new Date(message.created_at).toLocaleString()}</span>
                          </div>
                        </div>
                        <p className="mt-3 whitespace-pre-wrap text-sm text-foreground">{message.message}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button asChild size="sm" variant="outline">
                            <a href={`mailto:${message.email}`}>Reply</a>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={contactUpdatingMap[message.id] || message.status === "read"}
                            onClick={() => handleContactStatusUpdate(message.id, "read")}
                          >
                            {contactUpdatingMap[message.id] && message.status !== "read" ? "Updating..." : "Mark read"}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={contactUpdatingMap[message.id] || message.status === "resolved"}
                            onClick={() => handleContactStatusUpdate(message.id, "resolved")}
                          >
                            Resolve
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="settings" className="space-y-6">
              <Card className="rounded-3xl border-border/60 p-6">
                <div className="flex items-center gap-3">
                  <Settings className="h-5 w-5 text-primary" />
                  <div>
                    <h3 className="text-xl font-semibold text-foreground">System status</h3>
                    <p className="text-sm text-muted-foreground">Monitor health checks and admin utilities.</p>
                  </div>
                </div>
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-border/60 bg-background/70 p-4">
                    <p className="text-sm font-semibold text-foreground">API base URL</p>
                    <p className="mt-2 text-xs text-muted-foreground">{isApiConfigured ? API_BASE_URL : "Not configured"}</p>
                  </div>
                  <div className="rounded-2xl border border-border/60 bg-background/70 p-4">
                    <p className="text-sm font-semibold text-foreground">Admin safeguards</p>
                    <p className="mt-2 text-xs text-muted-foreground">Manual invites only. MFA recommended.</p>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    onClick={() =>
                      toast({
                        title: "Audit log",
                        description: "Connect the admin API to download full audit logs.",
                      })
                    }
                  >
                    Download audit log
                  </Button>
                  <Button variant="destructive" onClick={handleMaintenanceMode}>
                    Enable maintenance mode
                  </Button>
                </div>
              </Card>
            </TabsContent>
          </div>
        </Tabs>
      </main>
    </div>
  );
};

export default Admin;
