import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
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
  paddockPolybagClaimed: boolean;
  paddockPolybagClaimedQty: number;
  paddockCouponClaimed: boolean;
  paddockRewardClaimed: boolean;
  paddockDiscountUnlocked: boolean;
  paddockPolybagUnlocked: boolean;
  paddockDoublePolybagUnlocked: boolean;
  paddockPromoCode: string;
  recordLevelWin: (clearedLevel: number) => number;
  refreshPaddockRewards: () => Promise<void>;
  markPaddockRewardClaimed: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'monochrome-cart';
const PADDOCK_PROMO_CODE = 'GAME10';
const MAX_LEVELS = 30;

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
  const [paddockPolybagClaimed, setPaddockPolybagClaimed] = useState<boolean>(false);
  const [paddockPolybagClaimedQty, setPaddockPolybagClaimedQty] = useState<number>(0);
  const [paddockCouponClaimed, setPaddockCouponClaimed] = useState<boolean>(false);

  const { formatPrice } = useCurrency();
  const { user } = useAuth();

  const refreshPaddockRewards = useCallback(async () => {
    if (!user) {
      setPaddockWins(0);
      setPaddockPolybagClaimed(false);
      setPaddockPolybagClaimedQty(0);
      setPaddockCouponClaimed(false);
      return;
    }

    // Clear legacy localStorage claimed flag so Admin resets always take effect
    try {
      localStorage.removeItem(`lcp-paddock-claimed-${user.id}`);
    } catch {
      // Ignore storage restrictions.
    }

    try {
      const { data, error } = await supabase
        .from('paddock_rewards')
        .select('paddock_wins, polybag_claimed, polybag_claimed_qty, coupon_claimed')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.warn('[Cart] Failed to load paddock_rewards:', error.message);
        return;
      }

      if (data) {
        const dbWins = Math.max(0, Math.min(MAX_LEVELS, Number(data.paddock_wins ?? 0) || 0));
        setPaddockWins(dbWins);
        setPaddockPolybagClaimed(Boolean(data.polybag_claimed));
        setPaddockPolybagClaimedQty(Number(data.polybag_claimed_qty ?? 0) || 0);
        setPaddockCouponClaimed(Boolean(data.coupon_claimed));
        return;
      }

      // First-time user without a row in paddock_rewards yet:
      // Migrate any legacy metadata wins into DB via RPC (default claimed = false)
      const metaWins = Number(user.user_metadata?.paddock_wins ?? 0);
      const safeWins =
        Number.isFinite(metaWins) && metaWins > 0
          ? Math.min(MAX_LEVELS, Math.floor(metaWins))
          : 0;

      if (safeWins > 0) {
        const { data: seeded } = await supabase.rpc('record_paddock_level_win', {
          p_cleared_level: safeWins,
        });
        const seededRow = Array.isArray(seeded) ? seeded[0] : seeded;
        setPaddockWins(Number(seededRow?.paddock_wins ?? safeWins));
        setPaddockPolybagClaimed(Boolean(seededRow?.polybag_claimed));
        setPaddockPolybagClaimedQty(Number(seededRow?.polybag_claimed_qty ?? 0) || 0);
        setPaddockCouponClaimed(Boolean(seededRow?.coupon_claimed));
      } else {
        setPaddockWins(0);
        setPaddockPolybagClaimed(false);
        setPaddockPolybagClaimedQty(0);
        setPaddockCouponClaimed(false);
      }
    } catch (err) {
      console.warn('[Cart] Unexpected error loading paddock_rewards:', err);
    }
  }, [user]);

  useEffect(() => {
    refreshPaddockRewards();
  }, [refreshPaddockRewards]);

  // Refresh rewards whenever tab regains focus (e.g. after Admin reset or Stripe return)
  useEffect(() => {
    if (!user) return;

    const handleFocus = () => {
      refreshPaddockRewards();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [user, refreshPaddockRewards]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as ExtendedCartItem[];
        if (Array.isArray(parsed)) {
          const cleaned = parsed
            .filter(
              (item) =>
                item &&
                item.product &&
                typeof item.quantity === 'number' &&
                item.quantity > 0
            )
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
        return nextWins;
      });

      supabase
        .rpc('record_paddock_level_win', {
          p_cleared_level: clampedLevel,
        })
        .then(({ data, error }) => {
          if (error) {
            console.warn('[Cart] record_paddock_level_win failed:', error.message);
            return;
          }
          const row = Array.isArray(data) ? data[0] : data;
          if (row) {
            setPaddockWins(Number(row.paddock_wins ?? nextWins));
            setPaddockPolybagClaimed(Boolean(row.polybag_claimed));
            setPaddockPolybagClaimedQty(Number(row.polybag_claimed_qty ?? 0) || 0);
            setPaddockCouponClaimed(Boolean(row.coupon_claimed));
          }
        })
        .catch(() => {});

      return nextWins;
    },
    [user]
  );

  // Kept for backwards compatibility — claiming is now strictly handled server-side on paid orders
  const markPaddockRewardClaimed = useCallback(async () => {
    await refreshPaddockRewards();
  }, [refreshPaddockRewards]);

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

  const hasUser = Boolean(user);
  const paddockPolybagUnlocked = hasUser && !paddockPolybagClaimed && paddockWins >= 10;
  const paddockDoublePolybagUnlocked = hasUser && !paddockPolybagClaimed && paddockWins >= 15;
  const paddockDiscountUnlocked = hasUser && !paddockCouponClaimed && paddockWins >= 20;
  const paddockRewardClaimed = paddockPolybagClaimed && paddockCouponClaimed;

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
        paddockPolybagClaimed,
        paddockPolybagClaimedQty,
        paddockCouponClaimed,
        paddockRewardClaimed,
        paddockDiscountUnlocked,
        paddockPolybagUnlocked,
        paddockDoublePolybagUnlocked,
        paddockPromoCode: PADDOCK_PROMO_CODE,
        recordLevelWin,
        refreshPaddockRewards,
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
