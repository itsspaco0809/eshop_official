import { useEffect, useState, useCallback } from 'react';
import { X } from 'lucide-react';
import { useRouter } from '@/lib/router';
import { isHolidayB2G1Active } from '@/lib/cart';
import { globalLenis } from '@/lib/lenis';

const SESSION_STORAGE_KEY = 'lcp_holiday_b2g1_popup_seen';
const DELAY_AFTER_INTRO_MS = 3000;

// 可換成你任何一張產品實物相或渲染圖 URL（留空會自動用預設暗黑 LCP 樣式）
const PROMO_IMAGE_URL = '';

const BLOCKED_PATH_PREFIXES = ['/checkout', '/admin', '/order-history'];

function isAllowedPath(routePath: string): boolean {
  const clean = routePath.split('?')[0].split('#')[0].toLowerCase();
  return !BLOCKED_PATH_PREFIXES.some((prefix) => clean.startsWith(prefix));
}

export default function HolidayPromoModal() {
  const { path, navigate } = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const closeModal = useCallback(() => {
    setIsAnimating(false);
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }

    if (
      globalLenis &&
      !document.documentElement.classList.contains('cart-open') &&
      !document.documentElement.classList.contains('mobile-menu-open') &&
      !document.documentElement.classList.contains('intro-active')
    ) {
      globalLenis.start();
    }

    window.setTimeout(() => {
      setIsOpen(false);
    }, 250);
  }, []);

  const handleShopNow = useCallback(() => {
    closeModal();
    navigate('/instructions');
  }, [closeModal, navigate]);

  useEffect(() => {
    if (!isHolidayB2G1Active()) return;
    if (!isAllowedPath(path)) return;

    try {
      if (sessionStorage.getItem(SESSION_STORAGE_KEY) === '1') {
        return;
      }
    } catch {
      return;
    }

    let timer: number | null = null;
    let observer: MutationObserver | null = null;

    const scheduleOpen = () => {
      if (timer !== null) return;
      timer = window.setTimeout(() => {
        if (!isAllowedPath(window.location.pathname)) return;
        try {
          if (sessionStorage.getItem(SESSION_STORAGE_KEY) === '1') return;
          sessionStorage.setItem(SESSION_STORAGE_KEY, '1');
        } catch {
          // Ignore storage errors
        }

        if (globalLenis) {
          globalLenis.stop();
        }

        setIsOpen(true);
        requestAnimationFrame(() => {
          setIsAnimating(true);
        });
      }, DELAY_AFTER_INTRO_MS);
    };

    const html = document.documentElement;
    if (!html.classList.contains('intro-active')) {
      scheduleOpen();
    } else {
      observer = new MutationObserver(() => {
        if (!html.classList.contains('intro-active')) {
          observer?.disconnect();
          observer = null;
          scheduleOpen();
        }
      });
      observer.observe(html, {
        attributes: true,
        attributeFilter: ['class'],
      });
    }

    return () => {
      if (timer !== null) window.clearTimeout(timer);
      if (observer) observer.disconnect();
    };
  }, [path]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeModal]);

  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 transition-opacity duration-250 ${
        isAnimating ? 'opacity-100' : 'opacity-0'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="holiday-promo-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={closeModal}
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div
        className={`relative w-full max-w-[760px] rounded-2xl overflow-hidden bg-[#0a0a0a] border border-red-500/35 shadow-[0_0_60px_rgba(220,38,38,0.22)] grid grid-cols-1 md:grid-cols-2 transition-all duration-300 ${
          isAnimating
            ? 'opacity-100 scale-100 translate-y-0'
            : 'opacity-0 scale-95 translate-y-4'
        }`}
      >
        {/* Top-Right Close (X) Button */}
        <button
          type="button"
          onClick={closeModal}
          aria-label="Close promotion"
          className="absolute top-3.5 right-3.5 z-30 w-8 h-8 rounded-full bg-black/60 border border-white/25 text-white/80 hover:text-white hover:border-white/60 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Visual Panel */}
        <div className="relative min-h-[190px] md:min-h-[420px] bg-neutral-950 overflow-hidden flex items-center justify-center">
          {PROMO_IMAGE_URL ? (
            <>
              <img
                src={PROMO_IMAGE_URL}
                alt="LCP Works Holiday Build Sale"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/40" />
            </>
          ) : (
            <>
              <div
                className="absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 50% 45%, rgba(220,38,38,0.45), transparent 65%), linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
                  backgroundSize: '100% 100%, 28px 28px, 28px 28px',
                }}
              />
              <img
                src="/LCP_logo_trans.png"
                alt="LCP.works"
                className="relative z-10 w-36 md:w-44 opacity-90 drop-shadow-[0_10px_30px_rgba(220,38,38,0.35)] translate-y-6 md:translate-y-8"
              />
            </>
          )}

          {/* Tilted Red Sale Ribbon */}
          <div className="absolute top-7 md:top-16 -left-8 -right-8 z-20 -rotate-6 bg-red-600 text-white py-2 shadow-lg border-y border-red-400/40 overflow-hidden">
            <div className="whitespace-nowrap text-[11px] font-black uppercase tracking-[0.18em] text-center">
              HOLIDAY SALE • BUY 2 GET 1 FREE • INSTANT PDF • HOLIDAY SALE
            </div>
          </div>

          <div className="hidden md:block absolute bottom-4 left-4 right-4 z-20">
            <p className="text-[11px] font-mono uppercase tracking-widest text-neutral-400">
              LCP.WORKS // DIGITAL GARAGE
            </p>
          </div>
        </div>

        {/* Right Content Panel */}
        <div className="p-6 sm:p-8 flex flex-col justify-center bg-[#0a0a0a] text-white">
          <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-red-600 text-white text-[11px] font-bold uppercase tracking-wider mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            Holiday Sale Is Live
          </div>

          <h2
            id="holiday-promo-title"
            className="text-3xl sm:text-[34px] font-extrabold tracking-tight leading-[1.1] text-white mb-3"
          >
            Instructions:
            <br />
            Buy 2, Get 1 Free
          </h2>

          <p className="text-sm text-neutral-400 leading-relaxed mb-5">
            Instant PDF download + BrickLink XML parts list. Discount applies automatically at checkout until{' '}
            <span className="text-white font-semibold">Dec 31</span>.
          </p>

          {/* Feature Pills */}
          <div className="flex flex-wrap gap-2 mb-6">
            <span className="px-3 py-1 rounded-full border border-white/15 bg-white/[0.03] text-[11px] font-medium text-neutral-200">
              Buy 2 → 1 Free
            </span>
            <span className="px-3 py-1 rounded-full border border-white/15 bg-white/[0.03] text-[11px] font-medium text-neutral-200">
              Instant PDF
            </span>
            <span className="px-3 py-1 rounded-full border border-white/15 bg-white/[0.03] text-[11px] font-medium text-neutral-200">
              BrickLink XML
            </span>
          </div>

          {/* Primary CTA Button */}
          <button
            type="button"
            onClick={handleShopNow}
            className="w-full py-3.5 px-6 rounded-full bg-white text-neutral-950 font-bold text-xs sm:text-sm uppercase tracking-wider hover:bg-neutral-200 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            Shop Now
          </button>

          {/* No Thanks Dismiss */}
          <button
            type="button"
            onClick={closeModal}
            className="mt-3 text-xs text-neutral-500 hover:text-neutral-300 transition-colors self-center cursor-pointer"
          >
            No thanks
          </button>
        </div>
      </div>
    </div>
  );
}
