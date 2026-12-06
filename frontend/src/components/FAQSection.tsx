import { Card } from "@/components/ui/card";

const faqs = [
  {
    question: "What pets does PetOWK support?",
    answer:
      "Dogs, cats, rabbits, small mammals, and more. Each profile captures species, breed, age, and special notes so guidance stays accurate.",
  },
  {
    question: "How do I connect with a veterinarian?",
    answer:
      "PetOWK is an educational self-hosted tool and does not include live veterinary consultations in the open-source build. Export your chat or plan PDFs and share them directly with your local veterinarian.",
  },
  {
    question: "Can I log multiple pets?",
    answer: "Yes—PetOWK keeps individual profiles, chat sessions, and plan records for every companion.",
  },
  {
    question: "How are emergencies handled?",
    answer:
      "PetOWK cannot diagnose emergencies or replace urgent care. If your pet shows severe or worsening symptoms, contact your local veterinarian or emergency animal hospital immediately.",
  },
];

const FAQSection = () => {
  return (
    <section id="faq" className="bg-muted/30 py-20">
      <div className="container mx-auto space-y-6 px-4">
        <h2 className="text-4xl font-bold text-foreground">FAQ</h2>
        <div className="space-y-4">
          {faqs.map((faq, idx) => (
            <Card key={faq.question} className="rounded-2xl border border-border/60 bg-white p-4">
              <details open={idx === 0}>
                <summary className="cursor-pointer list-none text-lg font-semibold text-foreground">
                  {faq.question}
                </summary>
                <p className="mt-2 text-sm text-muted-foreground">{faq.answer}</p>
              </details>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
