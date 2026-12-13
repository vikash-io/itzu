export const PRODUCT_SELECT_COLUMNS =
  "id, name, price, slug, sku_prefix, category, availability_status, tagline, short_description, full_description, highlights, features, in_the_box, specifications, additional_information, variants";

export interface SupabaseProductRow {
  id: string;
  name: string;
  price: number | string;
  slug?: string | null;
  sku_prefix?: string | null;
  category?: string | null;
  availability_status?: string | null;
  tagline?: string | null;
  short_description?: string | null;
  full_description?: string | null;
  highlights?: unknown;
  features?: unknown;
  in_the_box?: unknown;
  specifications?: unknown;
  additional_information?: string | null;
  variants?: unknown;
}

export interface ProductMediaRow {
  id: string;
  product_id: string;
  storage_path: string;
  public_url: string;
  alt_text: string;
  is_primary: boolean;
  display_order: number;
  created_at: string;
}

export interface BloopProductVariant {
  id: string;
  name: string;
  shortName: string;
  tone: "warm" | "dark" | "cool";
  finishNote: string;
  swatchHex: string;
  image?: string;
  alt: string;
  /**
   * "available": can be added to the cart once the product is orderable.
   * "on_request": shown as a colour customers can ask for, not orderable yet.
   */
  availability?: VariantAvailability;
  /** True when the image is a digital colour preview, not a real photo. */
  isPreview?: boolean;
}

export type VariantAvailability = "available" | "on_request";

export function isVariantOrderable(variant: Pick<BloopProductVariant, "availability">) {
  return variant.availability !== "on_request";
}

export interface ProductGalleryAngle {
  id: string;
  label: string;
  viewTag: string;
  image: string;
  alt: string;
  caption: string;
}

export interface ProductSpecRow {
  label: string;
  value: string;
}

export interface ProductFeatureHighlight {
  index: string;
  title: string;
  summary: string;
}

export interface BloopProduct {
  id: string;
  slug: string;
  skuPrefix: string;
  name: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  highlights: string[];
  category: string;
  availabilityStatus: "Available" | "Coming Soon" | "Pre-Order";
  price: number;
  priceDisplay: string;
  heroImage?: string;
  heroAlt: string;
  gallery: ProductGalleryAngle[];
  specifications: ProductSpecRow[];
  features: ProductFeatureHighlight[];
  inTheBox: string[];
  additionalInformation: string;
  variants: BloopProductVariant[];
  interactiveExperienceKey?: "goofy";
}

interface ProductPresentationOverride {
  skuPrefix: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  highlights: string[];
  category: string;
  availabilityStatus: "Available" | "Coming Soon" | "Pre-Order";
  heroImage: string;
  heroAlt: string;
  gallery: ProductGalleryAngle[];
  specifications: ProductSpecRow[];
  features: ProductFeatureHighlight[];
  inTheBox: string[];
  additionalInformation: string;
  variants: BloopProductVariant[];
  interactiveExperienceKey?: "goofy";
}

export function formatInrPrice(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  return `₹${safeAmount.toLocaleString("en-IN")}`;
}

export function deriveProductSlug(
  name: string,
  explicitSlug?: string | null
): string {
  if (typeof explicitSlug === "string" && explicitSlug.trim()) {
    const cleanExplicit = explicitSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (cleanExplicit) return cleanExplicit;
  }

  const trimmed = name.trim().toLowerCase();
  if (trimmed.includes("goofy")) {
    return "goofy";
  }
  const slugified = trimmed
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slugified || "product";
}

function normalizeAvailabilityStatus(
  value: unknown,
  fallback: "Available" | "Coming Soon" | "Pre-Order"
): "Available" | "Coming Soon" | "Pre-Order" {
  if (
    value === "Available" ||
    value === "Coming Soon" ||
    value === "Pre-Order"
  ) {
    return value;
  }
  return fallback;
}

