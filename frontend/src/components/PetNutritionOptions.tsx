import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";

const guides = [
  {
    title: "Balanced meals for mixed households",
    category: "Nutrition",
    description: "How to portion food when you have dogs, cats, and small pets sharing the kitchen.",
    image: "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=600&q=80",
  },
  {
    title: "Anxiety-free vet visits",
    category: "Behavior",
    description: "Prep routines that keep carriers calm and pups confident before appointments.",
    image: "https://images.unsplash.com/photo-1502672023488-70e25813eb80?auto=format&fit=crop&w=600&q=80",
  },
  {
    title: "Grooming tips for fluffy + short coats",
    category: "Grooming",
    description: "Tools and steps to keep every texture glossy between spa appointments.",
    image: "https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?auto=format&fit=crop&w=600&q=80",
  },
  {
    title: "Travel checklist for adventurous pets",
    category: "Lifestyle",
    description: "Safety kits, hydration hacks, and stress-free boarding prep.",
    image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=600&q=80",
  },
  {
    title: "Training twins: puppy & kitten",
    category: "Training",
    description: "Coaching schedules that help littermates learn side by side.",
    image: "https://images.unsplash.com/photo-1508672019048-805c876b67e2?auto=format&fit=crop&w=600&q=80",
  },
  {
    title: "Small pet enrichment station",
    category: "Enrichment",
    description: "DIY tunnels, safe chews, and sensory fun for rabbits and hamsters.",
    image: "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=600&q=80",
  },
];

const PetNutritionOptions = () => {
  return (
    <section className="bg-muted/20 py-20">
      <div className="container mx-auto space-y-6 px-4">
        <div className="space-y-3 text-left">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">Guides &amp; articles (Sample Content)</p>
          <h2 className="text-4xl font-bold text-foreground">Sample care guides across life stages</h2>
          <p className="max-w-3xl text-muted-foreground">
            Demonstration articles showing how nutrition, behavior, and enrichment guides appear in the journal. Review
            any care changes with a licensed veterinarian.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {guides.map((item) => (
            <Card key={item.title} className="overflow-hidden rounded-[2rem] border border-border/60 bg-white shadow-lg">
              <div className="h-44">
                <img src={item.image} alt={item.title} className="h-full w-full object-cover" />
              </div>
              <div className="space-y-2 p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">{item.category}</p>
                <p className="text-xl font-semibold text-foreground">{item.title}</p>
                <p className="text-sm text-muted-foreground">{item.description}</p>
                <Link to="/blog" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
                  Read article
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PetNutritionOptions;
