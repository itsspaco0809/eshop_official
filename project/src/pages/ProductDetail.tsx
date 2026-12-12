import {
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
} from 'react';

import {
  Plus,
  Minus,
  ArrowLeft,
  ArrowRight,
  Check,
  Truck,
  Shield,
  Wrench,
  Clock,
  Star,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  PackageCheck,
  Download,
  MessageSquare,
  Package,
  Users,
  ShieldCheck,
} from 'lucide-react';

import StarRating from '@/components/StarRating';
import ProductCard from '@/components/ProductCard';

import {
  supabase,
  type Product,
} from '@/lib/supabase';

import { useCart, isHolidayB2G1Active } from '@/lib/cart';
import { useCurrency } from '@/lib/currency';
import {
  Link,
  useRouter,
} from '@/lib/router';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import SEO from '@/components/SEO';

gsap.registerPlugin(ScrollTrigger);

const RECENTLY_VIEWED_KEY =
  'recently_viewed_products';

const TRUST_FEATURES = [
  {
    icon: MessageSquare,
    title: 'Free Replacement Parts',
    description:
      "Lost a building piece? We'll replace them",
  },
  {
    icon: Package,
    title: 'International Shipping',
    description:
      'Worldwide shipping',
  },
  {
    icon: Users,
    title: 'Builder Support',
    description:
      'Tutorial guide and building process support',
  },
  {
    icon: ShieldCheck,
    title: 'Secure payment',
    description:
      'Your payment information is processed securely',
  },
];

export interface ColorOption {
  name: string;
  hex: string;
  thumbnail?: string;
  gallery?: string[];
}

export interface CustomProduct
  extends Product {
  colors?: ColorOption[];
  stock_quantity?: number;
  badge_text?: string | null;
  exclusive?: boolean;
}

interface ProductDetailProps {
  slug: string;
  onLoadingChange?: (
    loading: boolean
  ) => void;
}

