import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  BloopProduct,
  PRODUCT_SELECT_COLUMNS,
  ProductMediaRow,
  SupabaseProductRow,
  groupMediaByProductId,
  mapSupabaseProductRow,
} from "@/data/products";

/**
 * Fetches all products and their uploaded media in parallel on the server
 * so product pages render immediately without a client-side loading skeleton.
 */
export async function fetchCatalogProductsServer(): Promise<BloopProduct[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const [productsResult, mediaResult] = await Promise.all([
    supabase
      .from("products")
      .select(PRODUCT_SELECT_COLUMNS)
      .order("name", { ascending: true }),
    supabase
      .from("product_media")
      .select(
        "id, product_id, storage_path, public_url, alt_text, is_primary, display_order, created_at"
      )
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  if (productsResult.error || !Array.isArray(productsResult.data)) {
    return [];
  }

  const rows = productsResult.data as SupabaseProductRow[];
  const mediaByProduct =
    !mediaResult.error && Array.isArray(mediaResult.data)
      ? groupMediaByProductId(mediaResult.data as ProductMediaRow[])
      : {};

  return rows.map((row) =>
    mapSupabaseProductRow(row, mediaByProduct[row.id] ?? [])
  );
}

export async function fetchProductBySlugServer(
  slug: string
): Promise<BloopProduct | null> {
  const products = await fetchCatalogProductsServer();
  return products.find((p) => p.slug === slug) ?? null;
}
