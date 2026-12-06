import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Brain, HeartPulse, ShieldCheck, Users } from "lucide-react";
import { SITE_CONFIG } from "@/lib/siteConfig";

const principles = [
  {
    icon: Brain,
    title: "Human-centered AI",
    description:
      "We prototype with veterinarians so every recommendation feels conversational, transparent, and clinically useful.",
  },
  {
    icon: HeartPulse,
    title: "Preventive-first mindset",
    description: "We focus on proactive coaching and early detection so families feel prepared long before a crisis.",
  },
  {
    icon: ShieldCheck,
    title: "Trust & data ethics",
    description: "We encrypt pet profiles by default and give guardians control over sharing with clinics or rescuers.",
  },
  {
    icon: Users,
    title: "Community partnership",
    description: "We build alongside rescues, NGOs, and local vets to ensure the platform serves real frontline needs.",
  },
];

const About = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/30 to-background">
      <section className="container mx-auto px-4 py-20">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">About</p>
          <h1 className="mt-4 text-4xl font-bold lg:text-5xl">Powered by {SITE_CONFIG.orgName}</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            We are an open-source human + AI community reimagining companion animal care. PetOWK is designed to help
            every caregiver act confidently in the moments that matter.
          </p>
        </div>
      </section>

      <section className="container mx-auto px-4 pb-20">
        <div className="grid gap-10 lg:grid-cols-2">
          <Card className="border border-border/60 bg-card/90 p-8 shadow-xl">
            <h2 className="text-2xl font-semibold">Our Mission</h2>
            <p className="mt-4 text-muted-foreground">
              We believe compassionate AI can extend the reach of every veterinary expert. By combining natural
              conversation, instant nutrition insights, and structured symptom logs, we give guardians and clinicians a
              shared playbook.
            </p>
            <p className="mt-4 text-muted-foreground">
              We collaborate with rescue centers, clinics, and open-source contributors to validate flows, test
              accuracy, and translate complex advice into calm, trustworthy coaching.
            </p>
          </Card>

          <Card className="border border-border/60 bg-card/90 p-8 shadow-xl">
            <h2 className="text-2xl font-semibold">Where we work</h2>
            <p className="mt-4 text-muted-foreground">{SITE_CONFIG.orgName}</p>
            <p className="text-muted-foreground">{SITE_CONFIG.officeAddress}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/contact">Schedule a briefing</Link>
              </Button>
            </div>
          </Card>
        </div>
      </section>

      <section className="container mx-auto px-4 pb-20">
        <div className="mb-10 text-center">
          <p className="text-sm uppercase tracking-[0.2em] text-secondary">What guides us</p>
          <h2 className="mt-3 text-3xl font-bold lg:text-4xl">Principles behind the assistant</h2>
          <p className="mx-auto mt-3 max-w-3xl text-muted-foreground">
            We build for clarity, empathy, and safety. Each principle ties back to a real conversation with pet parents
            or veterinarians.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {principles.map((principle) => (
            <Card key={principle.title} className="border border-border/60 bg-card/80 p-6 shadow-lg">
              <principle.icon className="h-8 w-8 text-primary" />
              <h3 className="mt-4 text-xl font-semibold">{principle.title}</h3>
              <p className="mt-2 text-muted-foreground">{principle.description}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
};

export default About;