export default function ProductDetail({
  slug,
  onLoadingChange,
}: ProductDetailProps) {
  const { addItem, openCart } =
    useCart();

  const { formatPrice } =
    useCurrency();

  const { navigate } =
    useRouter();

  const [product, setProduct] =
    useState<CustomProduct | null>(
      null
    );

  const [selectedColor, setSelectedColor] =
    useState<ColorOption | null>(
      null
    );

  const [addOnProduct, setAddOnProduct] =
    useState<Product | null>(
      null
    );

  const [badgeLabel, setBadgeLabel] =
    useState<string | null>(
      null
    );

  const [latestProductIds, setLatestProductIds] =
    useState<Set<string>>(
      new Set()
    );

  const [featuredTopRated, setFeaturedTopRated] =
    useState<Product[]>([]);

  const [recentlyViewed, setRecentlyViewed] =
    useState<Product[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [featuredLoading, setFeaturedLoading] =
    useState(true);

  const [quantity, setQuantity] =
    useState(1);

  const [activeImage, setActiveImage] =
    useState(0);

  const [added, setAdded] =
    useState(false);

  const [detailsExpanded, setDetailsExpanded] =
    useState(false);

  const [shippingExpanded, setShippingExpanded] =
    useState(false);

  const [wheelSetupExpanded, setWheelSetupExpanded] =
    useState(false);

  const [addOnSelected, setAddOnSelected] =
    useState(false);

  const [activeFeatureIndex, setActiveFeatureIndex] =
    useState(0);

  const [isReady, setIsReady] =
    useState(false);

  const mainAnimationDoneRef =
    useRef(false);

  const detailsAnimationDoneRef =
    useRef(false);

  const galleryRef =
    useRef<HTMLDivElement>(null);

  const containerRef =
    useRef<HTMLDivElement>(null);

  const detailsRef =
    useRef<HTMLDivElement>(null);

  const featuredRef =
    useRef<HTMLElement>(null);

  const recentRef =
    useRef<HTMLElement>(null);

  const maxAvailableStock =
    typeof product?.stock_quantity === 'number'
      ? Math.max(0, product.stock_quantity)
      : 50;

  const isPreOrder = Boolean(
    product?.name?.toLowerCase().includes('pre-order') ||
    product?.name?.toLowerCase().includes('preorder') ||
    product?.slug?.toLowerCase().includes('pre-order') ||
    product?.slug?.toLowerCase().includes('preorder') ||
    product?.badge_text?.toLowerCase().includes('pre-order') ||
    product?.badge_text?.toLowerCase().includes('preorder')
  );

  const isSoldOut = Boolean(
    product && (!product.in_stock || maxAvailableStock <= 0)
  );

  const handleSetVisitedFlag =
    () => {
      sessionStorage.setItem(
        'store_has_visited',
        'true'
      );
    };

  const handleFeatureScroll = (
    e: React.UIEvent<HTMLDivElement>
  ) => {
    const container =
      e.currentTarget;

    const width =
      container.offsetWidth;

    if (width > 0) {
      const newIndex =
        Math.round(
          container.scrollLeft /
            width
        );

      if (
        newIndex !==
        activeFeatureIndex
      ) {
        setActiveFeatureIndex(
          newIndex
        );
      }
    }
  };

  const updateAndGetRecentIds =
    (
      currentId: string
    ): string[] => {
      try {
        const stored =
          localStorage.getItem(
            RECENTLY_VIEWED_KEY
          );

        let ids: string[] =
          stored
            ? JSON.parse(stored)
            : [];

        if (
          !Array.isArray(ids)
        ) {
          ids = [];
        }

        const currentIdStr =
          String(currentId);

        ids = [
          currentIdStr,
          ...ids.filter(
            (id) =>
              String(id) !==
              currentIdStr
          ),
        ].slice(0, 15);

        localStorage.setItem(
          RECENTLY_VIEWED_KEY,
          JSON.stringify(ids)
        );

        const otherIds =
          ids.filter(
            (id) =>
              String(id) !==
              currentIdStr
          );

        return otherIds.length >
          0
          ? otherIds.slice(0, 4)
          : ids.slice(0, 4);
      } catch (e) {
        console.error(
          'Failed to update recently viewed:',
          e
        );

        return [];
      }
    };

  useEffect(() => {
    let isMounted = true;

    setLoading(true);
    setIsReady(false);

    mainAnimationDoneRef.current =
      false;

    detailsAnimationDoneRef.current =
      false;

    setActiveImage(0);
    setQuantity(1);
    setAdded(false);

    setDetailsExpanded(false);
    setShippingExpanded(false);
    setWheelSetupExpanded(false);

    setAddOnSelected(false);
    setSelectedColor(null);

    setProduct(null);
    setAddOnProduct(null);
    setFeaturedTopRated([]);
    setRecentlyViewed([]);
    setBadgeLabel(null);

    setLatestProductIds(
      new Set()
    );

    setFeaturedLoading(true);

    const loadProduct =
      async () => {
        const [
          mainResult,
          addOnResult,
        ] = await Promise.all([
          supabase
            .from('products')
            .select('*')
            .eq('slug', slug)
            .maybeSingle(),
          supabase
            .from('products')
            .select('*')
            .or(
              'section.ilike.addon,section.ilike.add_on,section.ilike.add-on'
            )
            .limit(1)
            .maybeSingle(),
        ]);

        const mainProduct = mainResult.data;
        const mainError = mainResult.error;

        if (!isMounted) {
          return;
        }

        if (
          mainError ||
          !mainProduct
        ) {
          setProduct(null);
          setLoading(false);
          setFeaturedLoading(false);
          return;
        }

        const fetchedProduct =
          mainProduct as CustomProduct;

        setProduct(
          fetchedProduct
        );

        const isExclusive = Boolean(fetchedProduct.exclusive);
        const customBadge = fetchedProduct.badge_text?.trim() || null;
        const productIsPreOrder = Boolean(
          fetchedProduct.name?.toLowerCase().includes('pre-order') ||
          fetchedProduct.name?.toLowerCase().includes('preorder') ||
          fetchedProduct.slug?.toLowerCase().includes('pre-order') ||
          fetchedProduct.slug?.toLowerCase().includes('preorder') ||
          customBadge?.toLowerCase().includes('pre-order') ||
          customBadge?.toLowerCase().includes('preorder')
        );
        const productStock =
          typeof fetchedProduct.stock_quantity === 'number'
            ? fetchedProduct.stock_quantity
            : undefined;
        const productIsSoldOut =
          !fetchedProduct.in_stock || (productStock !== undefined && productStock <= 0);

        if (productIsSoldOut) {
          setBadgeLabel(productIsPreOrder ? 'PRE-ORDER FULL' : 'SOLD OUT');
        } else if (customBadge) {
          setBadgeLabel(customBadge);
        } else if (productIsPreOrder) {
          setBadgeLabel(
            productStock !== undefined && productStock <= 3
              ? `PRE-ORDER · ${productStock} LEFT`
              : 'PRE-ORDER'
          );
        } else {
          setBadgeLabel(
            isExclusive ? 'KITS EXCLUSIVE' : null
          );
        }

        const initialAddOn =
          addOnResult.data;

        if (
          initialAddOn &&
          initialAddOn.id !== mainProduct.id
        ) {
          setAddOnProduct(
            initialAddOn
          );
        } else {
          setAddOnProduct(null);
        }

        if (
          fetchedProduct.colors &&
          fetchedProduct.colors.length >
            0
        ) {
          setSelectedColor(
            fetchedProduct.colors[0]
          );
        }

        setLoading(false);

        void loadBackgroundData(
          fetchedProduct
        );
      };

    const loadBackgroundData =
      async (
        mainProduct: CustomProduct
      ) => {
        const [
          latestResult,
          featuredResult,
        ] =
          await Promise.all([
            supabase
              .from('products')
              .select(
                'id, section, created_at'
              )
              .ilike(
                'section',
                'kits'
              )
              .order(
                'created_at',
                {
                  ascending:
                    false,
                }
              )
              .limit(6),

            supabase
              .from('products')
              .select('*')
              .eq(
                'featured',
                true
              )
              .ilike(
                'section',
                'kits'
              )
              .neq(
                'id',
                mainProduct.id
              )
              .order(
                'rating',
                {
                  ascending:
                    false,
                }
              )
              .limit(4),
          ]);

        if (!isMounted) {
          return;
        }

        const latestProducts =
          latestResult.data;

        const latestSet =
          new Set<string>(
            (
              latestProducts ||
              []
            ).map((p) =>
              String(p.id)
            )
          );

        setLatestProductIds(
          latestSet
        );

        const productSection =
          (
            mainProduct.section ||
            ''
          )
            .trim()
            .toLowerCase();

        const isKit =
          productSection ===
          'kits';

        const isNewInKits =
          latestSet.has(
            String(
              mainProduct.id
            )
          );

        const mainProductIsExclusive = Boolean(mainProduct.exclusive);
        const customBadge = mainProduct.badge_text?.trim() || null;
        const productIsPreOrder = Boolean(
          mainProduct.name?.toLowerCase().includes('pre-order') ||
          mainProduct.name?.toLowerCase().includes('preorder') ||
          mainProduct.slug?.toLowerCase().includes('pre-order') ||
          mainProduct.slug?.toLowerCase().includes('preorder') ||
          customBadge?.toLowerCase().includes('pre-order') ||
          customBadge?.toLowerCase().includes('preorder')
        );
        const productStock =
          typeof mainProduct.stock_quantity === 'number'
            ? mainProduct.stock_quantity
            : undefined;
        const productIsSoldOut =
          !mainProduct.in_stock || (productStock !== undefined && productStock <= 0);

        if (productIsSoldOut) {
          setBadgeLabel(productIsPreOrder ? 'PRE-ORDER FULL' : 'SOLD OUT');
        } else if (customBadge) {
          setBadgeLabel(customBadge);
        } else if (productIsPreOrder) {
          setBadgeLabel(
            productStock !== undefined && productStock <= 3
              ? `PRE-ORDER · ${productStock} LEFT`
              : 'PRE-ORDER'
          );
        } else if (mainProductIsExclusive) {
          setBadgeLabel(
            'KITS EXCLUSIVE'
          );
        } else if (
          isKit &&
          isNewInKits
        ) {
          setBadgeLabel(
            'NEW IN'
          );
        } else {
          setBadgeLabel(null);
        }

        setFeaturedTopRated(
          featuredResult.data ||
            []
        );

        setFeaturedLoading(
          false
        );

        const targetRecentIds =
          updateAndGetRecentIds(
            String(
              mainProduct.id
            )
          );

        if (
          targetRecentIds.length >
          0
        ) {
          const {
            data: recentData,
          } =
            await supabase
              .from('products')
              .select('*')
              .in(
                'id',
                targetRecentIds
              );

          if (
            isMounted &&
            recentData
          ) {
            const sortedRecent =
              targetRecentIds
                .map((id) =>
                  recentData.find(
                    (p) =>
                      String(
                        p.id
                      ) ===
                      String(id)
                  )
                )
                .filter(
                  (
                    p
                  ): p is Product =>
                    Boolean(p)
                );

            setRecentlyViewed(
              sortedRecent
            );
          }
        } else {
          setRecentlyViewed([]);
        }
      };

    void loadProduct();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (
      loading ||
      !product
    ) {
      setIsReady(false);
      return;
    }

    let isActive = true;

    setIsReady(false);

    const colorImages:
      Array<string | undefined> =
      (
        product.colors ||
        []
      ).flatMap(
        (color) => [
          color.thumbnail,
          ...(color.gallery ||
            []),
        ]
      );

    const imagesToLoad:
      string[] = [
      product.image_url,
      ...(product.gallery ||
        []),
      ...colorImages,
    ].filter(
      (
        src
      ): src is string =>
        Boolean(src)
    );

    const uniqueImages = [
      ...new Set(
        imagesToLoad
      ),
    ];

    if (
      uniqueImages.length ===
      0
    ) {
      setIsReady(true);
      return;
    }

    const imagePromises =
      uniqueImages.map(
        (src) =>
          new Promise<void>(
            (resolve) => {
              const img =
                new Image();

              let finished =
                false;

              const finish =
                () => {
                  if (
                    finished
                  ) {
                    return;
                  }

                  finished =
                    true;

                  img.onload =
                    null;

                  img.onerror =
                    null;

                  resolve();
                };

              img.onload =
                finish;

              img.onerror =
                finish;

              img.src = src;

              if (
                img.complete
              ) {
                finish();
              }
            }
          )
      );

    const minimumDelay =
      new Promise<void>(
        (resolve) => {
          setTimeout(
            resolve,
            350
          );
        }
      );

    const maximumWait =
      new Promise<void>(
        (resolve) => {
          setTimeout(
            resolve,
            3000
          );
        }
      );

    Promise.race([
      Promise.all([
        minimumDelay,
        ...imagePromises,
      ]),
      maximumWait,
    ]).then(() => {
      if (isActive) {
        setIsReady(true);
      }
    });

    return () => {
      isActive = false;
    };
  }, [
    product,
    loading,
  ]);

  useEffect(() => {
    const isPageLoading =
      loading ||
      (
        product !== null &&
        !isReady
      );

    onLoadingChange?.(
      isPageLoading
    );

    return () => {
      onLoadingChange?.(
        false
      );
    };
  }, [
    loading,
    product,
    isReady,
    onLoadingChange,
  ]);

  useEffect(() => {
    const shouldLock =
      loading ||
      (
        product !== null &&
        !isReady
      );

    if (!shouldLock) {
      document.documentElement.classList.remove(
        'product-loading'
      );

      return;
    }

    document.documentElement.classList.add(
      'product-loading'
    );

    const preventScroll =
      (event: Event) => {
        event.preventDefault();
      };

    window.addEventListener(
      'wheel',
      preventScroll,
      {
        passive: false,
        capture: true,
      }
    );

    window.addEventListener(
      'touchmove',
      preventScroll,
      {
        passive: false,
        capture: true,
      }
    );

    return () => {
      document.documentElement.classList.remove(
        'product-loading'
      );

      window.removeEventListener(
        'wheel',
        preventScroll,
        true
      );

      window.removeEventListener(
        'touchmove',
        preventScroll,
        true
      );
    };
  }, [
    loading,
    product,
    isReady,
  ]);

  useLayoutEffect(() => {
    if (
      !isReady ||
      loading ||
      !containerRef.current
    ) {
      return;
    }

    if (
      mainAnimationDoneRef.current
    ) {
      return;
    }

    const ctx =
      gsap.context(() => {
        const sectionItems =
          containerRef.current?.querySelectorAll(
            '.animate-section-item'
          );

        const detailItems =
          detailsRef.current?.querySelectorAll(
            '.animate-detail-item'
          );

        if (
          sectionItems &&
          sectionItems.length > 0
        ) {
          gsap.set(
            sectionItems,
            {
              opacity: 0,
              y: 35,
            }
          );
        }

        if (
          detailItems &&
          detailItems.length > 0
        ) {
          gsap.set(
            detailItems,
            {
              opacity: 0,
              y: 25,
            }
          );
        }

        if (
          sectionItems &&
          sectionItems.length > 0
        ) {
          gsap.to(
            sectionItems,
            {
              opacity: 1,
              y: 0,
              duration: 0.55,
              stagger: 0.06,
              ease: 'power3.out',
            }
          );
        }

        if (
          detailItems &&
          detailItems.length > 0
        ) {
          gsap.to(
            detailItems,
            {
              opacity: 1,
              y: 0,
              duration: 0.5,
              stagger: 0.06,
              delay: 0.05,
              ease: 'power3.out',
              onComplete:
                () => {
                  detailsAnimationDoneRef.current =
                    true;

                  detailItems.forEach(
                    (el) => {
                      el.classList.remove(
                        'opacity-0',
                        'translate-y-5'
                      );
                    }
                  );
                },
            }
          );
        }

        gsap.delayedCall(
          0.9,
          () => {
            sectionItems?.forEach(
              (el) => {
                el.classList.remove(
                  'opacity-0',
                  'translate-y-6'
                );
              }
            );

            mainAnimationDoneRef.current =
              true;
          }
        );

        requestAnimationFrame(
          () => {
            ScrollTrigger.refresh();
          }
        );
      }, containerRef);

    return () => {
      if (
        mainAnimationDoneRef.current
      ) {
        return;
      }

      ctx.revert();
    };
  }, [
    isReady,
    loading,
  ]);

  useLayoutEffect(() => {
    if (
      !isReady ||
      featuredLoading ||
      !featuredRef.current ||
      featuredTopRated.length === 0
    ) {
      return;
    }

    const cards =
      featuredRef.current.querySelectorAll(
        '.featured-card-item'
      );

    if (
      cards.length === 0
    ) {
      return;
    }

    const ctx =
      gsap.context(() => {
        gsap.set(cards, {
          opacity: 0,
          y: 45,
        });

        gsap.to(cards, {
          scrollTrigger: {
            trigger:
              featuredRef.current,
            start: 'top 85%',
            toggleActions:
              'play none none none',
          },

          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.1,
          ease: 'power3.out',

          onComplete:
            () => {
              cards.forEach(
                (el) => {
                  el.classList.remove(
                    'opacity-0',
                    'translate-y-[45px]'
                  );
                }
              );
            },
        });
      }, featuredRef);

    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      ctx.revert();
    };
  }, [
    isReady,
    featuredLoading,
    featuredTopRated.length,
  ]);

  useLayoutEffect(() => {
    if (
      !isReady ||
      recentlyViewed.length === 0 ||
      !recentRef.current
    ) {
      return;
    }

    const cards =
      recentRef.current.querySelectorAll(
        '.recent-card-item'
      );

    if (
      cards.length === 0
    ) {
      return;
    }

    const ctx =
      gsap.context(() => {
        gsap.set(cards, {
          opacity: 0,
          y: 45,
        });

        gsap.to(cards, {
          scrollTrigger: {
            trigger:
              recentRef.current,
            start: 'top 85%',
            toggleActions:
              'play none none none',
          },

          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.1,
          ease: 'power3.out',

          onComplete:
            () => {
              cards.forEach(
                (el) => {
                  el.classList.remove(
                    'opacity-0',
                    'translate-y-[45px]'
                  );
                }
              );
            },
        });
      }, recentRef);

    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      ctx.revert();
    };
  }, [
    isReady,
    recentlyViewed.length,
  ]);

  const handleAdd = () => {
    if (
      !product ||
      isSoldOut
    ) {
      return;
    }

    const validQty =
      Math.max(
        1,
        Math.min(
          maxAvailableStock,
          quantity || 1
        )
      );

    const colorName =
      selectedColor?.name;

    const colorImage =
      selectedColor?.thumbnail ||
      selectedColor?.gallery?.[0] ||
      product.image_url;

    const productToAdd =
      colorName
        ? {
            ...product,
            image_url:
              colorImage,
            selectedColor:
              colorName,
          }
        : product;

    addItem(
      productToAdd,
      validQty,
      colorName
    );

    if (
      addOnSelected &&
      addOnProduct
    ) {
      addItem(
        addOnProduct,
        1
      );
    }

    setQuantity(
      validQty
    );

    setAdded(true);

    setTimeout(() => {
      setAdded(false);
    }, 2000);
  };

  const handleQuantityInputChange =
    (
      e: React.ChangeEvent<HTMLInputElement>
    ) => {
      const val =
        e.target.value;

      if (
        val === ''
      ) {
        setQuantity(0);
        return;
      }

      const parsed =
        parseInt(
          val,
          10
        );

      if (
        !isNaN(parsed)
      ) {
        setQuantity(
          parsed
        );
      }
    };

  const handleQuantityInputBlur =
    () => {
      if (
        quantity < 1 ||
        isNaN(quantity)
      ) {
        setQuantity(1);
      } else if (
        quantity >
        maxAvailableStock
      ) {
        setQuantity(
          Math.max(1, maxAvailableStock)
        );
      }
    };

  const getBackPathAndLabel =
    () => {
      if (product) {
        const section = (
          product.section ||
          ''
        ).toLowerCase();

        const categories =
          Array.isArray(
            product.category
          )
            ? product.category.map(
                (c) =>
                  c.toLowerCase()
              )
            : [
                (
                  product.category ||
                  ''
                ).toLowerCase(),
              ];

        const hasCategory =
          (
            term: string
          ) =>
            categories.some(
              (c) =>
                c.includes(term)
            );

        if (
          section.includes(
            'instruction'
          ) ||
          hasCategory(
            'instruction'
          )
        ) {
          return {
            path: '/instructions',
            label:
              'Back to Instructions',
          };
        }

        if (
          section.includes(
            'custom'
          ) ||
          hasCategory(
            'custom'
          )
        ) {
          return {
            path: '/custom-parts',
            label:
              'Back to Custom Parts',
          };
        }
      }

      const referrer =
        typeof document !==
        'undefined'
          ? document.referrer
          : '';

      if (
        referrer.includes(
          '/instructions'
        )
      ) {
        return {
          path: '/instructions',
          label:
            'Back to Instructions',
        };
      }

      if (
        referrer.includes(
          '/custom-parts'
        )
      ) {
        return {
          path: '/custom-parts',
          label:
            'Back to Custom Parts',
        };
      }

      return {
        path: '/store',
        label: 'Back to Kits',
      };
    };

  if (loading) {
    return (
      <div className="bg-white dark:bg-neutral-950 min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-neutral-300 dark:border-neutral-700 border-t-neutral-900 dark:border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <>
        <SEO
          title="Product Not Found | LCP.works"
          description="The requested LCP.works product could not be found."
          noindex
        />

        <div className="bg-white dark:bg-neutral-950 min-h-screen flex flex-col justify-center items-center gap-4 py-20">
          <p className="text-neutral-900 dark:text-white text-xl font-semibold">
            Product not found
          </p>

          <Link
            to="/store"
            onClick={
              handleSetVisitedFlag
            }
            className="text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors"
          >
            Back to store
          </Link>
        </div>
      </>
    );
  }

  const productSeoDescription =
    product.description?.trim() ||
    `Explore the ${product.name} automotive model at LCP.works.`;

  const productSeoSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: productSeoDescription,
    image: [
      product.image_url,
      ...(product.gallery || []),
    ].filter(Boolean),
    sku: String(product.id),
    category: product.category,
    brand: {
      '@type': 'Brand',
      name: 'LCP.works',
    },
    offers: {
      '@type': 'Offer',
      url:
        typeof window !== 'undefined'
          ? `${window.location.origin}/product/${encodeURIComponent(product.slug)}`
          : `/product/${encodeURIComponent(product.slug)}`,
      priceCurrency: 'USD',
      price: (product.price / 100).toFixed(2),
      availability: !isSoldOut
        ? isPreOrder
          ? 'https://schema.org/PreOrder'
          : 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  const productSEO = (
    <SEO
      title={`${product.name} | LCP.works`}
      description={productSeoDescription}
      canonicalPath={`/product/${encodeURIComponent(product.slug)}`}
      image={product.image_url}
      type="product"
      structuredData={productSeoSchema}
    />
  );

  if (!isReady) {
    return (
      <div className="bg-white dark:bg-neutral-950 min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-neutral-300 dark:border-neutral-700 border-t-neutral-900 dark:border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  const section = (
    product.section ||
    ''
  ).toLowerCase();

  const categories =
    Array.isArray(
      product.category
    )
      ? product.category.map(
          (c) =>
            c.toLowerCase()
        )
      : [
          (
            product.category ||
            ''
          ).toLowerCase(),
        ];

  const isInstruction =
    section.includes(
      'instruction'
    ) ||
    categories.some(
      (c) =>
        c.includes(
          'instruction'
        )
    );

  const isDigital =
    (
      product as {
        is_digital?: boolean;
      }
    ).is_digital ||
    isInstruction ||
    section.includes(
      'digital'
    ) ||
    categories.some(
      (c) =>
        c.includes(
          'digital'
        )
    );

  const activeGallery =
    (() => {
      if (
        selectedColor
      ) {
        const colorImgs:
          string[] = [
          selectedColor.thumbnail,
          ...(selectedColor.gallery ||
            []),
        ].filter(
          (
            src
          ): src is string =>
            Boolean(src)
        );

        if (
          colorImgs.length >
          0
        ) {
          return colorImgs;
        }
      }

      return [
        product.image_url,
        ...(product.gallery ||
          []),
      ].filter(
        (
          src
        ): src is string =>
          Boolean(src)
      );
    })();

  const scrollToImage = (
    index: number
  ) => {
    const container =
      galleryRef.current;

    if (!container) {
      return;
    }

    const slideWidth =
      container.offsetWidth;

    container.scrollTo({
      left:
        slideWidth * index,
      behavior:
        'smooth',
    });

    setActiveImage(
      index
    );
  };

  const handleScroll =
    () => {
      const container =
        galleryRef.current;

      if (!container) {
        return;
      }

      const slideWidth =
        container.offsetWidth;

      if (
        slideWidth === 0
      ) {
        return;
      }

      const newIndex =
        Math.round(
          container.scrollLeft /
            slideWidth
        );

      if (
        newIndex !==
        activeImage
      ) {
        setActiveImage(
          newIndex
        );
      }
    };

  const handleColorChange =
    (
      colorObj: ColorOption
    ) => {
      setSelectedColor(
        colorObj
      );

      setActiveImage(0);

      requestAnimationFrame(
        () => {
          const container =
            galleryRef.current;

          if (
            !container
          ) {
            return;
          }

          container.scrollTo({
            left: 0,
            behavior:
              'smooth',
          });
        }
      );
    };

  const backInfo =
    getBackPathAndLabel();

  return (
    <>
      {productSEO}

      <div
        ref={containerRef}
        className="bg-white dark:bg-neutral-950 min-h-screen select-none [-webkit-tap-highlight-color:transparent]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 md:pt-28 w-full">

          {/* BACK */}

          <div className="animate-section-item opacity-0 translate-y-6 will-change-transform">
            <Link
              to={
                backInfo.path
              }
              onClick={
                handleSetVisitedFlag
              }
              className="inline-flex items-center gap-2 text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors mb-6 text-sm touch-manipulation active:opacity-70"
            >
              <ArrowLeft className="w-4 h-4" />
              {
                backInfo.label
              }
            </Link>
          </div>

          {/* MAIN GRID */}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">

            {/* GALLERY */}

            <div className="animate-section-item opacity-0 translate-y-6 will-change-transform">
              <div className="relative">

                {badgeLabel && (
                  <div className="absolute top-4 left-4 z-20 pointer-events-none">
                    <span
                      className={`px-3 py-1.5 text-xs font-black uppercase tracking-wider rounded-full shadow-xl inline-block ${
                        isSoldOut ||
                        badgeLabel === 'KITS EXCLUSIVE' ||
                        isPreOrder
                          ? 'text-white'
                          : 'text-neutral-950'
                      }`}
                      style={{
                        backgroundColor: isSoldOut
                          ? '#52525B'
                          : isPreOrder
                            ? '#9333EA'
                            : badgeLabel === 'KITS EXCLUSIVE'
                              ? '#007AFF'
                              : '#D2FF00',
                      }}
                    >
                      {badgeLabel}
                    </span>
                  </div>
                )}

                <div
                  ref={
                    galleryRef
                  }
                  onScroll={
                    handleScroll
                  }
                  className="relative rounded-2xl overflow-hidden aspect-square bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 mb-4 flex snap-x snap-mandatory overflow-x-auto scroll-smooth touch-pan-x touch-pan-y [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                  {activeGallery.map(
                    (
                      img,
                      i
                    ) => (
                      <div
                        key={`${selectedColor?.name || 'default'}-${i}`}
                        className="relative w-full h-full flex-shrink-0 snap-center"
                      >
                        <img
                          src={img}
                          alt={
                            i ===
                            0
                              ? product.name
                              : `${product.name} ${i + 1}`
                          }
                          className="w-full h-full object-cover pointer-events-none select-none"
                          loading={
                            i ===
                            0
                              ? 'eager'
                              : 'lazy'
                          }
                          draggable={
                            false
                          }
                        />
                      </div>
                    )
                  )}
                </div>

                {activeGallery.length >
                  1 && (
                  <>
                    <button
                      onClick={() =>
                        scrollToImage(
                          Math.max(
                            0,
                            activeImage -
                              1
                          )
                        )
                      }
                      disabled={
                        activeImage ===
                        0
                      }
                      className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 items-center justify-center rounded-full bg-white/70 dark:bg-neutral-950/70 backdrop-blur-sm text-neutral-900 dark:text-white border border-neutral-300 dark:border-neutral-700 touch-manipulation active:scale-90 transition-all disabled:opacity-30 disabled:cursor-default"
                      aria-label="Previous image"
                    >
                      <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>

                    <button
                      onClick={() =>
                        scrollToImage(
                          Math.min(
                            activeGallery.length -
                              1,
                            activeImage +
                              1
                          )
                        )
                      }
                      disabled={
                        activeImage ===
                        activeGallery.length -
                          1
                      }
                      className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 items-center justify-center rounded-full bg-white/70 dark:bg-neutral-950/70 backdrop-blur-sm text-neutral-900 dark:text-white border border-neutral-300 dark:border-neutral-700 touch-manipulation active:scale-90 transition-all disabled:opacity-30 disabled:cursor-default"
                      aria-label="Next image"
                    >
                      <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                  </>
                )}

                {activeGallery.length >
                  1 && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 pointer-events-none z-10">
                    {activeGallery.map(
                      (
                        _,
                        i
                      ) => (
                        <span
                          key={i}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            activeImage ===
                            i
                              ? 'w-6 bg-neutral-900 dark:bg-black/80'
                              : 'w-1.5 bg-neutral-400 dark:bg-black/40'
                          }`}
                        />
                      )
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* DETAILS */}

            <div
              ref={
                detailsRef
              }
              className="flex flex-col"
            >

              {/* Rating */}

              <div className="animate-detail-item opacity-0 translate-y-5 will-change-transform flex items-center gap-3 mb-2">
                <StarRating
                  rating={
                    product.rating
                  }
                  size="w-4 h-4"
                />

                <span className="text-neutral-600 dark:text-neutral-400 text-sm">
                  {product.rating >=
                  0
                    ? `${Number(
                        product.rating
                      ).toFixed(
                        1
                      )} rating`
                    : 'No rating'}
                </span>
              </div>

              {/* Title */}

              <h1 className="animate-detail-item opacity-0 translate-y-5 will-change-transform text-2xl sm:text-4xl font-bold text-neutral-900 dark:text-white tracking-tight">
                {
                  product.name
                }
              </h1>

              {/* Price */}

              <p className="animate-detail-item opacity-0 translate-y-5 will-change-transform text-xl text-neutral-900 dark:text-white mt-3 font-semibold">
                {formatPrice(
                  product.price
                )}
              </p>

              {/* COLORS */}

              {product.colors &&
                product.colors.length >
                  0 && (
                  <div className="animate-detail-item opacity-0 translate-y-5 will-change-transform mt-6">

                    <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-2.5">
                      Color:{' '}
                      <span className="text-neutral-900 dark:text-white capitalize font-bold">
                        {
                          selectedColor?.name
                        }
                      </span>
                    </p>

                    <div className="flex items-center gap-2.5">
                      {product.colors.map(
                        (
                          colorObj,
                          idx
                        ) => {
                          const isSelected =
                            selectedColor?.name ===
                            colorObj.name;

                          return (
                            <button
                              key={
                                idx
                              }
                              type="button"
                              onClick={() =>
                                handleColorChange(
                                  colorObj
                                )
                              }
                              title={
                                colorObj.name
                              }
                              className={`relative w-6 h-6 rounded-full transition-all touch-manipulation ${
                                isSelected
                                  ? 'ring-2 ring-neutral-100 dark:ring-white scale-110'
                                  : 'opacity-80 hover:opacity-100 hover:scale-105'
                              }`}
                              style={{
                                backgroundColor:
                                  colorObj.hex,
                              }}
                              aria-label={`Select ${colorObj.name}`}
                            >
                              <span className="absolute inset-0 rounded-full border border-black/10 dark:border-white/10 pointer-events-none" />
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>
                )}

              {/* QUANTITY */}

              <div className="animate-detail-item opacity-0 translate-y-5 will-change-transform flex items-stretch gap-4 mt-6 h-11">

                <div className="flex items-center h-full bg-neutral-50 border-neutral-200 dark:bg-neutral-900/50 dark:border-neutral-800 rounded-full border overflow-hidden">

                  <button
                    onClick={() =>
                      setQuantity(
                        Math.max(
                          1,
                          quantity -
                            1
                        )
                      )
                    }
                    disabled={
                      quantity <=
                        1 ||
                      isSoldOut
                    }
                    className="h-full px-3 flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors touch-manipulation"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <input
                    type="number"
                    min={1}
                    max={
                      maxAvailableStock
                    }
                    value={
                      quantity ===
                      0
                        ? ''
                        : quantity
                    }
                    onChange={
                      handleQuantityInputChange
                    }
                    onBlur={
                      handleQuantityInputBlur
                    }
                    disabled={
                      isSoldOut
                    }
                    className="w-10 h-full bg-transparent text-neutral-900 dark:text-white text-sm font-bold text-center focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none disabled:opacity-50"
                    aria-label="Quantity"
                  />

                  <button
                    onClick={() =>
                      setQuantity(
                        Math.min(
                          maxAvailableStock,
                          quantity +
                            1
                        )
                      )
                    }
                    disabled={
                      quantity >=
                        maxAvailableStock ||
                      isSoldOut
                    }
                    className="h-full px-3 flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors touch-manipulation"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={
                    handleAdd
                  }
                  disabled={
                    isSoldOut
                  }
                  className="flex-1 h-full flex items-center justify-center gap-2 bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 font-bold text-sm uppercase tracking-wider rounded-full transition-all touch-manipulation active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSoldOut ? (
                    isPreOrder ? 'Pre-Order Full' : 'Sold Out'
                  ) : added ? (
                    <>
                      <Check className="w-4 h-4" />
                      Added to Cart
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      {isPreOrder ? 'Pre-Order Now' : 'Add to Cart'}
                    </>
                  )}
                </button>
              </div>

              {/* VIEW CART */}

              {added && (
                <button
                  onClick={
                    openCart
                  }
                  className="text-neutral-500 dark:text-neutral-400 text-sm mt-3 hover:text-neutral-900 dark:hover:text-white transition-colors text-center w-full touch-manipulation"
                >
                  View cart
                </button>
              )}

              {/* PRE-ORDER NOTICE */}

              {isPreOrder && (
                <div className="animate-detail-item opacity-0 translate-y-5 will-change-transform mt-5 p-4 rounded-xl bg-purple-500/10 border border-purple-500/25 space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-700 dark:text-purple-300 text-[11px] font-bold uppercase tracking-wider">
                    {isSoldOut
                      ? 'Batch 1 Pre-Order Closed'
                      : `First Batch Pre-Order · ${maxAvailableStock} of 3 Slots Left`}
                  </div>
                  <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                    {isSoldOut
                      ? 'All 3 initial pre-order slots have been claimed. Stay tuned for the next production batch.'
                      : 'Strictly limited to the first 3 customers. Estimated dispatch in 3–4 weeks once custom livery decals and bricks are finalized.'}
                  </p>
                </div>
              )}

              {/* INSTRUCTION REASSURANCE BULLETS */}

              {isInstruction && (
                <div className="animate-detail-item opacity-0 translate-y-5 will-change-transform mt-5 p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 space-y-3">
                  {isHolidayB2G1Active() && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold uppercase tracking-wider">
                      🎄 Holiday Sale: Buy 2 Get 1 Free · Ends Dec 31
                    </div>
                  )}

                  <ul className="space-y-2.5 text-sm text-neutral-700 dark:text-neutral-300">
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-neutral-900 dark:text-white">
                          Instant Digital Download
                        </strong>{' '}
                        (High-res step-by-step PDF)
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-neutral-900 dark:text-white">
                          Includes BrickLink XML Parts List
                        </strong>{' '}
                        (1-click upload to order all bricks easily)
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-neutral-900 dark:text-white">
                          No shipping wait
                        </strong>{' '}
                        — start building this holiday
                      </span>
                    </li>
                  </ul>
                </div>
              )}

              {/* PRODUCT META */}

              <div
                className={`animate-detail-item opacity-0 translate-y-5 will-change-transform grid ${
                  isInstruction
                    ? 'grid-cols-2'
                    : 'grid-cols-3'
                } gap-2 sm:gap-4 lg:gap-6 mt-6 p-4 min-h-[76px] items-center bg-neutral-50 border-neutral-200 dark:bg-neutral-900/50 dark:border-neutral-800 rounded-xl border`}
              >
                {!isInstruction && (
                  <div className="flex flex-col justify-center min-w-0 w-full">
                    <p className="text-neutral-500 dark:text-neutral-400 text-[10px] uppercase tracking-wider">
                      Pieces
                    </p>

                    <p className="text-neutral-900 dark:text-white font-bold text-sm mt-0.5 truncate">
                      {
                        product.piece_count
                      }
                    </p>
                  </div>
                )}

                <div className="flex flex-col justify-center min-w-0 w-full">
                  <p className="text-neutral-500 dark:text-neutral-400 text-[10px] uppercase tracking-wider">
                    Theme
                  </p>

                  <p className="text-neutral-900 dark:text-white font-bold text-sm mt-0.5 capitalize truncate">
                    {
                      product.theme
                    }
                  </p>
                </div>

                <div className="flex flex-col justify-center min-w-0 w-full">
                  <p className="text-neutral-500 dark:text-neutral-400 text-[10px] uppercase tracking-wider">
                    {isPreOrder ? 'Availability' : 'Stock'}
                  </p>

                  <p
                    className={`font-bold text-sm mt-0.5 flex items-center gap-1.5 sm:gap-2 ${
                      isSoldOut
                        ? 'text-red-600 dark:text-red-400'
                        : isPreOrder
                          ? 'text-purple-600 dark:text-purple-400'
                          : maxAvailableStock <= 5
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span
                        className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                          isSoldOut
                            ? 'bg-red-400'
                            : isPreOrder
                              ? 'bg-purple-400'
                              : maxAvailableStock <= 5
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                        }`}
                      />

                      <span
                        className={`relative inline-flex rounded-full h-2 w-2 ${
                          isSoldOut
                            ? 'bg-red-500'
                            : isPreOrder
                              ? 'bg-purple-500'
                              : maxAvailableStock <= 5
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                        }`}
                      />
                    </span>

                    <span className="truncate">
                      {isSoldOut
                        ? isPreOrder
                          ? 'Pre-Order Full'
                          : 'Out of Stock'
                        : isPreOrder
                          ? `${maxAvailableStock} / 3 Slots Left`
                          : maxAvailableStock <= 5
                            ? 'Low Stock'
                            : 'In Stock'}
                    </span>
                  </p>
                </div>
              </div>

              {/* ADD ON */}

              {addOnProduct && (
                <div className="animate-detail-item opacity-0 translate-y-5 will-change-transform mt-6">
                  <h3 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-3">
                    Add On
                  </h3>

                  <div
                    onClick={() =>
                      setAddOnSelected(
                        !addOnSelected
                      )
                    }
                    className={`flex items-center justify-between p-4 min-h-[76px] rounded-xl border transition-all cursor-pointer select-none ${
                      addOnSelected
                        ? 'bg-neutral-100 border-neutral-900 ring-1 ring-neutral-900/20 dark:bg-neutral-900 dark:border-white/40 dark:ring-white/20'
                        : 'bg-neutral-50 border-neutral-200 hover:border-neutral-300 dark:bg-neutral-900/50 dark:border-neutral-800 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-lg bg-neutral-200 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 overflow-hidden shrink-0">
                        <img
                          src={
                            addOnProduct.image_url
                          }
                          alt={
                            addOnProduct.name
                          }
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="min-w-0">
                        <p className="text-neutral-900 dark:text-white text-sm font-medium truncate">
                          {
                            addOnProduct.name
                          }
                        </p>

                        <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-0.5">
                          {formatPrice(
                            addOnProduct.price
                          )}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                        addOnSelected
                          ? 'bg-neutral-900 border-neutral-900 text-white dark:bg-white dark:border-white dark:text-neutral-950'
                          : 'border-neutral-300 bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-800'
                      }`}
                    >
                      {addOnSelected && (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ACCORDIONS */}

              <div className="animate-detail-item opacity-0 translate-y-5 will-change-transform mt-6 border-t border-neutral-200 dark:border-neutral-800">

                {/* PRODUCT DETAILS */}

                <div className="border-b border-neutral-200 dark:border-neutral-800/60 py-4">
                  <button
                    onClick={() =>
                      setDetailsExpanded(
                        !detailsExpanded
                      )
                    }
                    className="w-full flex items-center justify-between text-left text-neutral-900 dark:text-white font-medium hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors"
                  >
                    <span>
                      Product Details
                    </span>

                    <ChevronDown
                      className={`w-5 h-5 text-neutral-500 dark:text-neutral-400 transition-transform duration-200 ${
                        detailsExpanded
                          ? 'rotate-180'
                          : ''
                      }`}
                    />
                  </button>

                  {detailsExpanded && (
                    <div className="mt-4 text-sm text-neutral-600 dark:text-neutral-400 space-y-5 leading-relaxed">
                      <p>
                        {
                          product.description
                        }
                      </p>

                      {isDigital ? (
                        <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-3">
                          <Download className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />

                          <p className="text-blue-700 dark:text-blue-400 text-sm font-medium">
                            Digital download:{' '}
                            <span className="font-semibold text-blue-800 dark:text-blue-300">
                              Downloads will be available immediately in the order history after checkout
                            </span>
                          </p>
                        </div>
                      ) : (
                        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-3">
                          <div className="flex items-center gap-2">
                            <PackageCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />

                            <h3 className="text-emerald-700 dark:text-emerald-400 font-semibold text-sm uppercase tracking-wider">
                              What's Included:
                            </h3>
                          </div>

                          <ul className="text-neutral-700 dark:text-neutral-300 text-sm space-y-1.5 pl-7 list-disc">
                            <li>
                              Building Pieces
                            </li>
                            <li>
                              Exclusive Custom Graphics Postcard
                            </li>
                            <li>
                              Exclusive Custom Sticker Sheet
                            </li>
                            <li>
                              Digital Instructions
                            </li>
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* SHIPPING */}

                <div className="border-b border-neutral-200 dark:border-neutral-800/60 py-4">
                  <button
                    onClick={() =>
                      setShippingExpanded(
                        !shippingExpanded
                      )
                    }
                    className="w-full flex items-center justify-between text-left text-neutral-900 dark:text-white font-medium hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors"
                  >
                    <span>
                      Shipping &amp; Returns
                    </span>

                    <ChevronDown
                      className={`w-5 h-5 text-neutral-500 dark:text-neutral-400 transition-transform duration-200 ${
                        shippingExpanded
                          ? 'rotate-180'
                          : ''
                      }`}
                    />
                  </button>

                  {shippingExpanded && (
                    <div className="mt-4 text-sm text-neutral-600 dark:text-neutral-400 space-y-6 leading-relaxed">

                      <div className="space-y-4">
                        <h4 className="font-bold text-neutral-900 dark:text-white text-base">
                          Shipping
                        </h4>

                        <p>
                          LCP.works is a{' '}
                          <strong className="text-neutral-900 dark:text-white">
                            Hong Kong-based brand
                          </strong>
                          , and all orders are shipped directly from Hong Kong.
                        </p>

                        <p>
                          Please allow{' '}
                          <strong className="text-neutral-900 dark:text-white">
                            2–3 weeks for us to prepare your order
                          </strong>{' '}
                          before it is shipped. Once your order has been prepared, shipping time depends on your destination and the shipping service used.
                        </p>

                        <p>
                          For Hong Kong orders, we use{' '}
                          <strong className="text-neutral-900 dark:text-white">
                            Hong Kong Post or SF Express
                          </strong>
                          .
                        </p>

                        <p>
                          For international orders, we use{' '}
                          <strong className="text-neutral-900 dark:text-white">
                            SF Express / DHL
                          </strong>
                          .
                        </p>

                        <div className="space-y-3">
                          <div>
                            <p className="font-semibold text-neutral-900 dark:text-white">
                              Hong Kong
                            </p>

                            <ul className="list-disc pl-5 mt-1 space-y-1">
                              <li>
                                Hong Kong Post: 3–7 business days
                              </li>
                              <li>
                                SF Express: 2–5 business days
                              </li>
                            </ul>
                          </div>

                          <div>
                            <p className="font-semibold text-neutral-900 dark:text-white">
                              International
                            </p>

                            <p className="mt-1">
                              International delivery times vary depending on the destination.
                            </p>
                          </div>
                        </div>

                        <p>
                          Please note that delivery estimates are provided as a guide and may be affected by customs processing or local delivery conditions.
                        </p>

                        <p>
                          <strong className="text-neutral-900 dark:text-white">
                            Tracking is provided for all orders once your order has shipped.
                          </strong>{' '}
                          You will receive your tracking information so you can follow your order&apos;s journey.
                        </p>
                      </div>

                      <div className="pt-2 space-y-5">
                        <h4 className="font-bold text-neutral-900 dark:text-white text-base">
                          Returns &amp; Exchanges
                        </h4>

                        <div className="space-y-2">
                          <h5 className="font-semibold text-neutral-900 dark:text-white">
                            Exchanges
                          </h5>

                          <p>
                            If you ordered the wrong colour or rim specification, or simply changed your mind, we'll exchange it for you{' '}
                            <strong className="text-neutral-900 dark:text-white">
                              before your order is dispatched
                            </strong>
                            . Once your order has been shipped, exchanges are no longer available.
                          </p>
                        </div>

                        <div className="space-y-2">
                          <h5 className="font-semibold text-neutral-900 dark:text-white">
                            Damaged in Transit
                          </h5>

                          <p>
                            If your kit arrives damaged, please contact us at{' '}
                            <a
                              href="mailto:cs@lcpworks.com"
                              className="text-neutral-900 dark:text-white font-medium underline underline-offset-2 hover:opacity-70 transition-opacity"
                            >
                              cs@lcpworks.com
                            </a>{' '}
                            as soon as possible with photos of the item and packaging. We will review the issue and do our best to arrange a suitable solution.
                          </p>
                        </div>

                        <div className="space-y-2">
                          <h5 className="font-semibold text-neutral-900 dark:text-white">
                            Missing Pieces
                          </h5>

                          <p>
                            Email us at{' '}
                            <a
                              href="mailto:sales@lcpworks.com"
                              className="text-neutral-900 dark:text-white font-medium underline underline-offset-2 hover:opacity-70 transition-opacity"
                            >
                              sales@lcpworks.com
                            </a>{' '}
                            with a photo of the instruction page showing the missing part, your order number, and your address. We'll send the replacement once we've finished{' '}
                            <strong className="text-neutral-900 dark:text-white">
                              confirming the issue
                            </strong>
                            .
                          </p>
                        </div>

                        <div className="space-y-2">
                          <h5 className="font-semibold text-neutral-900 dark:text-white">
                            Change of Mind Refunds
                          </h5>

                          <p>
                            We don't offer refunds to the original payment method for change-of-mind purchases. However,{' '}
                            <strong className="text-neutral-900 dark:text-white">
                              exchanges are available before your order is dispatched.
                            </strong>
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* WHEEL SETUP */}

                <div className="border-b border-neutral-200 dark:border-neutral-800/60 py-4">
                  <button
                    onClick={() =>
                      setWheelSetupExpanded(
                        !wheelSetupExpanded
                      )
                    }
                    className="w-full flex items-center justify-between text-left text-neutral-900 dark:text-white font-medium hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors"
                  >
                    <span>
                      Want a different wheel setup?
                    </span>

                    <ChevronDown
                      className={`w-5 h-5 text-neutral-500 dark:text-neutral-400 transition-transform duration-200 ${
                        wheelSetupExpanded
                          ? 'rotate-180'
                          : ''
                      }`}
                    />
                  </button>

                  {wheelSetupExpanded && (
                    <div className="mt-4 text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed font-normal">
                      Browse our Rim Collection and leave your preferred rim name in the Order Notes at checkout. We'll swap them onto your build at no extra cost.
                    </div>
                  )}
                </div>
              </div>

              {/* TRUST BAR */}

              <div className="animate-detail-item opacity-0 translate-y-5 will-change-transform py-6">
                <div className="grid grid-cols-3 gap-3 items-center justify-center">
                  {[
                    {
                      icon: Truck,
                      label:
                        'Free shipping over $99',
                    },
                    {
                      icon: Shield,
                      label:
                        'Quality Guaranteed',
                    },
                    {
                      icon: Wrench,
                      label:
                        'Maximum Details',
                    },
                  ].map(
                    (
                      item,
                      i
                    ) => (
                      <div
                        key={i}
                        className="group flex flex-col items-center text-center gap-1.5 cursor-pointer transition-transform duration-200 ease-out hover:scale-105 active:scale-95"
                      >
                        <item.icon className="w-5 h-5 text-neutral-500 dark:text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-white transition-colors duration-200 shrink-0" />

                        <p className="text-xs font-medium leading-snug text-neutral-500 dark:text-neutral-500 group-hover:text-neutral-700 dark:group-hover:text-neutral-300 transition-colors duration-200">
                          {
                            item.label
                          }
                        </p>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* FEATURED */}

          {(featuredLoading ||
            featuredTopRated.length >
              0) && (
            <section
              ref={
                featuredRef
              }
              className="pt-8 border-t border-neutral-200 dark:border-neutral-900 mt-12"
            >
              <div className="flex items-end justify-between mb-10">
                <div>
                  <p className="text-neutral-500 text-sm font-medium uppercase tracking-widest mb-2 flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-500 dark:text-amber-400 fill-amber-500 dark:fill-amber-400" />

                    Featured Builds
                  </p>

                  <h2 className="text-3xl font-bold text-neutral-900 dark:text-white tracking-tight">
                    You Might Also Like
                  </h2>
                </div>

                <Link
                  to="/store"
                  onClick={
                    handleSetVisitedFlag
                  }
                  className="group hidden sm:flex items-center gap-2 text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white text-sm font-medium uppercase tracking-wider transition-colors touch-manipulation"
                >
                  View All

                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>

              {featuredLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
                  {[1, 2, 3, 4].map(
                    (i) => (
                      <div
                        key={i}
                        className="bg-neutral-100 dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden animate-pulse"
                      >
                        <div className="aspect-square bg-neutral-200 dark:bg-neutral-800" />

                        <div className="p-3 sm:p-5 space-y-3">
                          <div className="h-5 bg-neutral-200 dark:bg-neutral-800 rounded w-3/4" />

                          <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-1/2" />

                          <div className="h-10 bg-neutral-200 dark:bg-neutral-800 rounded w-1/3 mt-4" />
                        </div>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
                  {featuredTopRated
                    .slice(0, 4)
                    .map(
                      (p) => {
                        const pSection =
                          (
                            p.section ||
                            ''
                          )
                            .trim()
                            .toLowerCase();

                        const isNewKit =
                          pSection ===
                            'kits' &&
                          latestProductIds.has(
                            String(
                              p.id
                            )
                          );

                        return (
                          <div
                            key={
                              p.id
                            }
                            onClick={
                              handleSetVisitedFlag
                            }
                            className="featured-card-item opacity-0 translate-y-[45px] will-change-transform"
                          >
                            <ProductCard
                              product={
                                p
                              }
                              isNew={
                                isNewKit
                              }
                            />
                          </div>
                        );
                      }
                    )}
                </div>
              )}
            </section>
          )}

          {/* RECENTLY VIEWED */}

          {recentlyViewed.length >
            0 && (
            <section
              ref={
                recentRef
              }
              className="pt-16 border-t border-neutral-200 dark:border-neutral-900 mt-16"
            >
              <div className="flex items-end justify-between mb-8">
                <div>
                  <p className="text-neutral-500 text-sm font-medium uppercase tracking-widest mb-2 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />

                    Browsing History
                  </p>

                  <h2 className="text-3xl font-bold text-neutral-900 dark:text-white tracking-tight">
                    Recently Viewed
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
                {recentlyViewed
                  .slice(0, 4)
                  .map(
                    (p) => {
                      const pSection =
                        (
                          p.section ||
                          ''
                        )
                          .trim()
                          .toLowerCase();

                      const isNewKit =
                        pSection ===
                          'kits' &&
                        latestProductIds.has(
                          String(
                            p.id
                          )
                        );

                      return (
                        <div
                          key={
                            p.id
                          }
                          onClick={
                            handleSetVisitedFlag
                          }
                          className="recent-card-item opacity-0 translate-y-[45px] will-change-transform"
                        >
                          <ProductCard
                            product={
                              p
                            }
                            isNew={
                              isNewKit
                            }
                          />
                        </div>
                      );
                    }
                  )}
              </div>
            </section>
          )}

          {/* TRUST FEATURES */}

          <div className="mt-16 pt-12 border-t border-neutral-200 dark:border-neutral-800">

            {/* MOBILE */}

            <div className="block lg:hidden">
              <div
                className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide"
                onScroll={
                  handleFeatureScroll
                }
              >
                {TRUST_FEATURES.map(
                  (
                    feature,
                    idx
                  ) => {
                    const Icon =
                      feature.icon;

                    return (
                      <div
                        key={
                          idx
                        }
                        className="w-full flex-shrink-0 snap-center flex flex-col items-center text-center px-6 py-4"
                      >
                        <Icon className="w-8 h-8 text-neutral-900 dark:text-white mb-4 stroke-[1.5]" />

                        <h3 className="text-lg font-bold text-neutral-900 dark:text-white tracking-tight">
                          {
                            feature.title
                          }
                        </h3>

                        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-2">
                          {
                            feature.description
                          }
                        </p>
                      </div>
                    );
                  }
                )}
              </div>

              <div className="flex items-center justify-center gap-1.5 mt-6">
                {TRUST_FEATURES.map(
                  (
                    _,
                    idx
                  ) => (
                    <span
                      key={
                        idx
                      }
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        activeFeatureIndex ===
                        idx
                          ? 'w-6 bg-neutral-900 dark:bg-white'
                          : 'w-1.5 bg-neutral-400 dark:bg-neutral-700'
                      }`}
                    />
                  )
                )}
              </div>
            </div>

            {/* DESKTOP */}

            <div className="hidden lg:grid grid-cols-4 gap-8">
              {TRUST_FEATURES.map(
                (
                  feature,
                  idx
                ) => {
                  const Icon =
                    feature.icon;

                  return (
                    <div
                      key={
                        idx
                      }
                      className={`flex items-start gap-4 pr-4 ${
                        idx <
                        TRUST_FEATURES.length -
                          1
                          ? 'border-r border-neutral-200 dark:border-neutral-800'
                          : ''
                      }`}
                    >
                      <Icon className="w-6 h-6 text-neutral-900 dark:text-white shrink-0 mt-0.5" />

                      <div>
                        <h3 className="text-base font-semibold text-neutral-900 dark:text-white">
                          {
                            feature.title
                          }
                        </h3>

                        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                          {
                            feature.description
                          }
                        </p>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
