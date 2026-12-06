const stats = [
  { value: "3 Modes", label: "Ollama-powered chat workflows" },
  { value: "3 Planners", label: "Template-based wellness outlines" },
  { value: "Self-Host", label: "Express + Postgres + Ollama" },
  { value: "Demo Mode", label: "Optional browser-local preview" },
];

const Stats = () => {
  return (
    <section className="py-14">
      <div className="container mx-auto px-4">
        <div className="grid gap-6 rounded-3xl border border-border/60 bg-card/80 p-8 shadow-lg backdrop-blur lg:grid-cols-4">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className="text-center lg:text-left"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <p className="text-3xl font-black text-primary lg:text-4xl">{stat.value}</p>
              <p className="mt-2 text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Stats;