export function isProductOrderable(
  availabilityStatus?: string | null
): boolean {
  return (
    availabilityStatus === "Available" || availabilityStatus === "Pre-Order"
  );
}

function parseStringList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  return value
    .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
    .filter(Boolean);
}

function parseFeatureList(value: unknown): ProductFeatureHighlight[] | null {
  if (!Array.isArray(value)) return null;
  return value
    .map((entry, idx) => {
      if (!entry || typeof entry !== "object") return null;
      const obj = entry as Record<string, unknown>;
      const title = typeof obj.title === "string" ? obj.title.trim() : "";
      const summary = typeof obj.summary === "string" ? obj.summary.trim() : "";
      const index =
        typeof obj.index === "string" && obj.index.trim()
          ? obj.index.trim()
          : String(idx + 1).padStart(2, "0");
      if (!title && !summary) return null;
      return { index, title, summary };
    })
    .filter((item): item is ProductFeatureHighlight => item !== null);
}

function parseSpecList(value: unknown): ProductSpecRow[] | null {
  if (!Array.isArray(value)) return null;
  return value
    .map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      const obj = entry as Record<string, unknown>;
      const label = typeof obj.label === "string" ? obj.label.trim() : "";
      const val = typeof obj.value === "string" ? obj.value.trim() : "";
      if (!label && !val) return null;
      return { label, value: val };
    })
    .filter((item): item is ProductSpecRow => item !== null);
}

function parseVariantList(
  value: unknown,
  productName: string,
  primaryImageUrl?: string
): BloopProductVariant[] | null {
  if (!Array.isArray(value)) return null;
  const parsed = value
    .map((entry, idx) => {
      if (!entry || typeof entry !== "object") return null;
      const obj = entry as Record<string, unknown>;
      const name = typeof obj.name === "string" ? obj.name.trim() : "";
      if (!name) return null;
      const shortName =
        typeof obj.shortName === "string" && obj.shortName.trim()
          ? obj.shortName.trim()
          : name;
      const id =
        typeof obj.id === "string" && obj.id.trim()
          ? obj.id.trim()
          : `finish-${idx + 1}`;
      const tone: "warm" | "dark" | "cool" =
        obj.tone === "dark" || obj.tone === "cool" ? obj.tone : "warm";
      const finishNote =
        typeof obj.finishNote === "string" ? obj.finishNote.trim() : "";
      const swatchHex =
        typeof obj.swatchHex === "string" &&
        /^#[0-9a-fA-F]{3,8}$/.test(obj.swatchHex.trim())
          ? obj.swatchHex.trim()
          : "#17212B";
      const explicitImage =
        typeof obj.image === "string" && obj.image.trim()
          ? obj.image.trim()
          : undefined;
      const alt =
        typeof obj.alt === "string" && obj.alt.trim()
          ? obj.alt.trim()
          : `${productName} in ${name} finish`;

      const resolvedImage = explicitImage ?? primaryImageUrl;
      const availability: VariantAvailability =
        obj.availability === "on_request" ? "on_request" : "available";
      const isPreview = obj.isPreview === true;

      const variant: BloopProductVariant = {
        id,
        name,
        shortName,
        tone,
        availability,
        ...(isPreview ? { isPreview } : {}),
        finishNote,
        swatchHex,
        ...(resolvedImage ? { image: resolvedImage } : {}),
        alt,
      };
      return variant;
    })
    .filter((item): item is BloopProductVariant => item !== null);

  return parsed;
}

/**
 * Optional local baseline visual & specification enrichment for the flagship Goofy launch unit.
 * Any non-null field persisted in Supabase `public.products` always takes precedence.
 */
