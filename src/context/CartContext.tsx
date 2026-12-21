"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { ORDER_CONFIG } from "@/src/config/order";
import {
  calculateCartTotals,
  normalizeQuantity,
  parseStoredCart,
  reconcileCartWithCatalog,
} from "@/src/lib/cart";
import type {
  CartItem,
  CartTotals,
  ConfirmedOrderResponse,
} from "@/src/types/order";
import type { VegetablePrice } from "@/src/types/prices";
import type { StoreSettings } from "@/src/types/v2";

export type SettingsLoadStatus = "ready" | "loading" | "error";

interface CartContextValue {
  items: CartItem[];
  totals: CartTotals;
  storeSettings: StoreSettings;
  settingsStatus: SettingsLoadStatus;
  settingsError: string | null;
  refreshStoreSettings: () => Promise<void>;
  isHydrated: boolean;
  isDrawerOpen: boolean;
  lastConfirmedOrder: ConfirmedOrderResponse | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: VegetablePrice, quantity: number) => boolean;
  setItemQuantity: (productId: string, quantity: number) => void;
  stepItemQuantity: (productId: string, delta: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  reconcileWithProducts: (products: VegetablePrice[]) => void;
  setConfirmedOrder: (order: ConfirmedOrderResponse | null) => void;
  getItemQuantity: (productId: string) => number;
}

const DEFAULT_SETTINGS: StoreSettings = {
  schemaVersion: 1,
  minimumOrderQuantityKg: ORDER_CONFIG.fallbackMinimumOrderWeightKg,
  currency: "INR",
  allowCashOnDelivery: true,
  allowRazorpay: false,
  businessProfile: {
    businessName: "iFresh",
    email: "ifreshroots@gmail.com",
    phone: "9380754575",
  },
  paymentSettings: {
    minimumAdvancePercentage: 0,
    allowCashOnDelivery: true,
    allowRazorpay: false,
  },
  storeOpen: true,
  updatedAt: "",
};

const CartContext = createContext<CartContextValue | null>(null);

const CART_EVENT = "vegrate-cart-change";
const DRAWER_EVENT = "vegrate-drawer-change";
const ORDER_EVENT = "vegrate-last-order-change";

const EMPTY_ITEMS: CartItem[] = [];
let cachedRawCart: string | null | undefined;
let cachedParsedCart: CartItem[] = EMPTY_ITEMS;
let cachedRawOrder: string | null | undefined;
let cachedParsedOrder: ConfirmedOrderResponse | null = null;
let drawerOpenState = false;

