import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Product } from '@/lib/supabase';
import { useCart } from '@/lib/cart';
import { useCurrency } from '@/lib/currency';
import { Link } from '@/lib/router';
import { recordItemClick } from '@/lib/analytics';

export interface ProductColorOption {
  name?: string;
  label?: string;
  hex?: string;
  color?: string;
  color_hex?: string;
  code?: string;
  gallery?: string[];
  image_url?: string;
  thumbnail?: string;
}

type ExtendedProduct = Product & {
  exclusive?: boolean;
  compare_at_price?: number | null;
  badge_text?: string | null;
  stock_quantity?: number | null;
  colors?: ProductColorOption[] | string | null;
};

interface ProductCardProps {
  product: ExtendedProduct;
  isNew?: boolean;
  isReady?: boolean;
}

function PdfBadgeIcon({ className = 'w-7 h-7' }: { className?: string }) {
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

function XmlBadgeIcon({ className = 'w-7 h-7' }: { className?: string }) {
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

const FALLBACK_COLOR_NAMES: Record<string, string> = {
  red: '#DC2626',
  blue: '#38BDF8',
  'light blue': '#38BDF8',
  'dark blue': '#1D4ED8',
  green: '#16A34A',
  'lime green': '#65A30D',
  lime: '#84CC16',
  yellow: '#EAB308',
  orange: '#F97316',
  white: '#FFFFFF',
  black: '#18181B',
  grey: '#71717A',
  gray: '#71717A',
  'light grey': '#A1A1AA',
  'dark grey': '#3F3F46',
  silver: '#CBD5E1',
  gold: '#D97706',
  purple: '#9333EA',
  pink: '#EC4899',
  tan: '#D6C7A9',
  brown: '#78350F',
};

function normalizeHexColor(raw?: string, nameFallback?: string): string {
  if (raw && typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('#') || trimmed.startsWith('rgb') || trimmed.startsWith('hsl')) {
      return trimmed;
    }
    if (/^[0-9A-Fa-f]{3,8}$/.test(trimmed)) {
      return `#${trimmed}`;
    }
    const mappedFromRaw = FALLBACK_COLOR_NAMES[trimmed.toLowerCase()];
    if (mappedFromRaw) return mappedFromRaw;
  }

  if (nameFallback) {
    const lower = nameFallback.toLowerCase();
    if (FALLBACK_COLOR_NAMES[lower]) return FALLBACK_COLOR_NAMES[lower];
    for (const [key, val] of Object.entries(FALLBACK_COLOR_NAMES)) {
      if (lower.includes(key)) return val;
    }
  }

  return '#71717A';
}

// 確保任何顏色都優先取用 0.webp 作為 Card Thumbnail
function resolveColorThumbnail(item: ProductColorOption): string | undefined {
  if (item.thumbnail) return item.thumbnail;

  if (Array.isArray(item.gallery) && item.gallery.length > 0) {
    const zeroWebp = item.gallery.find(
      (url) => typeof url === 'string' && /\/0\.webp(\?.*)?$/i.test(url)
    );
    if (zeroWebp) return zeroWebp;

    const firstUrl = item.gallery[0];
    if (typeof firstUrl === 'string') {
      return firstUrl.replace(/\/[^/]+\.webp(\?.*)?$/i, '/0.webp$1');
    }
  }

  if (item.image_url) {
    return item.image_url.replace(/\/[^/]+\.webp(\?.*)?$/i, '/0.webp$1');
  }

  return undefined;
}

function parseColorOptions(rawColors: ExtendedProduct['colors']): Array<{
  name: string;
  hex: string;
  previewUrl?: string;
}> {
  if (!rawColors) return [];

  let parsed = rawColors;
  if (typeof rawColors === 'string') {
    try {
      parsed = JSON.parse(rawColors);
    } catch {
      return [];
    }
  }

  if (!Array.isArray(parsed)) return [];

  return parsed
    .filter((item): item is ProductColorOption => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const displayName = (item.name || item.label || 'Color').trim();
      const rawColorVal = item.hex || item.color || item.color_hex || item.code;
      return {
        name: displayName,
        hex: normalizeHexColor(rawColorVal, displayName),
        previewUrl: resolveColorThumbnail(item),
      };
    });
}

