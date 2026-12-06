import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Send,
  Apple,
  Activity,
  Stethoscope,
  Bot,
  Clipboard,
  ClipboardCheck,
  FileDown,
  Lock,
  Sparkles,
  History,
  Clock,
  BookOpen,
  PawPrint,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import PetManager, { Pet } from "./PetManager";
import { PET_EVENT_NAME, PET_STORAGE_KEY } from "@/lib/petProfileHelpers";
import { API_BASE_URL, chatApi, isApiConfigured, petsApi, type StoredSession } from "@/lib/api";
import { getPlanLimits, type ChatMode } from "@/lib/planLimits";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useUserProfile } from "@/hooks/useUserProfile";
import { drawPdfReportHeader, loadLogoDataUrl, normalizePdfText } from "@/lib/pdfExport";
import { SITE_CONFIG } from "@/lib/siteConfig";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface AiGenerateResponse {
  response?: string;
}

const modeGuidance: Record<ChatMode, string> = {
  food:
    "Provide safe feeding recommendations, portion guidance, and highlight foods to avoid for the specific pet.",
  nutrition: "Share a concise nutritional analysis with macronutrients and vitamins based on common food profiles.",
  symptoms:
    "Assess the symptoms carefully, list possible causes, home-care tips, and when an in-person vet visit is critical.",
};

const buildPrompt = (mode: ChatMode, question: string, pet: Pet, reinforcement: string) => {
  return `You are PetOWK-P1, an empathetic veterinary assistant that helps guardians care for their pets.
Mode: ${mode.toUpperCase()} - ${modeGuidance[mode]}
Operational limits: ${reinforcement}
If a question violates the mode, politely decline and explain the allowed topics.

Pet profile:
- Name: ${pet.name}
- Species: ${pet.type}
- Breed: ${pet.breed}
- Age: ${pet.age}
${pet.notes ? `- Additional info: ${pet.notes}` : ""}

User question: """${question}"""

Formatting rules (must follow exactly):
- Keep total response under 120 words.
- Write 2 short paragraphs max, each 1-2 sentences.
- Paragraph 1 must start with: "Based on ${pet.type}'s breed (${pet.breed}) and age (${pet.age})," and then give the direct answer plus key actions.
- Paragraph 2 should mention risks or monitoring plus a reminder to consult a veterinarian for emergencies.
- Use plain sentences only: no bullet points, bold text, tables, emojis, or headers.

Answer with actionable guidance, highlight safety, and keep the tone calm, professional, and easy to skim.`;
};

