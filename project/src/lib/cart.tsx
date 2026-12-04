import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { supabase, type Product, type CartItem } from './supabase';
import { useCurrency } from './currency';
import { useAuth } from './auth';

export type ExtendedCartItem = CartItem & {
  cartItemId: string;
  selectedColor?: string;
  selectedImage?: string;
};

type CartContextValue = {
  items: ExtendedCartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, quantity?: number, selectedColor?: string) => void;
  removeItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  formattedSubtotal: string;
  formatPrice: (usdAmount: number) => string;
  paddockWins: number;
  paddockRewardClaimed: boolean;
  paddockDiscountUnlocked: boolean;
  paddockPolybagUnlocked: boolean;
  paddockDoublePolybagUnlocked: boolean;
  paddockPromoCode: string;
  recordLevelWin: (clearedLevel: number) => number;
  markPaddockRewardClaimed: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'monochrome-cart';
const PADDOCK_PROMO_CODE = 'GAME10';
const MAX_LEVELS = 20;

function sanitizeColorString(raw: unknown): string {
  if (!raw) return 'standard';
  if (typeof raw === 'string') return raw.trim() || 'standard';
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.color === 'string') return obj.color.trim() || 'standard';
    if (typeof obj.name === 'string') return obj.name.trim() || 'standard';
  }
  return 'standard';
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ExtendedCartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [paddockWins, setPaddockWins] = useState<number>(0);
  const [paddockRewardClaimed, setPaddockRewardClaimed] = useState<boolean>(false);

  const { formatPrice } = useCurrency();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setPaddockWins(0);
      setPaddockRewardClaimed(false);
      return;
    }

    const userKey = `lcp-paddock-wins-${user.id}`;
    const claimedKey = `lcp-paddock-claimed-${user.id}`;
    const metaWins = Number(user.user_metadata?.paddock_wins ?? 0);
    const metaClaimed = Boolean(user.user_metadata?.paddock_reward_claimed);

    let localWins = 0;
    let localClaimed = false;

    try {
      const saved = Number(localStorage.getItem(userKey) ?? 0);
      if (Number.isFinite(saved) && saved >= 0) {
        localWins = Math.floor(saved);
      }
      localClaimed = localStorage.getItem(claimedKey) === 'true';
    } catch {
      // Ignore storage restrictions.
    }

    const bestWins = Math.min(
      MAX_LEVELS,
      Math.max(
        Number.isFinite(metaWins) && metaWins >= 0 ? Math.floor(metaWins) : 0,
        localWins
      )
    );

    const isClaimed = metaClaimed || localClaimed;

    setPaddockWins(bestWins);
    setPaddockRewardClaimed(isClaimed);

    try {
      localStorage.setItem(userKey, String(bestWins));
      if (isClaimed) {
        localStorage.setItem(claimedKey, 'true');
      }
    } catch {
      // Ignore storage restrictions.
    }

    if (bestWins > (Number(user.user_metadata?.paddock_wins ?? 0) || 0) || (isClaimed && !metaClaimed)) {
      supabase.auth
        .updateUser({
          data: {
            paddock_wins: bestWins,
            ...(isClaimed ? { paddock_reward_claimed: true } : {}),
          },
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as ExtendedCartItem[];
        if (Array.isArray(parsed)) {
          const cleaned = parsed
            .filter((item) => item && item.product && typeof item.quantity === 'number' && item.quantity > 0)
            .map((item) => {
              const safeColor = sanitizeColorString(item.selectedColor);
              const colorSlug = safeColor.toLowerCase().replace(/\s+/g, '-');
              return {
                ...item,
                selectedColor: safeColor,
                cartItemId: item.cartItemId || `${item.product.id}-${colorSlug}`,
              };
            });
          setItems(cleaned);
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const recordLevelWin = useCallback(
    (clearedLevel: number) => {
      if (!user) return 0;

      const clampedLevel = Math.max(1, Math.min(MAX_LEVELS, Math.floor(clearedLevel)));
      let nextWins = clampedLevel;

      setPaddockWins((prev) => {
        nextWins = Math.min(MAX_LEVELS, Math.max(prev, clampedLevel));
        const userKey = `lcp-paddock-wins-${user.id}`;
        try {
          localStorage.setItem(userKey, String(nextWins));
        } catch {
          // Ignore storage restrictions.
        }
        supabase.auth
          .updateUser({
            data: { paddock_wins: nextWins },
          })
          .catch(() => {
            // Keep local cache even if offline.
          });
        return nextWins;
      });

      return nextWins;
    },
    [user]
  );

  const markPaddockRewardClaimed = useCallback(async () => {
    if (!user) return;
    setPaddockRewardClaimed(true);
    const claimedKey = `lcp-paddock-claimed-${user.id}`;
    try {
      localStorage.setItem(claimedKey, 'true');
    } catch {
      // Ignore storage restrictions.
    }
    try {
      await supabase.auth.updateUser({
        data: { paddock_reward_claimed: true },
      });
    } catch {
      // Ignore network errors.
    }
  }, [user]);

  const addItem = useCallback((product: Product, quantity = 1, customColor?: string) => {
    if (!product || !product.id) return;

    const safeQty = typeof quantity === 'number' && quantity > 0 ? quantity : 1;
    const rawColor =
      customColor ??
      (product as Product & { selectedColor?: unknown; color?: unknown }).selectedColor ??
      (product as Product & { selectedColor?: unknown; color?: unknown }).color;

    const color = sanitizeColorString(rawColor);
    const colorSlug = color.toLowerCase().replace(/\s+/g, '-');
    const cartItemId = `${product.id}-${colorSlug}`;

    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (i) =>
          i.cartItemId === cartItemId ||
          (i.product?.id === product.id && i.selectedColor === color)
      );

      if (existingIndex > -1) {
        return prev.map((item, idx) =>
          idx === existingIndex
            ? {
                ...item,
                quantity: item.quantity + safeQty,
                selectedImage: product.image_url || item.selectedImage,
              }
            : item
        );
      }

      return [
        ...prev,
        {
          product: { ...product },
          quantity: safeQty,
          selectedColor: color,
          selectedImage: product.image_url,
          cartItemId,
        } as ExtendedCartItem,
      ];
    });

    setIsOpen(true);
  }, []);

  const removeItem = useCallback((targetId: string) => {
    setItems((prev) =>
      prev.filter((i) => i.cartItemId !== targetId && i.product?.id !== targetId)
    );
  }, []);

  const updateQuantity = useCallback((targetId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) =>
        prev.filter((i) => i.cartItemId !== targetId && i.product?.id !== targetId)
      );
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.cartItemId === targetId || i.product?.id === targetId
          ? { ...i, quantity }
          : i
      )
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const totalItems = items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);

  const subtotalUSD = items.reduce((sum, i) => {
    if (!i || !i.product) return sum;
    return sum + Number(i.product.price) * (Number(i.quantity) || 0);
  }, 0);

  const formattedSubtotal = formatPrice(subtotalUSD);
  const canClaimPaddockReward = Boolean(user) && !paddockRewardClaimed;
  const paddockPolybagUnlocked = canClaimPaddockReward && paddockWins >= 10;
  const paddockDoublePolybagUnlocked = canClaimPaddockReward && paddockWins >= 15;
  const paddockDiscountUnlocked = canClaimPaddockReward && paddockWins >= 20;

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        openCart,
        closeCart,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal: subtotalUSD,
        formattedSubtotal,
        formatPrice,
        paddockWins,
        paddockRewardClaimed,
        paddockDiscountUnlocked,
        paddockPolybagUnlocked,
        paddockDoublePolybagUnlocked,
        paddockPromoCode: PADDOCK_PROMO_CODE,
        recordLevelWin,
        markPaddockRewardClaimed,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
