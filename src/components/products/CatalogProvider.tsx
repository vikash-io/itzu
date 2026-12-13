"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  BloopProduct,
  PRODUCT_SELECT_COLUMNS,
  ProductMediaRow,
  SupabaseProductRow,
  groupMediaByProductId,
  mapSupabaseProductRow,
} from "@/data/products";

export type CatalogStatus = "loading" | "ready" | "empty" | "error";

interface CatalogContextValue {
  products: BloopProduct[];
  status: CatalogStatus;
  errorMessage: string | null;
  refreshCatalog: () => Promise<void>;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

const CATALOG_CHANGED_EVENT = "itzu:catalog-changed";
const CATALOG_CHANNEL = "itzu-catalog";
/** Don't reload more than once in this window when the tab regains focus. */
const FOCUS_REFRESH_MIN_MS = 30_000;

/**
 * Tell every open storefront tab (this one included) that products changed,
 * so they reload the catalogue. Call after an admin save.
 */
export function notifyCatalogChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CATALOG_CHANGED_EVENT));
  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel(CATALOG_CHANNEL);
    channel.postMessage("changed");
    channel.close();
  }
}

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<BloopProduct[]>([]);
  const [status, setStatus] = useState<CatalogStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasProductsRef = useRef(false);
  const lastLoadRef = useRef(0);

  const loadProducts = useCallback(async (showLoading = true) => {
    lastLoadRef.current = Date.now();
    if (showLoading) {
      setStatus("loading");
      setErrorMessage(null);
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setProducts([]);
      setStatus("error");
      setErrorMessage(
        "Supabase public configuration is missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
      );
      return;
    }

    // Fetch products and uploaded media metadata in parallel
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

    if (productsResult.error) {
      // A failed background refresh keeps what the customer already sees.
      if (!showLoading && hasProductsRef.current) return;
      setProducts([]);
      setStatus("error");
      setErrorMessage(
        productsResult.error.message || "Failed to load products from Supabase."
      );
      return;
    }

    const rows = (productsResult.data ?? []) as SupabaseProductRow[];
    if (rows.length === 0) {
      setProducts([]);
      setStatus("empty");
      return;
    }

    const mediaByProduct =
      !mediaResult.error && Array.isArray(mediaResult.data)
        ? groupMediaByProductId(mediaResult.data as ProductMediaRow[])
        : {};

    setProducts(
      rows.map((row) =>
        mapSupabaseProductRow(row, mediaByProduct[row.id] ?? [])
      )
    );
    hasProductsRef.current = true;
    setStatus("ready");
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadProducts(false);
    }, 0);
    return () => clearTimeout(t);
  }, [loadProducts]);

  // Keep open tabs in sync: reload when the customer comes back to the tab,
  // and straight away when an admin save signals a change.
  useEffect(() => {
    const refreshIfStale = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastLoadRef.current < FOCUS_REFRESH_MIN_MS) return;
      void loadProducts(false);
    };
    const refreshNow = () => void loadProducts(false);

    document.addEventListener("visibilitychange", refreshIfStale);
    window.addEventListener("focus", refreshIfStale);
    window.addEventListener(CATALOG_CHANGED_EVENT, refreshNow);
    const channel =
      "BroadcastChannel" in window ? new BroadcastChannel(CATALOG_CHANNEL) : null;
    if (channel) channel.onmessage = refreshNow;

    return () => {
      document.removeEventListener("visibilitychange", refreshIfStale);
      window.removeEventListener("focus", refreshIfStale);
      window.removeEventListener(CATALOG_CHANGED_EVENT, refreshNow);
      channel?.close();
    };
  }, [loadProducts]);

  return (
    <CatalogContext.Provider
      value={{
        products,
        status,
        errorMessage,
        refreshCatalog: () => loadProducts(true),
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error("useCatalog must be used within CatalogProvider");
  }
  return ctx;
}
