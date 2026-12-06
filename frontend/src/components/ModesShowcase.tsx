import { Bot, Brain, Sparkles, Dumbbell, UtensilsCrossed, HeartPulse } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const modes = [
  {
    title: "Food Suggestions",
    description: "Ask about any snack or ingredient and instantly learn if it is safe for your pet.",
    icon: Bot,
    accent: "from-primary/80 to-primary",
    mode: "food",
  },
  {
    title: "Nutrition Analysis",
    description: "Drop in kibble labels or homemade meals to get a nutrient breakdown in seconds.",
    icon: Brain,
    accent: "from-secondary/80 to-secondary",
    mode: "nutrition",
  },
  {
    title: "Symptom Checker",
    description: "Describe what you are observing and we'll triage, document, and escalate if needed.",
    icon: Sparkles,
    accent: "from-accent/70 to-accent",
    mode: "symptoms",
  },
] as const;

const wellnessAddons = [
  {
    title: "Diet Plan Generator",
    description: "Custom nutrition protocols with macros, meals, and vet safety notes.",
    icon: UtensilsCrossed,
    accent: "from-primary/60 to-primary/90",
    to: "/wellness/diet-plan",
  },
  {
    title: "Exercise Plan Generator",
    description: "Structure warmups, cardio blocks, and recovery based on goals.",
    icon: Dumbbell,
    accent: "from-secondary/60 to-secondary/90",
    to: "/wellness/exercise-plan",
  },
  {
    title: "Pet Mental Health & Support",
    description: "Co-regulation itineraries, trigger notes, and escalation cues.",
    icon: HeartPulse,
    accent: "from-accent/60 to-accent/90",
    to: "/wellness/mental-health",
  },
] as const;

const ModesShowcase = () => {
  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="mb-12 text-center space-y-4">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">AI Vet Modes</p>
          <h2 className="text-4xl font-bold lg:text-5xl">
            Designed for the way modern pet parents make decisions
          </h2>
          <p className="mx-auto max-w-2xl text-muted-foreground">
            Switch modes on the fly or deep-dive into one workflow. Each experience is tuned for a specific moment - from
            midnight "can they eat this?" searches to documenting symptoms before you head to the vet.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
          {modes.map((mode) => (
            <Card
              key={mode.mode}
              className="relative overflow-hidden border-2 border-transparent bg-card/80 p-6 shadow-xl transition hover:-translate-y-2 hover:border-primary/40"
            >
              <div className={`absolute inset-0 opacity-20 bg-gradient-to-br ${mode.accent}`} />
              <div className="relative z-10">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-background/80 shadow-inner">
                  <mode.icon className="h-6 w-6 text-foreground" />
                </div>
                <h3 className="text-2xl font-semibold">{mode.title}</h3>
                <p className="mt-3 text-muted-foreground">{mode.description}</p>

                <div className="mt-6">
                  <Button asChild size="sm">
                    <Link to="/chat" state={{ presetMode: mode.mode }}>
                      Try in Dashboard
                    </Link>
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <div className="mt-14">
          <p className="text-center text-sm font-semibold uppercase tracking-[0.3em] text-muted-foreground">
            Beyond the chat
          </p>
          <h3 className="mt-3 text-center text-3xl font-bold">Template-based wellness planners</h3>
          <p className="mt-3 mx-auto max-w-3xl text-center text-muted-foreground">
            Alongside the Ollama-powered AI chat, PetOWK includes deterministic template generators for diet,
            exercise, and calm-care worksheets. Review all generated plans with your veterinarian before use.
          </p>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {wellnessAddons.map((tool) => (
              <Card
                key={tool.title}
                className="relative overflow-hidden border-2 border-transparent bg-card/80 p-6 shadow-xl transition hover:-translate-y-2 hover:border-secondary/40"
              >
                <div className={`absolute inset-0 opacity-20 bg-gradient-to-br ${tool.accent}`} />
                <div className="relative z-10 flex flex-col gap-4">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-background/80 shadow-inner">
                    <tool.icon className="h-6 w-6 text-foreground" />
                  </div>
                  <div>
                    <h4 className="text-xl font-semibold">{tool.title}</h4>
                    <p className="mt-2 text-sm text-muted-foreground">{tool.description}</p>
                  </div>
                  <Button asChild variant="secondary" size="sm" className="self-start rounded-full px-4">
                    <Link to={tool.to}>Open tool</Link>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ModesShowcase;
