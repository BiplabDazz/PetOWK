import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";

const Benefits = () => {
  return (
    <section id="wellness" className="bg-white py-20">
      <div className="container mx-auto grid gap-10 px-4 lg:grid-cols-[1.1fr,0.9fr]">
        <div className="space-y-4">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">Wellness consultations</p>
          <h2 className="text-4xl font-bold text-foreground">
            Ensure every companion’s health with expert consults
          </h2>
          <p className="text-muted-foreground">
            Organize pet profiles, prepare structured questions before clinic visits, and export printable summaries
            for dogs, cats, and small pets alike. Consultation booking is an optional integration not enabled in the
            base open-source release.
          </p>
          <div className="rounded-[2rem] border border-border/60 bg-muted/60 p-6">
            <p className="text-lg font-semibold text-foreground">Key features</p>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li>• Comprehensive health checkups tailored to species, breed, and lifestyle.</li>
              <li>• Dietary guidance so meals match energy levels, allergies, and enrichment goals.</li>
              <li>• Preventive plans for vaccines, dental care, enrichment, and stress triggers.</li>
            </ul>
          </div>
          <Link
            to="/contact"
            className="inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
          >
            Book consultation
          </Link>
        </div>
        <div className="space-y-5">
          <Card className="rounded-[2.5rem] border border-border/60 bg-white p-4 shadow-xl">
            <img
              src="https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?auto=format&fit=crop&w=600&q=80"
              alt="Veterinarian with dog"
              className="h-64 w-full rounded-[2rem] object-cover"
            />
          </Card>
          <Card className="rounded-[2.5rem] border border-border/60 bg-white p-4 shadow-xl">
            <img
              src="https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=600&q=80"
              alt="Vet holding small pet"
              className="h-64 w-full rounded-[2rem] object-cover"
            />
          </Card>
        </div>
      </div>
    </section>
  );
};

export default Benefits;
