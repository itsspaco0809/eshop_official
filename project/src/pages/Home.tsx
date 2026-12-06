import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Star,
  House,
  Play,
  Pause,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Link } from '@/lib/router';
import { supabase, type Product } from '@/lib/supabase';
import ProductCard from '@/components/ProductCard';
import FallingStickersBg from '@/components/FallingStickersBg';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Typed from 'typed.js';

gsap.registerPlugin(ScrollTrigger);

function CustomFlameIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M12 2C10.5 4.5 10 7 10.5 9.5C9.2 8.3 8.5 6.7 8.5 5C5.5 8 4 12 4 15.5C4 19.1 6.9 22 10.5 22C14.1 22 17 19.1 17 15.5C17 13.5 16.1 11.7 14.8 10.5C14.5 12.5 13.5 14 12 15C12.5 12.5 12 10 10.5 8C11.5 6 12 4 12 2Z"
        fill="#F97316"
      />
      <path
        d="M11 13.5C10 14.8 9.5 16.2 9.5 17.5C9.5 19.4 10.8 21 12.5 21C14.2 21 15.5 19.4 15.5 17.5C15.5 16 14.8 14.7 13.8 13.8C13.5 15.2 12.8 16.2 11.8 16.8C12.2 15.2 11.8 14.2 11 13.5Z"
        fill="#FACC15"
      />
    </svg>
  );
}

/**
 * True Every-Line Text Reveal:
 * Measures actual rendered line boxes at runtime (preserving inline spans/tags)
 * and reveals each line smoothly upward from behind an overflow mask.
 */
