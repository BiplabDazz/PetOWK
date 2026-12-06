import { Card } from "@/components/ui/card";

const HowItWorks = () => {
  return (
    <section className="bg-muted/40 py-20">
      <div className="container mx-auto grid gap-10 px-4 lg:grid-cols-2">
        <div className="space-y-6">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">Why pet families love PetOWK</p>
          <h2 className="text-4xl font-bold text-foreground">Because every companion deserves thoughtful rituals</h2>
          <p className="text-muted-foreground">
            Every flow is crafted for the way pets actually live: quiet observation, bursts of play, delicate routines.
            PetOWK keeps pace by gathering your notes, reminders, and AI insights in one serene space.
          </p>
          <div className="rounded-[2.5rem] bg-white/80 p-6 shadow-xl">
            <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Relaxation &amp; comfort</p>
            <h3 className="mt-3 text-2xl font-semibold text-foreground">Pets make life calmer</h3>
            <p className="text-sm text-muted-foreground">
              The sound of a purr, the steady breath of a sleeping pup, the curiosity of a rabbit—PetOWK helps you
              protect those moments with better nutrition and wellbeing tracks.
            </p>
            <a href="#wellness" className="mt-4 text-sm font-semibold text-primary underline-offset-4 hover:underline">
              Discover more benefits
            </a>
          </div>
        </div>
        <div className="space-y-6">
          <Card className="rounded-[2.5rem] border border-border/60 bg-white/80 p-6 shadow-xl">
            <h3 className="text-xl font-semibold">How PetOWK works</h3>
            <div className="mt-6 space-y-5 text-sm text-muted-foreground">
              <div>
                <p className="text-lg font-semibold text-foreground">1. Create a pet profile</p>
                <p>Add species, quirks, allergies, and lifestyle notes so every answer is hyper-personal.</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">2. Pick a mode</p>
                <p>
                  Food, Nutrition, or Symptoms ensures the AI stays focused and gives you precise advice—no noisy chatter.
                </p>
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">3. Save &amp; share insights</p>
                <p>Export PDF reports, send them to your vet, or build a scrapbook of every pet’s health story.</p>
              </div>
            </div>
          </Card>
          <Card className="rounded-[2.5rem] border border-border/60 bg-white/80 p-6 shadow-xl">
            <h3 className="text-xl font-semibold">Pet parent essentials</h3>
            <ul className="mt-4 space-y-4 text-sm text-muted-foreground">
              <li>• Calm-friendly UI with soft tones and breathing room.</li>
              <li>• Notes sync so you can log behavior while snuggling, walking, or training.</li>
              <li>• Alerts when it’s time for grooming, vaccines, enrichment, or a refill.</li>
            </ul>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
