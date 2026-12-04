import {
  useState,
  useEffect,
  useRef,
  type ChangeEvent,
  type FormEvent,
} from 'react';

import {
  ArrowLeft,
  CreditCard,
  Lock,
  Check,
  ShoppingBag,
  AlertCircle,
  Tag,
  Banknote,
  Download,
  Truck,
  Gift,
} from 'lucide-react';

import { useCart } from '@/lib/cart';
import { useAuth } from '@/lib/auth';
import { Link, useRouter } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { useCurrency } from '@/lib/currency';

import {
  US,
  HK,
  CA,
  GB,
  AU,
  DE,
  FR,
  JP,
  SG,
  MY,
  TW,
  RU,
  CN,
} from 'country-flag-icons/react/3x2';

const COUNTRY_CONFIG: Record<
  string,
  {
    currency: string;
    rate: number;
    symbol: string;
    taxRate: number;
    Flag: React.ComponentType<{ className?: string }>;
  }
> = {
  'Hong Kong': {
    currency: 'HKD',
    rate: 7.8,
    symbol: 'HK$',
    taxRate: 0,
    Flag: HK,
  },
  'United States': {
    currency: 'USD',
    rate: 1.0,
    symbol: '$',
    taxRate: 0.08,
    Flag: US,
  },
  Canada: {
    currency: 'CAD',
    rate: 1.35,
    symbol: 'CA$',
    taxRate: 0.08,
    Flag: CA,
  },
  'United Kingdom': {
    currency: 'GBP',
    rate: 0.78,
    symbol: '£',
    taxRate: 0.08,
    Flag: GB,
  },
  Australia: {
    currency: 'AUD',
    rate: 1.52,
    symbol: 'A$',
    taxRate: 0.08,
    Flag: AU,
  },
  Germany: {
    currency: 'EUR',
    rate: 0.92,
    symbol: '€',
    taxRate: 0.08,
    Flag: DE,
  },
  France: {
    currency: 'EUR',
    rate: 0.92,
    symbol: '€',
    taxRate: 0.08,
    Flag: FR,
  },
  Japan: {
    currency: 'JPY',
    rate: 155.0,
    symbol: '¥',
    taxRate: 0.08,
    Flag: JP,
  },
  Singapore: {
    currency: 'SGD',
    rate: 1.28,
    symbol: 'S$',
    taxRate: 0.08,
    Flag: SG,
  },
  Malaysia: {
    currency: 'MYR',
    rate: 4.20,
    symbol: 'RM',
    taxRate: 0.08,
    Flag: MY,
  },
  Taiwan: {
    currency: 'TWD',
    rate: 32.20,
    symbol: 'NT$',
    taxRate: 0.08,
    Flag: TW,
  },
  Russia: {
    currency: 'RUB',
    rate: 80.00,
    symbol: '₽',
    taxRate: 0.08,
    Flag: RU,
  },
  China: {
    currency: 'CNY',
    rate: 7.10,
    symbol: '¥',
    taxRate: 0.08,
    Flag: CN,
  },
};

const COUNTRY_TO_CURRENCY: Record<string, string> = {
  'Hong Kong': 'HKD',
  'United States': 'USD',
  Canada: 'CAD',
  'United Kingdom': 'GBP',
  Australia: 'AUD',
  Germany: 'EUR_DE',
  France: 'EUR_FR',
  Japan: 'JPY',
  Singapore: 'SGD',
  Malaysia: 'MYR',
  Taiwan: 'TWD',
  Russia: 'RUB',
  China: 'CNY',
};

const CURRENCY_TO_COUNTRY: Record<string, string> = {
  HKD: 'Hong Kong',
  USD: 'United States',
  CAD: 'Canada',
  GBP: 'United Kingdom',
  AUD: 'Australia',
  EUR_DE: 'Germany',
  EUR_FR: 'France',
  JPY: 'Japan',
  SGD: 'Singapore',
  MYR: 'Malaysia',
  TWD: 'Taiwan',
  RUB: 'Russia',
  CNY: 'China',
};

type AppliedCoupon = {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  currency: string;
};

type CheckoutStatus =
  | 'idle'
  | 'submitting'
  | 'success';

