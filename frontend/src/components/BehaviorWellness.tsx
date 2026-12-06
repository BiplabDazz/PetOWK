import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const BehaviorWellness = () => {
  return (
    <section className="bg-muted/30 py-20">
      <div className="container mx-auto grid gap-8 px-4 lg:grid-cols-[1.1fr,0.9fr]">
        <Card className="rounded-[2.5rem] border border-border/60 bg-white p-8 shadow-xl">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">Behavior &amp; wellness</p>
          <h2 className="mt-4 text-4xl font-bold text-foreground">Understand what your pets are trying to say</h2>
          <p className="mt-3 text-muted-foreground">
            Use PetOWK’s structured logs and template calm-care worksheets to document behavior patterns—whether it’s a
            vocal husky, a shy rabbit, or a curious kitten—so you can review clear notes with a veterinarian or
            behaviorist.
          </p>
          <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
            <li>• Structured trigger and stress-signal tracking per pet profile.</li>
            <li>• Printable calm-care template worksheets for veterinary review.</li>
            <li>• Ollama-powered chat guidance for general care questions (not medical diagnosis).</li>
          </ul>
          <Button asChild className="mt-6 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">
            <Link to="/contact">Book behavior session</Link>
          </Button>
        </Card>
        <div className="grid gap-6">
          <img
            src="https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=600&q=80"
            className="h-64 w-full rounded-[2rem] object-cover shadow-lg"
            alt="Dog with owner"
          />
          <img
            src="https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?auto=format&fit=crop&w=600&q=80"
            className="h-64 w-full rounded-[2rem] object-cover shadow-lg"
            alt="AI technology dashboard"
          />
        </div>
      </div>
    </section>
  );
};

export default BehaviorWellness;
