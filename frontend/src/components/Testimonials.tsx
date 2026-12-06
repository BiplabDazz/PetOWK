import { Card } from "@/components/ui/card";

const testimonials = [
  {
    quote:
      "Example Use Case: Tracking meals, hydration notes, and symptom timelines for two rescue dogs in one place makes every veterinary checkup faster.",
    name: "Sample Guardian Persona",
    role: "Demo Use Case — Rescue Household",
  },
  {
    quote:
      "Example Use Case: Pre-visit summaries exported as PDFs help caregivers communicate clearly with their local veterinary team.",
    name: "Sample Clinic Workflow",
    role: "Demo Use Case — Care Preparation",
  },
  {
    quote:
      "Example Use Case: Mode-focused chat prompts keep food safety, nutrition breakdowns, and symptom questions organized by pet breed and age.",
    name: "Sample Community Persona",
    role: "Demo Use Case — Multi-Pet Care",
  },
];

const Testimonials = () => {
  return (
    <section className="bg-muted/40 py-24">
      <div className="container mx-auto px-4">
        <div className="mb-12 text-center">
          <p className="text-sm uppercase tracking-[0.2em] text-primary">Example Workflows (Demo Content)</p>
          <h2 className="mt-3 text-4xl font-bold lg:text-5xl">Built for caregivers &amp; contributors</h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            Illustrative demonstration cards showing how households and self-hosters use PetOWK’s structured chat and
            planning tools.
          </p>
        </div>
        <div className="grid gap-8 lg:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <Card
              key={testimonial.name}
              className="flex h-full flex-col gap-4 border border-border/60 bg-card/90 p-6 shadow-lg"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <p className="text-lg leading-relaxed text-foreground">"{testimonial.quote}"</p>
              <div>
                <p className="font-semibold text-foreground">{testimonial.name}</p>
                <p className="text-sm text-muted-foreground">{testimonial.role}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