export default function ProductCard({
  product,
  isNew,
}: ProductCardProps) {
  const { addItem } = useCart();
  const { formatPrice } = useCurrency();
  const [selectedColorIndex, setSelectedColorIndex] = useState<number>(0);

  const isKit =
    product.section?.toLowerCase() === 'kits' ||
    product.section?.toLowerCase() === 'kit';

  const rawIsNew =
    isNew ??
    (product.is_new || product.isNew || false);

  const isExclusive = Boolean(product.exclusive);
  const price = Number(product.price);
  const compareAtPrice = product.compare_at_price ? Number(product.compare_at_price) : null;
  const customBadgeText = product.badge_text?.trim() || null;

  const stockQty =
    typeof product.stock_quantity === 'number'
      ? product.stock_quantity
      : undefined;

  const isPreOrder = Boolean(
    product.name?.toLowerCase().includes('pre-order') ||
    product.name?.toLowerCase().includes('preorder') ||
    product.slug?.toLowerCase().includes('pre-order') ||
    product.slug?.toLowerCase().includes('preorder') ||
    customBadgeText?.toLowerCase().includes('pre-order') ||
    customBadgeText?.toLowerCase().includes('preorder')
  );

  const isSoldOut =
    !product.in_stock || (stockQty !== undefined && stockQty <= 0);

  const isFree = price === 0;
  const hasDiscount = Boolean(!isFree && compareAtPrice && compareAtPrice > price);
  const discountPercent = hasDiscount && compareAtPrice
    ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
    : 0;

  const dynamicPreOrderLabel =
    isPreOrder && !isSoldOut && stockQty !== undefined && stockQty <= 3
      ? `PRE-ORDER · ${stockQty} LEFT`
      : null;

  const promoBadgeLabel = !isFree
    ? customBadgeText ||
      dynamicPreOrderLabel ||
      (discountPercent > 0 ? `SAVE ${discountPercent}%` : null)
    : null;

  /* Priority: SOLD OUT > FREE > PRE-ORDER / PROMO (Purple) > KITS EXCLUSIVE > NEW IN */
  const showSoldOutBadge = isSoldOut;
  const showFreeBadge = !showSoldOutBadge && isFree;
  const showPromoBadge = !showSoldOutBadge && !isFree && Boolean(promoBadgeLabel);
  const showExclusiveBadge = !showSoldOutBadge && !isFree && !showPromoBadge && isExclusive;
  const showNewBadge = !showSoldOutBadge && !isFree && !showPromoBadge && isKit && !isExclusive && rawIsNew;

  const isInstruction =
    product.section?.toLowerCase() === 'instructions' ||
    product.section?.toLowerCase() === 'instruction';

  // 解析 Supabase colors jsonb 欄位
  const colorSwatches = parseColorOptions(product.colors);
  const hasMultipleColors = colorSwatches.length > 1;
  const MAX_VISIBLE_SWATCHES = 4;
  const visibleSwatches = colorSwatches.slice(0, MAX_VISIBLE_SWATCHES);
  const remainingColorCount = Math.max(0, colorSwatches.length - MAX_VISIBLE_SWATCHES);

  const activeSwatch = colorSwatches[selectedColorIndex];
  const displayImage =
    hasMultipleColors && activeSwatch?.previewUrl
      ? activeSwatch.previewUrl
      : product.image_url;

  const productUrl =
    hasMultipleColors && activeSwatch && selectedColorIndex > 0
      ? `/product/${product.slug}?color=${encodeURIComponent(activeSwatch.name)}`
      : `/product/${product.slug}`;

  // 快速加入購物車（連同目前選中嘅顏色與該色縮圖一齊傳入）
  const handleQuickAdd = () => {
    if (isSoldOut) return;

    const chosenColorName = activeSwatch?.name;
    const chosenImage = displayImage;

    const itemPayload = chosenColorName
      ? {
          ...product,
          image_url: chosenImage,
          selectedColor: chosenColorName,
          selected_color: chosenColorName,
          color: chosenColorName,
        }
      : product;

    (addItem as (item: unknown, quantity?: number, color?: string) => void)(
      itemPayload,
      1,
      chosenColorName
    );
  };

  return (
    <div
      className="
        group
        relative
        bg-neutral-100
        dark:bg-[#111112]
        rounded-2xl
        overflow-hidden
        border
        border-neutral-200
        dark:border-neutral-800
        transition-all
        duration-400
        [@media(hover:hover)]:hover:border-neutral-300
        dark:[@media(hover:hover)]:hover:border-neutral-700
        [@media(hover:hover)]:hover:-translate-y-1
        shadow-none
        select-none
        flex
        flex-col
        h-full
      "
    >
      {/* IMAGE */}
      <Link
        to={productUrl}
        onClick={() =>
          void recordItemClick({
            itemId: product.id,
            itemName: product.name,
            itemSlug: product.slug,
            section: product.section,
          })
        }
        className="
          block
          relative
          overflow-hidden
          aspect-square
          bg-neutral-200
          dark:bg-neutral-800
          [-webkit-touch-callout:none]
          [-webkit-tap-highlight-color:transparent]
        "
      >
        <img
          src={displayImage}
          alt={product.name}
          onError={(e) => {
            if (e.currentTarget.src !== product.image_url) {
              e.currentTarget.src = product.image_url;
            }
          }}
          draggable={false}
          className={`
            w-full
            h-full
            object-cover
            transition-transform
            duration-700
            [@media(hover:hover)]:[.group:hover_&]:scale-110
            pointer-events-none
            select-none
            ${isSoldOut ? 'opacity-70' : ''}
          `}
        />

        {(showSoldOutBadge || showFreeBadge || showPromoBadge || showExclusiveBadge || showNewBadge) && (
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3">
            <span
              className={`
                relative
                overflow-hidden
                inline-flex
                items-center
                px-2
                py-0.5
                sm:px-3
                sm:py-1
                ${showSoldOutBadge || showFreeBadge || showPromoBadge || showExclusiveBadge ? 'text-white' : 'text-neutral-950'}
                text-[10px]
                sm:text-xs
                font-black
                uppercase
                tracking-wider
                rounded-full
                shadow-md
              `}
              style={{
                backgroundColor: showSoldOutBadge
                  ? '#52525B'
                  : showFreeBadge
                    ? '#F97316'
                    : showPromoBadge
                      ? '#9333EA'
                      : showExclusiveBadge
                        ? '#007AFF'
                        : '#D2FF00',
              }}
            >
              <span className="relative z-10">
                {showSoldOutBadge
                  ? isPreOrder
                    ? 'PRE-ORDER FULL'
                    : 'SOLD OUT'
                  : showFreeBadge
                    ? 'FREE'
                    : showPromoBadge
                      ? promoBadgeLabel
                      : showExclusiveBadge
                        ? 'KITS EXCLUSIVE'
                        : 'NEW IN'}
              </span>

              {showExclusiveBadge && (
                <span
                  aria-hidden="true"
                  className="
                    kits-exclusive-sweep
                    pointer-events-none
                    absolute
                    z-20
                    top-[-70%]
                    bottom-[-70%]
                    left-[-20%]
                    w-[8px]
                    rotate-[22deg]
                    bg-white
                  "
                />
              )}
            </span>
          </div>
        )}

        {/* PDF + XML BADGE FOR INSTRUCTIONS */}
        {isInstruction && (
          <div
            aria-label="Includes PDF and BrickLink XML"
            className="
              pointer-events-none
              absolute
              bottom-2
              right-2
              sm:bottom-3
              sm:right-3
              z-10
              flex
              items-center
              gap-1.5
              sm:gap-2
            "
          >
            <PdfBadgeIcon className="w-6 h-6 sm:w-8 sm:h-8 drop-shadow-[0_2px_6px_rgba(0,0,0,0.18)]" />
            <XmlBadgeIcon className="w-6 h-6 sm:w-8 sm:h-8 drop-shadow-[0_2px_6px_rgba(0,0,0,0.18)]" />
          </div>
        )}

        {/* BOX MOCKUP BADGE FOR KITS */}
        {isKit && (
          <div
            aria-label="Includes physical collector box"
            className="
              pointer-events-none
              absolute
              bottom-1.5
              right-1.5
              sm:bottom-2.5
              sm:right-2.5
              z-10
            "
          >
            <img
              src="/packaging_preview.png"
              alt="LCP.works Collector Box"
              draggable={false}
              className="w-14 h-10 sm:w-20 sm:h-14 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.22)] select-none"
            />
          </div>
        )}
      </Link>

      {/* CONTENT */}
      <div
        className="
          p-3
          sm:p-5
          flex
          flex-col
          flex-1
        "
      >
        <div>
          <Link
            to={productUrl}
            onClick={() =>
              void recordItemClick({
                itemId: product.id,
                itemName: product.name,
                itemSlug: product.slug,
                section: product.section,
              })
            }
            className="
              block
              [-webkit-tap-highlight-color:transparent]
            "
          >
            <div
              className="
                h-12
                sm:h-16
                flex
                items-start
              "
            >
              <h3
                className="
                  text-neutral-900
                  dark:text-white
                  font-bold
                  text-base
                  sm:text-xl
                  leading-tight
                  line-clamp-2
                "
              >
                {product.name}
              </h3>
            </div>
          </Link>

          <p
            className="
              hidden
              sm:block
              text-neutral-500
              dark:text-neutral-400
              text-xs
              sm:text-sm
              mt-1
              truncate
            "
          >
            {isInstruction
              ? product.theme
              : `${product.piece_count} Pieces · ${product.theme}`}
          </p>

          {/* 固定高度嘅色點區：確保無論有冇色點，成排卡片高度完全對齊 */}
          <div
            className="h-5 sm:h-6 flex items-center gap-2 mt-1.5 sm:mt-2"
            aria-label={
              hasMultipleColors
                ? `${colorSwatches.length} color options available`
                : undefined
            }
          >
            {hasMultipleColors && (
              <>
                {visibleSwatches.map((swatch, idx) => {
                  const isSelected = selectedColorIndex === idx;
                  return (
                    <button
                      key={`${swatch.name}-${idx}`}
                      type="button"
                      title={swatch.name}
                      aria-label={`Select ${swatch.name}`}
                      aria-pressed={isSelected}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedColorIndex(idx);
                      }}
                      className={`
                        inline-flex
                        items-center
                        justify-center
                        rounded-full
                        transition-all
                        duration-200
                        cursor-pointer
                        [@media(hover:hover)]:hover:scale-110
                        active:scale-95
                        focus:outline-none
                        flex-shrink-0
                        [-webkit-tap-highlight-color:transparent]
                        ${
                          isSelected
                            ? 'ring-2 ring-neutral-900 dark:ring-white ring-offset-1 ring-offset-neutral-100 dark:ring-offset-[#111112]'
                            : 'opacity-80 hover:opacity-100'
                        }
                      `}
                    >
                      <span
                        className="
                          block
                          w-3.5
                          h-3.5
                          sm:w-4
                          sm:h-4
                          rounded-full
                          border
                          border-black/25
                          dark:border-white/35
                          shadow-sm
                        "
                        style={{ backgroundColor: swatch.hex }}
                      />
                    </button>
                  );
                })}

                {remainingColorCount > 0 && (
                  <Link
                    to={`/product/${product.slug}`}
                    title={`+${remainingColorCount} more colors`}
                    className="
                      inline-flex
                      items-center
                      justify-center
                      h-3.5
                      sm:h-4
                      px-1.5
                      rounded-full
                      bg-neutral-200
                      dark:bg-neutral-800
                      border
                      border-neutral-300
                      dark:border-neutral-700
                      text-[9px]
                      sm:text-[10px]
                      font-bold
                      text-neutral-700
                      dark:text-neutral-300
                      leading-none
                      transition-transform
                      duration-200
                      [@media(hover:hover)]:hover:scale-110
                    "
                  >
                    +{remainingColorCount}
                  </Link>
                )}
              </>
            )}
          </div>
        </div>

        {/* PRICE + BUTTON */}
        <div
          className="
            flex
            items-center
            justify-between
            pt-2
            sm:pt-3
            gap-1
            sm:gap-2
            mt-auto
            min-h-[42px]
          "
        >
          <div className="relative flex-shrink-0 flex items-baseline sm:gap-1.5">
            <span
              className="
                text-neutral-900
                dark:text-white
                text-[13px]
                sm:text-lg
                font-bold
                tabular-nums
                tracking-tight
                sm:tracking-normal
                whitespace-nowrap
              "
            >
              {formatPrice(product.price)}
            </span>

            {hasDiscount && compareAtPrice && (
              <span
                className="
                  absolute
                  left-0
                  top-full
                  mt-0.5
                  sm:static
                  sm:mt-0
                  text-neutral-400
                  dark:text-neutral-500
                  text-[10px]
                  sm:text-sm
                  leading-none
                  line-through
                  font-medium
                  tabular-nums
                  whitespace-nowrap
                "
              >
                {formatPrice(compareAtPrice)}
              </span>
            )}
          </div>

          <div
            className="
              h-[36px]
              sm:h-[40px]
              flex
              items-center
              justify-end
              flex-shrink-0
            "
          >
            {!isSoldOut ? (
              <button
                onClick={handleQuickAdd}
                className={`
                  flex
                  items-center
                  justify-center
                  ${isPreOrder ? 'gap-0.5 px-2 py-1.5 text-[11px]' : 'gap-1 px-2.5 py-2 text-xs'}
                  sm:gap-1.5
                  sm:px-3.5
                  sm:py-2.5
                  sm:text-sm
                  bg-neutral-900
                  text-white
                  dark:bg-white
                  dark:text-neutral-950
                  font-bold
                  rounded-lg
                  [@media(hover:hover)]:hover:bg-neutral-800
                  dark:[@media(hover:hover)]:hover:bg-neutral-200
                  transition-all
                  [@media(hover:hover)]:hover:scale-105
                  active:scale-95
                  whitespace-nowrap
                  [-webkit-tap-highlight-color:transparent]
                `}
              >
                <Plus
                  className={`
                    ${isPreOrder ? 'w-3 h-3' : 'w-3.5 h-3.5'}
                    sm:w-4
                    sm:h-4
                    flex-shrink-0
                  `}
                />
                {isPreOrder ? 'Pre-Order' : 'Add'}
              </button>
            ) : (
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 whitespace-nowrap">
                Sold Out
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