const PRODUCT_PRESENTATION_OVERRIDES: Record<string, ProductPresentationOverride> = {
  goofy: {
    skuPrefix: "ITZ-GFY-01",
    tagline: "A little device. A lot of personality.",
    shortDescription:
      "A pocket-sized cat keychain with animated eyes and a 1.47-inch touch screen that shows the song you're playing and what's up next.",
    fullDescription:
      "Designed by ITZU to live on your keyring, Goofy is a little orange cat with big cartoon eyes. It glances around, blinks and reacts when you tap its touch screen.\n\nWhen music is playing, Goofy shows the song, the artist, the album art and what's up next in your queue, so your keys carry a tiny piece of your day.",
    highlights: [
      "Animated eyes with blinking, happy, sleeping, idle, and touch-reactive states",
      "Shows the song you're playing, with album art and a progress bar",
      "Shows what's up next in your queue",
      "Clips onto your keys with a metal keyring and chain",
      "Launching in orange, with more case colours planned",
    ],
    category: "Smart Companions",
    availabilityStatus: "Coming Soon",
    heroImage: "/products/goofy/goofy-studio-front.jpg",
    heroAlt:
      "GOOFY by ITZU hanging from a keyring: an orange cat-ear case with yellow cartoon eyes on its screen.",
    gallery: [
      {
        id: "front",
        label: "Front",
        viewTag: "VIEW 00 // FRONT",
        image: "/products/goofy/goofy-studio-front.jpg",
        alt: "GOOFY from the front: an orange cat-ear case with yellow cartoon eyes on its screen.",
        caption: "Orange cat-ear case, cream ear tips and a little heart in the corner.",
      },
      {
        id: "keychain",
        label: "On your keys",
        viewTag: "VIEW 01 // KEYCHAIN",
        image: "/products/goofy/goofy-hero-keychain.jpg",
        alt: "GOOFY hanging from a metal keyring and chain, its yellow eyes glancing to the side.",
        caption: "Hangs from a keyring and chain, ready to go wherever your keys go.",
      },
      {
        id: "eyes",
        label: "Animated eyes",
        viewTag: "VIEW 02 // FACE",
        image: "/products/goofy/goofy-eyes-in-hand.jpg",
        alt: "GOOFY held between two fingers, showing big yellow cartoon eyes looking up.",
        caption: "Big cartoon eyes that look around and react.",
      },
      {
        id: "now-playing",
        label: "Now playing",
        viewTag: "VIEW 03 // MUSIC",
        image: "/products/goofy/goofy-now-playing.jpg",
        alt: "GOOFY in hand showing the song currently playing, with album art and a progress bar.",
        caption: "Shows the song you're playing, with album art and progress.",
      },
      {
        id: "up-next",
        label: "Up next",
        viewTag: "VIEW 04 // QUEUE",
        image: "/products/goofy/goofy-up-next.jpg",
        alt: "Close-up of GOOFY's screen listing the next songs in the queue.",
        caption: "See what's coming up next in your queue.",
      },
    ],
    specifications: [
      { label: "Brand / Maker", value: "ITZU (Product 01)" },
      { label: "Category", value: "Smart Companions" },
      { label: "Display", value: "1.47-inch colour touch screen" },
      { label: "Case", value: "Orange cat-ear case with heart detail" },
      { label: "Colours", value: "Orange at launch, more colours planned" },
      { label: "Inside", value: "ESP32-C6 board, rechargeable LiPo battery" },
      {
        label: "Companion Expressions",
        value: "Animated eyes (blinking, happy, sleeping, touch reactions, idle)",
      },
      { label: "Music screen", value: "Now playing and up next, with album art" },
      { label: "Power & Charging", value: "Rechargeable LiPo battery" },
    ],
    features: [
      {
        index: "01",
        title: "Interactive Digital Companion",
        summary:
          "Animated expressions and eyes—blinking, sleeping, happy, touch reactions, and idle animations.",
      },
      {
        index: "02",
        title: "See What's Playing",
        summary:
          "The screen shows the current song with album art, a progress bar and playback controls.",
      },
      {
        index: "03",
        title: "Know What's Up Next",
        summary: "Glance at GOOFY to see the next songs in your queue.",
      },
      {
        index: "04",
        title: "Made For Your Keys",
        summary:
          "A pocket-sized cat-ear case on a metal keyring and chain, so GOOFY goes wherever you go.",
      },
    ],
    inTheBox: [
      "GOOFY keychain (orange)",
      "Metal keyring and chain",
    ],
    additionalInformation:
      "Photos show a working GOOFY unit. Songs and album art on screen are examples.",
    variants: [
      {
        id: "orange",
        name: "Orange",
        shortName: "Orange",
        tone: "warm",
        finishNote: "Bright orange cat-ear case with cream ear tips and a heart in the corner",
        swatchHex: "#F26A1B",
        image: "/products/goofy/goofy-hero-keychain.jpg",
        alt: "GOOFY in orange, hanging from a keyring.",
        availability: "available",
      },
    ],
    interactiveExperienceKey: "goofy",
  },
};

