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
import { trackAddToCart } from './cartAnalytics';

export type ExtendedCartItem = CartItem & {
  cartItemId: string;
  selectedColor?: string;
  selectedImage?: string;
};

// Ends Dec 31, 2026 23:59:59 PST (covers Dec 31 worldwide)
export const HOLIDAY_B2G1_END_ISO = '2027-01-01T07:59:59Z';

export function isHolidayB2G1Active(now: Date = new Date()): boolean {
  return now.getTime() <= new Date(HOLIDAY_B2G1_END_ISO).getTime();
}

export function isInstructionProduct(
  product?: {
    section?: string | string[] | null;
    category?: string | string[] | null;
    name?: string | string[] | null;
  } | null
): boolean {
  if (!product) return false;
  const sectionStr = Array.isArray(product.section)
    ? product.section.join(' ')
    : String(product.section || '');
  const categoryStr = Array.isArray(product.category)
    ? product.category.join(' ')
    : String(product.category || '');
  const nameStr = Array.isArray(product.name)
    ? product.name.join(' ')
    : String(product.name || '');

  return (
    sectionStr.trim().toLowerCase().includes('instruction') ||
    categoryStr.trim().toLowerCase().includes('instruction') ||
    nameStr.trim().toLowerCase().includes('instruction')
  );
}

export function calculateInstructionB2G1<
  T extends { product?: any; quantity?: number }
>(items: T[], getUnitAmount: (item: T) => number) {
  const active = isHolidayB2G1Active();
  const instructionUnitAmounts: number[] = [];

  for (const item of items) {
    if (!item?.product || !isInstructionProduct(item.product)) continue;
    const qty = Math.max(0, Math.floor(Number(item.quantity) || 0));
    const unitAmount = Math.max(0, Number(getUnitAmount(item)) || 0);
    for (let i = 0; i < qty; i++) {
      instructionUnitAmounts.push(unitAmount);
    }
  }

  const instructionCount = instructionUnitAmounts.length;
  if (!active || instructionCount === 0) {
    return {
      active,
      instructionCount,
      freeCount: 0,
      neededForNextFree: 3,
      discountAmount: 0,
    };
  }

  const freeCount = Math.floor(instructionCount / 3);
  const remainder = instructionCount % 3;
  const neededForNextFree = remainder === 0 ? 3 : 3 - remainder;

  let discountAmount = 0;
  if (freeCount > 0) {
    instructionUnitAmounts.sort((a, b) => a - b);
    discountAmount = instructionUnitAmounts
      .slice(0, freeCount)
      .reduce((sum, amt) => sum + amt, 0);
  }

  return {
    active,
    instructionCount,
    freeCount,
    neededForNextFree,
    discountAmount,
  };
}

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
  holidayB2G1Active: boolean;
  instructionCount: number;
  holidayB2G1FreeCount: number;
  holidayB2G1NeededForNextFree: number;
  holidayB2G1Discount: number;
  subtotalAfterHolidayDiscount: number;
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

function resolveProductMaxStock(product?: unknown): number {
  if (!product || typeof product !== 'object') return 50;
  const stock = (product as { stock_quantity?: unknown }).stock_quantity;
  if (typeof stock === 'number' && Number.isFinite(stock)) {
    return Math.max(0, Math.floor(stock));
  }
  return 50;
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
              const maxStock = resolveProductMaxStock(item.product);
              return {
                ...item,
                quantity: maxStock > 0 ? Math.min(maxStock, item.quantity) : item.quantity,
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

  const markPaddockRewardClaimed = useCallback(async () => {
    await refreshPaddockRewards();
  }, [refreshPaddockRewards]);

  const addItem = useCallback(
    (product: Product, quantity = 1, customColor?: string) => {
      if (!product || !product.id) return;
      if (product.in_stock === false) return;

      const maxStock = resolveProductMaxStock(product);
      if (maxStock <= 0) return;

      const safeQty =
        typeof quantity === 'number' && quantity > 0 ? Math.floor(quantity) : 1;
      const clampedQty = Math.min(maxStock, safeQty);

      const rawColor =
        customColor ??
        (product as Product & { selectedColor?: unknown; color?: unknown })
          .selectedColor ??
        (product as Product & { selectedColor?: unknown; color?: unknown }).color;

      const color = sanitizeColorString(rawColor);
      const colorSlug = color.toLowerCase().replace(/\s+/g, '-');
      const cartItemId = `${product.id}-${colorSlug}`;

      setItems((prev) => {
        const totalForProduct = prev.reduce(
          (sum, item) =>
            item.product?.id === product.id ? sum + item.quantity : sum,
          0
        );
        const remainingAllowance = Math.max(0, maxStock - totalForProduct);

        const existingIndex = prev.findIndex(
          (i) =>
            i.cartItemId === cartItemId ||
            (i.product?.id === product.id && i.selectedColor === color)
        );

        if (existingIndex > -1) {
          if (remainingAllowance <= 0) return prev;
          const addable = Math.min(remainingAllowance, clampedQty);
          return prev.map((item, idx) =>
            idx === existingIndex
              ? {
                  ...item,
                  product: { ...product },
                  quantity: item.quantity + addable,
                  selectedImage: product.image_url || item.selectedImage,
                }
              : item
          );
        }

        if (remainingAllowance <= 0) return prev;

        return [
          ...prev,
          {
            product: { ...product },
            quantity: Math.min(remainingAllowance, clampedQty),
            selectedColor: color,
            selectedImage: product.image_url,
            cartItemId,
          } as ExtendedCartItem,
        ];
      });

      setIsOpen(true);

      void trackAddToCart({
        productId: product.id,
        productTitle: product.name || String(product.id),
        variant: color !== 'standard' ? color : null,
        quantity: clampedQty,
        userId: user?.id ?? null,
      });
    },
    [user]
  );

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
      prev.map((i) => {
        if (i.cartItemId === targetId || i.product?.id === targetId) {
          const maxStock = Math.max(1, resolveProductMaxStock(i.product));
          return { ...i, quantity: Math.min(maxStock, quantity) };
        }
        return i;
      })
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

  const holidayB2G1 = calculateInstructionB2G1(
    items,
    (item) => Number(item.product?.price) || 0
  );

  const subtotalAfterHolidayDiscount = Math.max(
    0,
    subtotalUSD - holidayB2G1.discountAmount
  );

  const formattedSubtotal = formatPrice(subtotalAfterHolidayDiscount);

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
        holidayB2G1Active: holidayB2G1.active,
        instructionCount: holidayB2G1.instructionCount,
        holidayB2G1FreeCount: holidayB2G1.freeCount,
        holidayB2G1NeededForNextFree: holidayB2G1.neededForNextFree,
        holidayB2G1Discount: holidayB2G1.discountAmount,
        subtotalAfterHolidayDiscount,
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
