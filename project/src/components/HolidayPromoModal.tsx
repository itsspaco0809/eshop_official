import { useEffect, useState, useCallback, useRef } from 'react';
import { X } from 'lucide-react';
import { useRouter } from '@/lib/router';
import { isHolidayB2G1Active } from '@/lib/cart';
import { globalLenis } from '@/lib/lenis';
import { supabase } from '@/lib/supabase';

const SESSION_STORAGE_KEY = 'lcp_holiday_b2g1_popup_seen';
const DELAY_AFTER_INTRO_MS = 3000;
const FADE_DURATION_MS = 350;

// 如果想指定固定某四張圖，可以貼 URL 入嚟；留空會自動由 Supabase 抽 4 張 Instruction 產品圖
const CUSTOM_CARD_IMAGES: [string, string, string, string] | null = null;

const BLOCKED_PATH_PREFIXES = ['/checkout', '/admin', '/order-history'];

function isAllowedPath(routePath: string): boolean {
  const clean = routePath.split('?')[0].split('#')[0].toLowerCase();
  return !BLOCKED_PATH_PREFIXES.some((prefix) => clean.startsWith(prefix));
}

function PdfBadgeIcon({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-label="PDF">
      <path
        d="M14 6C10.6863 6 8 8.68629 8 12V52C8 55.3137 10.6863 58 14 58H50C53.3137 58 56 55.3137 56 52V22L40 6H14Z"
        fill="#E5252A"
      />
      <path d="M40 6V22H56L40 6Z" fill="#F27275" />
      <text
        x="32"
        y="45"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="16"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
        letterSpacing="0.5"
      >
        PDF
      </text>
    </svg>
  );
}

function XmlBadgeIcon({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-label="XML">
      <path
        d="M20 6C16.6863 6 14 8.68629 14 12V52C14 55.3137 16.6863 58 20 58H52C55.3137 58 58 55.3137 58 52V22L42 6H20Z"
        fill="#FFA71A"
      />
      <path d="M42 6V22H58L42 6Z" fill="#C97F0D" />
      <rect x="4" y="27" width="44" height="19" rx="4" fill="#C97F0D" />
      <text
        x="26"
        y="41.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="13.5"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
        letterSpacing="0.5"
      >
        XML
      </text>
    </svg>
  );
}

