import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { ArrowRight, Sparkles, Star, Users2 } from "lucide-react";
import { Link } from "react-router-dom";

const heroPrimary =
  "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80";
const heroSecondary =
  "https://images.unsplash.com/photo-1502672023488-70e25813eb80?auto=format&fit=crop&w=600&q=80";

const Hero = () => {
  const siteSettings = useSiteSettings();

  return (
    <section id="home" className="relative overflow-hidden bg-[var(--hero-gradient)]">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 right-6 h-72 w-72 rounded-full bg-primary/30 blur-[160px]" />
        <div className="absolute bottom-0 left-12 h-80 w-80 rounded-full bg-secondary/30 blur-[180px]" />
      </div>
      <div className="relative z-10 mx-auto flex max-w-6xl flex-col gap-12 px-4 pb-20 pt-24 lg:flex-row lg:items-center">
        <div className="space-y-8 lg:w-1/2">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/70 px-4 py-1 text-sm font-semibold text-foreground shadow-lg">
            <Sparkles className="h-4 w-4 text-primary" />
            PetOWK AI vet intelligence for every companion
          </div>
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {siteSettings.heroBadge}
            </div>
            <p className="text-sm font-semibold uppercase tracking-[0.4em] text-muted-foreground">Whole-family wellness</p>
            <h1 className="text-4xl font-bold leading-tight text-foreground sm:text-5xl lg:text-6xl">
              {siteSettings.heroHeadline}
            </h1>
            <p className="text-lg text-muted-foreground">{siteSettings.heroSubheadline}</p>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <Link to="/chat" state={{ presetMode: null, presetPetId: null, presetPrompt: null, requireAuth: true }}>
                <Button size="lg" className="gap-2 rounded-full bg-primary px-8 py-6 text-base shadow-lg">
                  {siteSettings.primaryCta}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button size="lg" variant="outline" className="rounded-full border-border bg-white/70 px-8 py-6 text-base">
                    {siteSettings.secondaryCta}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Coming Soon</TooltipContent>
              </Tooltip>
            </div>
            <span className="text-xs font-medium text-primary/80">Chat with the AI instantly.</span>
          </div>
          <div className="flex flex-col gap-2 rounded-2xl border border-border/60 bg-white/80 p-4 shadow-md max-w-lg">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sample question</div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex-1 rounded-xl border border-border bg-white px-3 py-3 text-sm text-foreground shadow-inner">
                {siteSettings.sampleQuestion}
              </div>
              <Link
                to="/chat"
                state={{
                  presetPrompt: siteSettings.sampleQuestion,
                  requireAuth: true,
                }}
              >
                <Button className="rounded-full bg-secondary px-5 text-sm text-secondary-foreground shadow">
                  Ask
                </Button>
              </Link>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { value: "Ollama", label: "Self-hosted LLM chat proxy" },
              { value: "3 Modes", label: "Food, nutrition, and symptoms" },
              { value: "MIT", label: "Open-source companion care UI" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-3xl border border-border/60 bg-[var(--card-gradient)] p-4 shadow">
                <p className="text-3xl font-bold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:w-1/2">
          <div className="relative rounded-[2.5rem] bg-white/80 p-6 shadow-xl">
            <div className="rounded-[2rem] bg-white p-2 shadow-inner">
              <img src={heroPrimary} alt="Happy dog and cat" className="h-[380px] w-full rounded-[1.8rem] object-cover" />
            </div>
            <div className="absolute -left-6 top-10 rounded-3xl bg-white/90 p-4 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-primary/10 p-3">
                  <Star className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Educational Only</p>
                  <p className="text-xs text-muted-foreground">Not a substitute for vet care</p>
                </div>
              </div>
            </div>
            <div className="absolute -right-8 bottom-6 flex w-40 flex-col items-center gap-3 rounded-[2rem] bg-white p-3 text-center shadow-lg">
              <img src={heroSecondary} alt="Pet parent smiling" className="h-24 w-full rounded-2xl object-cover" />
              <div>
                <p className="text-sm font-semibold text-foreground">Multi-Pet Profiles</p>
                <p className="text-xs text-muted-foreground">Organize daily care notes</p>
              </div>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-4">
            <div className="flex items-center gap-3 rounded-3xl border border-border/60 bg-[var(--card-gradient)] px-4 py-3 shadow">
              <Users2 className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-semibold">Open-source platform</p>
                <p className="text-xs text-muted-foreground">Built for multi-pet households</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-3xl border border-border/60 bg-[var(--card-gradient)] px-4 py-3 shadow">
              <Star className="h-5 w-5 text-secondary-foreground" />
              <div>
                <p className="text-sm font-semibold">Vet-reviewed needed</p>
                <p className="text-xs text-muted-foreground">Verify outputs with a clinician</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
