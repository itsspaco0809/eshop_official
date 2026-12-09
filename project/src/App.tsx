import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { CartProvider } from '@/lib/cart';
import { AuthProvider } from '@/lib/auth';
import { CurrencyProvider } from '@/lib/currency';
import { ThemeProvider } from '@/lib/theme';

import {
  RouterProvider,
  useRouter,
} from '@/lib/router';

import { supabase } from '@/lib/supabase';
import { ArrowUp } from 'lucide-react';

import Navbar from '@/components/Navbar';
import IntroOverlay from '@/components/IntroOverlay';
import CartDrawer from '@/components/CartDrawer';
import HolidayPromoModal from '@/components/HolidayPromoModal';
import Footer from '@/components/Footer';
import SEO from '@/components/SEO';

import Home from '@/pages/Home';
import Store from '@/pages/Store';
import Instructions from '@/pages/Instructions';
import CustomParts from '@/pages/CustomParts';
import Contact from '@/pages/Contact';
import EliminatorRun from '@/pages/EliminatorRun';
import ProductDetail from '@/pages/ProductDetail';
import Checkout from '@/pages/Checkout';
import OrderHistory from '@/pages/OrderHistory';
import Admin from '@/pages/Admin';
import AdminPanel from '@/pages/AdminPanel';
import AdminProducts from '@/pages/AdminProducts';
import AdminDigitalProducts from '@/pages/AdminDigitalProducts';
import AdminOrdersAndItems from '@/pages/AdminOrdersAndItems';
import AdminMessages from '@/pages/AdminMessages';
import PrivacyPolicy from '@/pages/PrivacyPolicy';
import TermsOfService from '@/pages/TermsOfService';
import ShippingInfo from '@/pages/ShippingInfo';

import Lenis from 'lenis';
import { setGlobalLenis } from '@/lib/lenis';

const getDocumentScrollTop = () => {
  if (typeof window === 'undefined') return 0;

  return Math.max(
    window.scrollY || 0,
    window.pageYOffset || 0,
    document.documentElement.scrollTop || 0,
    document.body.scrollTop || 0
  );
};

const getBackToTopThreshold = () => {
  if (typeof window === 'undefined') return 300;
  return Math.max(300, Math.round(window.innerHeight));
};

const Routes = memo(function Routes({
  onProductLoadingChange,
}: {
  onProductLoadingChange: (loading: boolean) => void;
}) {
  const { path } = useRouter();
  const cleanPath = path.split('?')[0];

  if (cleanPath === '/') return <Home />;
  if (cleanPath === '/store') return <Store />;
  if (cleanPath === '/instructions') return <Instructions />;
  if (cleanPath === '/custom-parts') return <CustomParts />;
  if (cleanPath === '/eliminator') return <EliminatorRun />;
  if (cleanPath === '/contact') return <Contact />;
  if (cleanPath === '/checkout') return <Checkout />;
  if (cleanPath === '/orders') return <OrderHistory />;
  if (cleanPath === '/admin') return <Admin />;
  if (cleanPath === '/admin/products') return <AdminProducts />;
  if (cleanPath === '/admin/digital-products') return <AdminDigitalProducts />;
  if (cleanPath === '/admin/ordersanditems') return <AdminOrdersAndItems />;
  if (cleanPath === '/admin/rewards') return <AdminPanel initialTab="rewards" />;
  if (cleanPath === '/admin/messages') return <AdminMessages />;
  if (cleanPath === '/privacy-policy') return <PrivacyPolicy />;
  if (cleanPath === '/terms-of-service') return <TermsOfService />;
  if (cleanPath === '/shipping-info') return <ShippingInfo />;

  if (cleanPath.startsWith('/product/')) {
    const slug = cleanPath.replace('/product/', '');
    return (
      <ProductDetail
        slug={slug}
        onLoadingChange={onProductLoadingChange}
      />
    );
  }

  if (cleanPath.startsWith('/orders/')) {
    return <OrderHistory />;
  }

  return <Home />;
});

