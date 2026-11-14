import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from 'react';
import type { VariantAttribute } from '@dreamora/shared';
import { computeLineTotal, computeSubtotal } from '@dreamora/shared';

/**
 * Client-owned cart (CLAUDE.md §2/§13 — the cart NEVER reserves stock). State
 * lives in the browser (localStorage) for guests and logged-in users alike;
 * the server is only consulted for authoritative pricing/availability at
 * `POST /cart/validate` (Cart page) and again at checkout (Phase 9). Each line
 * carries a display snapshot so the mini-cart and badge render instantly with
 * no round-trip — the cached `unitPrice` is display-only and reconciled against
 * server truth on the Cart page.
 */

/** Matches the shared `cartLineSchema` bound: quantity is an int in [1, 99]. */
export const MAX_LINE_QTY = 99;

const STORAGE_KEY = 'dreamora_cart';

export interface CartLine {
  variantId: string;
  quantity: number;
  productSlug: string;
  productName: string;
  image?: string;
  attributes: VariantAttribute[];
  sku: string;
  /** Cached display price — server is authoritative at validate/checkout. */
  unitPrice: number;
}

type CartState = { lines: CartLine[] };

type CartAction =
  | { type: 'HYDRATE'; lines: CartLine[] }
  | { type: 'ADD'; line: CartLine }
  | { type: 'SET_QTY'; variantId: string; quantity: number }
  | { type: 'REMOVE'; variantId: string }
  | { type: 'CLEAR' };

const clampQty = (q: number): number => Math.max(1, Math.min(MAX_LINE_QTY, Math.round(q)));

function reducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'HYDRATE':
      return { lines: action.lines };
    case 'ADD': {
      const existing = state.lines.find((l) => l.variantId === action.line.variantId);
      if (existing) {
        return {
          lines: state.lines.map((l) =>
            l.variantId === action.line.variantId
              ? { ...l, quantity: clampQty(l.quantity + action.line.quantity) }
              : l,
          ),
        };
      }
      return { lines: [...state.lines, { ...action.line, quantity: clampQty(action.line.quantity) }] };
    }
    case 'SET_QTY':
      return {
        lines: state.lines.map((l) =>
          l.variantId === action.variantId ? { ...l, quantity: clampQty(action.quantity) } : l,
        ),
      };
    case 'REMOVE':
      return { lines: state.lines.filter((l) => l.variantId !== action.variantId) };
    case 'CLEAR':
      return { lines: [] };
    default:
      return state;
  }
}

/** Best-effort parse of persisted cart; returns [] on any malformed data. */
function readStoredCart(): CartLine[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartLine =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as CartLine).variantId === 'string' &&
        typeof (item as CartLine).quantity === 'number' &&
        typeof (item as CartLine).productSlug === 'string' &&
        typeof (item as CartLine).unitPrice === 'number' &&
        Array.isArray((item as CartLine).attributes),
    );
  } catch {
    return [];
  }
}

interface CartContextValue {
  items: CartLine[];
  itemCount: number;
  /** Cached display subtotal — NOT authoritative (server re-prices at validate/checkout). */
  subtotal: number;
  addItem: (line: CartLine) => void;
  setQty: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
  // Mini-cart drawer UI state (co-located so Add-to-Cart can open it).
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({ lines: readStoredCart() }));
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  // Persist on every change.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.lines));
    } catch {
      /* quota / privacy mode — cart still works for this session */
    }
  }, [state.lines]);

  const addItem = useCallback((line: CartLine) => dispatch({ type: 'ADD', line }), []);
  const setQty = useCallback(
    (variantId: string, quantity: number) => dispatch({ type: 'SET_QTY', variantId, quantity }),
    [],
  );
  const removeItem = useCallback(
    (variantId: string) => dispatch({ type: 'REMOVE', variantId }),
    [],
  );
  const clear = useCallback(() => dispatch({ type: 'CLEAR' }), []);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const value = useMemo<CartContextValue>(() => {
    const itemCount = state.lines.reduce((sum, l) => sum + l.quantity, 0);
    const subtotal = computeSubtotal(
      state.lines.map((l) => computeLineTotal(l.unitPrice, l.quantity)),
    );
    return {
      items: state.lines,
      itemCount,
      subtotal,
      addItem,
      setQty,
      removeItem,
      clear,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
    };
  }, [state.lines, addItem, setQty, removeItem, clear, isDrawerOpen, openDrawer, closeDrawer]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
