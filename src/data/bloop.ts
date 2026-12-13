export interface CompanyNavItem {
  label: string;
  href: string;
}

export interface CompanyPillar {
  index: string;
  title: string;
  description: string;
}

export const COMPANY_NAV_CENTER: CompanyNavItem[] = [
  { label: "Home", href: "/" },
  { label: "Products", href: "/products" },
  { label: "Shop", href: "/shop" },
  { label: "About", href: "/about" },
];

export const COMPANY_PHILOSOPHY_PILLARS: CompanyPillar[] = [
  {
    index: "01",
    title: "Full of personality",
    description:
      "ITZU comes from \"It's you.\" We make small gadgets that feel friendly and personal, on your desk or on your keys.",
  },
  {
    index: "02",
    title: "Does a few things well",
    description:
      "Each product focuses on everyday moments like your music and your photos, not endless notifications.",
  },
  {
    index: "03",
    title: "Made with care",
    description:
      "Bright colours and friendly shapes that sit happily next to the things you already carry.",
  },
];

export interface SupportFaq {
  id: string;
  productSlug: string | "general";
  category: string;
  question: string;
  answer: string;
}

export const ITZU_FAQS: SupportFaq[] = [
  {
    id: "faq-itzu-1",
    productSlug: "general",
    category: "ITZU",
    question: "What does ITZU mean?",
    answer:
      "ITZU comes from the phrase \"It's you.\" It is our design principle for personal consumer hardware: small, expressive objects built around your mood, music, and memories without overwhelming screens.",
  },
  {
    id: "faq-itzu-2",
    productSlug: "general",
    category: "ORDERING",
    question: "How do pre-launch orders and pricing work?",
    answer:
      "Our debut product GOOFY is currently in pre-production with target retail positioning of ₹2,500–₹4,000. Checkout integration will activate when production units are ready for shipment.",
  },
  {
    id: "faq-goofy-1",
    productSlug: "goofy",
    category: "GOOFY · SCREEN",
    question: "What does GOOFY show on its screen?",
    answer:
      "Animated cartoon eyes that blink and react, plus the song you're playing with album art, a progress bar and what's up next.",
  },
  {
    id: "faq-goofy-2",
    productSlug: "goofy",
    category: "GOOFY · POWER",
    question: "How is GOOFY powered?",
    answer:
      "GOOFY has a built-in rechargeable battery. Charging instructions come with every unit.",
  },
  {
    id: "faq-goofy-3",
    productSlug: "goofy",
    category: "GOOFY · COLOURS",
    question: "Which colours does GOOFY come in?",
    answer: "GOOFY launches in orange, and more case colours are planned.",
  },
];

export const BLOOP_FAQS = ITZU_FAQS;