export default function HolidayPromoModal() {
  const { path, navigate } = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [cardImages, setCardImages] = useState<string[]>(
    CUSTOM_CARD_IMAGES ? [...CUSTOM_CARD_IMAGES] : []
  );

  const closingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const enterRafRef = useRef<number | null>(null);

  useEffect(() => {
    if (CUSTOM_CARD_IMAGES || !isHolidayB2G1Active()) return;

    let mounted = true;
    const loadInstructionImages = async () => {
      const { data } = await supabase
        .from('products')
        .select('image_url')
        .ilike('section', '%instruction%')
        .not('image_url', 'is', null)
        .order('rating', { ascending: false })
        .limit(4);

      if (!mounted || !data) return;
      const urls = data
        .map((p) => p.image_url)
        .filter((u): u is string => Boolean(u));

      if (urls.length > 0) {
        setCardImages(urls.slice(0, 4));
      }
    };

    void loadInstructionImages();
    return () => {
      mounted = false;
    };
  }, []);

  // 手機（iOS Safari / Android）及 Lenis 徹底鎖死背景捲動
  useEffect(() => {
    if (!isOpen) return;

    const scrollY = window.scrollY;
    const html = document.documentElement;
    const body = document.body;

    const prevHtmlOverflow = html.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;
    const prevBodyOverflow = body.style.overflow;

    html.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overflow = 'hidden';

    if (globalLenis) {
      globalLenis.stop();
    }

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      body.style.overflow = prevBodyOverflow;

      window.scrollTo(0, scrollY);

      if (
        globalLenis &&
        !html.classList.contains('cart-open') &&
        !html.classList.contains('mobile-menu-open') &&
        !html.classList.contains('intro-active')
      ) {
        globalLenis.start();
      }
    };
  }, [isOpen]);

  const finishClose = useCallback((afterClose?: () => void) => {
    closingRef.current = false;
    setIsOpen(false);
    afterClose?.();
  }, []);

  const closeModal = useCallback(
    (afterClose?: () => void) => {
      if (closingRef.current) return;
      closingRef.current = true;
      setIsVisible(false);

      try {
        sessionStorage.setItem(SESSION_STORAGE_KEY, '1');
      } catch {
        // Ignore storage errors
      }

      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }

      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        finishClose(afterClose);
      }, FADE_DURATION_MS);
    },
    [finishClose]
  );

  const handleShopNow = useCallback(() => {
    closeModal(() => {
      navigate('/instructions');
    });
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

        closingRef.current = false;
        setIsVisible(false);
        setIsOpen(true);

        enterRafRef.current = requestAnimationFrame(() => {
          enterRafRef.current = requestAnimationFrame(() => {
            setIsVisible(true);
          });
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
      if (enterRafRef.current !== null) cancelAnimationFrame(enterRafRef.current);
    };
  }, [path]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeModal]);

  if (!isOpen) return null;

  const img1 = cardImages[0] || '';
  const img2 = cardImages[1] || img1;
  const img3 = cardImages[2] || img2;
  const img4 = cardImages[3] || img3;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 touch-none overscroll-none transition-opacity duration-300 ease-out ${
        isVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="holiday-promo-title"
    >
      <style>{`
        /* 撲克牌扇形展開：以底部正中為軸心由左至右弧形排開，4 架車都會清晰露出 */
        @keyframes lcp-poker-fan-1 {
          0%, 100% { transform: translate(-46px, 8px) rotate(-22deg); }
          50% { transform: translate(-46px, 3px) rotate(-22deg); }
        }
        @keyframes lcp-poker-fan-2 {
          0%, 100% { transform: translate(-16px, -2px) rotate(-7deg); }
          50% { transform: translate(-16px, -7px) rotate(-7deg); }
        }
        @keyframes lcp-poker-fan-3 {
          0%, 100% { transform: translate(16px, -2px) rotate(7deg); }
          50% { transform: translate(16px, -7px) rotate(7deg); }
        }
        @keyframes lcp-poker-fan-4 {
          0%, 100% { transform: translate(46px, 8px) rotate(22deg); }
          50% { transform: translate(46px, 3px) rotate(22deg); }
        }
        .lcp-poker-1 {
          transform-origin: 50% 92%;
          animation: lcp-poker-fan-1 4.6s ease-in-out infinite;
        }
        .lcp-poker-2 {
          transform-origin: 50% 92%;
          animation: lcp-poker-fan-2 5.0s ease-in-out infinite;
        }
        .lcp-poker-3 {
          transform-origin: 50% 92%;
          animation: lcp-poker-fan-3 5.4s ease-in-out infinite;
        }
        .lcp-poker-4 {
          transform-origin: 50% 92%;
          animation: lcp-poker-fan-4 5.8s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .lcp-poker-1, .lcp-poker-2, .lcp-poker-3, .lcp-poker-4 { animation: none; }
        }
      `}</style>

      {/* Backdrop Fade */}
      <div
        className={`absolute inset-0 bg-black/75 backdrop-blur-sm touch-none overscroll-none transition-opacity duration-300 ease-out ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={() => closeModal()}
        aria-hidden="true"
      />

      {/* Modal Card Fade + Subtle Scale */}
      <div
        className={`relative w-full max-w-[780px] max-h-[92dvh] rounded-2xl overflow-hidden bg-[#0a0a0a] grid grid-cols-1 md:grid-cols-2 transition-all duration-300 ease-out ${
          isVisible
            ? 'opacity-100 scale-100 translate-y-0'
            : 'opacity-0 scale-95 translate-y-3'
        }`}
      >
        {/* Top-Right Close (X) Button */}
        <button
          type="button"
          onClick={() => closeModal()}
          aria-label="Close promotion"
          className="absolute top-3.5 right-3.5 z-30 w-8 h-8 rounded-full bg-black/60 border border-white/25 text-white/80 hover:text-white hover:border-white/60 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Visual Panel: White Background + Poker-Hand Fan Cards + PDF & XML Icons */}
        <div className="relative min-h-[270px] sm:min-h-[300px] md:min-h-[430px] bg-white overflow-hidden flex items-center justify-center p-6">
          <div className="relative w-36 h-48 sm:w-44 sm:h-56 flex items-center justify-center translate-y-1">
            {/* 第 1 張牌（最左） */}
            <div className="lcp-poker-1 z-[1] absolute inset-0 rounded-2xl bg-white border border-neutral-200/95 shadow-[0_12px_28px_rgba(0,0,0,0.12)] overflow-hidden flex items-center justify-center p-2">
              {img4 ? (
                <img
                  src={img4}
                  alt="LCP Works Instruction Build 4"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full bg-neutral-100 rounded-xl" />
              )}
            </div>

            {/* 第 2 張牌（中左） */}
            <div className="lcp-poker-2 z-[2] absolute inset-0 rounded-2xl bg-white border border-neutral-200/95 shadow-[0_14px_32px_rgba(0,0,0,0.14)] overflow-hidden flex items-center justify-center p-2">
              {img3 ? (
                <img
                  src={img3}
                  alt="LCP Works Instruction Build 3"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full bg-neutral-100 rounded-xl" />
              )}
            </div>

            {/* 第 3 張牌（中右） */}
            <div className="lcp-poker-3 z-[3] absolute inset-0 rounded-2xl bg-white border border-neutral-200/95 shadow-[0_16px_36px_rgba(0,0,0,0.15)] overflow-hidden flex items-center justify-center p-2">
              {img2 ? (
                <img
                  src={img2}
                  alt="LCP Works Instruction Build 2"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full bg-neutral-100 rounded-xl" />
              )}
            </div>

            {/* 第 4 張牌（最右 / 最前主角） */}
            <div className="lcp-poker-4 z-[4] absolute inset-0 rounded-2xl bg-white border border-neutral-200/95 shadow-[0_20px_45px_rgba(0,0,0,0.18)] overflow-hidden flex items-center justify-center p-2">
              {img1 ? (
                <img
                  src={img1}
                  alt="LCP Works Featured Instruction"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full bg-neutral-100 rounded-xl" />
              )}
            </div>
          </div>

          {/* PDF + XML Icons at Bottom Right of Container */}
          <div className="pointer-events-none absolute bottom-4 right-4 z-20 flex items-center gap-2.5">
            <PdfBadgeIcon className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-[0_3px_8px_rgba(0,0,0,0.16)]" />
            <XmlBadgeIcon className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-[0_3px_8px_rgba(0,0,0,0.16)]" />
          </div>
        </div>

        {/* Right Content Panel */}
        <div className="p-6 sm:p-8 flex flex-col justify-center bg-[#0a0a0a] text-white">
          <div
            className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full text-neutral-950 text-[11px] font-black uppercase tracking-wider mb-4"
            style={{ backgroundColor: '#D2FF00' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-neutral-950 animate-pulse" />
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

          <p className="text-sm text-neutral-400 leading-relaxed mb-7">
            Instant PDF download + BrickLink XML parts list. Discount applies automatically at checkout until{' '}
            <span className="text-white font-semibold">Dec 31, 2026</span>.
          </p>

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
            onClick={() => closeModal()}
            className="mt-3 text-xs text-neutral-500 hover:text-neutral-300 transition-colors self-center cursor-pointer"
          >
            No thanks
          </button>
        </div>
      </div>
    </div>
  );
}