export default function Checkout() {
  const {
    items = [],
    clearCart,
    paddockDiscountUnlocked,
    paddockPolybagUnlocked,
    paddockDoublePolybagUnlocked,
    paddockPromoCode,
  } = useCart();

  const { navigate } = useRouter();

  const {
    user,
    isAdmin,
  } = useAuth();

  const {
    currency: globalCurrency,
    setCurrency: setGlobalCurrency,
  } = useCurrency();

  const submitLockRef = useRef(false);

  const [form, setForm] = useState({
    email: '',
    phone: '',
    full_name: '',
    shipping_address: '',
    city: '',
    postal_code: '',
    country:
      CURRENCY_TO_COUNTRY[globalCurrency] ||
      'United States',
    notes: '',
  });

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] =
    useState<AppliedCoupon | null>(null);

  const [couponError, setCouponError] =
    useState<string | null>(null);

  const [isValidatingCoupon, setIsValidatingCoupon] =
    useState(false);

  const [status, setStatus] =
    useState<CheckoutStatus>('idle');

  const [orderId, setOrderId] =
    useState<string | null>(null);

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  const [dbOrderStatus, setDbOrderStatus] =
    useState<string>('pending');

  const [isDownloadingInstruction, setIsDownloadingInstruction] =
    useState(false);

  const [downloadError, setDownloadError] =
    useState<string | null>(null);

  const [isConfirmingStripeReturn, setIsConfirmingStripeReturn] =
    useState(() => {
      if (typeof window === 'undefined') {
        return false;
      }

      const searchParams = new URLSearchParams(
        window.location.search
      );

      const paymentStatus =
        searchParams.get('status');

      const stripeSuccess =
        searchParams.get('success');

      const sessionId =
        searchParams.get('session_id');

      return (
        !!sessionId &&
        (
          paymentStatus === 'success' ||
          stripeSuccess === 'true'
        )
      );
    });

  const isCashPayment =
    isAdmin &&
    form.notes
      .trim()
      .toUpperCase()
      .includes('CASH');

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    });

    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    const mainContainer =
      document.querySelector('main');

    if (mainContainer) {
      mainContainer.scrollTop = 0;
    }
  };

  /*
- =========================================================
- DOWNLOAD INSTRUCTION (GUEST & REGISTERED USERS)
- =========================================================
   */

  const handleDownloadInstruction = async () => {
    if (!orderId || isDownloadingInstruction) {
      return;
    }

    setIsDownloadingInstruction(true);
    setDownloadError(null);

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      const authToken = accessToken || supabaseAnonKey;

      const response = await fetch(
        `${supabaseUrl}/functions/v1/download-instruction`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            orderId,
          }),
        }
      );

      if (!response.ok) {
        let errMessage = 'Failed to download instruction manual.';
        try {
          const err = await response.json();
          if (err?.error) {
            errMessage = err.error;
          }
        } catch {
          // Ignore JSON parse error.
        }
        setDownloadError(errMessage);
        return;
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = 'Instruction_Manual.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error('Download error:', error);
      setDownloadError('Download failed. Please check your connection and try again.');
    } finally {
      setIsDownloadingInstruction(false);
    }
  };

  /*
- =========================================================
- STRIPE WEBHOOK CONFIRMATION
- =========================================================
   */

  useEffect(() => {
    let cancelled = false;

    let pollTimer:
      | ReturnType<typeof setTimeout>
      | null = null;

    const confirmStripeOrder = async () => {
      const searchParams = new URLSearchParams(
        window.location.search
      );

      const paymentStatus =
        searchParams.get('status');

      const stripeSuccess =
        searchParams.get('success');

      const sessionId =
        searchParams.get('session_id');

      const paramOrderId =
        searchParams.get('order_id');

      if (paramOrderId) {
        if (cancelled) {
          return;
        }

        setOrderId(paramOrderId);
        setStatus('success');

        const {
          data,
          error,
        } = await supabase
          .from('orders')
          .select('status')
          .eq('id', paramOrderId)
          .maybeSingle();

        if (cancelled) {
          return;
        }

        if (
          !error &&
          data?.status
        ) {
          setDbOrderStatus(
            data.status
          );
        } else {
          setDbOrderStatus('paid');
        }

        clearCart();
        scrollToTop();

        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        );

        return;
      }

      if (
        paymentStatus === 'cancel'
      ) {
        if (cancelled) {
          return;
        }

        setIsConfirmingStripeReturn(false);

        setStatus('idle');

        setErrorMessage(
          'Payment was cancelled. No order was created.'
        );

        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        );

        return;
      }

      if (
        (
          paymentStatus !== 'success' &&
          stripeSuccess !== 'true'
        ) ||
        !sessionId
      ) {
        if (!cancelled) {
          setIsConfirmingStripeReturn(false);
        }

        return;
      }

      if (cancelled) {
        return;
      }

      setIsConfirmingStripeReturn(true);
      setErrorMessage(null);

      scrollToTop();

      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );

      const startedAt = Date.now();

      const pollForOrder = async () => {
        if (cancelled) {
          return;
        }

        try {
          const {
            data,
            error,
          } = await supabase
            .from('orders')
            .select('id,status')
            .eq(
              'stripe_session_id',
              sessionId
            )
            .maybeSingle();

          if (error) {
            console.error(
              'Stripe order confirmation query failed:',
              error
            );
          }

          if (data?.id) {
            if (cancelled) {
              return;
            }

            setOrderId(data.id);

            if (
              data.status === 'paid' ||
              data.status === 'done'
            ) {
              setDbOrderStatus(
                data.status
              );

              clearCart();

              setIsConfirmingStripeReturn(false);

              setStatus('success');

              scrollToTop();

              return;
            }

            if (
              Date.now() - startedAt <
              60000
            ) {
              pollTimer = setTimeout(
                pollForOrder,
                1000
              );

              return;
            }
          }

          if (
            Date.now() - startedAt <
            60000
          ) {
            pollTimer = setTimeout(
              pollForOrder,
              1500
            );

            return;
          }

          if (cancelled) {
            return;
          }

          setIsConfirmingStripeReturn(false);

          setStatus('idle');

          setErrorMessage(
            'Payment received. Your order is still being processed. Please check your order history shortly.'
          );
        } catch (error) {
          console.error(
            'Stripe order confirmation error:',
            error
          );

          if (
            Date.now() - startedAt <
            60000
          ) {
            pollTimer = setTimeout(
              pollForOrder,
              1500
            );

            return;
          }

          if (cancelled) {
            return;
          }

          setIsConfirmingStripeReturn(false);

          setStatus('idle');

          setErrorMessage(
            'We could not confirm your order yet. Please check your order history shortly.'
          );
        }
      };

      pollForOrder();
    };

    confirmStripeOrder();

    return () => {
      cancelled = true;

      if (pollTimer) {
        clearTimeout(pollTimer);
      }
    };
  }, [clearCart]);

  /*
- =========================================================
- CURRENCY → COUNTRY SYNC
- =========================================================
   */

  useEffect(() => {
    const matchingCountry =
      CURRENCY_TO_COUNTRY[globalCurrency];

    if (
      matchingCountry &&
      form.country !== matchingCountry
    ) {
      setForm((prev) => ({
        ...prev,
        country: matchingCountry,
      }));

      setAppliedCoupon(null);
      setCouponError(null);
    }
  }, [globalCurrency]);

  const selectedCountryConfig =
    COUNTRY_CONFIG[form.country] ||
    COUNTRY_CONFIG['United States'];

  const {
    taxRate,
    symbol,
    rate,
    currency: selectedCurrency,
  } = selectedCountryConfig;

  const SelectedCountryFlag =
    selectedCountryConfig.Flag;

  /*
- =========================================================
- PRICE HELPERS
- =========================================================
   */

  const calculateLocalAmount = (
    usdAmount: number
  ) => {
    const raw = usdAmount * rate;

    return selectedCurrency === 'HKD'
      ? Math.ceil(raw)
      : Number(raw.toFixed(2));
  };

  const renderFormattedPrice = (
    usdAmount: number
  ) => {
    const localAmount =
      calculateLocalAmount(usdAmount);

    const isHKD =
      selectedCurrency === 'HKD';

    const formattedNumber =
      localAmount.toLocaleString(
        'en-US',
        {
          minimumFractionDigits:
            isHKD ? 0 : 2,
          maximumFractionDigits:
            isHKD ? 0 : 2,
        }
      );

    return `${symbol}${formattedNumber}`;
  };

  const formatLocalDirect = (
    localAmount: number
  ) => {
    const isHKD =
      selectedCurrency === 'HKD';

    const formattedNumber =
      localAmount.toLocaleString(
        'en-US',
        {
          minimumFractionDigits:
            isHKD ? 0 : 2,
          maximumFractionDigits:
            isHKD ? 0 : 2,
        }
      );

    return `${symbol}${formattedNumber}`;
  };

  /*
- =========================================================
- COUNTRY
- =========================================================
   */

  const handleCountryChange = (
    country: string
  ) => {
    setForm((prev) => ({
      ...prev,
      country,
    }));

    const newCurrencyKey =
      COUNTRY_TO_CURRENCY[country];

    if (
      newCurrencyKey &&
      newCurrencyKey !== globalCurrency
    ) {
      setGlobalCurrency(newCurrencyKey);

      setAppliedCoupon(null);
      setCouponError(null);
    }
  };

  /*
- =========================================================
- NOTES
- =========================================================
   */

  const handleNotesChange = (
    e: ChangeEvent<HTMLTextAreaElement>
  ) => {
    const text = e.target.value;

    const words = text.trim()
      ? text.trim().split(/\s+/).length
      : 0;

    if (
      words <= 200 ||
      text.length < form.notes.length
    ) {
      setForm((prev) => ({
        ...prev,
        notes: text,
      }));
    }
  };

  /*
- =========================================================
- PRODUCT HELPERS
- =========================================================
   */

  const getProductPriceUSD = (
    price?: number
  ) => {
    if (typeof price !== 'number') {
      return 0;
    }

    return price / 100;
  };

  const isInstructionItem = (
    item?: (typeof items)[0]
  ) => {
    if (!item?.product) {
      return false;
    }

    const product =
      item.product as any;

    const rawSection =
      product.section;

    const rawCategory =
      product.category;

    const rawName =
      product.name;

    const sectionStr =
      Array.isArray(rawSection)
        ? rawSection.join(' ')
        : String(
            rawSection || ''
          );

    const categoryStr =
      Array.isArray(rawCategory)
        ? rawCategory.join(' ')
        : String(
            rawCategory || ''
          );

    const nameStr =
      Array.isArray(rawName)
        ? rawName.join(' ')
        : String(
            rawName || ''
          );

    const section =
      sectionStr
        .trim()
        .toLowerCase();

    const category =
      categoryStr
        .trim()
        .toLowerCase();

    const name =
      nameStr
        .trim()
        .toLowerCase();

    return (
      section.includes(
        'instruction'
      ) ||
      category.includes(
        'instruction'
      ) ||
      name.includes(
        'instruction'
      )
    );
  };

  /*
- =========================================================
- SUBTOTAL (PER-UNIT LOCAL ROUNDING TO MATCH BACKEND)
- =========================================================
   */

  const normalizedSubtotalUSD =
    items.reduce(
      (acc, item) => {
        if (!item?.product) {
          return acc;
        }

        return (
          acc +
          getProductPriceUSD(
            item.product.price
          ) *
            (item.quantity || 1)
        );
      },
      0
    );

  const localSubtotalMinor =
    items.reduce(
      (acc, item) => {
        if (!item?.product) {
          return acc;
        }

        const unitLocal =
          calculateLocalAmount(
            getProductPriceUSD(
              item.product.price
            )
          );

        return (
          acc +
          Math.round(unitLocal * 100) *
            (item.quantity || 1)
        );
      },
      0
    );

  /*
- =========================================================
- PADDOCK POLYBAG GIFT ENTRY (COMES WITH PURCHASE)
- - Level 10+: 1x Random Polybag Gift
- - Level 15+: 2x Random Polybag Gifts
- =========================================================
   */

  const polybagGiftQty =
    !user
      ? 0
      : paddockDoublePolybagUnlocked
      ? 2
      : paddockPolybagUnlocked
      ? 1
      : 0;

  /*
- =========================================================
- COUPON
- =========================================================
   */

  const handleApplyCoupon = async (
    e: FormEvent
  ) => {
    e.preventDefault();

    setCouponError(null);

    const code =
      couponInput
        .trim()
        .toUpperCase();

    if (!code) {
      return;
    }

    if (code === paddockPromoCode) {
      if (!user) {
        setCouponError(
          `Please sign in and clear Level 20 in Eliminator Run to unlock ${paddockPromoCode}.`
        );
        return;
      }

      if (!paddockDiscountUnlocked) {
        setCouponError(
          `Clear Level 20 in Eliminator Run to unlock ${paddockPromoCode}.`
        );
        return;
      }
    }

    setIsValidatingCoupon(true);

    try {
      const {
        data,
        error,
      } = await supabase.functions.invoke(
        'validate-coupon',
        {
          body: {
            code,
          },
        }
      );

      const coupon =
        data?.coupon ?? null;

      if (
        error ||
        !coupon
      ) {
        setCouponError(
          'Invalid coupon code.'
        );

        return;
      }

      if (
        coupon.expires_at &&
        new Date(
          coupon.expires_at
        ) < new Date()
      ) {
        setCouponError(
          'This coupon has expired.'
        );

        return;
      }

      const couponCurrency = String(
        coupon.currency ?? ''
      )
        .trim()
        .toUpperCase();

      if (
        couponCurrency &&
        couponCurrency !== 'ALL' &&
        couponCurrency !== selectedCurrency
      ) {
        setCouponError(
          `This coupon is only valid for purchases in ${couponCurrency}.`
        );

        return;
      }

      const currentSubtotalLocal =
        localSubtotalMinor / 100;

      if (
        coupon.min_spend &&
        currentSubtotalLocal <
          coupon.min_spend
      ) {
        setCouponError(
          `Minimum order spend of ${symbol}${coupon.min_spend} required.`
        );

        return;
      }

      setAppliedCoupon({
        code: coupon.code,
        discountType:
          coupon.discount_type,
        discountValue:
          Number(
            coupon.discount_value
          ),
        currency:
          couponCurrency,
      });

      setCouponInput('');
    } catch (error) {
      console.error(
        'Coupon validation error:',
        error
      );

      setCouponError(
        'Failed to validate coupon.'
      );
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
  };

  /*
- =========================================================
- SUCCESS SCROLL
- =========================================================
   */

  useEffect(() => {
    if (status === 'success') {
      scrollToTop();
    }
  }, [status]);

  /*
- =========================================================
- ORDER STATUS LISTENER
- =========================================================
   */

  useEffect(() => {
    if (!orderId) {
      return;
    }

    const fetchOrderStatus =
      async () => {
        const {
          data,
        } = await supabase
          .from('orders')
          .select('status')
          .eq('id', orderId)
          .maybeSingle();

        if (data?.status) {
          setDbOrderStatus(
            data.status
          );
        }
      };

    fetchOrderStatus();

    const channel =
      supabase
        .channel(
          `order-status-${orderId}`
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'orders',
            filter: `id=eq.${orderId}`,
          },
          (payload) => {
            if (
              payload.new &&
              payload.new.status
            ) {
              setDbOrderStatus(
                payload.new.status
              );
            }
          }
        )
        .subscribe();

    return () => {
      supabase.removeChannel(
        channel
      );
    };
  }, [orderId]);

  /*
- =========================================================
- DISCOUNT
- =========================================================
   */

  let localDiscountMinor = 0;

  if (appliedCoupon) {
    if (
      appliedCoupon.discountType ===
      'percentage'
    ) {
      localDiscountMinor =
        Math.round(
          localSubtotalMinor *
            (appliedCoupon.discountValue /
              100)
        );
    } else {
      localDiscountMinor =
        Math.min(
          Math.round(
            appliedCoupon.discountValue *
              100
          ),
          localSubtotalMinor
        );
    }
  }

  const localTaxableMinor =
    Math.max(
      0,
      localSubtotalMinor -
        localDiscountMinor
    );

  /*
- =========================================================
- PHYSICAL ITEMS
- =========================================================
   */

  const basePhysicalSubtotalUSD =
    items.reduce(
      (acc, item) => {
        if (
          item?.product &&
          !isInstructionItem(item)
        ) {
          return (
            acc +
            getProductPriceUSD(
              item.product.price
            ) *
              (item.quantity || 1)
          );
        }

        return acc;
      },
      0
    );

  const hasPhysicalItems =
    items.some(
      (item) =>
        item?.product &&
        !isInstructionItem(item)
    );

  const isInstructionOnly =
    items.length > 0 &&
    items.every(
      (item) =>
        item?.product &&
        isInstructionItem(item)
    );

  /*
- =========================================================
- SHIPPING / TAX & FREE SHIPPING PROGRESS
- =========================================================
   */

  const freeShippingThresholdUSD =
    99;

  const isHongKong =
    form.country ===
    'Hong Kong';

  const remainingForFreeShippingUSD =
    Math.max(
      0,
      freeShippingThresholdUSD -
        basePhysicalSubtotalUSD
    );

  const freeShippingProgressPct =
    isHongKong ||
    basePhysicalSubtotalUSD >=
      freeShippingThresholdUSD
      ? 100
      : Math.min(
          100,
          Math.max(
            0,
            (basePhysicalSubtotalUSD /
              freeShippingThresholdUSD) *
              100
          )
        );

  const isFreeShippingUnlocked =
    isHongKong ||
    basePhysicalSubtotalUSD >=
      freeShippingThresholdUSD;

  const baseShippingUSD =
    isHongKong ||
    !hasPhysicalItems ||
    basePhysicalSubtotalUSD === 0 ||
    basePhysicalSubtotalUSD >=
      freeShippingThresholdUSD
      ? 0
      : 7.99;

  const localShippingMinor =
    baseShippingUSD === 0
      ? 0
      : Math.round(
          calculateLocalAmount(
            baseShippingUSD
          ) * 100
        );

  const localTaxMinor =
    Math.round(
      localTaxableMinor *
        taxRate
    );

  const localTotalMinor =
    Math.max(
      0,
      localTaxableMinor +
        localShippingMinor +
        localTaxMinor
    );

  const wordCount =
    form.notes.trim()
      ? form.notes
          .trim()
          .split(/\s+/)
          .length
      : 0;

  const getCheckoutSession =
    async () => {
      try {
        const {
          data,
          error,
        } = await supabase.auth.getSession();

        if (error) {
          console.warn(
            '[Checkout] getSession failed:',
            error
          );

          return null;
        }

        return data.session;
      } catch (error) {
        console.warn(
          '[Checkout] Unable to read auth session:',
          error
        );

        return null;
      }
    };

  const clearBrokenAuthSession =
    async () => {
      try {
        await supabase.auth.signOut({
          scope: 'local',
        });
      } catch (error) {
        console.warn(
          '[Checkout] Failed to clear broken auth session:',
          error
        );
      }
    };

  const parseFunctionError =
    async (
      funcError: any
    ) => {
      let message =
        funcError?.message ||
        'Failed to process order.';

      const statusCode =
        funcError?.context?.status;

      let retryAfter:
        | string
        | null = null;

      try {
        if (
          funcError?.context
            ?.headers?.get
        ) {
          retryAfter =
            funcError.context.headers.get(
              'Retry-After'
            );
        }
      } catch (_) {}

      try {
        if (
          funcError?.context &&
          typeof funcError
            .context
            .json === 'function'
        ) {
          const body =
            await funcError
              .context
              .json();

          if (body?.error) {
            message = body.error;
          } else if (
            body?.message
          ) {
            message =
              body.message;
          }
        }
      } catch (_) {}

      if (statusCode === 429) {
        if (retryAfter) {
          const seconds =
            Number(retryAfter);

          if (
            Number.isFinite(
              seconds
            )
          ) {
            const minutes =
              Math.max(
                1,
                Math.ceil(
                  seconds / 60
                )
              );

            message =
              `Too many checkout attempts. Please wait about ${minutes} minute${minutes === 1 ? '' : 's'} and try again.`;
          } else {
            message =
              'Too many checkout attempts. Please wait a few minutes and try again.';
          }
        } else {
          message =
            'Too many checkout attempts. Please wait a few minutes and try again.';
        }
      }

      const lowerMessage =
        String(
          message || ''
        ).toLowerCase();

      const isInvalidRefreshToken =
        lowerMessage.includes(
          'invalid refresh token'
        ) ||
        lowerMessage.includes(
          'refresh token not found'
        ) ||
        lowerMessage.includes(
          'refresh_token_not_found'
        );

      return {
        message,
        statusCode,
        isInvalidRefreshToken,
      };
    };

  /*
- =========================================================
- SUBMIT ORDER
- =========================================================
   */

  const handleSubmit = async (
    e: FormEvent
  ) => {
    e.preventDefault();

    if (submitLockRef.current) {
      return;
    }

    if (
      appliedCoupon?.code === paddockPromoCode &&
      (!user || !paddockDiscountUnlocked)
    ) {
      setAppliedCoupon(null);
      setCouponError(
        `Clear Level 20 in Eliminator Run to use ${paddockPromoCode}.`
      );
      setErrorMessage(
        `Coupon ${paddockPromoCode} requires clearing Level 20 in Eliminator Run.`
      );
      return;
    }

    submitLockRef.current = true;

    setStatus('submitting');
    setErrorMessage(null);

    const invalidItems =
      items.filter(
        (item) =>
          !item?.product
      );

    if (
      invalidItems.length > 0
    ) {
      submitLockRef.current =
        false;

      setStatus('idle');

      setErrorMessage(
        'Failed to fetch product details. Please refresh or remove invalid cart items.'
      );

      return;
    }

    const targetStatus =
      isInstructionOnly
        ? 'done'
        : isCashPayment
        ? 'paid'
        : 'pending';

    try {
      let activeSession =
        await getCheckoutSession();

      if (
        user &&
        !activeSession
      ) {
        console.warn(
          '[Checkout] React user exists but Supabase session is unavailable.'
        );

        await clearBrokenAuthSession();

        if (isCashPayment) {
          throw new Error(
            'Your admin session has expired. Please sign in again before creating a cash order.'
          );
        }

        activeSession = null;
      }

      const requestBody = {
        user_id:
          activeSession?.user?.id ??
          null,

        email:
          form.email.trim(),

        full_name:
          form.full_name.trim(),

        phone:
          form.phone.trim(),

        shipping_address:
          `${form.shipping_address.trim()}, ${form.city.trim()}, ${form.postal_code.trim()}`,

        city:
          form.city.trim(),

        postal_code:
          form.postal_code.trim(),

        country:
          form.country,

        currency:
          selectedCurrency,

        status:
          targetStatus,

        payment_method:
          isCashPayment
            ? 'cash'
            : 'stripe',

        notes:
          form.notes,

        coupon_code:
          appliedCoupon
            ? appliedCoupon.code
            : null,

        discount_amount:
          localDiscountMinor,

        paddock_polybag_gifts:
          polybagGiftQty,

        shipping:
          localShippingMinor,

        total_amount:
          localTotalMinor,

        items: items.map(
          (item) => {
            const prod =
              item.product as any;

            const colorName =
              item.selectedColor ||
              prod?.selectedColor ||
              null;

            return {
              product_id:
                prod?.id,

              product_name:
                prod?.name,

              selected_color:
                colorName,

              quantity:
                item.quantity,

              price:
                Math.round(
                  calculateLocalAmount(
                    getProductPriceUSD(
                      prod?.price
                    )
                  ) * 100
                ),
            };
          }
        ),
      };

      let data: any = null;
      let funcError: any = null;

      const firstAttempt =
        await supabase.functions.invoke(
          'create-order',
          {
            body:
              requestBody,
          }
        );

      data =
        firstAttempt.data;

      funcError =
        firstAttempt.error;

      if (funcError) {
        const parsed =
          await parseFunctionError(
            funcError
          );

        if (
          parsed.isInvalidRefreshToken
        ) {
          console.warn(
            '[Checkout] Invalid refresh token detected. Clearing local auth session.'
          );

          await clearBrokenAuthSession();

          if (isCashPayment) {
            throw new Error(
              'Your admin session has expired. Please sign in again before creating a cash order.'
            );
          }

          const retryBody = {
            ...requestBody,
            user_id: null,
          };

          const retry =
            await supabase.functions.invoke(
              'create-order',
              {
                body:
                  retryBody,
              }
            );

          data =
            retry.data;

          funcError =
            retry.error;
        }
      }

      if (funcError) {
        const parsed =
          await parseFunctionError(
            funcError
          );

        console.error(
          '[Checkout] create-order failed:',
          {
            status:
              parsed.statusCode,
            message:
              parsed.message,
          }
        );

        throw new Error(
          parsed.message ||
            'Failed to process order.'
        );
      }

      if (
        !data?.success
      ) {
        throw new Error(
          data?.error ||
            data?.message ||
            'Order creation failed.'
        );
      }

      if (
        isCashPayment ||
        localTotalMinor === 0
      ) {
        if (
          !data.order_id
        ) {
          throw new Error(
            'Order was created but no order reference was returned.'
          );
        }

        setOrderId(
          data.order_id
        );

        setDbOrderStatus(
          data.status ||
            targetStatus ||
            'paid'
        );

        scrollToTop();

        setStatus('success');

        clearCart();

        return;
      }

      if (
        typeof data.checkout_url !==
          'string' ||
        !data.checkout_url
      ) {
        throw new Error(
          'Stripe checkout URL was not returned.'
        );
      }

      window.location.assign(
        data.checkout_url
      );
    } catch (err: any) {
      console.error(
        '[Checkout] Order submission error:',
        err
      );

      setStatus('idle');

      submitLockRef.current =
        false;

      const rawMessage =
        String(
          err?.message || ''
        );

      const lowerMessage =
        rawMessage.toLowerCase();

      if (
        lowerMessage.includes(
          'invalid refresh token'
        ) ||
        lowerMessage.includes(
          'refresh token not found'
        ) ||
        lowerMessage.includes(
          'refresh_token_not_found'
        )
      ) {
        setErrorMessage(
          isCashPayment
            ? 'Your admin session has expired. Please sign in again before creating a cash order.'
            : 'Your login session expired. Please try checkout again.'
        );

        return;
      }

      if (
        lowerMessage.includes(
          'too many'
        ) ||
        lowerMessage.includes(
          'rate limit'
        ) ||
        lowerMessage.includes(
          '429'
        )
      ) {
        setErrorMessage(
          'Too many checkout attempts. Please wait a few minutes before trying again.'
        );

        return;
      }

      setErrorMessage(
        rawMessage ||
          'Failed to process order.'
      );
    }
  };

  /*
- =========================================================
- STRIPE RETURN LOADING
- =========================================================
   */

  if (
    isConfirmingStripeReturn &&
    status !== 'success'
  ) {
    return (
      <div className="bg-neutral-50 dark:bg-neutral-950 min-h-screen w-full flex items-center justify-center px-4 transition-none">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-neutral-300 dark:border-neutral-700 border-t-neutral-900 dark:border-t-white animate-spin mx-auto mb-5" />

          <p className="text-neutral-600 dark:text-neutral-400 text-sm">
            Confirming payment...
          </p>
        </div>
      </div>
    );
  }

  /*
- =========================================================
- SUCCESS
- =========================================================
   */

  if (
    status === 'success'
  ) {
    const isCompleted =
      dbOrderStatus === 'done';

    return (
      <div className="bg-neutral-50 dark:bg-neutral-950 min-h-screen flex flex-col justify-start items-center px-4 pb-12 pt-[calc(5rem+env(safe-area-inset-top)+2rem)] md:pt-[calc(7rem+env(safe-area-inset-top)+2rem)] transition-colors">
        <div className="max-w-md w-full text-center pt-8 md:pt-12">
          <div className="w-20 h-20 rounded-full bg-neutral-900 dark:bg-white flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-white dark:text-neutral-950" />
          </div>

          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-3">
            Order Confirmed!
          </h1>

          <div className="inline-flex items-center gap-2 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-4 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider mb-4">
            <span
              className={`w-2 h-2 rounded-full ${
                isCompleted
                  ? 'bg-emerald-500 animate-pulse'
                  : 'bg-indigo-500 animate-pulse'
              }`}
            />

            <span
              className={`font-bold ${
                isCompleted
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-indigo-600 dark:text-indigo-400'
              }`}
            >
              Status:{' '}
              {String(
                dbOrderStatus ||
                  'paid'
              ).toUpperCase()}
            </span>
          </div>

          <p className="text-neutral-600 dark:text-neutral-400 mb-2">
            {isCompleted
              ? 'Your order has been completed and processed!'
              : "Thank you for your purchase. We've received your order."}
          </p>

          {orderId && (
            <p className="text-neutral-500 text-sm mb-6">
              Order reference:{' '}
              <span className="text-neutral-800 dark:text-neutral-300 font-mono">
                {orderId
                  .slice(0, 8)
                  .toUpperCase()}
              </span>
            </p>
          )}

          {isCompleted && orderId && (
            <div className="mb-6 p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl space-y-3">
              <button
                type="button"
                onClick={handleDownloadInstruction}
                disabled={isDownloadingInstruction}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-neutral-950 font-bold text-sm uppercase tracking-wider rounded-full transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                {isDownloadingInstruction
                  ? 'Downloading...'
                  : 'Download Instruction Manual'}
              </button>

              {!user && (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Please download and save your file now before leaving this page.
                </p>
              )}

              {downloadError && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {downloadError}
                </p>
              )}
            </div>
          )}

          <Link
            to="/store"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-bold text-sm uppercase tracking-wider rounded-full hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all hover:scale-105"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  /*
- =========================================================
- EMPTY CART
- =========================================================
   */

  if (
    items.length === 0
  ) {
    return (
      <div className="bg-neutral-50 dark:bg-neutral-950 min-h-screen flex items-center justify-center px-4 transition-colors">
        <div className="max-w-md text-center">
          <div className="w-20 h-20 rounded-full bg-neutral-200 dark:bg-neutral-900 flex items-center justify-center mx-auto mb-6">
            <ShoppingBag className="w-8 h-8 text-neutral-500 dark:text-neutral-600" />
          </div>

          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">
            Your cart is empty
          </h1>

          <p className="text-neutral-600 dark:text-neutral-400 mb-8">
            Add some kits to your cart before checking out.
          </p>

          <Link
            to="/store"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-bold text-sm uppercase tracking-wider rounded-xl hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all hover:scale-105"
          >
            Browse the Store
          </Link>
        </div>
      </div>
    );
  }

  /*
- =========================================================
- CHECKOUT UI
- =========================================================
   */

  return (
    <div className="bg-neutral-50 dark:bg-neutral-950 min-h-screen transition-colors pt-20 md:pt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          type="button"
          onClick={() =>
            navigate('/store')
          }
          className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors mb-6 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />

          Continue Shopping
        </button>

        <h1 className="text-3xl md:text-4xl font-bold text-neutral-900 dark:text-white tracking-tight mb-8">
          Checkout
        </h1>

        {errorMessage && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3 text-red-600 dark:text-red-400 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />

            <span>
              {errorMessage}
            </span>
          </div>
        )}

        <form
          id="checkout-form"
          onSubmit={handleSubmit}
          className="flex flex-col lg:grid lg:grid-cols-2 gap-8 items-start"
        >
          <div className="w-full space-y-6 order-1">
            {/* CONTACT */}

            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm dark:shadow-none">
              <h2 className="text-neutral-900 dark:text-white font-bold text-lg mb-4">
                Contact Information
              </h2>

              <div className="space-y-4">
                <input
                  required
                  type="email"
                  placeholder="Email address"
                  value={form.email}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      email: e.target.value,
                    })
                  }
                  style={{
                    fontSize: '16px',
                  }}
                  className={
                    inputClass
                  }
                />

                <input
                  required
                  type="tel"
                  placeholder="Phone number"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      phone: e.target.value,
                    })
                  }
                  style={{
                    fontSize: '16px',
                  }}
                  className={
                    inputClass
                  }
                />

                <input
                  required
                  type="text"
                  placeholder="Full name"
                  value={
                    form.full_name
                  }
                  onChange={(e) =>
                    setForm({
                      ...form,
                      full_name:
                        e.target.value,
                    })
                  }
                  style={{
                    fontSize: '16px',
                  }}
                  className={
                    inputClass
                  }
                />
              </div>
            </div>

            {/* SHIPPING */}

            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm dark:shadow-none">
              <h2 className="text-neutral-900 dark:text-white font-bold text-lg mb-4">
                Shipping Address
              </h2>

              <div className="space-y-4">
                <input
                  required
                  type="text"
                  placeholder="Street address"
                  value={
                    form.shipping_address
                  }
                  onChange={(e) =>
                    setForm({
                      ...form,
                      shipping_address:
                        e.target.value,
                    })
                  }
                  style={{
                    fontSize: '16px',
                  }}
                  className={
                    inputClass
                  }
                />

                <div className="grid grid-cols-2 gap-4">
                  <input
                    required
                    type="text"
                    placeholder="City"
                    value={form.city}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        city: e.target.value,
                      })
                    }
                    style={{
                      fontSize: '16px',
                    }}
                    className={
                      inputClass
                    }
                  />

                  <input
                    required
                    type="text"
                    placeholder="Postal code"
                    value={
                      form.postal_code
                    }
                    onChange={(e) =>
                      setForm({
                        ...form,
                        postal_code:
                          e.target.value,
                      })
                    }
                    style={{
                      fontSize: '16px',
                    }}
                    className={
                      inputClass
                    }
                  />
                </div>

                <select
                  value={form.country}
                  onChange={(e) =>
                    handleCountryChange(
                      e.target.value
                    )
                  }
                  style={{
                    fontSize: '16px',
                  }}
                  className={
                    inputClass +
                    ' cursor-pointer'
                  }
                >
                  {Object.keys(
                    COUNTRY_CONFIG
                  ).map(
                    (country) => (
                      <option
                        key={country}
                        value={
                          country
                        }
                      >
                        {country}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            {/* NOTES */}

            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm dark:shadow-none">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-neutral-900 dark:text-white font-bold text-lg">
                  Order Notes (Optional)
                </h2>

                <span className="text-xs text-neutral-500 font-mono">
                  {wordCount} / 200
                  words
                </span>
              </div>

              <textarea
                rows={3}
                placeholder="Delivery instructions, gift notes, wheel setup, etc."
                value={form.notes}
                onChange={
                  handleNotesChange
                }
                style={{
                  fontSize: '16px',
                }}
                className={
                  inputClass +
                  ' resize-none'
                }
              />
            </div>

            {/* PAYMENT */}

            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm dark:shadow-none">
              <div className="flex items-center gap-2 mb-4">
                {isCashPayment ? (
                  <Banknote className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <CreditCard className="w-5 h-5 text-neutral-900 dark:text-white" />
                )}

                <h2 className="text-neutral-900 dark:text-white font-bold text-lg">
                  {isCashPayment
                    ? 'Payment (Cash on Store)'
                    : 'Payment'}
                </h2>
              </div>

              {isCashPayment ? (
                <div className="flex items-center gap-3 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
                  <Banknote className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />

                  <p className="text-emerald-700 dark:text-emerald-300 text-sm font-medium">
                    Store Cash Payment
                    detected. Stripe
                    checkout will be
                    bypassed.
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-3 p-4 bg-neutral-100 dark:bg-neutral-950 rounded-xl border border-neutral-200 dark:border-neutral-800">
                  <Lock className="w-5 h-5 text-neutral-500" />

                  <p className="text-neutral-600 dark:text-neutral-400 text-sm">
                    Secure checkout
                    powered by Stripe.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* =================================================
              ORDER SUMMARY
              ================================================= */}

          <div
            className="
              w-full
              order-2
              lg:sticky
              lg:top-36
              self-start
            "
          >
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 space-y-6 shadow-sm dark:shadow-none">
              <div className="flex justify-between items-center">
                <h2 className="text-neutral-900 dark:text-white font-bold text-lg">
                  Order Summary
                </h2>

                <div className="flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-mono text-xs px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-700/50">
                  <SelectedCountryFlag className="w-4 h-3 object-cover rounded-sm" />

                  <span>
                    {globalCurrency}
                  </span>
                </div>
              </div>

              {/* FREE SHIPPING PROGRESS BAR */}

              {hasPhysicalItems &&
                !isInstructionOnly && (
                  <div className="p-3.5 rounded-xl bg-neutral-100/80 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 font-medium text-neutral-700 dark:text-neutral-300">
                        <Truck
                          className={`w-4 h-4 flex-shrink-0 ${
                            isFreeShippingUnlocked
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        />

                        {isHongKong ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            Free shipping unlocked for Hong Kong!
                          </span>
                        ) : isFreeShippingUnlocked ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            You've unlocked FREE worldwide shipping!
                          </span>
                        ) : (
                          <span>
                            Add{' '}
                            <span className="font-bold text-neutral-900 dark:text-white">
                              {renderFormattedPrice(
                                remainingForFreeShippingUSD
                              )}
                            </span>{' '}
                            more for{' '}
                            <span className="font-semibold text-neutral-900 dark:text-white">
                              FREE shipping
                            </span>
                          </span>
                        )}
                      </div>

                      <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400 flex-shrink-0">
                        {Math.round(
                          freeShippingProgressPct
                        )}
                        %
                      </span>
                    </div>

                    <div className="w-full h-1.5 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ease-out ${
                          isFreeShippingUnlocked
                            ? 'bg-emerald-500'
                            : 'bg-neutral-900 dark:bg-white'
                        }`}
                        style={{
                          width: `${freeShippingProgressPct}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

              {/* ITEMS + UNLOCKED RANDOM POLYBAG GIFT ROW */}

              <div className="space-y-3 max-h-64 overflow-y-auto">
                {items.map(
                  (
                    item,
                    idx
                  ) => {
                    if (
                      !item?.product
                    ) {
                      return (
                        <div
                          key={idx}
                          className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-600 dark:text-red-400 text-xs"
                        >
                          Failed to
                          fetch
                          product
                          details
                        </div>
                      );
                    }

                    const prod =
                      item.product as any;

                    const unitPriceUSD =
                      getProductPriceUSD(
                        prod.price
                      );

                    const displayColorName =
                      item.selectedColor ||
                      prod.selectedColor;

                    const matchedColorObj =
                      (
                        prod.colors as any[]
                      )?.find(
                        (color) =>
                          color.name
                            ?.toLowerCase() ===
                          displayColorName?.toLowerCase()
                      );

                    const displayImage =
                      item.selectedImage ||
                      matchedColorObj?.thumbnail ||
                      matchedColorObj?.gallery?.[0] ||
                      prod.image_url;

                    return (
                      <div
                        key={`${prod.id}-${displayColorName || idx}`}
                        className="flex gap-3 items-center"
                      >
                        <div className="w-14 h-14 rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-800 flex-shrink-0">
                          <img
                            src={
                              displayImage
                            }
                            alt={
                              prod.name
                            }
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-neutral-900 dark:text-white text-sm font-semibold truncate">
                            {prod.name}
                          </p>

                          <p className="text-neutral-500 text-xs truncate">
                            Qty:{' '}
                            {
                              item.quantity
                            }{' '}
                            {displayColorName
                              ? `· Color: ${displayColorName}`
                              : ''}
                          </p>
                        </div>

                        <p className="text-neutral-900 dark:text-white text-sm font-bold flex-shrink-0">
                          {unitPriceUSD ===
                          0
                            ? 'Free'
                            : renderFormattedPrice(
                                unitPriceUSD *
                                  item.quantity
                              )}
                        </p>
                      </div>
                    );
                  }
                )}

                {polybagGiftQty > 0 && (
                  <div className="flex gap-3 items-center pt-2.5 border-t border-neutral-200/80 dark:border-neutral-800/80">
                    <div className="w-14 h-14 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
                      <Gift className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-neutral-900 dark:text-white text-sm font-semibold truncate">
                        Random Polybag Gift
                      </p>

                      <p className="text-neutral-500 text-xs truncate">
                        Qty: {polybagGiftQty} · Color: random
                      </p>
                    </div>

                    <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex-shrink-0">
                      Free
                    </span>
                  </div>
                )}
              </div>

              {/* COUPON */}

              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
                <label className="block text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                  Coupon Code
                </label>

                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-600 dark:text-emerald-400 text-sm">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4" />

                      <span className="font-mono font-bold">
                        {
                          appliedCoupon.code
                        }
                      </span>

                      <span className="text-xs">
                        (
                        {appliedCoupon.discountType ===
                        'percentage'
                          ? `${appliedCoupon.discountValue}% OFF`
                          : `-${formatLocalDirect(
                              localDiscountMinor /
                                100
                            )}`}
                        )
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={
                        removeCoupon
                      }
                      className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter promo code"
                      value={
                        couponInput
                      }
                      onChange={(e) =>
                        setCouponInput(
                          e.target.value
                        )
                      }
                      style={{
                        fontSize:
                          '16px',
                      }}
                      className="flex-1 px-3 py-2 bg-neutral-100 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-600 font-mono focus:outline-none focus:border-neutral-500 dark:focus:border-neutral-600 uppercase"
                    />

                    <button
                      type="button"
                      onClick={
                        handleApplyCoupon
                      }
                      disabled={
                        isValidatingCoupon ||
                        !couponInput.trim()
                      }
                      className="px-4 py-2 bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold text-xs rounded-xl hover:bg-neutral-300 dark:hover:bg-neutral-700 transition-colors disabled:opacity-50"
                    >
                      {isValidatingCoupon
                        ? 'Checking...'
                        : 'Apply'}
                    </button>
                  </div>
                )}

                {couponError && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {
                      couponError
                    }
                  </p>
                )}
              </div>

              {/* TOTALS */}

              <div className="space-y-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-600 dark:text-neutral-400">
                    Subtotal
                  </span>

                  <span className="text-neutral-900 dark:text-white">
                    {localSubtotalMinor ===
                    0
                      ? 'Free'
                      : formatLocalDirect(
                          localSubtotalMinor /
                            100
                        )}
                  </span>
                </div>

                {appliedCoupon && (
                  <div className="flex justify-between text-sm text-emerald-600 dark:text-emerald-400">
                    <span>
                      Discount (
                      {
                        appliedCoupon.code
                      }
                      )
                    </span>

                    <span>
                      -
                      {formatLocalDirect(
                        localDiscountMinor /
                          100
                      )}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-sm">
                  <span className="text-neutral-600 dark:text-neutral-400">
                    Shipping
                  </span>

                  <span className="text-neutral-900 dark:text-white">
                    {localShippingMinor ===
                    0
                      ? 'Free'
                      : formatLocalDirect(
                          localShippingMinor /
                            100
                        )}
                  </span>
                </div>

                <div className="flex justify-between text-sm">
                  <span className="text-neutral-600 dark:text-neutral-400">
                    Tax{' '}
                    {taxRate > 0
                      ? `(${taxRate * 100}%)`
                      : ''}
                  </span>

                  <span className="text-neutral-900 dark:text-white">
                    {taxRate === 0 ||
                    localTaxMinor === 0
                      ? 'Free'
                      : formatLocalDirect(
                          localTaxMinor /
                            100
                        )}
                  </span>
                </div>

                <div className="flex justify-between pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  <span className="text-neutral-900 dark:text-white font-bold">
                    Total
                  </span>

                  <span className="text-neutral-900 dark:text-white text-xl font-bold">
                    {localTotalMinor ===
                    0
                      ? 'Free'
                      : formatLocalDirect(
                          localTotalMinor /
                            100
                        )}
                  </span>
                </div>
              </div>

              {/* SUBMIT */}

              <button
                type="submit"
                form="checkout-form"
                disabled={
                  status ===
                  'submitting'
                }
                className={`flex items-center justify-center gap-2 w-full py-4 text-white dark:text-neutral-950 font-bold text-sm uppercase tracking-wider rounded-full transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 ${
                  isCashPayment
                    ? 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-white'
                    : 'bg-neutral-900 dark:bg-white hover:bg-neutral-800 dark:hover:bg-neutral-200'
                }`}
              >
                {status ===
                'submitting'
                  ? 'Processing...'
                  : isCashPayment
                  ? `Place Cash Order · ${formatLocalDirect(
                      localTotalMinor /
                        100
                    )}`
                  : localTotalMinor ===
                    0
                  ? 'Place Order · Free'
                  : `Place Order · ${formatLocalDirect(
                      localTotalMinor /
                        100
                    )}`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/*
- ===========================================================
- INPUT STYLE
- ===========================================================
 */

const inputClass =
  'w-full px-4 py-3 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 text-[16px] focus:outline-none focus:border-neutral-500 dark:focus:border-neutral-600 transition-colors';
