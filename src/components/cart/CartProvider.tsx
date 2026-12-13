"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import {
  BloopProduct,
  BloopProductVariant,
  isProductOrderable,
  isVariantOrderable,
  mapSupabaseProductRow,
} from "@/data/products";
import { useAuth } from "@/components/auth/AuthProvider";

export interface CartItem {
  productId: string;
  productSlug: string;
  variantId: string;
  quantity: number;
  productName?: string;
  unitPrice?: number;
  variantName?: string;
  variantImage?: string;
  category?: string;
  availabilityStatus?: string;
}

export interface AddToCartResult {
  ok: boolean;
  reason?: "coming_soon" | "colour_on_request";
}

interface StoreState {
  selectedVariantsByProduct: Record<string, string>;
  items: CartItem[];
}

const LEGACY_STORAGE_KEY = "bloop_cart_v2";
const STORAGE_KEY_PREFIX = "itzu_cart_v1";

const DEFAULT_STATE: StoreState = {
  selectedVariantsByProduct: {
    goofy: "deep-navy",
  },
  items: [],
};

let activeStorageKey = `${STORAGE_KEY_PREFIX}:guest`;
let memoryState: StoreState = DEFAULT_STATE;
const listeners = new Set<() => void>();
let hydratedKey: string | null = null;

function buildStorageKey(userId?: string | null): string {
  return userId
    ? `${STORAGE_KEY_PREFIX}:${userId}`
    : `${STORAGE_KEY_PREFIX}:guest`;
}

function sanitizeStoredItems(rawItems: unknown): CartItem[] {
  if (!Array.isArray(rawItems)) return [];
  const valid: CartItem[] = [];
  for (const entry of rawItems) {
    if (!entry || typeof entry !== "object") continue;
    const candidate = entry as Partial<CartItem>;
    if (
      typeof candidate.productId !== "string" ||
      !candidate.productId.trim() ||
      typeof candidate.productSlug !== "string" ||
      !candidate.productSlug.trim() ||
      typeof candidate.variantId !== "string" ||
      !candidate.variantId.trim()
    ) {
      continue;
    }
    const qtyNum =
      typeof candidate.quantity === "number" ? Math.round(candidate.quantity) : 1;
    const clampedQty = Math.max(
      1,
      Math.min(10, Number.isFinite(qtyNum) ? qtyNum : 1)
    );
    valid.push({
      productId: candidate.productId,
      productSlug: candidate.productSlug,
      variantId: candidate.variantId,
      quantity: clampedQty,
      productName:
        typeof candidate.productName === "string"
          ? candidate.productName
          : undefined,
      unitPrice:
        typeof candidate.unitPrice === "number" &&
        Number.isFinite(candidate.unitPrice)
          ? candidate.unitPrice
          : undefined,
      variantName:
        typeof candidate.variantName === "string"
          ? candidate.variantName
          : undefined,
      variantImage:
        typeof candidate.variantImage === "string"
          ? candidate.variantImage
          : undefined,
      category:
        typeof candidate.category === "string" ? candidate.category : undefined,
      availabilityStatus:
        typeof candidate.availabilityStatus === "string"
          ? candidate.availabilityStatus
          : undefined,
    });
  }
  return valid;
}

function parseState(raw: string | null): StoreState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    return {
      selectedVariantsByProduct:
        parsed.selectedVariantsByProduct &&
        typeof parsed.selectedVariantsByProduct === "object"
          ? parsed.selectedVariantsByProduct
          : DEFAULT_STATE.selectedVariantsByProduct,
      items: sanitizeStoredItems(parsed.items),
    };
  } catch {
    return null;
  }
}

function mergeItems(primary: CartItem[], secondary: CartItem[]): CartItem[] {
  const merged = [...primary];
  for (const item of secondary) {
    const existingIndex = merged.findIndex(
      (entry) =>
        entry.productId === item.productId && entry.variantId === item.variantId
    );
    if (existingIndex >= 0) {
      merged[existingIndex] = {
        ...merged[existingIndex],
        quantity: Math.min(10, merged[existingIndex].quantity + item.quantity),
      };
    } else {
      merged.push(item);
    }
  }
  return merged;
}

