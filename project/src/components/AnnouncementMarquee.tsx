import { useLayoutEffect } from 'react';
import { Link, useRouter } from '@/lib/router';
import { isHolidayB2G1Active } from '@/lib/cart';

const ALLOWED_PATHS = new Set([
  '/',
  '/store',
  '/instructions',
  '/custom-parts',
  '/contact',
  '/eliminator',
]);

type MarqueeItem = {
  text: string;
  to?: string;
};

const BASE_MARQUEE_ITEMS: MarqueeItem[] = [
  {
    text: '✈️ FREE WORLDWIDE SHIPPING ON ORDERS $99+ (OR EQUIVALENT)',
    to: '/store',
  },
  {
    text: '🧱 BUY ANY 2 KITS & GET A FREE RANDOM POLYBAG!',
    to: '/store',
  },
];

const HOLIDAY_MARQUEE_ITEM: MarqueeItem = {
  text: '🎄 HOLIDAY BUILD SALE: BUY 2 INSTRUCTIONS, GET 1 FREE — INSTANT PDF + BRICKLINK PARTS LIST ⚡',
  to: '/instructions',
};

export function shouldShowMarquee(routePath: string): boolean {
  const clean = routePath.split('?')[0].split('#')[0];
  const normalized =
    clean.length > 1 ? clean.replace(/\/+$/, '').toLowerCase() : '/';

  return (
    ALLOWED_PATHS.has(normalized) ||
    normalized.startsWith('/product/')
  );
}

export default function AnnouncementMarquee() {
  const { path } = useRouter();
  const visible = shouldShowMarquee(path);
  const holidayActive = isHolidayB2G1Active();

  useLayoutEffect(() => {
    document.documentElement.style.setProperty(
      '--lcp-marquee-height',
      visible ? '2.25rem' : '0px'
    );

    return () => {
      document.documentElement.style.setProperty(
        '--lcp-marquee-height',
        '0px'
      );
    };
  }, [visible]);

  if (!visible) {
    return null;
  }

  const activeItems = holidayActive
    ? [HOLIDAY_MARQUEE_ITEM, ...BASE_MARQUEE_ITEMS]
    : BASE_MARQUEE_ITEMS;

  const repeatedItems = [
    ...activeItems,
    ...activeItems,
    ...activeItems,
    ...activeItems,
  ];

  return (
    <div
      className="
        w-full
        bg-neutral-950
        dark:bg-white
        text-white
        dark:text-neutral-950
        border-b
        border-neutral-800/80
        dark:border-neutral-200/80
        pt-[env(safe-area-inset-top)]
        overflow-hidden
        select-none
        relative
        z-50
      "
    >
      <style>{`
        @keyframes lcp-marquee-scroll {
          0% {
            transform: translate3d(0%, 0, 0);
          }
          100% {
            transform: translate3d(-50%, 0, 0);
          }
        }

        .lcp-marquee-track {
          display: flex;
          width: max-content;
          animation: lcp-marquee-scroll 28s linear infinite;
          will-change: transform;
        }

        .lcp-marquee-wrapper:hover .lcp-marquee-track {
          animation-play-state: paused;
        }

        @media (prefers-reduced-motion: reduce) {
          .lcp-marquee-track {
            animation: none;
          }
        }
      `}</style>

      <div className="lcp-marquee-wrapper h-9 flex items-center overflow-hidden">
        <div className="lcp-marquee-track">
          {repeatedItems.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center whitespace-nowrap text-xs sm:text-[13px] font-semibold tracking-wider uppercase"
            >
              {item.to ? (
                <Link
                  to={item.to}
                  className="mx-6 hover:underline underline-offset-2"
                >
                  {item.text}
                </Link>
              ) : (
                <span className="mx-6">{item.text}</span>
              )}
              <span
                aria-hidden="true"
                className="text-neutral-500 dark:text-neutral-400"
              >
                •
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