function LineReveal({
  children,
  className = '',
  stagger = 0.08,
  duration = 0.72,
  start = 'top 88%',
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
  duration?: number;
  start?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<DocumentFragment[]>([]);

  const splitIntoLines = useCallback(() => {
    const measureEl = measureRef.current;
    if (!measureEl) return;

    const walker = document.createTreeWalker(
      measureEl,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          return node.textContent && node.textContent.length > 0
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_REJECT;
        },
      }
    );

    interface CharSegment {
      node: Text;
      start: number;
      end: number;
      top: number;
    }

    const segments: CharSegment[] = [];
    const range = document.createRange();
    let currentNode: Node | null;

    while ((currentNode = walker.nextNode())) {
      const textNode = currentNode as Text;
      const text = textNode.textContent || '';
      let runStart = -1;
      let runTop = 0;

      for (let i = 0; i < text.length; i++) {
        range.setStart(textNode, i);
        range.setEnd(textNode, i + 1);
        const rects = range.getClientRects();
        if (rects.length === 0) continue;

        const rect = rects[0];
        if (rect.width === 0 && rect.height === 0) continue;

        const top = Math.round(rect.top);

        if (runStart === -1) {
          runStart = i;
          runTop = top;
        } else if (Math.abs(top - runTop) > 4) {
          segments.push({
            node: textNode,
            start: runStart,
            end: i,
            top: runTop,
          });
          runStart = i;
          runTop = top;
        }
      }

      if (runStart !== -1) {
        segments.push({
          node: textNode,
          start: runStart,
          end: text.length,
          top: runTop,
        });
      }
    }

    if (segments.length === 0) return;

    // Group segments by line top position
    const lineGroups: { top: number; segs: CharSegment[] }[] = [];
    segments.forEach((seg) => {
      const existing = lineGroups.find((g) => Math.abs(g.top - seg.top) <= 4);
      if (existing) {
        existing.segs.push(seg);
      } else {
        lineGroups.push({ top: seg.top, segs: [seg] });
      }
    });

    const fragments: DocumentFragment[] = lineGroups.map((group) => {
      const frag = document.createDocumentFragment();
      const byNode = new Map<Text, { start: number; end: number }[]>();

      group.segs.forEach((s) => {
        const list = byNode.get(s.node) || [];
        list.push({ start: s.start, end: s.end });
        byNode.set(s.node, list);
      });

      const cloneNodeWithSlices = (node: Node): Node | null => {
        if (node.nodeType === Node.TEXT_NODE) {
          const slices = byNode.get(node as Text);
          if (!slices || slices.length === 0) return null;
          const fullText = node.textContent || '';
          const combined = slices
            .map((sl) => fullText.slice(sl.start, sl.end))
            .join('');
          if (!combined.trim()) return null;
          return document.createTextNode(combined);
        }

        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as HTMLElement;
          const cloned = el.cloneNode(false) as HTMLElement;
          let hasContent = false;

          el.childNodes.forEach((child) => {
            const processed = cloneNodeWithSlices(child);
            if (processed) {
              cloned.appendChild(processed);
              hasContent = true;
            }
          });

          return hasContent ? cloned : null;
        }

        return null;
      };

      measureEl.childNodes.forEach((child) => {
        const processed = cloneNodeWithSlices(child);
        if (processed) frag.appendChild(processed);
      });

      return frag;
    });

    setLines(fragments);
  }, []);

  useLayoutEffect(() => {
    splitIntoLines();

    let resizeTimer: number | undefined;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        splitIntoLines();
      }, 120);
    };

    window.addEventListener('resize', handleResize);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(splitIntoLines);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      window.clearTimeout(resizeTimer);
    };
  }, [children, splitIntoLines]);

  useEffect(() => {
    if (lines.length === 0 || !containerRef.current) return;

    const ctx = gsap.context(() => {
      const targets = containerRef.current?.querySelectorAll('.line-reveal-inner');
      if (!targets || targets.length === 0) return;

      gsap.fromTo(
        targets,
        { yPercent: 110, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration,
          stagger,
          ease: 'power3.out',
          force3D: true,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: containerRef.current,
            start,
            toggleActions: 'play none none none',
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [lines, duration, stagger, start]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Hidden measurement clone to compute exact rendered lines */}
      <div
        ref={measureRef}
        aria-hidden="true"
        className={lines.length > 0 ? 'invisible pointer-events-none' : ''}
      >
        {children}
      </div>

      {/* Rendered line-by-line masked reveal */}
      {lines.length > 0 && (
        <div className="space-y-0">
          {lines.map((frag, idx) => (
            <div key={idx} className="overflow-hidden">
              <div
                className="line-reveal-inner will-change-transform"
                ref={(el) => {
                  if (el && el.childNodes.length === 0) {
                    el.appendChild(frag.cloneNode(true));
                  }
                }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

type HomeSection = 'new-in' | 'top-rated' | 'display' | 'categories';

interface AboutReel {
  id: string;
  index: string;
  title: string;
  cdnUrl: string;
  fallbackUrl: string;
}

const ABOUT_REELS: AboutReel[] = [
  {
    id: 'reel-1',
    index: '01',
    title: 'M5 Touring (G99)',
    cdnUrl:
      'https://cdn.jsdelivr.net/gh/itsspaco0809/scitem-images@main/VIDEO/0.mp4',
    fallbackUrl:
      'https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/VIDEO/0.mp4',
  },
  {
    id: 'reel-2',
    index: '02',
    title: 'A4 DTM',
    cdnUrl:
      'https://cdn.jsdelivr.net/gh/itsspaco0809/scitem-images@main/VIDEO/1.mp4',
    fallbackUrl:
      'https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/VIDEO/1.mp4',
  },
  {
    id: 'reel-3',
    index: '03',
    title: '911 GT3',
    cdnUrl:
      'https://cdn.jsdelivr.net/gh/itsspaco0809/scitem-images@main/VIDEO/2.mp4',
    fallbackUrl:
      'https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/VIDEO/2.mp4',
  },
];

export default function Home() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [newIn, setNewIn] = useState<Product[]>([]);
  const [scenes, setScenes] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [activeSection, setActiveSection] = useState<HomeSection>('new-in');
  const [mobileScrollIndicator, setMobileScrollIndicator] = useState(0);

  // About Me 3-Video Stage State
  const [activeReel, setActiveReel] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [reelReady, setReelReady] = useState<Record<number, boolean>>({});
  const [isAboutVisible, setIsAboutVisible] = useState(false);

  const typedEl = useRef<HTMLSpanElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const newInRef = useRef<HTMLElement>(null);
  const featuredRef = useRef<HTMLElement>(null);
  const scenesRef = useRef<HTMLElement>(null);
  const categoriesRef = useRef<HTMLElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLElement>(null);
  const ctaButtonRef = useRef<HTMLAnchorElement>(null);
  const gameRef = useRef<HTMLElement>(null);
  const aboutRef = useRef<HTMLElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  useLayoutEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    });

    document.documentElement.scrollTop = 0;
    document.documentElement.scrollLeft = 0;
    document.body.scrollTop = 0;
    document.body.scrollLeft = 0;
  }, []);

  useEffect(() => {
    if (!typedEl.current) return;

    const typed = new Typed(typedEl.current, {
      strings: ['Something', '?gnihtemoS'],
      typeSpeed: 150,
      backSpeed: 150,
      loop: true,
      backDelay: 1500,
    });

    return () => {
      typed.destroy();
    };
  }, []);

  useEffect(() => {
    (async () => {
      const { data: featuredData } = await supabase
        .from('products')
        .select('*')
        .eq('featured', true)
        .eq('section', 'kits')
        .order('rating', { ascending: false });

      const { data: kitsData } = await supabase
        .from('products')
        .select('*')
        .eq('section', 'kits');

      const { data: scenesData } = await supabase
        .from('products')
        .select('*')
        .eq('section', 'kits')
        .contains('category', ['Scene']);

      if (kitsData) {
        const sortedKits = [...kitsData].sort(
          (a, b) =>
            new Date(b.created_at || b.createdAt || 0).getTime() -
            new Date(a.created_at || a.createdAt || 0).getTime()
        );
        setNewIn(sortedKits.slice(0, 6));
      }

      setFeatured(featuredData || []);
      setScenes(scenesData || []);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    const handleIntroComplete = () => {
      window.scrollTo(0, 0);

      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    };

    window.addEventListener('introComplete', handleIntroComplete);

    return () => {
      window.removeEventListener('introComplete', handleIntroComplete);
    };
  }, []);

  useEffect(() => {
    const allProducts = [...featured, ...newIn, ...scenes];
    if (allProducts.length === 0) {
      setIsReady(true);
      return;
    }

    setIsReady(false);
    let isActive = true;

    const minTimer = new Promise((resolve) => setTimeout(resolve, 300));
    const imagePromises = allProducts.map((product) => {
      if (!product.image_url) return Promise.resolve();
      const img = new Image();
      img.src = product.image_url;
      return img.decode().catch(() => {});
    });

    const maxFallbackTimer = new Promise((resolve) => setTimeout(resolve, 2000));

    Promise.race([
      Promise.all([minTimer, ...imagePromises]),
      maxFallbackTimer,
    ]).then(() => {
      if (isActive) setIsReady(true);
    });

    return () => {
      isActive = false;
    };
  }, [featured, newIn, scenes]);

  // Detect when About section enters viewport so iOS Safari allows autoplay
  useEffect(() => {
    const el = aboutRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsAboutVisible(entry.isIntersecting);
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Sync video playback & fix iOS Safari muted autoplay
  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (!video) return;
      video.defaultMuted = true;
      video.muted = isMuted;
      if (isMuted) {
        video.setAttribute('muted', '');
      } else {
        video.removeAttribute('muted');
      }

      if (video.readyState >= 1) {
        setReelReady((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
      }

      if (idx === activeReel && !isPaused && isAboutVisible) {
        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {});
        }
      } else {
        video.pause();
      }
    });
  }, [activeReel, isMuted, isPaused, isAboutVisible]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(
        ['.hero-title', '.hero-description', '.hero-button', '.hero-scroll-indicator'],
        {
          scrollTrigger: {
            trigger: heroRef.current,
            start: 'top 85%',
            toggleActions: 'play none none none',
          },
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.08,
          ease: 'power1.out',
          force3D: true,
        }
      );

      gsap.to('.category-card', {
        scrollTrigger: {
          trigger: categoriesRef.current,
          start: 'top 85%',
          toggleActions: 'play none none none',
        },
        y: 0,
        opacity: 1,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power1.out',
        force3D: true,
      });

      gsap.to('.about-section-reveal', {
        scrollTrigger: {
          trigger: aboutRef.current,
          start: 'top 82%',
          toggleActions: 'play none none none',
        },
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power2.out',
        force3D: true,
      });

      gsap.to(
        ['.cta-item-images', '.cta-item-title', '.cta-item-desc', '.cta-item-button'],
        {
          scrollTrigger: {
            trigger: ctaRef.current,
            start: 'top 80%',
            toggleActions: 'play none none none',
          },
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.08,
          ease: 'power1.out',
          force3D: true,
        }
      );

      gsap.to('.cta-card-bg', {
        x: 3,
        y: -2.5,
        rotate: '-3deg',
        duration: 5.5,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      gsap.to('.cta-card-fg', {
        x: -3.5,
        y: -3,
        rotate: '4deg',
        duration: 4.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 0.3,
      });

      if (ctaButtonRef.current) {
        gsap.fromTo(
          ctaButtonRef.current,
          { scale: 0.95, opacity: 0 },
          {
            scrollTrigger: {
              trigger: ctaRef.current,
              start: 'top 75%',
              toggleActions: 'play none none none',
            },
            scale: 1,
            opacity: 1,
            duration: 0.5,
            delay: 0.3,
            ease: 'power1.out',
            force3D: true,
          }
        );
      }

      gsap.fromTo(
        '.cta-underline-path',
        { strokeDashoffset: 200, strokeDasharray: 200 },
        {
          scrollTrigger: {
            trigger: ctaRef.current,
            start: 'top 75%',
            toggleActions: 'play none none none',
          },
          strokeDashoffset: 0,
          duration: 1.0,
          delay: 0.2,
          ease: 'power1.inOut',
        }
      );

      gsap.to('.game-section-reveal', {
        scrollTrigger: {
          trigger: gameRef.current,
          start: 'top 82%',
          toggleActions: 'play none none none',
        },
        y: 0,
        opacity: 1,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power1.out',
        force3D: true,
      });

      gsap.fromTo(
        '.game-underline-path',
        { strokeDashoffset: 200, strokeDasharray: 200 },
        {
          scrollTrigger: {
            trigger: gameRef.current,
            start: 'top 78%',
            toggleActions: 'play none none none',
          },
          strokeDashoffset: 0,
          duration: 1.0,
          delay: 0.2,
          ease: 'power1.inOut',
        }
      );

      // Live mini-track animations on the right side
      gsap.to('.mini-track-scroll', {
        y: 36,
        duration: 0.35,
        repeat: -1,
        ease: 'none',
      });

      gsap.to('.mini-car-player', {
        y: -14,
        x: 6,
        duration: 1.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      gsap.to('.mini-car-rival-1', {
        y: 12,
        x: -8,
        duration: 2.1,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      gsap.to('.mini-car-rival-2', {
        y: -10,
        x: -6,
        duration: 1.9,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 0.4,
      });

      gsap.to('.mini-car-rival-3', {
        y: 8,
        x: 5,
        duration: 2.3,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 0.2,
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!isReady || loading) return;

    const ctx = gsap.context(() => {
      const selector =
        activeSection === 'categories'
          ? '.category-card'
          : '.home-product-card';

      gsap.to(selector, {
        opacity: 1,
        y: 0,
        duration: 0.45,
        stagger: 0.04,
        ease: 'power2.out',
        onComplete: function () {
          const elements = pageRef.current?.querySelectorAll(selector);
          elements?.forEach((el) =>
            el.classList.remove('opacity-0', 'translate-y-6')
          );
        },
      });
    }, pageRef);

    return () => ctx.revert();
  }, [activeSection, isReady, loading]);

  const scrollCarousel = (direction: 'left' | 'right') => {
    const container = carouselRef.current;
    if (!container) return;

    const firstCard = container.firstElementChild as HTMLElement | null;
    if (!firstCard) return;

    const cardWidth = firstCard.getBoundingClientRect().width;
    const styles = window.getComputedStyle(container);
    const gap = parseFloat(styles.columnGap || styles.gap || '0');
    const amount = cardWidth + gap;

    container.scrollBy({
      left: direction === 'left' ? -amount : amount,
      behavior: 'smooth',
    });
  };

  const handleCarouselScroll = () => {
    const container = carouselRef.current;
    if (!container) return;

    const maxScroll = container.scrollWidth - container.clientWidth;
    if (maxScroll <= 0) {
      setMobileScrollIndicator(0);
      return;
    }

    const progress = Math.min(1, Math.max(0, container.scrollLeft / maxScroll));

    const itemCount = container.children.length;
    const visibleItems = 2;
    const dotCount = Math.max(1, itemCount - visibleItems + 1);
    const activeIndex = Math.min(
      dotCount - 1,
      Math.max(0, Math.round(progress * (dotCount - 1)))
    );

    setMobileScrollIndicator(activeIndex);
  };

  useEffect(() => {
    carouselRef.current?.scrollTo({ left: 0, behavior: 'auto' });
    setMobileScrollIndicator(0);
  }, [activeSection]);

  const getReelSlot = (index: number): 'center' | 'left' | 'right' => {
    if (index === activeReel) return 'center';
    if (index === (activeReel + ABOUT_REELS.length - 1) % ABOUT_REELS.length) {
      return 'left';
    }
    return 'right';
  };

  return (
    <div
      id="home-page"
      ref={pageRef}
      className="pt-16 sm:pt-20 md:pt-24 bg-white dark:bg-neutral-950 min-h-screen text-neutral-900 dark:text-white relative"
    >
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Playfair+Display:wght@600;700;800&display=swap');

          @keyframes mobiusScrollLeft {
            0% { transform: translate3d(0, 0, 0); }
            100% { transform: translate3d(-50%, 0, 0); }
          }

          @keyframes mobiusScrollRight {
            0% { transform: translate3d(-50%, 0, 0); }
            100% { transform: translate3d(0, 0, 0); }
          }

          .mobius-track-left {
            display: flex;
            width: max-content;
            animation: mobiusScrollLeft 28s linear infinite;
            will-change: transform;
          }

          .mobius-track-right {
            display: flex;
            width: max-content;
            animation: mobiusScrollRight 32s linear infinite;
            will-change: transform;
          }
        `}
      </style>

      {/* Hero Section */}
      <section
        ref={heroRef}
        className="relative min-h-[90vh] flex items-center justify-center overflow-hidden pt-8 sm:pt-12 pb-16"
      >
        <div className="absolute inset-0 z-0 pointer-events-none">
          <FallingStickersBg isIntroFinished={true} />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 z-10 flex flex-col items-center text-center">
          <div className="max-w-4xl flex flex-col items-center text-center">
            <h1 className="hero-title opacity-0 translate-y-[11px] transform-gpu text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold text-neutral-900 dark:text-white leading-[0.95] tracking-tight text-center">
              <span className="block">
                <span style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  From
                </span>{' '}
                <span className="font-bold">Nothing...</span>
              </span>

              <span className="block whitespace-nowrap mt-2">
                <span style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  to
                </span>{' '}
                <span className="bg-gradient-to-r from-emerald-600 via-lime-500 to-yellow-500 dark:from-emerald-400 dark:via-lime-300 dark:to-yellow-400 bg-clip-text text-transparent font-bold bg-[length:200%_auto] animate-gradient pr-2">
                  <span ref={typedEl}></span>
                </span>
              </span>
            </h1>

            <div className="hero-button opacity-0 translate-y-[11px] transform-gpu mt-10 flex justify-center items-center w-full">
              <Link
                to="/store"
                className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-bold text-sm uppercase tracking-wider rounded-full hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all hover:scale-105 active:scale-95"
              >
                Explore the Store
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* HOME COLLECTIONS */}
      <section
        ref={newInRef}
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20 pb-8"
      >
        {/* Collection Buttons */}
        <div className="mb-8 sm:mb-10">
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {[
              { id: 'new-in', label: 'NEW IN' },
              { id: 'top-rated', label: 'TOP RATED KITS' },
              { id: 'display', label: 'DISPLAY' },
              { id: 'categories', label: 'CATEGORIES' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id as HomeSection)}
                className={`shrink-0 px-4 sm:px-5 py-2.5 sm:py-3 rounded-full border text-xs sm:text-sm font-bold uppercase tracking-wider transition-all duration-200 ${
                  activeSection === tab.id
                    ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950 dark:border-white'
                    : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400 hover:text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active Collection Header */}
        <div className="flex items-end justify-between mb-6 sm:mb-8">
          <div>
            {activeSection === 'new-in' && (
              <LineReveal>
                <p className="text-neutral-500 dark:text-neutral-500 text-sm font-medium uppercase tracking-widest mb-2 flex items-center gap-2">
                  <CustomFlameIcon className="w-4 h-4 animate-star-pulse" /> Fresh Releases
                </p>
                <h2 className="text-3xl md:text-4xl font-bold text-neutral-900 dark:text-white tracking-tight">
                  New In
                </h2>
              </LineReveal>
            )}

            {activeSection === 'top-rated' && (
              <LineReveal>
                <p className="text-neutral-500 dark:text-neutral-500 text-sm font-medium uppercase tracking-widest mb-2 flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500 dark:text-amber-400 fill-amber-500 dark:fill-amber-400 animate-star-pulse" /> Featured Builds
                </p>
                <h2 className="text-3xl md:text-4xl font-bold text-neutral-900 dark:text-white tracking-tight">
                  Top Rated Kits
                </h2>
              </LineReveal>
            )}

            {activeSection === 'display' && (
              <LineReveal>
                <p className="text-neutral-500 dark:text-neutral-500 text-sm font-medium uppercase tracking-widest mb-2 flex items-center gap-2">
                  <House className="w-4 h-4 text-emerald-500 dark:text-emerald-400 animate-star-pulse" /> Place your builds there!
                </p>
                <h2 className="text-3xl md:text-4xl font-bold text-neutral-900 dark:text-white tracking-tight">
                  Display
                </h2>
              </LineReveal>
            )}

            {activeSection === 'categories' && (
              <LineReveal>
                <p className="text-neutral-500 dark:text-neutral-500 text-sm font-medium uppercase tracking-widest mb-2">
                  Browse by Theme
                </p>
                <h2 className="text-3xl md:text-4xl font-bold text-neutral-900 dark:text-white tracking-tight">
                  Find Your Style
                </h2>
              </LineReveal>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {activeSection !== 'categories' && (
              <div className="hidden md:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollCarousel('left')}
                  aria-label="Scroll left"
                  className="w-10 h-10 rounded-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-neutral-600 hover:text-neutral-950 dark:hover:text-white transition-all active:scale-95"
                >
                  <ChevronLeft className="w-5 h-5 mx-auto" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel('right')}
                  aria-label="Scroll right"
                  className="w-10 h-10 rounded-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-neutral-600 hover:text-neutral-950 dark:hover:text-white transition-all active:scale-95"
                >
                  <ChevronRight className="w-5 h-5 mx-auto" />
                </button>
              </div>
            )}

            <Link
              to={
                activeSection === 'new-in'
                  ? '/store?sort=date-desc'
                  : activeSection === 'display'
                    ? '/store?category=Scene'
                    : '/store'
              }
              className="group hidden sm:flex items-center gap-2 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white text-sm font-medium uppercase tracking-wider transition-colors"
            >
              View All
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        {/* Active Collection Content */}
        {activeSection === 'categories' ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
            {[
              {
                title: 'Concept Car',
                img: 'https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/Alpine/Alpenglow/0.webp?auto=compress&cs=tinysrgb&h=650&w=940',
                cat: 'Concept Car',
              },
              {
                title: 'Super Car',
                img: 'https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/Chevrolet/Corvette_CX/MC00002500/0.webp?auto=compress&cs=tinysrgb&h=650&w=940',
                cat: 'Super Car',
              },
              {
                title: 'Sports Car',
                img: 'https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/Hyundai/Ioniq%206%20N/0.webp?auto=compress&cs=tinysrgb&h=650&w=940',
                cat: 'Sports Car',
              },
              {
                title: 'SUV',
                img: 'https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/Mercedes-Maybach/GLS/MC00003600/0.webp?auto=compress&cs=tinysrgb&h=650&w=940',
                cat: 'SUV',
              },
            ].map((cat) => (
              <Link
                key={cat.title}
                to={`/store?category=${cat.cat}`}
                className="category-card group relative rounded-2xl overflow-hidden aspect-square block opacity-0 translate-y-[12px] transform-gpu"
              >
                <img
                  src={cat.img}
                  alt={cat.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 group-active:scale-110"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/80 via-neutral-950/20 to-transparent" />

                <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-6">
                  <h3 className="text-white text-lg sm:text-2xl font-bold mb-0.5 sm:mb-1">
                    {cat.title}
                  </h3>

                  <div className="mt-2 sm:mt-3 inline-flex items-center gap-1.5 sm:gap-2 text-white text-xs sm:text-sm font-medium opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-300">
                    Explore
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : loading || !isReady ? (
          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            className="flex gap-3 sm:gap-6 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide scroll-smooth"
          >
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="shrink-0 w-[calc(50%-0.375rem)] sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333333%-1rem)] snap-start bg-neutral-100 dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden animate-pulse"
              >
                <div className="aspect-square bg-neutral-200 dark:bg-neutral-800" />
                <div className="p-3 sm:p-5 space-y-3">
                  <div className="h-5 bg-neutral-200 dark:bg-neutral-800 rounded w-3/4" />
                  <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-1/2" />
                  <div className="h-10 bg-neutral-200 dark:bg-neutral-800 rounded w-1/3 mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : activeSection !== 'display' ? (
          <>
            <div
              ref={carouselRef}
              onScroll={handleCarouselScroll}
              className="flex gap-3 sm:gap-6 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide scroll-smooth"
            >
              {(activeSection === 'new-in' ? newIn : featured).map((p) => (
                <div
                  key={p.id}
                  className="home-product-card shrink-0 w-[calc(50%-0.375rem)] sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333333%-1rem)] snap-start opacity-0 translate-y-6 will-change-transform"
                >
                  <ProductCard
                    product={p}
                    isNew={activeSection === 'new-in'}
                    isReady={isReady}
                  />
                </div>
              ))}
            </div>

            {((activeSection === 'new-in' && newIn.length > 2) ||
              (activeSection === 'top-rated' && featured.length > 2)) && (
              <div
                className="md:hidden flex items-center justify-center gap-1.5 mt-3"
                aria-hidden="true"
              >
                {Array.from({
                  length: Math.max(
                    1,
                    (activeSection === 'new-in' ? newIn : featured).length - 2 + 1
                  ),
                }).map((_, index) => (
                  <span
                    key={index}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      mobileScrollIndicator === index
                        ? 'w-6 bg-neutral-900 dark:bg-white'
                        : 'w-1.5 bg-neutral-300 dark:bg-neutral-700'
                    }`}
                  />
                ))}
              </div>
            )}
          </>
        ) : null}

        {activeSection !== 'categories' &&
          activeSection !== 'display' &&
          ((activeSection === 'new-in' && newIn.length === 0) ||
            (activeSection === 'top-rated' && featured.length === 0)) && (
            <div className="text-neutral-500 dark:text-neutral-400 text-sm py-6">
              No products available yet.
            </div>
          )}

        {activeSection === 'display' && !loading && isReady && scenes.length === 0 && (
          <div className="text-neutral-500 dark:text-neutral-400 text-sm py-6">
            No display products available yet.
          </div>
        )}

        {activeSection === 'display' && !loading && isReady && scenes.length > 0 && (
          <>
            <div
              ref={carouselRef}
              onScroll={handleCarouselScroll}
              className="flex gap-3 sm:gap-6 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide scroll-smooth"
            >
              {scenes.map((p) => (
                <div
                  key={p.id}
                  className="home-product-card shrink-0 w-[calc(50%-0.375rem)] sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333333%-1rem)] snap-start opacity-0 translate-y-6 will-change-transform"
                >
                  <ProductCard product={p} isReady={isReady} />
                </div>
              ))}
            </div>

            {scenes.length > 2 && (
              <div
                className="md:hidden flex items-center justify-center gap-1.5 mt-3"
                aria-hidden="true"
              >
                {Array.from({ length: Math.max(1, scenes.length - 2 + 1) }).map(
                  (_, index) => (
                    <span
                      key={index}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        mobileScrollIndicator === index
                          ? 'w-6 bg-neutral-900 dark:bg-white'
                          : 'w-1.5 bg-neutral-300 dark:bg-neutral-700'
                      }`}
                    />
                  )
                )}
              </div>
            )}
          </>
        )}
      </section>

      {/* SWAPPED TO TOP: Eliminator Run Game Section */}
      <section
        ref={gameRef}
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-12 sm:pb-16"
      >
        <div className="relative rounded-3xl bg-white dark:bg-neutral-950 p-6 sm:p-10 md:p-16 border-0 shadow-none">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Copy & Play Button */}
            <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left order-2 lg:order-1">
              <LineReveal stagger={0.09} className="mb-4">
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-neutral-900 dark:text-white tracking-tight leading-tight">
                  Play a Game,{' '}
                  <span className="relative inline-block">
                    Win a Prize.
                    <svg
                      className="absolute -bottom-2 left-0 w-full h-3 overflow-visible"
                      viewBox="0 0 100 20"
                      preserveAspectRatio="none"
                      fill="none"
                    >
                      <path
                        className="game-underline-path"
                        d="M 5 15 Q 50 2 95 15"
                        stroke="#D2FF00"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h2>
              </LineReveal>

              <LineReveal stagger={0.07} className="max-w-xl mb-8">
                <p className="text-neutral-600 dark:text-neutral-400 text-sm sm:text-base leading-relaxed">
                  Outrun rivals across 20 escalating stages. Pass{' '}
                  <strong className="text-neutral-900 dark:text-white font-semibold">
                    Level 10
                  </strong>{' '}
                  for{' '}
                  <strong className="text-neutral-900 dark:text-white font-semibold">
                    1× random Polybag
                  </strong>
                  , pass{' '}
                  <strong className="text-neutral-900 dark:text-white font-semibold">
                    Level 15
                  </strong>{' '}
                  for{' '}
                  <strong className="text-neutral-900 dark:text-white font-semibold">
                    2× random Polybags
                  </strong>{' '}
                  with your next purchase, and beat{' '}
                  <strong className="text-neutral-900 dark:text-white font-semibold">
                    Level 20
                  </strong>{' '}
                  to unlock{' '}
                  <strong className="text-neutral-900 dark:text-white font-semibold">
                    10% off
                  </strong>
                  .
                </p>
              </LineReveal>

              <div className="game-section-reveal opacity-0 translate-y-3 transform-gpu">
                <Link
                  to="/eliminator"
                  className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-bold text-sm uppercase tracking-wider rounded-full hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all hover:scale-105 active:scale-95"
                >
                  Play
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            {/* Right: Non-clickable Live Mini Racing Track with Sticker Cars */}
            <div className="game-section-reveal opacity-0 translate-y-3 transform-gpu lg:col-span-6 flex justify-center order-1 lg:order-2">
              <div
                aria-hidden="true"
                className="relative w-full max-w-sm h-[300px] sm:h-[340px] rounded-2xl overflow-hidden bg-neutral-100 dark:bg-[#121317] select-none pointer-events-none shadow-2xl"
              >
                {/* Left Red/White Racing Kerb */}
                <div
                  className="mini-track-scroll absolute -top-9 bottom-0 left-0 w-3"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(to bottom, #ef4444 0px, #ef4444 18px, #ffffff 18px, #ffffff 36px)',
                  }}
                />

                {/* Right Red/White Racing Kerb */}
                <div
                  className="mini-track-scroll absolute -top-9 bottom-0 right-0 w-3"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(to bottom, #ef4444 0px, #ef4444 18px, #ffffff 18px, #ffffff 36px)',
                  }}
                />

                {/* 4-Lane Dashed Dividers */}
                <div className="absolute inset-x-3 inset-y-0 grid grid-cols-4">
                  <div className="border-r border-dashed border-neutral-300/80 dark:border-white/15" />
                  <div className="border-r border-dashed border-neutral-300/80 dark:border-white/15" />
                  <div className="border-r border-dashed border-neutral-300/80 dark:border-white/15" />
                  <div />
                </div>

                {/* Top Track Telemetry Strip */}
                <div className="relative z-20 flex items-center justify-between px-5 pt-3 text-[10px] font-mono font-bold uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
                  <span>P1 / 6</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    20 STAGES · FREE
                  </span>
                </div>

                {/* Rival Sticker Car 1 (Lane 1) */}
                <div className="mini-car-rival-1 absolute left-[11%] top-[24%] w-16 sm:w-20 flex flex-col items-center will-change-transform">
                  <img
                    src="https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/stroke_webp/0.webp"
                    alt=""
                    className="w-full h-auto object-contain drop-shadow-md"
                    loading="lazy"
                  />
                </div>

                {/* Player Sticker Car with Cyan Nitro Flame (Lane 2) */}
                <div className="mini-car-player absolute left-[33%] top-[44%] w-16 sm:w-20 flex flex-col items-center z-10 will-change-transform">
                  <span className="text-[8px] font-black uppercase tracking-widest text-sky-500 mb-0.5">
                    YOU
                  </span>
                  <img
                    src="https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/stroke_webp/19.webp"
                    alt=""
                    className="w-full h-auto object-contain drop-shadow-lg"
                    loading="lazy"
                  />
                  {/* Cyan Nitro Flame */}
                  <div className="w-3 h-7 -mt-1 rounded-b-full bg-gradient-to-b from-sky-400 via-cyan-300/70 to-transparent blur-[1px]" />
                </div>

                {/* Rival Sticker Car 2 (Lane 3) */}
                <div className="mini-car-rival-2 absolute left-[55%] top-[18%] w-16 sm:w-20 flex flex-col items-center will-change-transform">
                  <img
                    src="https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/stroke_webp/14.webp"
                    alt=""
                    className="w-full h-auto object-contain drop-shadow-md"
                    loading="lazy"
                  />
                </div>

                {/* Rival Sticker Car 3 At Risk (Lane 4) */}
                <div className="mini-car-rival-3 absolute left-[76%] top-[56%] w-16 sm:w-20 flex flex-col items-center will-change-transform">
                  <span className="text-[8px] font-black uppercase tracking-widest text-red-500 mb-0.5">
                    AT RISK
                  </span>
                  <img
                    src="https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/stroke_webp/8.webp"
                    alt=""
                    className="w-full h-auto object-contain drop-shadow-md"
                    loading="lazy"
                  />
                </div>

                {/* Bottom Red Elimination Zone */}
                <div className="absolute inset-x-3 bottom-0 h-12 bg-gradient-to-t from-red-500/30 to-red-500/10 border-t-2 border-red-500 flex items-center justify-between px-3 z-20">
                  <span className="text-[9px] font-black uppercase tracking-wider text-red-500">
                    ELIMINATION ZONE
                  </span>
                  <span className="text-[9px] font-mono font-bold text-red-500">
                    03.2s
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* NEW MIDDLE SECTION: Editorial About Me + Story + Mobius Giant Marquee & 3 Vertical Videos Stage */}
      <section
        ref={aboutRef}
        className="relative z-10 py-16 sm:py-24 overflow-hidden"
      >
        {/* Top Editorial Manifesto + Story (True Every-Line Reveal) */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <LineReveal stagger={0.09} duration={0.8}>
            <h2 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-medium text-neutral-900 dark:text-white tracking-[-0.025em] leading-[1.16]">
              I’m an independent designer crafting 8-stud automotive icons from
              scratch in{' '}
              <span
                className="italic font-normal underline decoration-1 underline-offset-[6px] decoration-neutral-400 dark:decoration-white/40 transition-colors duration-300 hover:text-[#D2FF00] hover:decoration-[#D2FF00] cursor-default"
                style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
              >
                Hong Kong
              </span>
              . Every model begins with real-world proportions—refined brick by
              brick until the stance feels unmistakable.
            </h2>
          </LineReveal>

          {/* Story placed cleanly between "unmistakable." and "No factory team..." */}
          <LineReveal stagger={0.07} duration={0.75} className="mt-10 sm:mt-12 max-w-2xl">
            <p className="text-base sm:text-lg text-neutral-700 dark:text-neutral-300 leading-relaxed">
              Started in 2025 with a simple urge: to build the cars no brick
              brand was making. Using what I knew about structure and parts, I
              turned to 8-stud scale for the sweet spot between real-world
              detail and shelf-friendly size. At first, it was just about
              instructions. Over time, diecast models kept inspiring my eye for
              lines and stance—and my builds grew past cars alone into display
              scenes that give every model a stage.
            </p>
          </LineReveal>

          <div className="about-section-reveal opacity-0 translate-y-4 transform-gpu mt-8 sm:mt-10 max-w-md space-y-8">
            <LineReveal stagger={0.07} duration={0.75}>
              <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
                No factory team, no mass-produced templates. Just me, BrickLink
                Studio, and an obsession with getting the roofline right—whether
                it’s a JDM legend, a German touring wagon, or a Le Mans hypercar.
              </p>
            </LineReveal>

            {/* Real LCP Transparent Logo */}
            <div>
              <img
                src="/LCP_logo_trans.png"
                alt="LCP Works"
                className="h-9 sm:h-11 w-auto object-contain invert dark:invert-0 opacity-90"
              />
            </div>
          </div>
        </div>

        {/* Mobius Kinetic Giant Typography + 3 Vertical Videos Stage */}
        <div className="about-section-reveal opacity-0 translate-y-4 transform-gpu relative mt-16 sm:mt-28">
          {/* Background Giant Dual-Direction Marquee (Peeks top & bottom on mobile, centered on PC) */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-x-0 top-0 bottom-14 sm:inset-0 flex flex-col justify-between py-2 sm:py-0 sm:justify-center sm:gap-4 overflow-hidden z-0"
          >
            {/* Top Row: Solid White on Dark / Solid Black on Light */}
            <div className="mobius-track-left">
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  className="flex items-center whitespace-nowrap text-[20vw] sm:text-[13vw] lg:text-[10.5vw] font-black uppercase tracking-[-0.04em] leading-[0.88] text-black dark:text-white"
                >
                  <span className="mx-6">BUILT IN HONG KONG</span>
                  <span className="mx-6">·</span>
                  <span className="mx-6">8-STUD PRECISION</span>
                  <span className="mx-6">·</span>
                </div>
              ))}
            </div>

            {/* Bottom Row: 7% White on Dark / 7% Black on Light */}
            <div className="mobius-track-right">
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  className="flex items-center whitespace-nowrap text-[20vw] sm:text-[13vw] lg:text-[10.5vw] font-black uppercase tracking-[-0.04em] leading-[0.88] text-black/[0.07] dark:text-white/[0.07]"
                >
                  <span className="mx-6">BRICK BY BRICK</span>
                  <span className="mx-6">·</span>
                  <span className="mx-6">REAL PROPORTIONS</span>
                  <span className="mx-6">·</span>
                </div>
              ))}
            </div>
          </div>

          {/* Foreground 1 Main + 2 Selectable 9:16 Vertical Video Stage */}
          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-6 sm:py-0">
            <div className="relative h-[450px] sm:h-[630px] lg:h-[700px] flex items-center justify-center">
              {ABOUT_REELS.map((reel, idx) => {
                const slot = getReelSlot(idx);
                const isCenter = slot === 'center';
                const isLoaded = !!reelReady[idx];

                const slotClasses =
                  slot === 'center'
                    ? 'z-20 translate-x-0 scale-100 rotate-0 opacity-100 shadow-[0_32px_90px_-15px_rgba(0,0,0,0.75)] ring-1 ring-neutral-900/10 dark:ring-white/15'
                    : slot === 'left'
                      ? 'z-10 -translate-x-[52%] sm:-translate-x-[74%] lg:-translate-x-[82%] scale-[0.82] -rotate-3 opacity-100 shadow-2xl cursor-pointer'
                      : 'z-10 translate-x-[52%] sm:translate-x-[74%] lg:translate-x-[82%] scale-[0.82] rotate-3 opacity-100 shadow-2xl cursor-pointer';

                return (
                  <div
                    key={reel.id}
                    onClick={() => {
                      if (isCenter) {
                        setIsPaused((prev) => !prev);
                      } else {
                        setActiveReel(idx);
                        setIsPaused(false);
                      }
                    }}
                    className={`group absolute w-[240px] sm:w-[330px] lg:w-[370px] aspect-[9/16] rounded-[1.85rem] overflow-hidden bg-neutral-950 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${slotClasses}`}
                  >
                    <video
                      ref={(el) => {
                        videoRefs.current[idx] = el;
                        if (el) {
                          el.defaultMuted = true;
                          el.setAttribute('muted', '');
                          el.setAttribute('playsinline', '');
                          el.setAttribute('webkit-playsinline', '');
                        }
                      }}
                      loop
                      muted={isMuted}
                      playsInline
                      preload="auto"
                      onLoadedMetadata={() =>
                        setReelReady((prev) => ({ ...prev, [idx]: true }))
                      }
                      onLoadedData={() =>
                        setReelReady((prev) => ({ ...prev, [idx]: true }))
                      }
                      onCanPlay={() =>
                        setReelReady((prev) => ({ ...prev, [idx]: true }))
                      }
                      onPlaying={() =>
                        setReelReady((prev) => ({ ...prev, [idx]: true }))
                      }
                      className="w-full h-full object-cover"
                    >
                      <source src={`${reel.cdnUrl}#t=0.001`} type="video/mp4" />
                      <source src={`${reel.fallbackUrl}#t=0.001`} type="video/mp4" />
                    </video>

                    {/* Minimal Buffering Spinner (Active Video Only) */}
                    {isCenter && !isLoaded && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-neutral-950/60 z-10">
                        <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-[#D2FF00] animate-spin" />
                      </div>
                    )}

                    {/* Top Controls (Active Reel Only) */}
                    {isCenter ? (
                      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20">
                        <span className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md text-[10px] font-mono uppercase tracking-widest text-white/90">
                          {reel.index} / 03
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsMuted((prev) => !prev);
                          }}
                          aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                          className="w-8 h-8 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/70 transition-colors"
                        >
                          {isMuted ? (
                            <VolumeX className="w-3.5 h-3.5" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/55 group-hover:bg-black/25 transition-colors duration-300 z-10">
                        <div className="w-12 h-12 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-white transition-transform duration-300 group-hover:scale-110">
                          <Play className="w-4 h-4 fill-white ml-0.5" />
                        </div>
                      </div>
                    )}

                    {/* Center Play Indicator when Paused */}
                    {isCenter && isPaused && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 z-20">
                        <div className="w-14 h-14 rounded-full bg-black/55 backdrop-blur-md border border-white/20 flex items-center justify-center text-white">
                          <Play className="w-5 h-5 fill-white ml-0.5" />
                        </div>
                      </div>
                    )}

                    {/* Minimal Bottom-Right Pause/Play Indicator (No Text Overlay) */}
                    {isCenter && (
                      <div className="pointer-events-none absolute bottom-4 right-4 z-20">
                        <span className="w-8 h-8 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-white/90">
                          {isPaused ? (
                            <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                          ) : (
                            <Pause className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Minimal Bottom Reel Switcher */}
            <div className="mt-10 sm:mt-10 flex flex-wrap items-center justify-center gap-6 sm:gap-10">
              {ABOUT_REELS.map((reel, idx) => {
                const isActive = idx === activeReel;
                return (
                  <button
                    key={reel.id}
                    type="button"
                    onClick={() => {
                      setActiveReel(idx);
                      setIsPaused(false);
                    }}
                    className={`group flex items-center gap-2 pb-1.5 border-b transition-all duration-300 text-xs sm:text-sm tracking-wide ${
                      isActive
                        ? 'border-[#D2FF00] text-neutral-900 dark:text-white font-medium'
                        : 'border-transparent text-neutral-400 dark:text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] ${
                        isActive ? 'text-neutral-900 dark:text-[#D2FF00]' : ''
                      }`}
                    >
                      {reel.index}
                    </span>
                    <span>{reel.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SWAPPED TO BOTTOM: CTA Banner Section: Want a Custom Model? */}
      <section
        ref={ctaRef}
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-20 sm:pb-24"
      >
        <div className="relative rounded-3xl bg-white dark:bg-neutral-950 p-6 sm:p-10 md:p-16 border-0 shadow-none">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Overlapping Tilted Cards */}
            <div className="cta-item-images opacity-0 translate-y-[2.5px] transform-gpu lg:col-span-6 relative h-[260px] sm:h-[320px] lg:h-[360px] flex items-center justify-center w-full py-4">
              {/* Background Card */}
              <div className="cta-card-bg absolute w-40 sm:w-52 lg:w-64 aspect-[4/5] rounded-2xl overflow-hidden shadow-2xl transform -rotate-6 lg:-rotate-12 -translate-x-6 sm:-translate-x-10 lg:-translate-x-12 -translate-y-2 sm:-translate-y-4 bg-neutral-900 will-change-transform">
                <img
                  src="https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/Ford/Mustang_GTD/MC00001900/0.webp?auto=compress&cs=tinysrgb&h=650&w=940"
                  alt="Custom Build 1"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Foreground Card */}
              <div className="cta-card-fg absolute w-40 sm:w-52 lg:w-64 aspect-[4/5] rounded-2xl overflow-hidden shadow-2xl transform rotate-3 lg:rotate-6 translate-x-6 sm:translate-x-10 lg:translate-x-12 translate-y-2 sm:translate-y-4 bg-neutral-900 z-10 will-change-transform">
                <img
                  src="https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/Chevrolet/Corvette_CX/MC00002500/0.webp?auto=compress&cs=tinysrgb&h=650&w=940"
                  alt="Custom Build 2"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Right: Text & Action */}
            <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left">
              <LineReveal stagger={0.09} className="mb-4">
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-neutral-900 dark:text-white tracking-tight leading-tight">
                  Want a{' '}
                  <span className="relative inline-block">
                    Custom Model?
                    <svg
                      className="absolute -bottom-2 left-0 w-full h-3 overflow-visible"
                      viewBox="0 0 100 20"
                      preserveAspectRatio="none"
                      fill="none"
                    >
                      <path
                        className="cta-underline-path"
                        d="M 5 15 Q 50 2 95 15"
                        stroke="#D2FF00"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h2>
              </LineReveal>

              <LineReveal stagger={0.07} className="max-w-xl mb-8">
                <p className="text-neutral-600 dark:text-neutral-400 text-sm sm:text-base leading-relaxed">
                  Share reference photos of your own vehicle, and we'll bring it to life.{' '}
                  From personalized{' '}
                  <strong className="text-neutral-900 dark:text-white font-semibold">
                    license plates
                  </strong>{' '}
                  to a{' '}
                  <strong className="text-neutral-900 dark:text-white font-semibold">
                    custom wheel setup
                  </strong>{' '}
                  and specific aero details — we design every detail to match your exact vision.
                </p>
              </LineReveal>

              <div className="cta-item-button opacity-0 translate-y-[2.5px] transform-gpu">
                <Link
                  ref={ctaButtonRef}
                  to="/contact"
                  className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-bold text-sm uppercase tracking-wider rounded-full hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all hover:scale-105 active:scale-95"
                >
                  Request a Build
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