function readStorage(): StoreState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  if (hydratedKey !== activeStorageKey) {
    hydratedKey = activeStorageKey;
    try {
      const currentParsed = parseState(
        window.localStorage.getItem(activeStorageKey)
      );
      let nextState = currentParsed ?? DEFAULT_STATE;

      // Migrate legacy bloop_cart_v2 contents without silently discarding items
      const legacyParsed = parseState(
        window.localStorage.getItem(LEGACY_STORAGE_KEY)
      );
      if (legacyParsed && legacyParsed.items.length > 0) {
        nextState = {
          selectedVariantsByProduct: {
            ...legacyParsed.selectedVariantsByProduct,
            ...nextState.selectedVariantsByProduct,
          },
          items: mergeItems(nextState.items, legacyParsed.items),
        };
        window.localStorage.setItem(activeStorageKey, JSON.stringify(nextState));
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      }

      memoryState = nextState;
    } catch {
      memoryState = DEFAULT_STATE;
    }
  }
  return memoryState;
}

function writeStorage(next: StoreState) {
  memoryState = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(activeStorageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = (e: StorageEvent) => {
      if (e.key === activeStorageKey || e.key === LEGACY_STORAGE_KEY) {
        hydratedKey = null;
        readStorage();
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): StoreState {
  return readStorage();
}

function getServerSnapshot(): StoreState {
  return DEFAULT_STATE;
}

interface CartToastState {
  id: number;
  productName: string;
  variantName: string;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  getSelectedVariant: (product: BloopProduct) => BloopProductVariant;
  setSelectedVariant: (productSlug: string, variantId: string) => void;
  addToCart: (
    product: BloopProduct,
    variantId: string,
    quantity?: number
  ) => AddToCartResult;
  updateQuantity: (productId: string, variantId: string, delta: number) => void;
  removeItem: (productId: string, variantId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [toast, setToast] = useState<CartToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const nextKey = buildStorageKey(user?.id);
    if (nextKey !== activeStorageKey) {
      const previousGuestKey = buildStorageKey(null);
      const guestState =
        typeof window !== "undefined" && user?.id
          ? parseState(window.localStorage.getItem(previousGuestKey))
          : null;

      activeStorageKey = nextKey;
      hydratedKey = null;
      const loaded = readStorage();

      // Carry over any guest items into the signed-in user's cart safely
      if (user?.id && guestState && guestState.items.length > 0) {
        const merged: StoreState = {
          selectedVariantsByProduct: {
            ...guestState.selectedVariantsByProduct,
            ...loaded.selectedVariantsByProduct,
          },
          items: mergeItems(loaded.items, guestState.items),
        };
        writeStorage(merged);
        try {
          window.localStorage.removeItem(previousGuestKey);
        } catch {
          // Ignore
        }
      } else {
        listeners.forEach((listener) => listener());
      }
    }
  }, [user?.id]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showAddedToast = useCallback(
    (productName: string, variantName: string, quantity: number) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: Date.now(),
        productName,
        variantName,
        quantity,
      });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 4500);
    },
    []
  );

  const totalCount = state.items.reduce((sum, item) => sum + item.quantity, 0);

  const getSelectedVariant = useCallback(
    (product: BloopProduct): BloopProductVariant => {
      const selectedId = state.selectedVariantsByProduct[product.slug];
      return product.variants.find((v) => v.id === selectedId) ?? product.variants[0];
    },
    [state.selectedVariantsByProduct]
  );

  const setSelectedVariant = useCallback((productSlug: string, variantId: string) => {
    const current = readStorage();
    writeStorage({
      ...current,
      selectedVariantsByProduct: {
        ...current.selectedVariantsByProduct,
        [productSlug]: variantId,
      },
    });
  }, []);

  const addToCart = useCallback(
    (
      product: BloopProduct,
      variantId: string,
      quantity = 1
    ): AddToCartResult => {
      if (!isProductOrderable(product.availabilityStatus)) {
        return { ok: false, reason: "coming_soon" };
      }

      const safeQty = Math.max(1, Math.min(10, Math.round(quantity)));
      const resolvedVariant =
        product.variants.find((v) => v.id === variantId) ?? product.variants[0];
      if (!isVariantOrderable(resolvedVariant)) {
        return { ok: false, reason: "colour_on_request" };
      }
      const current = readStorage();
      const existing = current.items.find(
        (i) => i.productId === product.id && i.variantId === resolvedVariant.id
      );
      const items = existing
        ? current.items.map((i) =>
            i.productId === product.id && i.variantId === resolvedVariant.id
              ? {
                  ...i,
                  quantity: Math.min(10, i.quantity + safeQty),
                  productName: product.name,
                  unitPrice: product.price,
                  variantName: resolvedVariant.name,
                  variantImage: resolvedVariant.image,
                  category: product.category,
                  availabilityStatus: product.availabilityStatus,
                }
              : i
          )
        : [
            ...current.items,
            {
              productId: product.id,
              productSlug: product.slug,
              variantId: resolvedVariant.id,
              quantity: safeQty,
              productName: product.name,
              unitPrice: product.price,
              variantName: resolvedVariant.name,
              variantImage: resolvedVariant.image,
              category: product.category,
              availabilityStatus: product.availabilityStatus,
            },
          ];
      writeStorage({ ...current, items });
      showAddedToast(product.name, resolvedVariant.name, safeQty);
      return { ok: true };
    },
    [showAddedToast]
  );

  const updateQuantity = useCallback(
    (productId: string, variantId: string, delta: number) => {
      const current = readStorage();
      const items = current.items
        .map((i) =>
          i.productId === productId && i.variantId === variantId
            ? { ...i, quantity: Math.min(10, i.quantity + delta) }
            : i
        )
        .filter((i) => i.quantity > 0);
      writeStorage({ ...current, items });
    },
    []
  );

  const removeItem = useCallback((productId: string, variantId: string) => {
    const current = readStorage();
    writeStorage({
      ...current,
      items: current.items.filter(
        (i) => !(i.productId === productId && i.variantId === variantId)
      ),
    });
  }, []);

  const clearCart = useCallback(() => {
    const current = readStorage();
    writeStorage({ ...current, items: [] });
  }, []);

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        totalCount,
        getSelectedVariant,
        setSelectedVariant,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 left-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 border border-[#E87545]/50 bg-[#17212B] px-4 py-3.5 text-[#F5F1E9] shadow-xl sm:left-auto sm:w-full"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#E87545]">
              Added to cart
            </p>
            <p className="mt-0.5 truncate text-sm text-[#F5F1E9]">
              {toast.quantity} × {toast.productName} ({toast.variantName})
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/cart"
              onClick={() => setToast(null)}
              className="inline-flex min-h-10 items-center justify-center bg-[#E87545] px-3.5 text-xs font-bold text-[#17212B] hover:opacity-90"
            >
              View Cart →
            </Link>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToast(null)}
              className="inline-flex h-10 w-10 items-center justify-center border border-[#F5F1E9]/25 text-xs text-[#E8D9C5] hover:border-[#F5F1E9]"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}

export function resolveCartProduct(item: CartItem, liveProducts: BloopProduct[]) {
  const matched = liveProducts.find(
    (p) => p.id === item.productId || p.slug === item.productSlug
  );
  if (matched) {
    const variant =
      matched.variants.find((v) => v.id === item.variantId) ?? matched.variants[0];
    return { product: matched, variant };
  }

  // Fallback from stored CartItem snapshot while live catalog is loading or for archived items
  const snapshotProduct = mapSupabaseProductRow({
    id: item.productId,
    name: item.productName ?? item.productSlug,
    price: item.unitPrice ?? 0,
    availability_status: item.availabilityStatus ?? null,
  });
  const snapshotVariant =
    snapshotProduct.variants.find((v) => v.id === item.variantId) ?? {
      ...snapshotProduct.variants[0],
      id: item.variantId,
      name: item.variantName ?? snapshotProduct.variants[0].name,
      image: item.variantImage ?? snapshotProduct.variants[0].image,
    };
  return { product: snapshotProduct, variant: snapshotVariant };
}