export function sortProductMediaRows(rows: ProductMediaRow[]): ProductMediaRow[] {
  return [...rows].sort((a, b) => {
    if (a.display_order !== b.display_order) {
      return a.display_order - b.display_order;
    }
    return a.created_at.localeCompare(b.created_at);
  });
}

export function groupMediaByProductId(
  rows: ProductMediaRow[]
): Record<string, ProductMediaRow[]> {
  const grouped: Record<string, ProductMediaRow[]> = {};
  for (const item of rows) {
    if (!grouped[item.product_id]) {
      grouped[item.product_id] = [];
    }
    grouped[item.product_id].push(item);
  }
  for (const productId of Object.keys(grouped)) {
    grouped[productId] = sortProductMediaRows(grouped[productId]);
  }
  return grouped;
}

function buildGalleryFromMedia(
  productName: string,
  sortedMedia: ProductMediaRow[]
): ProductGalleryAngle[] {
  return sortedMedia.map((item, index) => {
    const num = String(index + 1).padStart(2, "0");
    const cleanAlt = item.alt_text.trim();
    return {
      id: item.id,
      label: cleanAlt || `Studio View ${num}`,
      viewTag: item.is_primary ? `VIEW ${num} // PRIMARY` : `VIEW ${num} // GALLERY`,
      image: item.public_url,
      alt: cleanAlt || `${productName} — studio image ${num}`,
      caption: cleanAlt || `${productName} — gallery angle ${num}`,
    };
  });
}

