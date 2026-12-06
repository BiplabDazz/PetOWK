export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string[];
  author: string;
  role: string;
  date: string;
  readTime: string;
  tags: string[];
  heroImage: string;
  isDemo?: boolean;
};

export const blogPosts: BlogPost[] = [
  {
    id: "1",
    slug: "ai-nutrition-playbooks",
    title: "Designing whole-family nutrition playbooks with AI (Sample Article)",
    excerpt:
      "Demonstration article illustrating how structured pet profiles can organize feeding notes and veterinary review.",
    content: [
      "Sample Demo Content: Pet parents often juggle competing needs across multiple pets, busy schedules, and varying dietary sensitivities. PetOWK helps organize pet profiles, weight notes, and feeding logs in one place.",
      "With a self-hosted LLM or structured templates, guardians can prepare clear questions and grocery lists to review with a licensed veterinarian before making dietary changes.",
      "Always verify portion sizes, caloric targets, and ingredient substitutions with a veterinarian, especially for puppies, kittens, seniors, or pets with medical conditions.",
    ],
    author: "PetOWK Demo Editorial",
    role: "Sample Content (Not Medical Advice)",
    date: "Demo 2025",
    readTime: "3 min read",
    tags: ["Nutrition", "Demo"],
    heroImage: "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1200&q=80",
    isDemo: true,
  },
  {
    id: "2",
    slug: "behavior-mapping-with-sensors",
    title: "Tracking behavior patterns with structured logs (Sample Article)",
    excerpt:
      "Demonstration article showing how short daily observation logs can help pet caregivers prepare for vet visits.",
    content: [
      "Sample Demo Content: Most guardians only note major events. Short daily observation logs—covering appetite shifts, energy levels, or rest habits—can make veterinary appointments far more productive.",
      "By pairing structured pet profiles with focused chat modes, caregivers can keep chronological notes ready to export and share with their local clinic.",
      "Note: PetOWK does not diagnose medical or behavioral conditions; seek prompt veterinary care for acute symptoms or sudden behavior changes.",
    ],
    author: "PetOWK Demo Editorial",
    role: "Sample Content (Not Medical Advice)",
    date: "Demo 2025",
    readTime: "3 min read",
    tags: ["Behavior", "Demo"],
    heroImage: "https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=1200&q=80",
    isDemo: true,
  },
  {
    id: "3",
    slug: "mental-health-checkpoints",
    title: "Building calm-care routines for anxious companions (Sample Article)",
    excerpt:
      "Demonstration guide outlining predictable daily enrichment checkpoints to discuss with your veterinarian or behaviorist.",
    content: [
      "Sample Demo Content: Anxiety often improves when routines are predictable. Structured morning enrichment, midday puzzles, and quiet evening decompression can help support calm daily habits.",
      "Keep track of triggers and stress signals so you can collaborate effectively with a licensed veterinarian or credentialed animal behaviorist.",
      "If stress signals worsen, involve a professional promptly to rule out underlying pain or medical issues.",
    ],
    author: "PetOWK Demo Editorial",
    role: "Sample Content (Not Medical Advice)",
    date: "Demo 2025",
    readTime: "3 min read",
    tags: ["Mental Health", "Demo"],
    heroImage: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=1200&q=80",
    isDemo: true,
  },
];