const requestAiResponse = async (prompt: string, mode: ChatMode) => {
  if (!API_BASE_URL) {
    throw new Error("AI service is not configured.");
  }
  const response = await fetch(`${API_BASE_URL}/ai/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    credentials: "include",
    body: JSON.stringify({ prompt, mode }),
  });

  if (!response.ok) {
    throw new Error(`AI request failed with status ${response.status}`);
  }

  const data: AiGenerateResponse = await response.json();

  if (!data?.response) {
    throw new Error("AI did not return any text");
  }

  return data.response.trim();
};


const ENV_PROFILE_ID = (import.meta.env.VITE_DEFAULT_PROFILE_ID ?? "").trim() || null;
const SESSION_STORAGE_KEY = "petowk_chat_sessions";
const SESSION_MESSAGES_PREFIX = "petowk_chat_session_messages";

const ChatInterface = () => {
  const { user } = useAuth();
  const { profile } = useUserProfile();
  const profileId = user?.id ?? ENV_PROFILE_ID ?? null;
  const planLimits = getPlanLimits(profile?.plan);
  const historyEnabled = planLimits.chatHistoryDays !== 0;
  const [mode, setMode] = useState<ChatMode | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPet, setSelectedPet] = useState<Pet | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [histories, setHistories] = useState<StoredSession[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const { toast } = useToast();
  const location = useLocation();
  const lastPresetMode = useRef<ChatMode | null>(null);
  const lastPresetPetId = useRef<string | null>(null);
  const restoringSessionRef = useRef(false);
  const petStorageKey = profileId ? `${PET_STORAGE_KEY}:${profileId}` : PET_STORAGE_KEY;
  const sessionListKey = profileId ? `${SESSION_STORAGE_KEY}:${profileId}` : SESSION_STORAGE_KEY;

  const updateLocalHistoryTimestamp = useCallback(
    (sessionToUpdate: string, timestamp: string) => {
      if (!historyEnabled) return;
      setHistories((prev) => {
        const updated = prev.map((entry) =>
          entry.id === sessionToUpdate ? { ...entry, last_activity: timestamp } : entry,
        );
        localStorage.setItem(sessionListKey, JSON.stringify(updated));
        return updated;
      });
    },
    [historyEnabled, sessionListKey],
  );
  const addLocalHistoryEntry = useCallback(
    (entry: StoredSession) => {
      if (!historyEnabled) return;
      setHistories((prev) => {
        const existing = prev.filter((item) => item.id !== entry.id);
        const updated = [entry, ...existing];
        localStorage.setItem(sessionListKey, JSON.stringify(updated));
        return updated;
      });
    },
    [historyEnabled, sessionListKey],
  );
  const appendLocalMessage = useCallback(
    (currentSessionId: string, message: Message) => {
      if (!historyEnabled || typeof window === "undefined") return;
      try {
        const key = `${SESSION_MESSAGES_PREFIX}:${currentSessionId}`;
        const existing = localStorage.getItem(key);
        const parsed = existing ? JSON.parse(existing) : [];
        parsed.push({ ...message, timestamp: message.timestamp.toISOString() });
        localStorage.setItem(key, JSON.stringify(parsed));
      } catch {
        /* ignore */
      }
    },
    [historyEnabled],
  );

  const readLocalMessages = useCallback(
    (session: string) => {
      if (!historyEnabled || typeof window === "undefined") return [];
      try {
        const key = `${SESSION_MESSAGES_PREFIX}:${session}`;
        const raw = localStorage.getItem(key);
        if (!raw) return [];
        const parsed = JSON.parse(raw) as Array<Omit<Message, "timestamp"> & { timestamp: string }>;
        return parsed.map((record) => ({
          ...record,
          timestamp: new Date(record.timestamp),
        }));
      } catch {
        return [];
      }
    },
    [historyEnabled],
  );

  // Load pets from localStorage
  useEffect(() => {
    const savedPets = localStorage.getItem(petStorageKey);
    if (savedPets) {
      const parsedPets = JSON.parse(savedPets);
      setPets(parsedPets);
      if (parsedPets.length > 0) {
        setSelectedPet(parsedPets[0]);
      }
    }
  }, [petStorageKey]);

  useEffect(() => {
    const fetchPetsFromApi = async () => {
      if (!profileId) return;
      try {
        const data = (await petsApi.list(profileId)) as Pet[];
        if (data && data.length) {
          const normalized: Pet[] = data.map((record) => ({
            id: record.id,
            name: record.name,
            type: record.type,
            breed: record.breed,
            age: record.age,
            emoji: record.emoji ?? "🐾",
            notes: record.notes ?? undefined,
          }));
          setPets(normalized);
          if (normalized.length > 0) {
            setSelectedPet(normalized[0]);
          }
          localStorage.setItem(petStorageKey, JSON.stringify(normalized));
        }
      } catch (error) {
        console.error("Failed to load pets from API", error);
        toast({
          title: "Cloud sync unavailable",
          description: "We couldn't load pets from the server. Falling back to local data.",
          variant: "destructive",
        });
      }
    };

    fetchPetsFromApi();
  }, [toast, profileId, petStorageKey]);

  const syncPetsToApi = async (updatedPets: Pet[]) => {
    if (!profileId || !isApiConfigured) return;
    try {
      await petsApi.replace(profileId, updatedPets);
    } catch (error) {
      console.error("Failed to sync pets to API", error);
      toast({
        title: "Sync failed",
        description: "Changes saved locally but not in the cloud.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (!historyEnabled || typeof window === "undefined") {
      setHistories([]);
      return;
    }
    try {
      const raw = localStorage.getItem(sessionListKey);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredSession[];
        if (parsed.length) {
          setHistories(parsed);
        }
      }
    } catch {
      /* ignore corrupted cache */
    }
  }, [historyEnabled, sessionListKey]);

  const fetchSessions = useCallback(async () => {
    if (!profileId || !historyEnabled || !isApiConfigured) {
      setHistories([]);
      setIsLoadingSessions(false);
      return;
    }
    setIsLoadingSessions(true);
    try {
      const data = await chatApi.listSessions(profileId, 12);
      setHistories(data);
      localStorage.setItem(sessionListKey, JSON.stringify(data));
    } catch (error) {
      console.error("Failed to load chat sessions", error);
    } finally {
      setIsLoadingSessions(false);
    }
  }, [profileId, historyEnabled, sessionListKey]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const persistMessage = useCallback(
    async (message: Message) => {
      if (!sessionId || !historyEnabled) return;
      appendLocalMessage(sessionId, message);
      if (!isApiConfigured || !profileId) {
        updateLocalHistoryTimestamp(sessionId, message.timestamp.toISOString());
        return;
      }
      try {
        await chatApi.appendMessage(sessionId, {
          id: message.id,
          role: message.role,
          content: message.content,
          timestamp: message.timestamp.toISOString(),
        });
        await chatApi.updateSession(profileId, sessionId, new Date().toISOString());
        fetchSessions();
        updateLocalHistoryTimestamp(sessionId, message.timestamp.toISOString());
      } catch (error) {
        console.error("Failed to persist message", error);
      }
    },
    [sessionId, historyEnabled, fetchSessions, profileId, appendLocalMessage, updateLocalHistoryTimestamp],
  );

  const ensureSession = useCallback(async (): Promise<string | null> => {
    if (restoringSessionRef.current || !selectedPet || !mode) {
      return sessionId;
    }
    if (!historyEnabled) {
      if (sessionId) return sessionId;
      const fallbackId =
        typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Date.now().toString();
      setSessionId(fallbackId);
      setMessages([]);
      return fallbackId;
    }
    if (!profileId || !isApiConfigured) {
      if (sessionId) return sessionId;
      const fallbackId =
        typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Date.now().toString();
      const entry: StoredSession = {
        id: fallbackId,
        title: `${selectedPet.name} - ${mode}`,
        pet_id: selectedPet.id,
        mode,
        last_activity: new Date().toISOString(),
      };
      addLocalHistoryEntry(entry);
      setSessionId(fallbackId);
      setMessages([]);
      return fallbackId;
    }
    if (sessionId) return sessionId;
    try {
      const created = await chatApi.createSession({
        profile_id: profileId,
        pet_id: selectedPet.id,
        mode,
        title: `${selectedPet.name} - ${mode}`,
      });
      if (created?.id) {
        addLocalHistoryEntry(created);
        setSessionId(created.id);
        setMessages([]);
        fetchSessions();
        return created.id;
      }
    } catch (error) {
      console.error("Failed to start session", error);
    }
    return null;
  }, [mode, selectedPet, sessionId, historyEnabled, fetchSessions, profileId, addLocalHistoryEntry]);

  useEffect(() => {
    ensureSession();
  }, [ensureSession]);

  useEffect(() => {
    if (!mode) {
      setSessionId(null);
      setMessages([]);
    }
  }, [mode]);

  // Save pets to localStorage and API
  const handlePetsChange = (updatedPets: Pet[]) => {
    setPets(updatedPets);
    localStorage.setItem(petStorageKey, JSON.stringify(updatedPets));
    window.dispatchEvent(new CustomEvent(PET_EVENT_NAME, { detail: updatedPets }));
    if (isApiConfigured) {
      syncPetsToApi(updatedPets);
    }
  };

  useEffect(() => {
    const presetMode = (location.state as { presetMode?: ChatMode } | null)?.presetMode;
    if (presetMode && presetMode !== lastPresetMode.current) {
      setMode(presetMode);
      lastPresetMode.current = presetMode;
    }
  }, [location.key, location.state]);

  useEffect(() => {
    const presetPetId = (location.state as { presetPetId?: string } | null)?.presetPetId;
    if (presetPetId && presetPetId !== lastPresetPetId.current && pets.length) {
      const match = pets.find((pet) => pet.id === presetPetId);
      if (match) {
        setSelectedPet(match);
        lastPresetPetId.current = presetPetId;
      }
    }
  }, [location.state, pets]);

  useEffect(() => {
    const presetPrompt = (location.state as { presetPrompt?: string } | null)?.presetPrompt;
    if (presetPrompt) {
      setInput(presetPrompt);
    }
  }, [location.state]);

  const isModeAllowed = (modeId: ChatMode) => planLimits.allowedModes.includes(modeId);

  const modes = [
    {
      id: "food" as ChatMode,
      title: "Food Suggestions",
      description: "Ask if specific foods are safe for your pet",
      icon: Apple,
      color: "text-primary",
      bgColor: "bg-primary/10",
      borderColor: "border-primary/20",
      gradient: "from-orange-600 via-amber-500 to-lime-500",
      fade: "from-orange-200/50",
      enforcementHint:
        "Only respond to food safety or feeding schedule questions. Decline any question unrelated to food safety.",
    },
    {
      id: "nutrition" as ChatMode,
      title: "Nutrition Analysis",
      description: "Request macro/micronutrient breakdowns",
      icon: Activity,
      color: "text-secondary",
      bgColor: "bg-secondary/10",
      borderColor: "border-secondary/20",
      gradient: "from-emerald-700 via-teal-600 to-sky-600",
      fade: "from-emerald-200/50",
      enforcementHint:
        "Only analyze nutritional content of ingredients or recipes. Decline any question unrelated to nutrient analysis.",
    },
    {
      id: "symptoms" as ChatMode,
      title: "Symptoms Checker",
      description: "Describe symptoms to receive triage guidance",
      icon: Stethoscope,
      color: "text-accent",
      bgColor: "bg-accent/10",
      borderColor: "border-accent/20",
      gradient: "from-rose-600 via-orange-600 to-amber-600",
      fade: "from-rose-200/50",
      enforcementHint:
        "Only respond to symptom descriptions, behavior changes, or health concerns. Decline general chat or food questions.",
    },
  ];

  const chatHistories = histories;

  const handleHistorySelect = async (entry: StoredSession) => {
    if (!historyEnabled) {
      toast({
        title: "Upgrade required",
        description: "Chat history is available on Guardian or The Pack plans.",
      });
      return;
    }
    const petMatch = pets.find((pet) => pet.id === entry.pet_id);
    if (!petMatch) {
      toast({
        title: "Pet not found",
        description: "Please re-sync your pets before opening this session.",
        variant: "destructive",
      });
      return;
    }

    try {
      restoringSessionRef.current = true;
      setSessionId(entry.id);
      const validMode: ChatMode =
        entry.mode === "food" || entry.mode === "nutrition" || entry.mode === "symptoms"
          ? entry.mode
          : "food";
      setMode(validMode);
      setSelectedPet(petMatch);
      setMessages([]);
      const data = await chatApi.getMessages(entry.id);
      if (data.length) {
        const normalized = data.map((record) => ({
          id: record.id,
          role: record.role,
          content: record.content,
          timestamp: new Date(record.timestamp),
        }));
        setMessages(normalized);
        localStorage.setItem(
          `${SESSION_MESSAGES_PREFIX}:${entry.id}`,
          JSON.stringify(
            normalized.map((message) => ({
              ...message,
              timestamp: message.timestamp.toISOString(),
            })),
          ),
        );
      } else {
        const cached = readLocalMessages(entry.id);
        if (cached.length) {
          setMessages(cached);
        } else {
          toast({
            title: "Session cache missing",
            description: "Start a new chat to create local history.",
          });
        }
      }
    } catch (error) {
      console.error("Failed to load session", error);
      toast({
        title: "Unable to load session",
        description: "Please try again shortly.",
        variant: "destructive",
      });
    } finally {
      restoringSessionRef.current = false;
    }
  };

  const validateInputForMode = (text: string, selectedMode: ChatMode) => {
    const lower = text.toLowerCase();
    if (selectedMode === "food") {
      const nutritionKeywords = ["protein", "carb", "macro", "calorie", "vitamin", "nutrition", "nutrient"];
      const symptomKeywords = ["symptom", "vomit", "cough", "rash", "limp", "sick", "hurt"];
      if (nutritionKeywords.some((keyword) => lower.includes(keyword))) {
        return "Nutrition analysis questions are not allowed in Food Suggestions mode.";
      }
      if (symptomKeywords.some((keyword) => lower.includes(keyword))) {
        return "Symptom questions are not allowed in Food Suggestions mode.";
      }
    }
    if (selectedMode === "nutrition") {
      const foodKeywords = ["can", "eat", "safe", "feed", "food", "snack"];
      const symptomKeywords = ["symptom", "vomit", "cough", "rash", "limp", "sick", "hurt"];
      if (foodKeywords.some((keyword) => lower.includes(keyword))) {
        return "Food safety questions are not allowed in Nutrition Analysis mode.";
      }
      if (symptomKeywords.some((keyword) => lower.includes(keyword))) {
        return "Symptom questions are not allowed in Nutrition Analysis mode.";
      }
    }
    if (selectedMode === "symptoms") {
      const foodKeywords = ["eat", "safe", "food", "feed", "snack"];
      const nutritionKeywords = ["protein", "macro", "nutrient", "calorie", "vitamin", "nutrition"];
      if (foodKeywords.some((keyword) => lower.includes(keyword))) {
        return "Food questions are not allowed in Symptoms Checker mode.";
      }
      if (nutritionKeywords.some((keyword) => lower.includes(keyword))) {
        return "Nutrition questions are not allowed in Symptoms Checker mode.";
      }
    }
    if (lower.trim().length <= 2 || ["hi", "hello", "hey", "yo"].includes(lower.trim())) {
      return "PetOWK-P1 only answers animal health, feeding, or symptom questions. Please ask something related to your pet.";
    }
    return null;
  };

  const handleSendMessage = async () => {
    if (!input.trim() || !mode) return;
    if (!selectedPet) {
      toast({
        title: "Select a pet to continue",
        description: "Add or choose a pet so the AI can personalize its advice.",
        variant: "destructive",
      });
      return;
    }

    const validationError = validateInputForMode(input, mode);
    if (validationError) {
      toast({
        title: "Not allowed in this mode",
        description: validationError,
        variant: "destructive",
      });
      return;
    }

    const activeSessionId = await ensureSession();
    if (!activeSessionId) {
      toast({
        title: "Starting session...",
        description: "Please wait a moment and try again.",
        variant: "destructive",
      });
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    persistMessage(userMessage);
    setInput("");
    setIsLoading(true);

    try {
      const currentModeMeta = modes.find((meta) => meta.id === mode)!;
      const prompt = buildPrompt(mode, userMessage.content, selectedPet, currentModeMeta.enforcementHint);
      const aiResponse = await requestAiResponse(prompt, mode);

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: aiResponse,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);
      persistMessage(aiMessage);
    } catch (error) {
      console.error("Failed to get AI response", error);
      toast({
        title: "Could not reach the AI service",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
      const fallbackMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "I couldn't reach the AI service. Please try again in a moment.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, fallbackMessage]);
      persistMessage(fallbackMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyMessage = async (message: Message) => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMessageId(message.id);
      toast({
        title: "Response copied",
        description: "Share it with your vet or save it for later.",
      });
      setTimeout(() => setCopiedMessageId(null), 2000);
    } catch (error) {
      console.error("Failed to copy", error);
      toast({
        title: "Copy failed",
        description: "Try again or check clipboard permissions.",
        variant: "destructive",
      });
    }
  };

  const handleExportPdf = async (message: Message) => {
    try {
      if (!planLimits.allowPdfPlans) {
        toast({
          title: "Upgrade required",
          description: "PDF exports are available on Guardian or The Pack plans.",
        });
        return;
      }
      setDownloadingId(message.id);
      const { jsPDF } = await import("jspdf");
      const logoData = await loadLogoDataUrl();
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 18;
      let y = drawPdfReportHeader(
        doc,
        logoData,
        "Generated via: PetOWK Ollama Assistant (Educational Only)",
        margin,
      );

      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 35, 70);
      doc.setFontSize(16);
      doc.text("PetOWK AI Guidance", margin, y);
      y += 10;
      doc.setFont("helvetica", "normal");
      doc.setTextColor(60, 60, 60);
      doc.setFontSize(11);
      if (selectedPet) {
        doc.text(`Pet: ${selectedPet.name} (${selectedPet.breed}, ${selectedPet.age})`, margin, y);
        y += 6;
      }
      doc.text(`Mode: ${mode ?? "N/A"}`, margin, y);
      y += 10;

      const checkPageBreak = () => {
        if (y > 280) {
          doc.addPage();
          y = 24;
        }
      };

      const sections = message.content.split(/\n+/).filter(Boolean);
      sections.forEach((section) => {
        const clean = normalizePdfText(section);
        const lines = doc.splitTextToSize(clean, pageWidth - margin * 2) as string[];
        lines.forEach((line) => {
          doc.text(line, margin, y);
          y += 6;
          checkPageBreak();
        });
        y += 4;
        checkPageBreak();
      });

      doc.save(`petowk-${selectedPet?.name ?? "pet"}-${message.id}.pdf`);
      toast({ title: "PDF exported", description: "Saved to your device." });
    } catch (error) {
      console.error("Failed to export PDF", error);
      toast({
        title: "Export failed",
        description: "Unable to create PDF. Please retry.",
        variant: "destructive",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  if (!mode) {
    return (
      <div className="relative min-h-[70vh] overflow-hidden bg-gradient-to-br from-background via-muted/20 to-background py-10">
        <div className="pointer-events-none absolute inset-0 opacity-70">
          <div className="absolute -top-32 left-16 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute bottom-10 right-24 h-80 w-80 rounded-full bg-secondary/20 blur-3xl" />
        </div>
        <div className="relative z-10 container mx-auto max-w-6xl space-y-10 px-4">
          <div className="grid items-start gap-6 lg:grid-cols-3">
            <Card className="border border-border/60 bg-card/90 p-6 shadow-xl self-start">
              <div className="flex items-center gap-3 text-primary">
                <Sparkles className="h-5 w-5" />
                <span className="text-sm font-semibold uppercase tracking-[0.3em]">PetOWK - P1</span>
              </div>
              <h1 className="mt-4 text-3xl font-bold">
                Precision AI care for every furry teammate
              </h1>
              <p className="mt-3 text-muted-foreground">
                Select a mode, describe your concern, and PetOWK will tailor guidance by breed, age, and dietary history.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Badge variant="secondary" className="gap-1">
                  <Clock className="h-3.5 w-3.5" /> {isApiConfigured ? "Live Ollama LLM" : "Demo UI (Requires Ollama)"}
                </Badge>
                <Badge variant="secondary" className="gap-1">
                  <BookOpen className="h-3.5 w-3.5" /> Educational only (not vet care)
                </Badge>
              </div>
            </Card>
            <Card className="border border-border/60 bg-card/90 p-6 shadow-xl self-start">
              <h2 className="text-xl font-semibold">Care rituals</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Keep your dashboard updated to unlock smarter insights.
              </p>
              <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
                <li>- Sync pet records weekly for accurate trend tracking.</li>
                <li>- Switch modes instead of mixing topics for clean AI responses.</li>
                <li>- Export summaries before each vet appointment.</li>
              </ul>
            </Card>
            <Card className="border border-border/60 bg-card/90 p-6 shadow-xl self-start">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Saved chats</p>
                  <h2 className="text-lg font-semibold">Session timeline</h2>
                </div>
                <History className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="mt-4 space-y-3">
                {!historyEnabled ? (
                  <p className="text-sm text-muted-foreground">
                    Upgrade to Guardian to save chat history.
                  </p>
                ) : isLoadingSessions ? (
                  <p className="text-sm text-muted-foreground">Loading sessions...</p>
                ) : chatHistories.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No saved chats yet. Start a conversation to see it here.</p>
                ) : (
                  chatHistories.map((history) => (
                    <button
                      key={history.id}
                      type="button"
                      className="w-full rounded-2xl border border-border/60 bg-background/60 p-3 text-left transition hover:border-primary/40 hover:bg-background"
                      onClick={() => handleHistorySelect(history)}
                    >
                      <p className="text-xs text-muted-foreground">
                        {new Date(history.last_activity).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      <p className="text-sm font-semibold text-foreground">
                        {pets.find((pet) => pet.id === history.pet_id)?.name ?? "Pet"}
                      </p>
                      <p className="text-sm text-muted-foreground">{history.title}</p>
                    </button>
                  ))
                )}
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-[360px,1fr]">
            <Card className="border border-border/60 bg-card/90 p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Care profiles</p>
                  <h2 className="text-lg font-semibold">Your pets</h2>
                </div>
                <PawPrint className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="mt-4">
                <PetManager
                  pets={pets}
                  onPetsChange={handlePetsChange}
                  selectedPet={selectedPet}
                  onSelectPet={setSelectedPet}
                  maxPets={planLimits.maxPets === "unlimited" ? undefined : planLimits.maxPets}
                />
              </div>
            </Card>
            <Card className="border border-border/60 bg-card/90 p-8 shadow-2xl">
              <div className="flex flex-col gap-3 text-center">
                <h2 className="text-3xl font-bold">How can PetOWK help today?</h2>
                <p className="text-muted-foreground">
                  Pick one of the specialized modes to keep the AI focused and accurate.
                </p>
              </div>
              {selectedPet ? (
                <div className="mt-8 grid gap-6 md:grid-cols-3">
                  {modes.map((modeOption) => {
                    const locked = !isModeAllowed(modeOption.id);
                    return (
                    <button
                      key={modeOption.id}
                      type="button"
                      disabled={locked}
                      className={`group rounded-2xl border-2 ${modeOption.borderColor} bg-background/50 p-5 text-left transition ${
                        locked ? "cursor-not-allowed opacity-60" : "hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl"
                      }`}
                      onClick={() => {
                        if (locked) {
                          toast({
                            title: "Upgrade required",
                            description: "This mode is available on Guardian or The Pack plans.",
                          });
                          return;
                        }
                        setMode(modeOption.id);
                      }}
                    >
                      <div
                        className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl ${modeOption.bgColor}`}
                      >
                        <modeOption.icon className={`h-6 w-6 ${modeOption.color}`} />
                      </div>
                      <p className="text-lg font-semibold text-foreground">{modeOption.title}</p>
                      <p className="text-sm text-muted-foreground">{modeOption.description}</p>
                      {locked && (
                        <div className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                          <Lock className="h-3.5 w-3.5" />
                          Upgrade to unlock
                        </div>
                      )}
                    </button>
                  )})}
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-border/60 bg-background/40 p-6 text-center">
                  <p className="text-lg font-semibold text-foreground">
                    Add a pet to unlock the AI controls
                  </p>
                  <p className="text-sm text-muted-foreground">
                    PetOWK customizes every response using species, breed, and age.
                  </p>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (!selectedPet) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background flex items-center justify-center">
        <Card className="p-8 max-w-md text-center">
          <p className="text-xl mb-4">No pet selected</p>
          <Button onClick={() => setMode(null)}>Go Back</Button>
        </Card>
      </div>
    );
  }

  const currentMode = modes.find((m) => m.id === mode)!;

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-background via-muted/15 to-background">
      <div className="pointer-events-none absolute inset-0 opacity-70">
        <div className="absolute -top-24 right-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute bottom-0 left-12 h-72 w-72 rounded-full bg-secondary/20 blur-3xl" />
      </div>
      <div className="relative z-10 container mx-auto grid gap-6 px-4 py-10 lg:grid-cols-[320px,1fr]">
        <div className="space-y-6">
          <Card
            className={`border border-border/50 bg-gradient-to-br ${currentMode.gradient} text-primary-foreground p-6 shadow-2xl`}
          >
            <div className="flex items-center gap-3">
              <Sparkles className="h-6 w-6" />
              <p className="text-sm font-medium uppercase tracking-[0.4em]">Live Mode</p>
            </div>
            <h2 className="mt-4 text-3xl font-bold">{currentMode.title}</h2>
            <p className="text-sm text-primary-foreground/90">{currentMode.description}</p>
            <div className="mt-6 grid gap-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="opacity-80">Pet</span>
                <span className="font-semibold">
                  {selectedPet.name} ({selectedPet.breed})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="opacity-80">Mode guardrails</span>
                <span className="font-semibold capitalize">{currentMode.id}</span>
              </div>
            </div>
          </Card>

          <Card className="border border-border/60 bg-card/90 p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Previous sessions</p>
                <h3 className="text-lg font-semibold">Revisit a chat</h3>
              </div>
              <History className="h-5 w-5 text-muted-foreground" />
            </div>
            <ScrollArea className="mt-4 h-[220px] pr-2">
              <div className="space-y-3">
                {!historyEnabled ? (
                  <p className="text-sm text-muted-foreground">Upgrade to Guardian to save sessions.</p>
                ) : isLoadingSessions ? (
                  <p className="text-sm text-muted-foreground">Loading sessions...</p>
                ) : chatHistories.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Once you chat, sessions will appear here.</p>
                ) : (
                  chatHistories.map((history) => (
                    <button
                      key={history.id}
                      type="button"
                      className="w-full rounded-2xl border border-border/60 bg-background/50 p-3 text-left transition hover:border-primary/50 hover:bg-background"
                      onClick={() => handleHistorySelect(history)}
                    >
                      <p className="text-xs text-muted-foreground">
                        {new Date(history.last_activity).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      <p className="text-sm font-semibold text-foreground">
                        {pets.find((pet) => pet.id === history.pet_id)?.name ?? "Pet"}
                      </p>
                      <p className="text-sm text-muted-foreground">{history.title}</p>
                    </button>
                  ))
                )}
              </div>
            </ScrollArea>
          </Card>

          <Card className="border border-border/60 bg-card/90 p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Care profiles</p>
                <h3 className="text-lg font-semibold">Switch pet</h3>
              </div>
              <PawPrint className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="mt-4">
              <PetManager
                pets={pets}
                onPetsChange={handlePetsChange}
                selectedPet={selectedPet}
                onSelectPet={setSelectedPet}
                maxPets={planLimits.maxPets === "unlimited" ? undefined : planLimits.maxPets}
              />
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border border-border/60 bg-card/90 p-5 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${currentMode.bgColor}`}>
                  <currentMode.icon className={`h-6 w-6 ${currentMode.color}`} />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Active session</p>
                  <h2 className="text-2xl font-bold text-foreground">{currentMode.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    Tailored for {selectedPet.name} ({selectedPet.breed}) ·{" "}
                    {isApiConfigured ? "Powered by Ollama (/ai/generate)" : "Backend + Ollama required for AI replies"}
                  </p>
                </div>
              </div>
              <Button variant="outline" onClick={() => setMode(null)}>
                Change mode
              </Button>
            </div>
          </Card>

          <Card className="border border-border/60 bg-card/95 p-0 shadow-2xl">
            <div className="relative overflow-hidden rounded-t-3xl rounded-b-xl">
              <div
                className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${currentMode.fade} to-transparent`}
              />
              <ScrollArea className="h-[520px] space-y-4 p-6">
                {messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <div className={`mb-4 flex h-20 w-20 items-center justify-center rounded-2xl ${currentMode.bgColor}`}>
                      <currentMode.icon className={`h-10 w-10 ${currentMode.color}`} />
                    </div>
                    <h3 className="text-xl font-semibold">Start a conversation</h3>
                    <p className="mt-2 max-w-md text-sm text-muted-foreground">
                      {mode === "food" && "Ask if a specific ingredient is safe and get portion guidance instantly."}
                      {mode === "nutrition" && "Paste a label or recipe to receive macronutrient breakdowns."}
                      {mode === "symptoms" && "Describe unusual behaviors and PetOWK will triage urgency."}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {messages.map((message) => (
                      <div key={message.id} className="space-y-1">
                        <div className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                          {message.role === "assistant" && (
                            <Avatar className="flex h-9 w-9 items-center justify-center bg-primary/10">
                              <Bot className="h-5 w-5 text-primary" />
                            </Avatar>
                          )}
                          <div
                            className={`max-w-[80%] rounded-3xl px-4 py-3 text-sm leading-relaxed shadow ${
                              message.role === "user"
                                ? "bg-primary text-primary-foreground"
                                : "bg-background text-foreground"
                            }`}
                          >
                            {message.content}
                          </div>
                          {message.role === "user" && (
                            <Avatar className="flex h-9 w-9 items-center justify-center bg-accent/10">
                              <span className="text-lg">{selectedPet.emoji}</span>
                            </Avatar>
                          )}
                        </div>
                        {message.role === "assistant" && (
                          <div className="flex flex-wrap items-center gap-3 pl-11 text-xs text-muted-foreground">
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(message)}
                              className="inline-flex items-center gap-1 rounded-full border border-border/60 px-3 py-1 transition hover:border-primary/60 hover:text-primary"
                            >
                              {copiedMessageId === message.id ? (
                                <ClipboardCheck className="h-3.5 w-3.5" />
                              ) : (
                                <Clipboard className="h-3.5 w-3.5" />
                              )}
                              Copy
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExportPdf(message)}
                              disabled={downloadingId === message.id || !planLimits.allowPdfPlans}
                              className="inline-flex items-center gap-1 rounded-full border border-border/60 px-3 py-1 transition hover:border-primary/60 hover:text-primary disabled:opacity-50"
                            >
                              <FileDown className="h-3.5 w-3.5" />
                              {downloadingId === message.id
                                ? "Exporting..."
                                : planLimits.allowPdfPlans
                                ? "Export PDF"
                                : "Upgrade to export"}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex gap-3">
                        <Avatar className="flex h-9 w-9 items-center justify-center bg-primary/10">
                          <Bot className="h-5 w-5 text-primary" />
                        </Avatar>
                        <div className="rounded-3xl bg-background px-4 py-3">
                          <div className="flex gap-1">
                            <div className="h-2 w-2 animate-bounce rounded-full bg-primary/50" />
                            <div
                              className="h-2 w-2 animate-bounce rounded-full bg-primary/50"
                              style={{ animationDelay: "0.15s" }}
                            />
                            <div
                              className="h-2 w-2 animate-bounce rounded-full bg-primary/50"
                              style={{ animationDelay: "0.3s" }}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </ScrollArea>
            </div>
          </Card>

          <Card className="border border-border/60 bg-card/90 p-5 shadow-xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex flex-col gap-4 lg:flex-row"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  mode === "food"
                    ? "E.g., Can dogs eat blackberries?"
                    : mode === "nutrition"
                    ? "Share an ingredient list to analyze"
                    : "Describe symptoms with as much detail as possible"
                }
                className="flex-1 border-border bg-background/80"
                disabled={isLoading}
              />
              <Button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="flex items-center gap-2"
              >
                <Send className="h-4 w-4" />
                Send
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