export function mapSupabaseProductRow(
  row: SupabaseProductRow,
  mediaRows: ProductMediaRow[] = []
): BloopProduct {
  const numericPrice = Number(row.price);
  const price = Number.isFinite(numericPrice) ? Math.max(0, numericPrice) : 0;
  const slug = deriveProductSlug(row.name, row.slug);
  const override = PRODUCT_PRESENTATION_OVERRIDES[slug];
  const sortedMedia = sortProductMediaRows(mediaRows);
  const primaryMedia =
    sortedMedia.find((item) => item.is_primary) ?? sortedMedia[0] ?? null;

  const dbHighlights = parseStringList(row.highlights);
  const dbFeatures = parseFeatureList(row.features);
  const dbSpecs = parseSpecList(row.specifications);
  const dbInTheBox = parseStringList(row.in_the_box);
  const dbVariants = parseVariantList(
    row.variants,
    row.name,
    primaryMedia?.public_url ?? override?.heroImage
  );

  if (override) {
    const heroImage = primaryMedia?.public_url || override.heroImage;
    const heroAlt = primaryMedia?.alt_text.trim() || override.heroAlt;
    const gallery =
      sortedMedia.length > 0
        ? buildGalleryFromMedia(row.name, sortedMedia)
        : override.gallery;

    const baseVariants =
      dbVariants && dbVariants.length > 0 ? dbVariants : override.variants;
    const variants =
      primaryMedia && !dbVariants && baseVariants.length > 0
        ? baseVariants.map((variant, idx) =>
            idx === 0
              ? {
                  ...variant,
                  image: primaryMedia.public_url,
                  alt: heroAlt,
                }
              : variant
          )
        : baseVariants;

    return {
      id: row.id,
      slug,
      skuPrefix:
        typeof row.sku_prefix === "string" && row.sku_prefix.trim()
          ? row.sku_prefix.trim()
          : override.skuPrefix,
      name: row.name,
      tagline:
        typeof row.tagline === "string" && row.tagline.trim()
          ? row.tagline.trim()
          : override.tagline,
      shortDescription:
        typeof row.short_description === "string" && row.short_description.trim()
          ? row.short_description.trim()
          : override.shortDescription,
      fullDescription:
        typeof row.full_description === "string" && row.full_description.trim()
          ? row.full_description.trim()
          : override.fullDescription,
      highlights: dbHighlights ?? override.highlights,
      category:
        typeof row.category === "string" && row.category.trim()
          ? row.category.trim()
          : override.category,
      availabilityStatus: normalizeAvailabilityStatus(
        row.availability_status,
        override.availabilityStatus
      ),
      price,
      priceDisplay: formatInrPrice(price),
      heroImage,
      heroAlt,
      gallery,
      specifications: dbSpecs ?? override.specifications,
      features: dbFeatures ?? override.features,
      inTheBox: dbInTheBox ?? override.inTheBox,
      additionalInformation:
        typeof row.additional_information === "string"
          ? row.additional_information.trim()
          : override.additionalInformation,
      variants,
      interactiveExperienceKey: override.interactiveExperienceKey,
    };
  }

  const fallbackAlt = primaryMedia?.alt_text.trim() || `${row.name} by ITZU`;
  const skuPrefix =
    typeof row.sku_prefix === "string" && row.sku_prefix.trim()
      ? row.sku_prefix.trim()
      : `ITZ-${slug.slice(0, 3).toUpperCase() || "PRD"}`;
  const category =
    typeof row.category === "string" && row.category.trim()
      ? row.category.trim()
      : "ITZU Hardware";
  const tagline =
    typeof row.tagline === "string" && row.tagline.trim()
      ? row.tagline.trim()
      : "ITZU Hardware Edition";
  const shortDescription =
    typeof row.short_description === "string" && row.short_description.trim()
      ? row.short_description.trim()
      : `${row.name} — Connected to ITZU's live product catalogue.`;
  const fullDescription =
    typeof row.full_description === "string" ? row.full_description.trim() : "";
  const additionalInformation =
    typeof row.additional_information === "string"
      ? row.additional_information.trim()
      : "";

  const variants =
    dbVariants && dbVariants.length > 0
      ? dbVariants
      : [
          {
            id: "standard",
            name: "Standard Edition",
            shortName: "Standard",
            tone: "warm" as const,
            finishNote: `${row.name} standard studio finish`,
            swatchHex: "#17212B",
            image: primaryMedia?.public_url,
            alt: fallbackAlt,
            availability: "available" as const,
          },
        ];

  return {
    id: row.id,
    slug,
    skuPrefix,
    name: row.name,
    tagline,
    shortDescription,
    fullDescription,
    highlights: dbHighlights ?? [],
    category,
    availabilityStatus: normalizeAvailabilityStatus(
      row.availability_status,
      "Available"
    ),
    price,
    priceDisplay: formatInrPrice(price),
    heroImage: primaryMedia?.public_url,
    heroAlt: fallbackAlt,
    gallery:
      sortedMedia.length > 0 ? buildGalleryFromMedia(row.name, sortedMedia) : [],
    specifications: dbSpecs ?? [
      { label: "Catalogue ID", value: row.id },
      { label: "Product Name", value: row.name },
      { label: "Listed Price", value: formatInrPrice(price) },
      { label: "Brand / Maker", value: "ITZU" },
    ],
    features: dbFeatures ?? [],
    inTheBox: dbInTheBox ?? [`${row.name} hardware unit`],
    additionalInformation,
    variants,
  };
}
