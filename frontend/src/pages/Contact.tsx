import { useState, type FormEvent } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Mail, Phone, MapPin, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { contactApi } from "@/lib/api";
import { INTEGRATIONS, SITE_CONFIG } from "@/lib/siteConfig";

const contactDetails = [
  {
    icon: Mail,
    title: "Email",
    description: SITE_CONFIG.contactEmail,
    helper: "Community and team support.",
  },
  {
    icon: Phone,
    title: "Phone",
    description: "Available on request",
    helper: SITE_CONFIG.officeHours,
  },
  {
    icon: MapPin,
    title: "Studio",
    description: `${SITE_CONFIG.orgName}, ${SITE_CONFIG.officeAddress}`,
    helper: "Reach out to collaborate or self-host.",
  },
  {
    icon: Clock,
    title: "Office Hours",
    description: SITE_CONFIG.officeHours,
    helper: "Virtual sessions available globally.",
  },
];

const Contact = () => {
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: "",
    email: "",
    organization: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await contactApi.submit({
        name: form.name.trim(),
        email: form.email.trim(),
        organization: form.organization.trim() || undefined,
        message: form.message.trim(),
      });
      setSubmittedAt(new Date().toISOString());
      setForm({ name: "", email: "", organization: "", message: "" });
      toast({
        title: "Message sent",
        description: "Thanks for reaching out. We'll get back to you shortly.",
      });
    } catch (error) {
      toast({
        title: "Message failed",
        description: error instanceof Error ? error.message : "Unable to send message right now.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/30 to-background">
      <section className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">Contact</p>
          <h1 className="mt-4 text-4xl font-bold lg:text-5xl">Talk to the PetOWK team</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Whether you’re a clinic, rescue organization, or guardian, we’re here to help you launch safer, smarter pet
            care experiences. Reach out through any channel or use the form below.
          </p>
        </div>
      </section>

      <section className="container mx-auto px-4 pb-20">
        <div className="grid gap-10 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-1">
            {contactDetails.map((detail) => (
              <Card key={detail.title} className="border border-border/60 bg-card/90 p-6 shadow-lg">
                <detail.icon className="h-8 w-8 text-primary" />
                <h3 className="mt-4 text-xl font-semibold">{detail.title}</h3>
                <p className="mt-2 text-foreground">{detail.description}</p>
                <p className="text-sm text-muted-foreground">{detail.helper}</p>
              </Card>
            ))}
          </div>

          <Card className="lg:col-span-2 border border-border/60 bg-card/90 p-8 shadow-2xl">
            <p className="text-sm uppercase tracking-[0.2em] text-primary">Send us a note</p>
            <h2 className="mt-3 text-3xl font-bold">Contact &amp; collaboration</h2>
            {!INTEGRATIONS.contact && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                Contact form backend submission is not enabled in this open-source build. Please reach out directly at{" "}
                <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="font-semibold underline">
                  {SITE_CONFIG.contactEmail}
                </a>
                .
              </div>
            )}
            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="name" className="text-sm font-medium">
                    Full name
                  </label>
                  <Input
                    id="name"
                    placeholder="Your full name"
                    required
                    value={form.name}
                    onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="email" className="text-sm font-medium">
                    Email
                  </label>
                  <Input
                    type="email"
                    id="email"
                    placeholder="hello@domain.com"
                    required
                    value={form.email}
                    onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="org" className="text-sm font-medium">
                  Organization (optional)
                </label>
                <Input
                  id="org"
                  placeholder="Clinic, rescue, or team name"
                  value={form.organization}
                  onChange={(event) => setForm((prev) => ({ ...prev, organization: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="message" className="text-sm font-medium">
                  Message
                </label>
                <Textarea
                  id="message"
                  placeholder="How can we help?"
                  rows={6}
                  required
                  value={form.message}
                  onChange={(event) => setForm((prev) => ({ ...prev, message: event.target.value }))}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-muted-foreground">
                  By submitting, you agree to our privacy policy and allow us to contact you via email.
                </p>
                <div className="flex flex-col items-end gap-2">
                  <Button size="lg" className="px-8" type="submit" disabled={submitting || !INTEGRATIONS.contact}>
                    {submitting ? "Sending..." : INTEGRATIONS.contact ? "Submit message" : "Form Disabled"}
                  </Button>
                  {submittedAt && (
                    <span className="text-xs text-emerald-600">Message received · {new Date(submittedAt).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
            </form>
          </Card>
        </div>
      </section>
    </div>
  );
};

export default Contact;

