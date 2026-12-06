import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";

const Features = () => {
  return (
    <section className="bg-muted py-16">
      <div className="container mx-auto space-y-12 px-4">
        <div className="grid gap-10 rounded-[2.5rem] bg-white/70 p-10 shadow-xl lg:grid-cols-2">
          <div className="space-y-6">
            <p className="text-sm uppercase tracking-[0.3em] text-primary">Pets make life better</p>
            <h2 className="text-4xl font-bold text-foreground">
              Because every paw, whisker, and flutter deserves reverence
            </h2>
            <p className="text-muted-foreground">
              From playful puppies to zen bunnies, our companions bring curiosity and calm into every home. PetOWK keeps
              that bond strong by uniting sensor data, AI trend spotting, and vet playbooks in one serene workspace.
            </p>
            <div className="space-y-4 text-sm text-muted-foreground">
              <div>
                <p className="text-lg font-semibold text-foreground">Relaxation &amp; proactive care</p>
                <p>AI patterns highlight when routines drift so you can act before stress appears.</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">Precision companionship</p>
                <p>Custom alerts encourage mindful play, enrichment, and rest across every species.</p>
              </div>
            </div>
            <a href="#wellness" className="text-primary underline-offset-4 hover:underline">
              Discover more benefits
            </a>
          </div>
          <div className="flex flex-col gap-6">
            <div className="rounded-[2.5rem] bg-white p-4 shadow-lg">
              <img
                src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=700&q=80"
                alt="Dog and cat relaxing"
                className="h-80 w-full rounded-[2rem] object-cover"
              />
            </div>
            <div className="rounded-3xl border border-border/60 bg-white p-4 shadow">
              <p className="text-sm font-semibold text-foreground">Open-source companion care workspace</p>
              <p className="text-sm text-muted-foreground">
                Designed to help pet caregivers organize profiles, feeding questions, and symptom logs before speaking
                with a licensed veterinarian.
              </p>
              <Link
                to="/about"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
              >
                Learn more
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Features;
