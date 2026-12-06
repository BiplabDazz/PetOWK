import Hero from "@/components/Hero";
import Stats from "@/components/Stats";
import ModesShowcase from "@/components/ModesShowcase";
import Features from "@/components/Features";
import HowItWorks from "@/components/HowItWorks";
import PricingSection from "@/components/PricingSection";
import Testimonials from "@/components/Testimonials";
import PetNutritionOptions from "@/components/PetNutritionOptions";
import BehaviorWellness from "@/components/BehaviorWellness";
import GroomingShowcase from "@/components/GroomingShowcase";
import FAQSection from "@/components/FAQSection";
import Benefits from "@/components/Benefits";
import CTA from "@/components/CTA";
import { useSiteSettings } from "@/hooks/useSiteSettings";

const Index = () => {
  const siteSettings = useSiteSettings();

  return (
    <div className="min-h-screen">
      <Hero />
      {siteSettings.sections.stats && <Stats />}
      {siteSettings.sections.modes && <ModesShowcase />}
      <Features />
      <HowItWorks />
      {siteSettings.sections.pricing && <PricingSection />}
      {siteSettings.sections.testimonials && <Testimonials />}
      {siteSettings.sections.wellness && (
        <>
          <PetNutritionOptions />
          <BehaviorWellness />
          <GroomingShowcase />
        </>
      )}
      {siteSettings.sections.faq && <FAQSection />}
      <Benefits />
      {siteSettings.sections.cta && <CTA />}
    </div>
  );
};

export default Index;