function subscribeCart(onStoreChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === ORDER_CONFIG.cartStorageKey || event.key === null) {
      cachedRawCart = undefined;
      onStoreChange();
    }
  };
  window.addEventListener(CART_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(CART_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

function getClientCartSnapshot(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(ORDER_CONFIG.cartStorageKey);
    if (raw === cachedRawCart) {
      return cachedParsedCart;
    }
    cachedRawCart = raw;
    cachedParsedCart = parseStoredCart(raw);
    return cachedParsedCart;
  } catch {
    return EMPTY_ITEMS;
  }
}

function getServerCartSnapshot(): CartItem[] {
  return EMPTY_ITEMS;
}

function writeCartSnapshot(nextItems: CartItem[]): void {
  const serialized = JSON.stringify(nextItems);
  cachedRawCart = serialized;
  cachedParsedCart = nextItems;
  try {
    if (nextItems.length === 0) {
      window.localStorage.removeItem(ORDER_CONFIG.cartStorageKey);
      cachedRawCart = null;
      cachedParsedCart = EMPTY_ITEMS;
    } else {
      window.localStorage.setItem(ORDER_CONFIG.cartStorageKey, serialized);
    }
  } catch {
    // Ignore storage write errors in restricted contexts.
  }
  window.dispatchEvent(new Event(CART_EVENT));
}

function subscribeOrder(onStoreChange: () => void): () => void {
  window.addEventListener(ORDER_EVENT, onStoreChange);
  return () => window.removeEventListener(ORDER_EVENT, onStoreChange);
}

function getClientOrderSnapshot(): ConfirmedOrderResponse | null {
  try {
    const raw = window.sessionStorage.getItem(ORDER_CONFIG.lastOrderStorageKey);
    if (raw === cachedRawOrder) {
      return cachedParsedOrder;
    }
    cachedRawOrder = raw;
    if (!raw) {
      cachedParsedOrder = null;
      return null;
    }
    const parsed = JSON.parse(raw) as ConfirmedOrderResponse;
    cachedParsedOrder =
      parsed && typeof parsed.order_id === "string" ? parsed : null;
    return cachedParsedOrder;
  } catch {
    return null;
  }
}

function getServerOrderSnapshot(): ConfirmedOrderResponse | null {
  return null;
}

function subscribeDrawer(onStoreChange: () => void): () => void {
  window.addEventListener(DRAWER_EVENT, onStoreChange);
  return () => window.removeEventListener(DRAWER_EVENT, onStoreChange);
}

function getClientDrawerSnapshot(): boolean {
  return drawerOpenState;
}

function getServerDrawerSnapshot(): boolean {
  return false;
}

function subscribeNoop(): () => void {
  return () => {};
}

interface CartProviderProps {
  children: React.ReactNode;
  initialSettings?: StoreSettings | null;
  initialSettingsError?: string | null;
}

export function CartProvider({
  children,
  initialSettings,
  initialSettingsError = null,
}: CartProviderProps) {
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(
    initialSettings ?? DEFAULT_SETTINGS
  );
  const [settingsStatus, setSettingsStatus] = useState<SettingsLoadStatus>(
    initialSettingsError ? "error" : initialSettings ? "ready" : "loading"
  );
  const [settingsError, setSettingsError] = useState<string | null>(
    initialSettingsError
  );

  const items = useSyncExternalStore(
    subscribeCart,
    getClientCartSnapshot,
    getServerCartSnapshot
  );
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const isDrawerOpen = useSyncExternalStore(
    subscribeDrawer,
    getClientDrawerSnapshot,
    getServerDrawerSnapshot
  );
  const lastConfirmedOrder = useSyncExternalStore(
    subscribeOrder,
    getClientOrderSnapshot,
    getServerOrderSnapshot
  );

  const reconcileWithProducts = useCallback((products: VegetablePrice[]) => {
    if (!Array.isArray(products) || products.length === 0) return;
    const current = getClientCartSnapshot();
    if (current.length === 0) return;
    const reconciled = reconcileCartWithCatalog(current, products);
    if (JSON.stringify(reconciled) !== JSON.stringify(current)) {
      writeCartSnapshot(reconciled);
    }
  }, []);

  const refreshStoreSettings = useCallback(async () => {
    try {
      const res = await fetch(ORDER_CONFIG.settingsEndpoint, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Could not load live store configuration.");
      }
      const data = (await res.json()) as StoreSettings;
      if (
        typeof data.minimumOrderQuantityKg === "number" &&
        data.minimumOrderQuantityKg > 0
      ) {
        setStoreSettings(data);
        setSettingsStatus("ready");
        setSettingsError(null);
      }
    } catch {
      setSettingsStatus("error");
      setSettingsError(
        `Unable to retrieve live store settings. Using safe fallback of ${ORDER_CONFIG.fallbackMinimumOrderWeightKg} KG minimum until connection is restored.`
      );
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function syncLiveCatalogAndSettings() {
      try {
        const [settingsRes, catalogRes] = await Promise.all([
          fetch(ORDER_CONFIG.settingsEndpoint, { cache: "no-store" }),
          fetch(ORDER_CONFIG.catalogEndpoint, { cache: "no-store" }),
        ]);

        if (!active) return;

        if (settingsRes.ok) {
          const settingsData = (await settingsRes.json()) as StoreSettings;
          if (
            typeof settingsData.minimumOrderQuantityKg === "number" &&
            settingsData.minimumOrderQuantityKg > 0
          ) {
            setStoreSettings(settingsData);
            setSettingsStatus("ready");
            setSettingsError(null);
          }
        } else if (!initialSettings) {
          setSettingsStatus("error");
          setSettingsError(
            `Unable to retrieve live store settings. Using fallback ${ORDER_CONFIG.fallbackMinimumOrderWeightKg} KG minimum.`
          );
        }

        if (catalogRes.ok) {
          const catalogData = (await catalogRes.json()) as {
            products?: VegetablePrice[];
          };
          if (Array.isArray(catalogData.products)) {
            reconcileWithProducts(catalogData.products);
          }
        }
      } catch {
        if (!active) return;
        if (!initialSettings) {
          setSettingsStatus("error");
          setSettingsError(
            `Unable to retrieve live store settings. Using fallback ${ORDER_CONFIG.fallbackMinimumOrderWeightKg} KG minimum.`
          );
        }
      }
    }

    syncLiveCatalogAndSettings();
    return () => {
      active = false;
    };
  }, [initialSettings, reconcileWithProducts]);

  const openDrawer = useCallback(() => {
    drawerOpenState = true;
    window.dispatchEvent(new Event(DRAWER_EVENT));
  }, []);

  const closeDrawer = useCallback(() => {
    drawerOpenState = false;
    window.dispatchEvent(new Event(DRAWER_EVENT));
  }, []);

  const addItem = useCallback(
    (product: VegetablePrice, quantity: number): boolean => {
      if (product.availability !== "Available" || product.isVisible === false) {
        return false;
      }
      const cleanQty = normalizeQuantity(quantity);
      const current = getClientCartSnapshot();
      const existingIndex = current.findIndex((i) => i.productId === product.id);
      const next =
        existingIndex >= 0
          ? current.map((item, idx) =>
              idx === existingIndex
                ? {
                    ...item,
                    name: product.name,
                    tamilName: product.tamilName,
                    category: product.category,
                    unit: product.unit,
                    unitPrice: product.price,
                    imageUrl: product.imageUrl,
                    availability: product.availability,
                    quantity: normalizeQuantity(item.quantity + cleanQty),
                  }
                : item
            )
          : [
              ...current,
              {
                productId: product.id,
                name: product.name,
                tamilName: product.tamilName,
                category: product.category,
                unit: product.unit,
                unitPrice: product.price,
                imageUrl: product.imageUrl,
                availability: product.availability,
                quantity: cleanQty,
              },
            ];
      writeCartSnapshot(next);
      return true;
    },
    []
  );

  const setItemQuantity = useCallback(
    (productId: string, quantity: number) => {
      const current = getClientCartSnapshot();
      if (!Number.isFinite(quantity) || quantity <= 0) {
        writeCartSnapshot(current.filter((item) => item.productId !== productId));
        return;
      }
      const cleanQty = normalizeQuantity(quantity);
      writeCartSnapshot(
        current.map((item) =>
          item.productId === productId ? { ...item, quantity: cleanQty } : item
        )
      );
    },
    []
  );

  const stepItemQuantity = useCallback((productId: string, delta: number) => {
    const current = getClientCartSnapshot();
    const next = current.flatMap((item) => {
      if (item.productId !== productId) return [item];
      const nextQty = item.quantity + delta;
      if (nextQty <= 0) return [];
      return [{ ...item, quantity: normalizeQuantity(nextQty) }];
    });
    writeCartSnapshot(next);
  }, []);

  const removeItem = useCallback((productId: string) => {
    const current = getClientCartSnapshot();
    writeCartSnapshot(current.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    writeCartSnapshot(EMPTY_ITEMS);
  }, []);

  const setConfirmedOrder = useCallback(
    (order: ConfirmedOrderResponse | null) => {
      try {
        if (order) {
          const serialized = JSON.stringify(order);
          cachedRawOrder = serialized;
          cachedParsedOrder = order;
          window.sessionStorage.setItem(
            ORDER_CONFIG.lastOrderStorageKey,
            serialized
          );
        } else {
          cachedRawOrder = null;
          cachedParsedOrder = null;
          window.sessionStorage.removeItem(ORDER_CONFIG.lastOrderStorageKey);
        }
      } catch {
        // Ignore storage errors.
      }
      window.dispatchEvent(new Event(ORDER_EVENT));
    },
    []
  );

  const getItemQuantity = useCallback(
    (productId: string) =>
      items.find((item) => item.productId === productId)?.quantity ?? 0,
    [items]
  );

  const totals = useMemo(
    () => calculateCartTotals(items, storeSettings.minimumOrderQuantityKg),
    [items, storeSettings.minimumOrderQuantityKg]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totals,
      storeSettings,
      settingsStatus,
      settingsError,
      refreshStoreSettings,
      isHydrated,
      isDrawerOpen,
      lastConfirmedOrder,
      openDrawer,
      closeDrawer,
      addItem,
      setItemQuantity,
      stepItemQuantity,
      removeItem,
      clearCart,
      reconcileWithProducts,
      setConfirmedOrder,
      getItemQuantity,
    }),
    [
      items,
      totals,
      storeSettings,
      settingsStatus,
      settingsError,
      refreshStoreSettings,
      isHydrated,
      isDrawerOpen,
      lastConfirmedOrder,
      openDrawer,
      closeDrawer,
      addItem,
      setItemQuantity,
      stepItemQuantity,
      removeItem,
      clearCart,
      reconcileWithProducts,
      setConfirmedOrder,
      getItemQuantity,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return ctx;
}
