import { Button } from "./ui/button";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const CTA = () => {
  return (
    <section className="py-24">
      <div className="container mx-auto px-4">
        <div className="relative overflow-hidden rounded-[3rem] border border-border/60 bg-gradient-to-br from-[#ffb57f] via-[#ff8c3c] to-[#1b2033] p-10 text-primary-foreground shadow-2xl lg:flex lg:items-center lg:justify-between">
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.4em]">Ready for calmer companion care?</p>
            <h2 className="text-4xl font-bold leading-tight">
              Turn PetOWK into your pet family’s personal care studio
            </h2>
            <p className="text-sm text-primary-foreground/80">
              Personalized plans, AI-backed check-ins, and a team of animal lovers at your side.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button asChild size="lg" className="rounded-full bg-white px-6 py-4 text-foreground">
                <Link to="/chat" state={{ requireAuth: true }}>
                  Join PetOWK
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full border border-white/70 bg-transparent px-6 py-4 text-white hover:bg-white/10"
              >
                <a href="#pricing">Explore plans</a>
              </Button>
            </div>
          </div>
          <div className="mt-8 flex flex-col gap-3 text-right text-sm font-semibold text-white/80 lg:mt-0">
            <p>✓ Self-hosted Ollama AI chat</p>
            <p>✓ Template-based wellness planners</p>
            <p>✓ Educational guidance only (verify with a vet)</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTA;
