import { useEffect, useLayoutEffect, useState, useRef } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Flag,
  CheckCircle2,
  ChevronRight,
  Gift,
  Tag,
} from 'lucide-react';

import { useCart } from '@/lib/cart';
import { Link } from '@/lib/router';
import { globalLenis } from '@/lib/lenis';
import type { ColorOption } from '@/pages/ProductDetail';
import { useTheme } from '@/lib/theme';

export default function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    subtotal,
    totalItems,
    formatPrice,
    holidayB2G1Active,
    instructionCount,
    holidayB2G1FreeCount,
    holidayB2G1NeededForNextFree,
    holidayB2G1Discount,
    subtotalAfterHolidayDiscount,
    paddockWins,
    paddockPolybagClaimed,
    paddockCouponClaimed,
    paddockDiscountUnlocked,
    paddockPolybagUnlocked,
    paddockDoublePolybagUnlocked,
    paddockPromoCode,
  } = useCart();

  const { theme } = useTheme();

  const [isRendered, setIsRendered] = useState(isOpen);
  const [isAnimating, setIsAnimating] = useState(false);

  const drawerRef = useRef<HTMLElement>(null);
  const cartSafeAreaRef = useRef<HTMLDivElement>(null);

  const hasOtherScrollLock = () => {
    const html = document.documentElement;
    return (
      html.classList.contains('product-loading') ||
      html.classList.contains('intro-active') ||
      html.classList.contains('mobile-menu-open')
    );
  };

  useLayoutEffect(() => {
    const background = theme === 'dark' ? '#0a0a0a' : '#ffffff';
    if (drawerRef.current) {
      drawerRef.current.style.backgroundColor = background;
    }
    if (cartSafeAreaRef.current) {
      cartSafeAreaRef.current.style.backgroundColor = background;
    }
  }, [theme, isRendered]);

  useEffect(() => {
    if (isOpen) {
      setIsRendered(true);
      document.documentElement.classList.add('cart-open');
      window.dispatchEvent(new Event('lcp-surface-change'));
      document.body.classList.add('cart-open');

      if (globalLenis) {
        globalLenis.stop();
      }

      const raf = requestAnimationFrame(() => {
        setIsAnimating(true);
      });

      return () => {
        cancelAnimationFrame(raf);
      };
    }

    setIsAnimating(false);
    document.documentElement.classList.remove('cart-open');
    document.body.classList.remove('cart-open');
    window.dispatchEvent(new Event('lcp-surface-change'));

    if (globalLenis && !hasOtherScrollLock()) {
      requestAnimationFrame(() => {
        if (globalLenis && !hasOtherScrollLock()) {
          globalLenis.resize();
          globalLenis.start();
        }
      });
    }

    const timer = window.setTimeout(() => {
      setIsRendered(false);
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePreventScroll = (e: TouchEvent | WheelEvent) => {
      const target = e.target as Node | null;
      if (drawerRef.current && target && drawerRef.current.contains(target)) {
        return;
      }
      if (e.cancelable) {
        e.preventDefault();
      }
    };

    const handlePreventKeys = (e: KeyboardEvent) => {
      const target = e.target as Node | null;
      if (drawerRef.current && target && drawerRef.current.contains(target)) {
        return;
      }

      const blockedKeys = [
        'Space',
        'PageUp',
        'PageDown',
        'End',
        'Home',
        'ArrowUp',
        'ArrowDown',
      ];

      if (blockedKeys.includes(e.code) || blockedKeys.includes(e.key)) {
        if (e.cancelable) {
          e.preventDefault();
        }
      }
    };

    window.addEventListener('wheel', handlePreventScroll, {
      passive: false,
      capture: true,
    });
    window.addEventListener('touchmove', handlePreventScroll, {
      passive: false,
      capture: true,
    });
    window.addEventListener('keydown', handlePreventKeys, {
      passive: false,
    });

    return () => {
      window.removeEventListener('wheel', handlePreventScroll, true);
      window.removeEventListener('touchmove', handlePreventScroll, true);
      window.removeEventListener('keydown', handlePreventKeys);
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      document.documentElement.classList.remove('cart-open');
      document.body.classList.remove('cart-open');
    };
  }, []);

  const validItems = items.filter((item) => Boolean(item?.product));

  if (!isRendered && !isOpen) {
    return null;
  }

  const allRewardsClaimed =
    paddockWins >= 20 && paddockPolybagClaimed && paddockCouponClaimed;

  return (
    <>
      <div
        className={`fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm transition-opacity duration-300 ease-in-out touch-none overscroll-none ${
          isAnimating ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={closeCart}
        aria-hidden="true"
      />

      <aside
        ref={drawerRef}
        className={`fixed top-0 right-0 h-[100dvh] min-h-[100svh] z-[70] w-full max-w-md bg-white dark:bg-neutral-950 border-l-0 md:border-l border-neutral-200 dark:border-neutral-800 flex flex-col overflow-hidden transform-gpu will-change-transform transition-transform duration-300 ease-in-out ${
          isAnimating ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between px-6 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-5 border-b border-neutral-200 dark:border-neutral-800 flex-shrink-0 bg-white dark:bg-neutral-950">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-neutral-900 dark:text-white" />
            <h2 className="text-neutral-900 dark:text-white font-bold uppercase tracking-wider text-sm">
              Cart {totalItems > 0 && `(${totalItems})`}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeCart}
            className="p-2 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* CART ITEM LIST */}
        <div
          className="flex-1 min-h-0 overflow-y-auto px-6 py-4 overscroll-contain touch-pan-y bg-white dark:bg-neutral-950"
          data-lenis-prevent
        >
          {validItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center gap-4">
              <div className="w-20 h-20 rounded-full bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center">
                <ShoppingBag className="w-8 h-8 text-neutral-400 dark:text-neutral-600" />
              </div>

              <div>
                <p className="text-neutral-900 dark:text-white font-semibold mb-1">
                  Your cart is empty
                </p>
                <p className="text-neutral-500 text-sm">
                  Browse the store to find your next build.
                </p>
              </div>

              <Link
                to="/store"
                onClick={closeCart}
                className="mt-2 px-6 py-3 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-sm font-bold uppercase tracking-wider rounded-full hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
              >
                Shop Now
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {validItems.map((item) => {
                const prod = item.product as any;
                const maxStock = prod.stock_quantity ?? Infinity;
                const isMaxReached =
                  typeof prod.stock_quantity === 'number' &&
                  item.quantity >= maxStock;

                const displayColorName =
                  item.selectedColor || prod.selectedColor || '';

                const targetId =
                  (item as any).cartItemId || (item as any).id || prod.id;

                const matchedColorObj = (
                  prod.colors as ColorOption[] | undefined
                )?.find(
                  (c) =>
                    c.name?.toLowerCase() === displayColorName?.toLowerCase()
                );

                const displayImage =
                  item.selectedImage ||
                  matchedColorObj?.thumbnail ||
                  matchedColorObj?.gallery?.[0] ||
                  prod.image_url;

                return (
                  <div
                    key={targetId}
                    className="flex gap-4 bg-neutral-50 dark:bg-neutral-900 rounded-xl p-3 border border-neutral-200 dark:border-neutral-800"
                  >
                    <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-neutral-200 dark:bg-neutral-800">
                      <img
                        src={displayImage}
                        alt={prod.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="text-neutral-900 dark:text-white text-sm font-semibold truncate">
                        {prod.name}
                      </h3>

                      <p className="text-neutral-500 text-xs uppercase tracking-wider mt-0.5">
                        {displayColorName ? `Color: ${displayColorName}` : ''}
                      </p>

                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2 bg-white dark:bg-neutral-950 rounded-lg border border-neutral-200 dark:border-neutral-800">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateQuantity(targetId, item.quantity - 1);
                            }}
                            className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>

                          <span className="text-neutral-900 dark:text-white text-sm font-medium w-6 text-center">
                            {item.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateQuantity(targetId, item.quantity + 1);
                            }}
                            disabled={isMaxReached}
                            className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-neutral-900 dark:text-white text-sm font-bold">
                            {formatPrice(prod.price * item.quantity)}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeItem(targetId);
                            }}
                            className="p-1 text-neutral-400 hover:text-red-500 dark:text-neutral-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* CART FOOTER */}
        {validItems.length > 0 && (
          <div className="flex-shrink-0 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="px-6 pt-3 min-[768px]:pt-2 min-[768px]:-translate-y-1 pb-8 min-[768px]:pb-8 space-y-4 bg-white dark:bg-neutral-950">
              {/* HOLIDAY B2G1 INSTRUCTION BANNER */}
              {holidayB2G1Active && instructionCount > 0 && (
                <Link
                  to="/instructions"
                  onClick={closeCart}
                  className={`group block rounded-xl p-3 border transition-colors ${
                    holidayB2G1FreeCount > 0
                      ? 'bg-emerald-500/10 border-emerald-500/30 hover:border-emerald-500/60'
                      : 'bg-amber-500/10 border-amber-500/30 hover:border-amber-500/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-bold uppercase tracking-wider ${
                          holidayB2G1FreeCount > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {holidayB2G1FreeCount > 0
                          ? `🎄 Holiday Sale: ${holidayB2G1FreeCount} Free Instruction Applied!`
                          : instructionCount === 2
                          ? "⚡ You're 1 Away From a FREE Instruction!"
                          : '🎄 Holiday Sale: Buy 2 Instructions, Get 1 Free'}
                      </p>
                      <p className="text-[11px] text-neutral-600 dark:text-neutral-300 mt-0.5">
                        {holidayB2G1FreeCount > 0
                          ? `Saved ${formatPrice(holidayB2G1Discount)} · Add ${holidayB2G1NeededForNextFree} more for another free PDF`
                          : `Add ${holidayB2G1NeededForNextFree} more instruction${holidayB2G1NeededForNextFree > 1 ? 's' : ''} to unlock 1 FREE`}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </div>
                </Link>
              )}

              {/* ELIMINATOR RUN REWARD BANNER */}
              {paddockDiscountUnlocked && paddockDoublePolybagUnlocked ? (
                <div className="rounded-xl p-3 bg-emerald-500/10 border border-emerald-500/30 space-y-1">
                  <div className="flex items-center gap-2">
                    <Gift className="w-4 h-4 text-emerald-500 shrink-0" />
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      Level 20 · 2× Polybags + 10% Off Ready
                    </p>
                  </div>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-300">
                    Use code <span className="font-mono font-bold">{paddockPromoCode}</span> at checkout — 2 random Polybag gifts are included with physical kit orders.
                  </p>
                </div>
              ) : paddockDiscountUnlocked ? (
                <div className="rounded-xl p-3 bg-emerald-500/10 border border-emerald-500/30 space-y-1">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-emerald-500 shrink-0" />
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      Level 20 · 10% Off Code Ready
                    </p>
                  </div>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-300">
                    Apply code <span className="font-mono font-bold">{paddockPromoCode}</span> at checkout (one-time use).
                  </p>
                </div>
              ) : paddockDoublePolybagUnlocked ? (
                <Link
                  to="/eliminator"
                  onClick={closeCart}
                  className="group block rounded-xl p-3 bg-emerald-500/10 border border-emerald-500/30 hover:border-emerald-500/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Gift className="w-4 h-4 text-emerald-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                          2× Polybag Gifts Ready w/ Kit Order
                        </p>
                        <p className="text-[11px] text-neutral-600 dark:text-neutral-300 truncate">
                          {paddockCouponClaimed
                            ? 'GAME10 redeemed · 2× Polybags included at checkout'
                            : `${paddockWins}/20 cleared · Clear Level 20 for 10% off`}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-emerald-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </div>
                </Link>
              ) : paddockPolybagUnlocked ? (
                <Link
                  to="/eliminator"
                  onClick={closeCart}
                  className="group block rounded-xl p-3 bg-emerald-500/10 border border-emerald-500/30 hover:border-emerald-500/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                          1× Polybag Gift Ready w/ Kit Order
                        </p>
                        <p className="text-[11px] text-neutral-600 dark:text-neutral-300 truncate">
                          {paddockWins}/20 cleared · Lv 15: 2× Polybags · Lv 20: 10% off
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-emerald-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </div>
                </Link>
              ) : allRewardsClaimed ? (
                <div className="rounded-xl p-3 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                      Eliminator Run (20/20 Cleared)
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                      All one-time Polybag & {paddockPromoCode} rewards redeemed.
                    </p>
                  </div>
                </div>
              ) : (
                <Link
                  to="/eliminator"
                  onClick={closeCart}
                  className="group flex items-center justify-between gap-3 rounded-xl p-3 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 flex items-center justify-center shrink-0">
                      <Flag className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                        Eliminator Run ({paddockWins}/20 Levels)
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                        Lv 10: 1× Polybag · Lv 15: 2× Polybags · Lv 20: 10% off
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </Link>
              )}

              <div className="space-y-1.5">
                {holidayB2G1Discount > 0 && (
                  <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                    <span>Holiday Sale (Buy 2 Get 1 Free)</span>
                    <span>-{formatPrice(holidayB2G1Discount)}</span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-neutral-500 dark:text-neutral-400 text-sm uppercase tracking-wider">
                    Subtotal
                  </span>

                  <div className="flex items-baseline gap-2">
                    {holidayB2G1Discount > 0 && (
                      <span className="text-neutral-400 dark:text-neutral-500 text-sm line-through">
                        {formatPrice(subtotal)}
                      </span>
                    )}
                    <span className="text-neutral-900 dark:text-white text-xl font-bold">
                      {formatPrice(subtotalAfterHolidayDiscount)}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-neutral-500 text-xs">
                Shipping and taxes calculated at checkout.
              </p>

              <Link
                to="/checkout"
                onClick={closeCart}
                className="block w-full py-4 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-center text-sm font-bold uppercase tracking-wider rounded-full hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                Checkout
              </Link>
            </div>

            <div
              ref={cartSafeAreaRef}
              data-cart-safe-area="true"
              aria-hidden="true"
              className="w-full flex-shrink-0 h-[env(safe-area-inset-bottom)] bg-white dark:bg-neutral-950"
              style={{ backgroundColor: 'var(--cart-background)' }}
            />
          </div>
        )}
      </aside>
    </>
  );
}