const SCROLL_RESTORE_PATHS = new Set([
  '/store',
  '/instructions',
  '/custom-parts',
]);

const shouldRememberScroll = (routePath: string) =>
  SCROLL_RESTORE_PATHS.has(routePath.split('?')[0]);

function AppContent() {
  const { path } = useRouter();
  const cleanPath = path.split('?')[0];

  const seoByPath: Record<string, { title: string; description: string }> = {
    '/': {
      title: 'LCP.works — Build Your Garage From Nothing To Something',
      description:
        'Build, customize, and display automotive model kits, instructions, and custom parts at LCP.works.',
    },
    '/store': {
      title: 'Automotive Model Kits | LCP.works',
      description:
        'Explore automotive model kits at LCP.works, from sports cars and supercars to SUVs, concept cars, and more.',
    },
    '/instructions': {
      title: 'Building Instructions | LCP.works',
      description:
        'Find automotive model building instructions and guides at LCP.works.',
    },
    '/custom-parts': {
      title: 'Custom Parts | LCP.works',
      description:
        'Browse custom automotive model parts and accessories at LCP.works.',
    },
    '/eliminator': {
      title: 'Eliminator Run | LCP.works',
      description:
        'Compete in Eliminator Run at LCP.works and win P1 to unlock exclusive cart rewards.',
    },
    '/contact': {
      title: 'Contact LCP.works',
      description:
        'Contact LCP.works for custom builds, product questions, and builder support.',
    },
    '/shipping-info': {
      title: 'Shipping Information | LCP.works',
      description:
        'Learn about shipping options and delivery information for LCP.works orders.',
    },
    '/privacy-policy': {
      title: 'Privacy Policy | LCP.works',
      description: 'Read the LCP.works Privacy Policy.',
    },
    '/terms-of-service': {
      title: 'Terms of Service | LCP.works',
      description: 'Read the LCP.works Terms of Service.',
    },
    '/legal-notice': {
      title: 'Legal Notice | LCP.works',
      description: 'Read the LCP.works Legal Notice.',
    },
    '/refund-policy': {
      title: 'Refund Policy | LCP.works',
      description: 'Read the LCP.works Refund Policy.',
    },
    '/cancellation-policy': {
      title: 'Cancellation Policy | LCP.works',
      description: 'Read the LCP.works Cancellation Policy.',
    },
  };

  const privateRoutes = ['/checkout', '/orders', '/admin'];

  const seo = seoByPath[cleanPath] || {
    title: 'LCP.works — Automotive Model Kits',
    description:
      'Discover automotive model kits, instructions, and custom parts at LCP.works.',
  };

  const isPrivateRoute = privateRoutes.some(
    (route) => cleanPath === route || cleanPath.startsWith(`${route}/`)
  );

  const seoElement = (
    <SEO
      title={seo.title}
      description={seo.description}
      noindex={isPrivateRoute}
    />
  );

  const lenisRef = useRef<Lenis | null>(null);
  const currentPathRef = useRef(path);
  const isRestoringRef = useRef(false);

  const [showScrollTop, setShowScrollTop] = useState(false);

  const isProductPage = cleanPath.startsWith('/product/');
  const [productLoading, setProductLoading] = useState(isProductPage);

  const [isIntroFinished, setIsIntroFinished] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (cleanPath !== '/') return true;
    const completed = sessionStorage.getItem('lcp_intro_v2_completed');
    return completed === 'true';
  });

  const showIntro = cleanPath === '/' && !isIntroFinished;

  useLayoutEffect(() => {
    const isProduct = cleanPath.startsWith('/product/');
    setProductLoading(isProduct);
  }, [cleanPath]);

  useEffect(() => {
    const handleIntroComplete = () => {
      sessionStorage.setItem('lcp_intro_v2_completed', 'true');
      setIsIntroFinished(true);

      requestAnimationFrame(() => {
        if (lenisRef.current && !isProductPage && !productLoading) {
          lenisRef.current.resize();
          lenisRef.current.start();
        }
        window.dispatchEvent(new Event('resize'));
      });
    };

    window.addEventListener('introComplete', handleIntroComplete);
    return () => {
      window.removeEventListener('introComplete', handleIntroComplete);
    };
  }, [isProductPage, productLoading]);

  useEffect(() => {
    if (cleanPath !== '/') {
      setIsIntroFinished(true);
    }
  }, [cleanPath]);

  useLayoutEffect(() => {
    const isProductDetail = cleanPath.startsWith('/product/');
    const root = document.documentElement;
    root.classList.toggle('product-detail-open', isProductDetail);
    window.dispatchEvent(new Event('lcp-surface-change'));
  }, [cleanPath]);

  useEffect(() => {
    if (showIntro) {
      document.documentElement.classList.add('intro-active');
    } else {
      document.documentElement.classList.remove('intro-active');
    }
  }, [showIntro]);

  useLayoutEffect(() => {
    const shouldLockProduct = isProductPage && productLoading;

    if (shouldLockProduct) {
      document.documentElement.classList.add('product-loading');
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
      document.documentElement.style.overscrollBehavior = 'none';

      if (lenisRef.current) {
        lenisRef.current.stop();
      }
    } else {
      document.documentElement.classList.remove('product-loading');

      if (!showIntro) {
        document.body.style.overflow = '';
        document.body.style.touchAction = '';
        document.documentElement.style.overscrollBehavior = '';

        requestAnimationFrame(() => {
          if (lenisRef.current) {
            lenisRef.current.resize();
            lenisRef.current.start();
          }
        });
      }
    }
  }, [isProductPage, productLoading, showIntro]);

  useEffect(() => {
    let visitorId = localStorage.getItem('visitor_id');
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem('visitor_id', visitorId);
    }

    supabase.functions
      .invoke('record-page-view', {
        body: {
          path: cleanPath,
          visitor_id: visitorId,
        },
      })
      .catch(() => {});
  }, [cleanPath]);

  useEffect(() => {
    const removeBadge = () => {
      const selectors = [
        'a[href*="bolt.new"]',
        'a[href*="stackblitz"]',
        '#bolt-badge',
        '[data-bolt-badge]',
        '[class*="bolt-badge"]',
        '[id*="bolt"]',
        'div[style*="z-index: 99999"]',
        'div[style*="z-index: 2147483647"]',
      ];

      selectors.forEach((selector) => {
        document.querySelectorAll(selector).forEach((el) => el.remove());
      });
    };

    removeBadge();
    const observer = new MutationObserver(() => removeBadge());
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const footer = document.querySelector('[data-sticky-footer]');
    if (!footer) return;

    const updateFooterHeight = () => {
      const isDesktop = window.innerWidth >= 1024;
      if (isDesktop) {
        const height = footer.getBoundingClientRect().height;
        document.documentElement.style.setProperty(
          '--lcp-footer-height',
          `${height}px`
        );
      } else {
        document.documentElement.style.setProperty(
          '--lcp-footer-height',
          '0px'
        );
      }
    };

    updateFooterHeight();
    const resizeObserver = new ResizeObserver(() => updateFooterHeight());
    resizeObserver.observe(footer);
    window.addEventListener('resize', updateFooterHeight);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateFooterHeight);
      document.documentElement.style.setProperty('--lcp-footer-height', '0px');
    };
  }, []);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const isTouchDevice =
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      'ontouchstart' in window;

    if (isTouchDevice) {
      lenisRef.current = null;
      setGlobalLenis(null);

      let scrollFrame = 0;

      const handleNativeScroll = () => {
        if (scrollFrame) return;

        scrollFrame = requestAnimationFrame(() => {
          scrollFrame = 0;
          const scrollTop = getDocumentScrollTop();
          setShowScrollTop(scrollTop > getBackToTopThreshold());

          const activePath = currentPathRef.current;
          if (
            activePath &&
            shouldRememberScroll(activePath) &&
            !isRestoringRef.current
          ) {
            try {
              sessionStorage.setItem(`sp_${activePath}`, scrollTop.toString());
            } catch {
              // Ignore storage restrictions.
            }
          }
        });
      };

      window.addEventListener('scroll', handleNativeScroll, {
        passive: true,
        capture: true,
      });
      document.addEventListener('scroll', handleNativeScroll, {
        passive: true,
        capture: true,
      });
      window.visualViewport?.addEventListener('scroll', handleNativeScroll, {
        passive: true,
      });
      window.addEventListener('resize', handleNativeScroll, { passive: true });

      handleNativeScroll();

      return () => {
        window.removeEventListener('scroll', handleNativeScroll, true);
        document.removeEventListener('scroll', handleNativeScroll, true);
        window.visualViewport?.removeEventListener('scroll', handleNativeScroll);
        window.removeEventListener('resize', handleNativeScroll);
        if (scrollFrame) cancelAnimationFrame(scrollFrame);
      };
    }

    const lenis = new Lenis({
      duration: 1.2,
      smoothWheel: true,
      syncTouch: false,
    });

    lenisRef.current = lenis;
    setGlobalLenis(lenis);

    const handleScroll = (e: { scroll: number }) => {
      setShowScrollTop(e.scroll > getBackToTopThreshold());
      const activePath = currentPathRef.current;
      if (shouldRememberScroll(activePath) && !isRestoringRef.current) {
        sessionStorage.setItem(`sp_${activePath}`, e.scroll.toString());
      }
    };

    lenis.on('scroll', handleScroll);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    if (showIntro || (isProductPage && productLoading)) {
      lenis.stop();
    }

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
      setGlobalLenis(null);
    };
  }, []);

  useLayoutEffect(() => {
    if (!lenisRef.current) return;

    const shouldStop = showIntro || (isProductPage && productLoading);
    if (shouldStop) {
      lenisRef.current.stop();
    } else {
      requestAnimationFrame(() => {
        if (lenisRef.current) {
          lenisRef.current.resize();
          lenisRef.current.start();
        }
      });
    }
  }, [showIntro, isProductPage, productLoading]);

  useLayoutEffect(() => {
    const previousPath = currentPathRef.current;

    let browserHistoryScroll: number | null = null;
    try {
      const value = sessionStorage.getItem('lcp-browser-history-scroll');
      if (value !== null) {
        const parsed = Number(value);
        if (Number.isFinite(parsed) && parsed >= 0) {
          browserHistoryScroll = parsed;
        }
        sessionStorage.removeItem('lcp-browser-history-scroll');
      }
    } catch {
      browserHistoryScroll = null;
    }

    if (browserHistoryScroll !== null) {
      const targetScroll = shouldRememberScroll(path)
        ? browserHistoryScroll
        : 0;

      isRestoringRef.current = true;
      if (lenisRef.current) lenisRef.current.stop();

      window.scrollTo({ top: targetScroll, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = targetScroll;
      document.body.scrollTop = targetScroll;

      if (lenisRef.current) {
        lenisRef.current.resize();
        lenisRef.current.scrollTo(targetScroll, { immediate: true });
      }

      setShowScrollTop(targetScroll > getBackToTopThreshold());
      currentPathRef.current = path;
      isRestoringRef.current = false;

      if (lenisRef.current && !showIntro && !(isProductPage && productLoading)) {
        lenisRef.current.start();
      }
      return;
    }

    if ((isProductPage && productLoading) || showIntro) return;

    const isTargetProduct = path.startsWith('/product/');
    const isComingFromProduct =
      previousPath !== null && previousPath.startsWith('/product/');
    const canRestoreForTarget = shouldRememberScroll(path);

    let navbarRequestedTop = false;
    try {
      navbarRequestedTop =
        sessionStorage.getItem('lcp-navbar-force-top') === 'true';
      if (navbarRequestedTop) {
        sessionStorage.removeItem('lcp-navbar-force-top');
      }
    } catch {
      // Ignore storage restrictions.
    }

    const savedPosition = canRestoreForTarget
      ? sessionStorage.getItem(`sp_${path}`)
      : null;

    const shouldRestore =
      !navbarRequestedTop &&
      isComingFromProduct &&
      canRestoreForTarget &&
      savedPosition !== null;

    const targetScroll = shouldRestore ? parseFloat(savedPosition) : 0;

    isRestoringRef.current = true;
    if (lenisRef.current) lenisRef.current.stop();

    window.scrollTo({ top: targetScroll, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = targetScroll;
    document.body.scrollTop = targetScroll;

    let restoreFrame = 0;
    let restoreTimer: number | null = null;
    let restoreObserver: ResizeObserver | null = null;
    let restoreFinished = false;
    const restoreStartedAt = performance.now();

    const applyRestore = () => {
      if (restoreFinished) return;

      window.scrollTo({ top: targetScroll, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = targetScroll;
      document.body.scrollTop = targetScroll;

      if (lenisRef.current) {
        lenisRef.current.resize();
        lenisRef.current.scrollTo(targetScroll, { immediate: true });
      }

      const actual = getDocumentScrollTop();
      const reachedTarget =
        targetScroll <= 0 || Math.abs(actual - targetScroll) <= 2;
      const timedOut = performance.now() - restoreStartedAt > 2000;

      setShowScrollTop(targetScroll > getBackToTopThreshold());

      if (reachedTarget || timedOut || isTargetProduct) {
        restoreFinished = true;
        isRestoringRef.current = false;
        if (restoreObserver) restoreObserver.disconnect();
        if (restoreTimer !== null) {
          window.clearTimeout(restoreTimer);
          restoreTimer = null;
        }
        if (lenisRef.current && !showIntro && !(isProductPage && productLoading)) {
          lenisRef.current.start();
        }
        return;
      }

      restoreTimer = window.setTimeout(applyRestore, 100);
    };

    restoreFrame = requestAnimationFrame(() => applyRestore());

    if (shouldRestore) {
      const mainContent = document.getElementById('main-content');
      if (mainContent && typeof ResizeObserver !== 'undefined') {
        restoreObserver = new ResizeObserver(() => {
          if (!restoreFinished) applyRestore();
        });
        restoreObserver.observe(mainContent);
      }
    }

    currentPathRef.current = path;

    return () => {
      cancelAnimationFrame(restoreFrame);
      if (restoreTimer !== null) window.clearTimeout(restoreTimer);
      restoreObserver?.disconnect();
    };
  }, [path, showIntro, isProductPage, productLoading]);

  const scrollToTop = () => {
    if (isProductPage && productLoading) return;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.2 });
    } else {
      setShowScrollTop(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <>
      {seoElement}

      <div
        id="app-shell"
        className="min-h-[100dvh] min-h-screen bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 flex flex-col relative"
      >
        <div
          id="app-wrapper"
          className="flex-1 flex flex-col relative bg-white dark:bg-[#121212] min-w-0"
        >
          {showIntro && <IntroOverlay />}

          <Navbar isIntroFinished={isIntroFinished} />

          <main
            id="main-content"
            className="relative z-10 flex-none w-full bg-white dark:bg-[#121212] min-h-[100dvh] min-h-screen pt-[var(--lcp-marquee-height,0px)] mb-0 lg:mb-[var(--lcp-footer-height)]"
          >
            <div key={path}>
              <Routes onProductLoadingChange={setProductLoading} />
            </div>
          </main>

          <Footer hidden={showIntro} />

          <button
            onClick={scrollToTop}
            aria-label="Back to top"
            className={`fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-6 z-40 p-3 bg-neutral-100/90 dark:bg-neutral-900/90 border border-neutral-300 dark:border-neutral-800 text-neutral-900 dark:text-white rounded-full shadow-2xl backdrop-blur-md transition-all duration-300 hover:scale-110 ${
              showScrollTop && !showIntro && !(isProductPage && productLoading)
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-4 pointer-events-none'
            }`}
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        </div>

        <CartDrawer />
        {isIntroFinished && <HolidayPromoModal />}
      </div>
    </>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <CurrencyProvider>
          <ThemeProvider>
            <CartProvider>
              <AppContent />
            </CartProvider>
          </ThemeProvider>
        </CurrencyProvider>
      </AuthProvider>
    </RouterProvider>
  );
}
