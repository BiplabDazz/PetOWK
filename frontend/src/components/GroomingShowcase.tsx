const wellnessPortfolios = [
  {
    title: "Metabolic check-ins",
    description: "AI dashboards showing weight, hydration, and caloric trends at a glance.",
    image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=600&q=80",
  },
  {
    title: "Activity + enrichment",
    description: "Side-by-side visualizations of walks, play sessions, and rest for dogs & cats.",
    image: "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=600&q=80",
  },
  {
    title: "Calm & recovery",
    description: "Care plans for seniors or post-op pets with alerts for meds, stretches, and cuddles.",
    image: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80",
  },
];

const GroomingShowcase = () => {
  return (
    <section className="bg-white py-20">
      <div className="container mx-auto space-y-8 px-4 text-center">
        <h2 className="text-4xl font-bold text-foreground">Wellness portfolios powered by PetOWK</h2>
        <p className="mx-auto max-w-2xl text-muted-foreground">
          Visualize your pet’s health journey—every portfolio mixes AI insights, vet recommendations, and the daily
          rituals you log inside PetOWK.
        </p>
        <div className="grid gap-6 md:grid-cols-3">
          {wellnessPortfolios.map((style) => (
            <div key={style.title} className="rounded-[2rem] border border-border/60 bg-muted/40 p-4">
              <img src={style.image} alt={style.title} className="h-56 w-full rounded-[1.5rem] object-cover" />
              <h3 className="mt-4 text-xl font-semibold text-foreground">{style.title}</h3>
              <p className="text-sm text-muted-foreground">{style.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default GroomingShowcase;
