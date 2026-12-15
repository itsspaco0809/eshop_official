import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useCart } from '@/lib/cart';
import { useRouter } from '@/lib/router';
import { globalLenis } from '@/lib/lenis';
import {
  ChartBar as BarChart3,
  Users,
  Eye,
  DollarSign,
  ShoppingBag,
  UserCheck,
  UserX,
  Plus,
  PencilLine,
  Trash2,
  Copy,
  Check,
  Loader as Loader2,
  Package,
  FileCode,
  Upload,
  CircleAlert as AlertCircle,
  TriangleAlert as AlertTriangle,
  Calendar,
  ShieldAlert,
  ChevronDown,
  ArrowUpDown,
  ShoppingCart,
  MessageSquare,
  Layers,
  Image as ImageIcon,
  Search,
  MoreHorizontal,
  Gift,
  Trophy,
  RotateCcw,
  Tag,
  RefreshCw,
} from 'lucide-react';

export type ProductColor = {
  hex: string;
  name: string;
  gallery: string[];
  thumbnail: string;
};

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number | null;
  compare_at_price?: number | null;
  badge_text?: string | null;
  category: string | string[];
  theme: string;
  piece_count: number | null;
  image_url: string;
  gallery: string[];
  colors: ProductColor[] | string[] | null;
  stock_quantity: number | null;
  featured: boolean;
  in_stock: boolean;
  exclusive: boolean;
  rating: number;
  created_at: string;
  section: string;
}

export interface DigitalFile {
  id: string;
  product_id: string;
  source_type: string;
  file_path: string | null;
  external_url: string | null;
  file_name: string;
  color: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  status: string;
  email: string;
  full_name: string;
  phone?: string;
  shipping_address?: string;
  city?: string;
  postal_code?: string;
  country?: string;
  total?: number;
  amount?: number;
  currency?: string;
  download_count?: number;
  user_id?: string | null;
  visitor_id?: string | null;
  stripe_session_id?: string;
  notes?: string;
  coupon_code?: string;
  discount_amount?: number;
  polybag_gift_qty?: number;
  created_at?: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string | null;
  quantity: number;
  unit_price: number | null;
  price?: number | null;
  color?: string | null;
  selected_color?: string | null;
  created_at: string;
  image_url?: string;
  thumbnail?: string;
  products?: {
    image_url: string | null;
    category: unknown;
    colors?: ProductColor[] | null;
  } | null;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

export interface PaddockRewardRow {
  user_id: string;
  email: string | null;
  paddock_wins: number;
  polybag_claimed: boolean;
  polybag_claimed_qty: number;
  polybag_claimed_order_id: string | null;
  polybag_claimed_at: string | null;
  coupon_claimed: boolean;
  coupon_claimed_order_id: string | null;
  coupon_claimed_at: string | null;
  updated_at: string;
  created_at: string;
}

export type AdminTab =
  | 'analytics'
  | 'products'
  | 'digital_files'
  | 'orders'
  | 'rewards'
  | 'messages';

export type TimeRange =
  | 'realtime'
  | '1h'
  | '12h'
  | '24h'
  | '1d'
  | '7d'
  | '14d'
  | '30d'
  | '1m'
  | '3m'
  | '6m'
  | '1y';

const TIME_RANGE_OPTIONS: { id: TimeRange; label: string }[] = [
  { id: 'realtime', label: 'Realtime' },
  { id: '1h', label: '1 Hour' },
  { id: '12h', label: '12 Hours' },
  { id: '24h', label: '24 Hours' },
  { id: '1d', label: '1 Day' },
  { id: '7d', label: '7 Days' },
  { id: '14d', label: '14 Days' },
  { id: '30d', label: '30 Days' },
  { id: '1m', label: '1 Month' },
  { id: '3m', label: '3 Months' },
  { id: '6m', label: '6 Months' },
  { id: '1y', label: '1 Year' },
];

interface AnalyticsData {
  visitors: number;
  pageViews: number;
  revenue: number;
  paidOrders: number;
  payingBuyers: number;
}

interface ItemClickRate {
  id: string;
  type: 'store' | 'instructions' | 'custom_parts';
  name: string;
  slug: string;
  imageUrl: string | null;
  clicks: number;
  clickRate: number;
}

interface CartAddStatRow {
  productId: string;
  name: string;
  slug: string;
  section: string;
  imageUrl: string | null;
  uniqueUsers: number;
  addClicks: number;
  totalQuantity: number;
  variantsSummary: string;
}

interface ConfirmState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText: string;
  confirmVariant?: 'danger' | 'primary';
  onConfirm: () => void;
}

type ProductSortField = 'id' | 'name' | 'price' | 'category' | 'section' | 'stock_quantity';
type FileSortField = 'id' | 'product_id' | 'file_name' | 'color' | 'source_type' | 'file_path' | 'external_url';
type OrderSortField = 'id' | 'created_at' | 'user_id' | 'currency' | 'total' | 'status' | 'email';
type MessageSortField = 'id' | 'created_at' | 'name' | 'email' | 'subject';
const MAX_GAME_LEVEL = 30;

type RewardFilter = 'all' | 'unclaimed' | 'claimed' | 'lv20' | 'lv30';

interface ProductFormState {
  name: string;
  slug: string;
  description: string;
  price: number | '';
  compare_at_price: number | '';
  badge_text: string;
  category: string;
  theme: string;
  piece_count: number | '';
  image_url: string;
  gallery: string[];
  colors: ProductColor[];
  stock_quantity: number | '';
  featured: boolean;
  in_stock: boolean;
  exclusive: boolean;
  rating: number;
  created_at: string;
  section: string;
}

interface OrderFormState {
  user_id: string;
  visitor_id: string;
  stripe_session_id: string;
  currency: string;
  amount: number | '';
  download_count: number | '';
  email: string;
  full_name: string;
  phone: string;
  shipping_address: string;
  city: string;
  postal_code: string;
  country: string;
  status: string;
  coupon_code: string;
  discount_amount: number | '';
  notes: string;
}

const emptyProductForm: ProductFormState = {
  name: '',
  slug: '',
  description: '',
  price: '',
  compare_at_price: '',
  badge_text: '',
  category: 'Kits',
  theme: 'Custom',
  piece_count: '',
  image_url: '',
  gallery: [],
  colors: [],
  stock_quantity: 0,
  featured: false,
  in_stock: true,
  exclusive: false,
  rating: 5.0,
  created_at: '',
  section: 'kits',
};

const normalizeProductColors = (colors: Product['colors']): ProductColor[] => {
  if (!Array.isArray(colors)) return [];

  return colors
    .map((color) => {
      if (typeof color === 'string') {
        return {
          hex: '',
          name: color.trim(),
          gallery: [],
          thumbnail: '',
        };
      }

      return {
        hex: typeof color.hex === 'string' ? color.hex : '',
        name: typeof color.name === 'string' ? color.name : '',
        gallery: Array.isArray(color.gallery)
          ? color.gallery.filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
          : Array.isArray((color as ProductColor & { images?: string[] }).images)
            ? (color as ProductColor & { images?: string[] }).images!.filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
            : [],
        thumbnail: typeof color.thumbnail === 'string' ? color.thumbnail : '',
      };
    })
    .filter((color) => color.name || color.hex || color.thumbnail || color.gallery.length > 0);
};

const createEmptyProductColor = (): ProductColor => ({
  hex: '',
  name: '',
  gallery: [],
  thumbnail: '',
});

const emptyFileForm: Omit<DigitalFile, 'id' | 'created_at'> = {
  product_id: '',
  source_type: 'external_link',
  file_path: '',
  external_url: '',
  file_name: '',
  color: '',
};

const emptyOrderForm: OrderFormState = {
  user_id: '',
  visitor_id: '',
  stripe_session_id: '',
  currency: 'USD',
  amount: '',
  download_count: 0,
  email: '',
  full_name: '',
  phone: '',
  shipping_address: '',
  city: '',
  postal_code: '',
  country: '',
  status: 'pending',
  coupon_code: '',
  discount_amount: '',
  notes: '',
};

const TAB_ROUTES: Record<AdminTab, string> = {
  analytics: '/admin',
  products: '/admin/products',
  digital_files: '/admin/digital-products',
  orders: '/admin/ordersanditems',
  rewards: '/admin/rewards',
  messages: '/admin/messages',
};

export default function AdminPanel({ initialTab = 'analytics' }: { initialTab?: AdminTab }) {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const { refreshPaddockRewards } = useCart();
  const { navigate } = useRouter();

  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [timeRange, setTimeRange] = useState<TimeRange>('realtime');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Accordion Expand state for combined Order Items view
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});

  // Dropdown Menu State
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const closeFileMenu = () => {
      setOpenFileMenuId(null);
      setFileMenuPosition(null);
    };

    const handleFileMenuOutsideClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('[data-file-action-menu]')) {
        closeFileMenu();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeFileMenu();
    };

    const handleScroll = () => closeFileMenu();

    document.addEventListener('mousedown', handleFileMenuOutsideClick);
    document.addEventListener('keydown', handleEscape);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      document.removeEventListener('mousedown', handleFileMenuOutsideClick);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, []);

  const [, setSavedScrollPos] = useState<number>(0);

  // Sorting States
  const [productSort, setProductSort] = useState<{ field: ProductSortField; direction: 'asc' | 'desc' }>({
    field: 'name',
    direction: 'asc',
  });
  const [fileSort, setFileSort] = useState<{ field: FileSortField; direction: 'asc' | 'desc' }>({
    field: 'color',
    direction: 'asc',
  });
  const [orderSort, setOrderSort] = useState<{ field: OrderSortField; direction: 'asc' | 'desc' }>({
    field: 'created_at',
    direction: 'desc',
  });
  const [messageSort, setMessageSort] = useState<{ field: MessageSortField; direction: 'asc' | 'desc' }>({
    field: 'created_at',
    direction: 'desc',
  });

  // Analytics State
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    visitors: 0,
    pageViews: 0,
    revenue: 0,
    paidOrders: 0,
    payingBuyers: 0,
  });
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [itemClickRates, setItemClickRates] = useState<ItemClickRate[]>([]);
  const [cartAddStats, setCartAddStats] = useState<CartAddStatRow[]>([]);

  // Products State
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productSearch, setProductSearch] = useState('');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<ProductFormState>(emptyProductForm);
  const [galleryInput, setGalleryInput] = useState('');
  const [isAddingProduct, setIsAddingProduct] = useState(false);

  // Digital Files State
  const [files, setFiles] = useState<DigitalFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [fileSearch, setFileSearch] = useState('');
  const [editingFileId, setEditingFileId] = useState<string | null>(null);
  const [fileForm, setFileForm] = useState(emptyFileForm);
  const [isAddingFile, setIsAddingFile] = useState(false);
  const [openFileMenuId, setOpenFileMenuId] = useState<string | null>(null);
  const [fileMenuPosition, setFileMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const [fileProductFilter, setFileProductFilter] = useState('');
  const [isFileProductPickerOpen, setIsFileProductPickerOpen] = useState(false);
  const [syncToCounterpartProduct, setSyncToCounterpartProduct] = useState(true);

  // Integrated Orders & Order Items State
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [orderSearch, setOrderSearch] = useState('');
  const [giftOrdersOnly, setGiftOrdersOnly] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [orderForm, setOrderForm] = useState<OrderFormState>(emptyOrderForm);
  const [isAddingOrder, setIsAddingOrder] = useState(false);

  // Game Rewards State
  const [rewards, setRewards] = useState<PaddockRewardRow[]>([]);
  const [loadingRewards, setLoadingRewards] = useState(true);
  const [rewardSearch, setRewardSearch] = useState('');
  const [rewardFilter, setRewardFilter] = useState<RewardFilter>('all');
  const [updatingRewardUserId, setUpdatingRewardUserId] = useState<string | null>(null);

  // Messages State
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [messageSearch, setMessageSearch] = useState('');

  // Shared Action & UI States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Modal State
  const [confirmModal, setConfirmModal] = useState<ConfirmState>({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    confirmVariant: 'primary',
    onConfirm: () => {},
  });

  useEffect(() => {
    if (globalLenis) {
      globalLenis.resize();
      globalLenis.scrollTo(0, { immediate: true });
    }

    const scrollingElement = document.scrollingElement || document.documentElement;
    scrollingElement.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  useEffect(() => {
    if (editingProductId || isAddingProduct || editingFileId || isAddingFile || editingOrderId || isAddingOrder) {
      window.scrollTo(0, 0);
    }
  }, [editingProductId, isAddingProduct, editingFileId, isAddingFile, editingOrderId, isAddingOrder]);

  const getItemImage = (item: OrderItem) => {
    const prod = item.products;
    const itemColor = item.color || item.selected_color;

    if (itemColor && Array.isArray(prod?.colors)) {
      const matchedColor = prod.colors.find((color) => {
        const colorName = typeof color === 'string' ? color : color?.name;
        return colorName?.trim().toLowerCase() === itemColor.trim().toLowerCase();
      });
      const thumbnail = typeof matchedColor === 'string' ? '' : matchedColor?.thumbnail;
      if (thumbnail) return thumbnail;
    }

    return prod?.image_url || item.thumbnail || item.image_url || null;
  };

  const getDigitalFileColor = (product: Product | undefined, colorName: string | null) => {
    if (!product || !colorName) return null;

    const normalizedTarget = colorName.trim().toLowerCase();
    if (!normalizedTarget) return null;

    return normalizeProductColors(product.colors).find(
      (color) => color.name.trim().toLowerCase() === normalizedTarget,
    ) || null;
  };

  const getColorContrastText = (hex: string) => {
    const normalized = hex.trim().replace('#', '');
    if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return '#171717';

    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62 ? '#171717' : '#ffffff';
  };

  const getDigitalFileThumbnail = (product: Product | undefined, colorName: string | null) => {
    const color = getDigitalFileColor(product, colorName);
    if (color?.thumbnail) return color.thumbnail;
    if (Array.isArray(color?.gallery) && color.gallery.length > 0) {
      const zeroWebp = color.gallery.find((url) => /\/0\.webp(\?.*)?$/i.test(url));
      return zeroWebp || color.gallery[0].replace(/\/[^/]+\.webp(\?.*)?$/i, '/0.webp$1');
    }
    return product?.image_url || null;
  };

  const digitalFileGroupCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    files.forEach((file) => {
      const key = `${file.product_id}::${(file.color || '').trim().toLowerCase()}`;
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [files]);

  const tabItems = [
    { id: 'analytics', label: 'Analytics', icon: BarChart3, count: null },
    { id: 'products', label: 'Products', icon: Package, count: products?.length ?? 0 },
    { id: 'digital_files', label: 'Digital Files', icon: FileCode, count: files?.length ?? 0 },
    { id: 'orders', label: 'Orders & Items', icon: ShoppingCart, count: orders?.length ?? 0 },
    { id: 'rewards', label: 'Game Rewards', icon: Gift, count: rewards?.length ?? 0 },
    { id: 'messages', label: 'Messages', icon: MessageSquare, count: messages?.length ?? 0 },
  ];

  const currentTab = tabItems.find((t) => t.id === activeTab) || tabItems[0];
  const CurrentIcon = currentTab.icon;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (confirmModal.isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [confirmModal.isOpen]);

  useEffect(() => {
    if (user && isAdmin) {
      fetchProducts();
      fetchFiles();
      fetchOrdersAndItems();
      fetchRewards();
      fetchMessages();
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (user && isAdmin && activeTab === 'analytics') {
      fetchAnalytics(timeRange);
    }
  }, [user, isAdmin, activeTab, timeRange]);

  const toggleOrderExpand = (orderId: string) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  const jumpToOrderDetails = (orderId: string) => {
    setActiveTab('orders');
    setGiftOrdersOnly(false);
    setOrderSearch(orderId.slice(0, 8));
    setExpandedOrders((prev) => ({ ...prev, [orderId]: true }));
    navigate('/admin/ordersanditems');
  };

  const handleProductSort = (field: ProductSortField) => {
    setProductSort((prev) => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleFileSort = (field: FileSortField) => {
    setFileSort((prev) => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleOrderSort = (field: OrderSortField) => {
    setOrderSort((prev) => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleMessageSort = (field: MessageSortField) => {
    setMessageSort((prev) => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const productById = useMemo(() => {
    const map: Record<string, Product> = {};
    products.forEach((product) => {
      map[product.id] = product;
    });
    return map;
  }, [products]);

  const counterpartProduct = useMemo(() => {
    if (!fileForm.product_id) return null;
    const current = productById[fileForm.product_id];
    if (!current) return null;

    const baseName = current.name.replace(/\s*\[Instruction\]\s*$/i, '').trim().toLowerCase();
    return (
      products.find((p) => {
        if (p.id === current.id) return false;
        const candidateBase = p.name.replace(/\s*\[Instruction\]\s*$/i, '').trim().toLowerCase();
        return candidateBase === baseName;
      }) || null
    );
  }, [fileForm.product_id, productById, products]);

  const filteredProductsForFilePicker = useMemo(() => {
    const q = fileProductFilter.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.section || '').toLowerCase().includes(q)
    );
  }, [products, fileProductFilter]);

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    if (!query) return products;
    return products.filter((product) =>
      product.name.toLowerCase().includes(query) ||
      product.slug.toLowerCase().includes(query)
    );
  }, [products, productSearch]);

  const filteredFiles = useMemo(() => {
    const query = fileSearch.trim().toLowerCase();
    if (!query) return files;
    return files.filter((file) => {
      const product = productById[file.product_id];
      const productName = product?.name || '';
      const productSlug = product?.slug || '';
      const colorName = file.color || '';
      const fileName = file.file_name || '';
      return (
        productName.toLowerCase().includes(query) ||
        productSlug.toLowerCase().includes(query) ||
        colorName.toLowerCase().includes(query) ||
        fileName.toLowerCase().includes(query)
      );
    });
  }, [files, fileSearch, productById]);

  const orderItemsByOrderId = useMemo(() => {
    const map: Record<string, OrderItem[]> = {};
    orderItems.forEach((item) => {
      if (!map[item.order_id]) map[item.order_id] = [];
      map[item.order_id].push(item);
    });
    return map;
  }, [orderItems]);

  const giftQtyByOrderId = useMemo(() => {
    const map: Record<string, number> = {};

    orderItems.forEach((item) => {
      const isGift = !item.product_id || item.product_name === 'Random Polybag Gift';
      if (isGift) {
        map[item.order_id] = (map[item.order_id] || 0) + (Number(item.quantity) || 0);
      }
    });

    orders.forEach((order) => {
      const fromOrder = Number(order.polybag_gift_qty ?? 0) || 0;
      if (fromOrder > (map[order.id] || 0)) {
        map[order.id] = fromOrder;
      }
    });

    rewards.forEach((r) => {
      if (r.polybag_claimed && r.polybag_claimed_order_id) {
        const fromReward = Number(r.polybag_claimed_qty ?? 0) || 1;
        if (fromReward > (map[r.polybag_claimed_order_id] || 0)) {
          map[r.polybag_claimed_order_id] = fromReward;
        }
      }
    });

    return map;
  }, [orderItems, orders, rewards]);

  const giftOrderCount = useMemo(() => {
    return orders.filter(
      (o) => (giftQtyByOrderId[o.id] || 0) > 0 || (o.coupon_code || '').toUpperCase() === 'GAME10'
    ).length;
  }, [orders, giftQtyByOrderId]);

  const filteredOrders = useMemo(() => {
    const query = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      const hasGiftOrGameCoupon =
        (giftQtyByOrderId[order.id] || 0) > 0 ||
        (order.coupon_code || '').toUpperCase() === 'GAME10';

      if (giftOrdersOnly && !hasGiftOrGameCoupon) {
        return false;
      }

      if (!query) return true;
      const accountLabel = order.user_id ? 'logged in' : 'guest';
      return (
        order.id.toLowerCase().includes(query) ||
        (order.email || '').toLowerCase().includes(query) ||
        (order.full_name || '').toLowerCase().includes(query) ||
        (order.coupon_code || '').toLowerCase().includes(query) ||
        (order.user_id || '').toLowerCase().includes(query) ||
        accountLabel.includes(query)
      );
    });
  }, [orders, orderSearch, giftOrdersOnly, giftQtyByOrderId]);

  const filteredRewards = useMemo(() => {
    const q = rewardSearch.trim().toLowerCase();
    return rewards.filter((row) => {
      const hasUnclaimedPolybag = row.paddock_wins >= 10 && !row.polybag_claimed;
      const hasUnclaimedCoupon = row.paddock_wins >= 20 && !row.coupon_claimed;

      if (rewardFilter === 'unclaimed' && !hasUnclaimedPolybag && !hasUnclaimedCoupon) {
        return false;
      }
      if (rewardFilter === 'claimed' && !row.polybag_claimed && !row.coupon_claimed) {
        return false;
      }
      if (rewardFilter === 'lv20' && row.paddock_wins < 20) {
        return false;
      }
      if (rewardFilter === 'lv30' && row.paddock_wins < MAX_GAME_LEVEL) {
        return false;
      }

      if (!q) return true;
      return (
        (row.email || '').toLowerCase().includes(q) ||
        row.user_id.toLowerCase().includes(q) ||
        (row.polybag_claimed_order_id || '').toLowerCase().includes(q) ||
        (row.coupon_claimed_order_id || '').toLowerCase().includes(q)
      );
    });
  }, [rewards, rewardSearch, rewardFilter]);

  const filteredMessages = useMemo(() => {
    const query = messageSearch.trim().toLowerCase();
    if (!query) return messages;
    return messages.filter((message) => message.email.toLowerCase().includes(query));
  }, [messages, messageSearch]);

  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      const valA = a[productSort.field] ?? 0;
      const valB = b[productSort.field] ?? 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        return productSort.direction === 'asc' ? valA - valB : valB - valA;
      }
      return productSort.direction === 'asc'
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [filteredProducts, productSort]);

  const sortedFiles = useMemo(() => {
    return [...filteredFiles].sort((a, b) => {
      const valA = a[fileSort.field] ?? '';
      const valB = b[fileSort.field] ?? '';
      return fileSort.direction === 'asc'
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [filteredFiles, fileSort]);

  const sortedOrders = useMemo(() => {
    return [...filteredOrders].sort((a, b) => {
      const valA = a[orderSort.field] ?? 0;
      const valB = b[orderSort.field] ?? 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        return orderSort.direction === 'asc' ? valA - valB : valB - valA;
      }
      return orderSort.direction === 'asc'
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [filteredOrders, orderSort]);

  const sortedMessages = useMemo(() => {
    return [...filteredMessages].sort((a, b) => {
      const valA = a[messageSort.field] ?? '';
      const valB = b[messageSort.field] ?? '';
      return messageSort.direction === 'asc'
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [filteredMessages, messageSort]);

  const getStartDateISO = (range: TimeRange): string => {
    const now = new Date();
    switch (range) {
      case 'realtime':
        now.setMinutes(now.getMinutes() - 5);
        break;
      case '1h':
        now.setHours(now.getHours() - 1);
        break;
      case '12h':
        now.setHours(now.getHours() - 12);
        break;
      case '24h':
        now.setHours(now.getHours() - 24);
        break;
      case '1d':
        now.setHours(0, 0, 0, 0);
        break;
      case '7d':
        now.setDate(now.getDate() - 7);
        break;
      case '14d':
        now.setDate(now.getDate() - 14);
        break;
      case '30d':
        now.setDate(now.getDate() - 30);
        break;
      case '1m':
        now.setMonth(now.getMonth() - 1);
        break;
      case '3m':
        now.setMonth(now.getMonth() - 3);
        break;
      case '6m':
        now.setMonth(now.getMonth() - 6);
        break;
      case '1y':
        now.setFullYear(now.getFullYear() - 1);
        break;
    }
    return now.toISOString();
  };

  const fetchAnalytics = async (range: TimeRange) => {
    setLoadingAnalytics(true);
    setActionError(null);

    try {
      const startDate = getStartDateISO(range);
      const batchSize = 1000;

      const pageViewRows: { visitor_id: string | null }[] = [];
      let pageViewFrom = 0;

      while (true) {
        const { data, error } = await supabase
          .from('page_views')
          .select('visitor_id')
          .gte('created_at', startDate)
          .order('created_at', { ascending: true })
          .range(pageViewFrom, pageViewFrom + batchSize - 1);

        if (error) throw error;
        if (!data || data.length === 0) break;

        pageViewRows.push(...data);
        if (data.length < batchSize) break;
        pageViewFrom += batchSize;
      }

      const totalPageViews = pageViewRows.length;
      const uniqueVisitors = new Set(
        pageViewRows.map((pv) => pv.visitor_id).filter(Boolean)
      ).size;

      const orderRows: {
        amount: number | null;
        total: number | null;
        user_id: string | null;
        visitor_id: string | null;
      }[] = [];
      let orderFrom = 0;

      while (true) {
        const { data, error } = await supabase
          .from('orders')
          .select('amount, total, user_id, visitor_id')
          .or('status.eq.paid,status.eq.done')
          .gte('created_at', startDate)
          .order('created_at', { ascending: true })
          .range(orderFrom, orderFrom + batchSize - 1);

        if (error) throw error;
        if (!data || data.length === 0) break;

        orderRows.push(...data);
        if (data.length < batchSize) break;
        orderFrom += batchSize;
      }

      const totalRevenue = orderRows.reduce((sum, order) => {
        const rawAmount = order.total ?? order.amount ?? 0;
        return sum + Number(rawAmount) / 100;
      }, 0);

      const totalOrders = orderRows.length;
      const uniqueBuyers = new Set(
        orderRows
          .map((order) => order.user_id || order.visitor_id)
          .filter(Boolean)
      ).size;

      const clickRows: {
        item_id: string;
        item_type: 'store' | 'instructions' | 'custom_parts';
        item_name: string;
        item_slug: string | null;
      }[] = [];
      let clickFrom = 0;

      while (true) {
        const { data, error } = await supabase
          .from('item_clicks')
          .select('item_id, item_type, item_name, item_slug')
          .gte('created_at', startDate)
          .order('created_at', { ascending: true })
          .range(clickFrom, clickFrom + batchSize - 1);

        if (error) throw error;
        if (!data || data.length === 0) break;

        clickRows.push(...data);
        if (data.length < batchSize) break;
        clickFrom += batchSize;
      }

      const cartAddRows: {
        product_id: string;
        product_title: string;
        variant: string | null;
        quantity: number;
        actor_key: string;
      }[] = [];
      let cartAddFrom = 0;

      while (true) {
        const { data, error } = await supabase
          .from('cart_add_events')
          .select('product_id, product_title, variant, quantity, actor_key')
          .gte('created_at', startDate)
          .order('created_at', { ascending: true })
          .range(cartAddFrom, cartAddFrom + batchSize - 1);

        if (error) throw error;
        if (!data || data.length === 0) break;

        cartAddRows.push(...data);
        if (data.length < batchSize) break;
        cartAddFrom += batchSize;
      }

      const { data: productRows, error: productsError } = await supabase
        .from('products')
        .select('id, name, slug, image_url, section');

      if (productsError) throw productsError;

      const productMap = new Map(
        (productRows ?? []).map((product) => [String(product.id), product])
      );

      const groupedClicks = new Map<string, ItemClickRate>();

      clickRows.forEach((click) => {
        const product = productMap.get(String(click.item_id));
        const key = `${click.item_type}:${click.item_id}`;
        const existing = groupedClicks.get(key);

        if (existing) {
          existing.clicks += 1;
          return;
        }

        groupedClicks.set(key, {
          id: String(click.item_id),
          type: click.item_type,
          name: product?.name || click.item_name || 'Unknown item',
          slug: product?.slug || click.item_slug || '',
          imageUrl: product?.image_url || null,
          clicks: 1,
          clickRate: 0,
        });
      });

      const calculatedClickRates = Array.from(groupedClicks.values())
        .map((item) => ({
          ...item,
          clickRate: totalPageViews > 0 ? (item.clicks / totalPageViews) * 100 : 0,
        }))
        .sort((a, b) => {
          if (b.clicks !== a.clicks) return b.clicks - a.clicks;
          return a.name.localeCompare(b.name);
        });

      const groupedCartAdds = new Map<
        string,
        {
          productId: string;
          name: string;
          slug: string;
          section: string;
          imageUrl: string | null;
          actors: Set<string>;
          addClicks: number;
          totalQuantity: number;
          variantCounts: Map<string, number>;
        }
      >();

      cartAddRows.forEach((row) => {
        const product = productMap.get(String(row.product_id));
        const name = product?.name || row.product_title || 'Unknown item';
        const key = `${String(row.product_id || '')}::${name}`;

        if (!groupedCartAdds.has(key)) {
          groupedCartAdds.set(key, {
            productId: String(row.product_id || ''),
            name,
            slug: product?.slug || '',
            section: product?.section || 'store',
            imageUrl: product?.image_url || null,
            actors: new Set<string>(),
            addClicks: 0,
            totalQuantity: 0,
            variantCounts: new Map<string, number>(),
          });
        }

        const entry = groupedCartAdds.get(key)!;
        if (row.actor_key) {
          entry.actors.add(row.actor_key);
        }
        entry.addClicks += 1;
        entry.totalQuantity += Number(row.quantity) || 1;

        if (row.variant) {
          const vKey = String(row.variant);
          entry.variantCounts.set(
            vKey,
            (entry.variantCounts.get(vKey) ?? 0) + (Number(row.quantity) || 1)
          );
        }
      });

      const calculatedCartAddStats: CartAddStatRow[] = Array.from(groupedCartAdds.values())
        .map((entry) => ({
          productId: entry.productId,
          name: entry.name,
          slug: entry.slug,
          section: entry.section,
          imageUrl: entry.imageUrl,
          uniqueUsers: entry.actors.size,
          addClicks: entry.addClicks,
          totalQuantity: entry.totalQuantity,
          variantsSummary:
            Array.from(entry.variantCounts.entries())
              .sort((a, b) => b[1] - a[1])
              .map(([vName, count]) => `${vName} (${count})`)
              .join(', ') || '—',
        }))
        .sort((a, b) => {
          if (b.uniqueUsers !== a.uniqueUsers) return b.uniqueUsers - a.uniqueUsers;
          if (b.addClicks !== a.addClicks) return b.addClicks - a.addClicks;
          return a.name.localeCompare(b.name);
        });

      setAnalytics({
        visitors: uniqueVisitors,
        pageViews: totalPageViews,
        revenue: parseFloat(totalRevenue.toFixed(2)),
        paidOrders: totalOrders,
        payingBuyers: uniqueBuyers,
      });
      setItemClickRates(calculatedClickRates);
      setCartAddStats(calculatedCartAddStats);
    } catch (error: any) {
      setItemClickRates([]);
      setCartAddStats([]);
      setActionError(`Analytics Fetch Error: ${error.message}`);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const fetchProducts = async () => {
    setLoadingProducts(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) setActionError(`Products Fetch Error: ${error.message}`);
    if (!error && data) setProducts(data as Product[]);
    setLoadingProducts(false);
  };

  const fetchFiles = async () => {
    setLoadingFiles(true);
    const { data, error } = await supabase
      .from('digital_files')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) setActionError(`Digital Files Fetch Error: ${error.message}`);
    if (!error && data) setFiles(data as DigitalFile[]);
    setLoadingFiles(false);
  };

  const fetchOrdersAndItems = async () => {
    setLoadingOrders(true);
    const { data: ordersData, error: ordersError } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    const { data: itemsData, error: itemsError } = await supabase
      .from('order_items')
      .select('*, products(colors, image_url, category)')
      .order('created_at', { ascending: false });

    if (ordersError) setActionError(`Orders Fetch Error: ${ordersError.message}`);
    if (itemsError) setActionError(`Order Items Fetch Error: ${itemsError.message}`);

    if (!ordersError && ordersData) setOrders(ordersData as Order[]);
    if (!itemsError && itemsData) setOrderItems(itemsData as OrderItem[]);
    setLoadingOrders(false);
  };

  const fetchRewards = async () => {
    setLoadingRewards(true);
    const { data, error } = await supabase
      .from('paddock_rewards')
      .select('*')
      .order('paddock_wins', { ascending: false })
      .order('updated_at', { ascending: false });

    if (error) setActionError(`Game Rewards Fetch Error: ${error.message}`);
    if (!error && data) setRewards(data as PaddockRewardRow[]);
    setLoadingRewards(false);
  };

  const fetchMessages = async () => {
    setLoadingMessages(true);
    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) setActionError(`Contact Messages Fetch Error: ${error.message}`);
    if (!error && data) setMessages(data as ContactMessage[]);
    setLoadingMessages(false);
  };

  const closeConfirmModal = () => {
    setConfirmModal((prev) => ({ ...prev, isOpen: false }));
  };

  // =========================================================
  // GAME REWARDS HANDLERS (Admin Control & Reset)
  // =========================================================

  const updateRewardRow = async (
    targetUserId: string,
    patch: Partial<PaddockRewardRow>,
    successMsg: string
  ) => {
    setActionError(null);
    setActionNotice(null);
    setUpdatingRewardUserId(targetUserId);

    const { error } = await supabase
      .from('paddock_rewards')
      .update({
        ...patch,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', targetUserId);

    if (error) {
      setActionError(`Reward Update Error: ${error.message}`);
    } else {
      await fetchRewards();
      if (user && targetUserId === user.id) {
        await refreshPaddockRewards();
      }
      setActionNotice(successMsg);
      setTimeout(() => setActionNotice(null), 4000);
    }

    setUpdatingRewardUserId(null);
  };

  const handleTogglePolybagClaimed = (row: PaddockRewardRow) => {
    const nextClaimed = !row.polybag_claimed;
    const defaultQty = row.paddock_wins >= 15 ? 2 : row.paddock_wins >= 10 ? 1 : 0;

    setConfirmModal({
      isOpen: true,
      title: nextClaimed ? 'Mark Polybag Gift as Sent' : 'Reset Polybag Gift',
      message: nextClaimed
        ? `Mark ${row.email || row.user_id} as having already received their Polybag gift? They will no longer get a free Polybag on future orders.`
        : `Reset Polybag gift status for ${row.email || row.user_id} back to UNCLAIMED? They will be able to receive ${defaultQty || 1}× Polybag gift on their next physical kit order.`,
      confirmText: nextClaimed ? 'Mark Sent' : 'Reset Polybag',
      confirmVariant: nextClaimed ? 'danger' : 'primary',
      onConfirm: async () => {
        closeConfirmModal();
        await updateRewardRow(
          row.user_id,
          nextClaimed
            ? {
                polybag_claimed: true,
                polybag_claimed_qty: defaultQty || 1,
                polybag_claimed_at: new Date().toISOString(),
              }
            : {
                polybag_claimed: false,
                polybag_claimed_qty: 0,
                polybag_claimed_order_id: null,
                polybag_claimed_at: null,
              },
          nextClaimed
            ? `Marked Polybag gift as sent for ${row.email || row.user_id.slice(0, 8)}.`
            : `Reset Polybag gift to UNCLAIMED for ${row.email || row.user_id.slice(0, 8)}.`
        );
      },
    });
  };

  const handleToggleCouponClaimed = (row: PaddockRewardRow) => {
    const nextClaimed = !row.coupon_claimed;

    setConfirmModal({
      isOpen: true,
      title: nextClaimed ? 'Mark GAME10 as Used' : 'Reset GAME10 Coupon',
      message: nextClaimed
        ? `Mark GAME10 (10% off) as already used for ${row.email || row.user_id}?`
        : `Reset GAME10 coupon for ${row.email || row.user_id} back to AVAILABLE? They will be able to use GAME10 once again at checkout.`,
      confirmText: nextClaimed ? 'Mark Used' : 'Reset GAME10',
      confirmVariant: nextClaimed ? 'danger' : 'primary',
      onConfirm: async () => {
        closeConfirmModal();
        await updateRewardRow(
          row.user_id,
          nextClaimed
            ? {
                coupon_claimed: true,
                coupon_claimed_at: new Date().toISOString(),
              }
            : {
                coupon_claimed: false,
                coupon_claimed_order_id: null,
                coupon_claimed_at: null,
              },
          nextClaimed
            ? `Marked GAME10 as used for ${row.email || row.user_id.slice(0, 8)}.`
            : `Reset GAME10 coupon to AVAILABLE for ${row.email || row.user_id.slice(0, 8)}.`
        );
      },
    });
  };

  const handleResetAllRewardsForUser = (row: PaddockRewardRow) => {
    setConfirmModal({
      isOpen: true,
      title: 'Reset Both Polybag & GAME10',
      message: `Reset both Polybag Gift and GAME10 coupon back to UNCLAIMED for ${row.email || row.user_id}? Their cleared levels (${row.paddock_wins}/${MAX_GAME_LEVEL}) will be preserved.`,
      confirmText: 'Reset All Rewards',
      confirmVariant: 'primary',
      onConfirm: async () => {
        closeConfirmModal();
        await updateRewardRow(
          row.user_id,
          {
            polybag_claimed: false,
            polybag_claimed_qty: 0,
            polybag_claimed_order_id: null,
            polybag_claimed_at: null,
            coupon_claimed: false,
            coupon_claimed_order_id: null,
            coupon_claimed_at: null,
          },
          `Reset all rewards to UNCLAIMED for ${row.email || row.user_id.slice(0, 8)}.`
        );
      },
    });
  };

  const handleChangePlayerWins = async (row: PaddockRewardRow, nextWins: number) => {
    const clamped = Math.max(0, Math.min(MAX_GAME_LEVEL, Math.floor(nextWins)));
    if (clamped === row.paddock_wins) return;
    await updateRewardRow(
      row.user_id,
      { paddock_wins: clamped },
      `Updated ${row.email || row.user_id.slice(0, 8)} progress to LV ${clamped}/${MAX_GAME_LEVEL}.`
    );
  };

  // Product Handlers
  const handleEditProduct = (product: Product) => {
    setActionError(null);
    setSavedScrollPos(window.scrollY);
    setEditingProductId(product.id);
    setIsAddingProduct(false);
    setProductForm({
      name: product.name,
      slug: product.slug,
      description: product.description || '',
      price: product.price ?? '',
      compare_at_price: product.compare_at_price ?? '',
      badge_text: product.badge_text || '',
      category: Array.isArray(product.category) ? product.category.join(', ') : (product.category || ''),
      theme: product.theme || '',
      piece_count: product.piece_count ?? '',
      image_url: product.image_url || '',
      gallery: product.gallery || [],
      colors: normalizeProductColors(product.colors),
      stock_quantity: product.stock_quantity ?? 0,
      featured: product.featured,
      in_stock: product.in_stock,
      exclusive: product.exclusive ?? false,
      rating: product.rating,
      created_at: product.created_at || '',
      section: product.section ?? '',
    });
    setGalleryInput((product.gallery || []).join(', '));
  };

  const updateProductColor = (index: number, field: keyof ProductColor, value: string | string[]) => {
    setProductForm((prev) => ({
      ...prev,
      colors: prev.colors.map((color, colorIndex) =>
        colorIndex === index ? { ...color, [field]: value } : color
      ),
    }));
  };

  const addProductColor = () => {
    setProductForm((prev) => ({
      ...prev,
      colors: [...prev.colors, createEmptyProductColor()],
    }));
  };

  const removeProductColor = (index: number) => {
    setProductForm((prev) => ({
      ...prev,
      colors: prev.colors.filter((_, colorIndex) => colorIndex !== index),
    }));
  };

  const setProductColorGallery = (index: number, value: string) => {
    updateProductColor(
      index,
      'gallery',
      value.split(',').map((url) => url.trim()).filter((url) => url.length > 0)
    );
  };

  const handleDuplicateProduct = async (product: Product) => {
    setActionError(null);
    setIsSubmitting(true);
    const duplicatedPayload = {
      name: `${product.name} (copy)`,
      slug: `${product.slug}-copy-${Date.now().toString().slice(-4)}`,
      description: product.description,
      price: product.price,
      compare_at_price: product.compare_at_price ?? null,
      badge_text: product.badge_text ?? null,
      category: product.category,
      theme: product.theme,
      piece_count: product.piece_count,
      image_url: product.image_url,
      gallery: product.gallery,
      colors: product.colors,
      stock_quantity: product.stock_quantity,
      featured: product.featured,
      in_stock: product.in_stock,
      exclusive: product.exclusive ?? false,
      rating: product.rating,
      section: product.section,
    };

    const { error } = await supabase.from('products').insert([duplicatedPayload]);
    if (error) setActionError(`Duplicate Product Error: ${error.message}`);
    else {
      await fetchProducts();
    }
    setIsSubmitting(false);
  };

  const handleSaveProduct = () => {
    const actionText = isAddingProduct ? 'create this new product' : 'save changes to this product';
    setConfirmModal({
      isOpen: true,
      title: isAddingProduct ? 'Create Product' : 'Save Changes',
      message: `Are you sure you want to ${actionText}?`,
      confirmText: 'Save Product',
      confirmVariant: 'primary',
      onConfirm: async () => {
        closeConfirmModal();
        setActionError(null);
        setIsSubmitting(true);
        const galleryArray = galleryInput
          .split(',')
          .map((url) => url.trim())
          .filter((url) => url.length > 0);

        const { created_at: _createdAt, ...editableProductFields } = productForm;
        const categoryArray = productForm.category
          .split(',')
          .map((value) => value.trim())
          .filter((value) => value.length > 0);

        const payload = {
          ...editableProductFields,
          category: categoryArray,
          price: productForm.price === '' ? null : Number(productForm.price),
          compare_at_price: productForm.compare_at_price === '' ? null : Number(productForm.compare_at_price),
          badge_text: productForm.badge_text.trim() || null,
          piece_count: productForm.piece_count === '' ? null : Number(productForm.piece_count),
          stock_quantity: productForm.stock_quantity === '' ? null : Number(productForm.stock_quantity),
          gallery: galleryArray,
          colors: productForm.colors
            .map((color) => ({
              hex: color.hex.trim(),
              name: color.name.trim(),
              gallery: color.gallery.filter((url) => url.trim().length > 0).map((url) => url.trim()),
              thumbnail: color.thumbnail.trim(),
            }))
            .filter((color) => color.name || color.hex || color.thumbnail || color.gallery.length > 0),
        };

        if (isAddingProduct) {
          const { error } = await supabase.from('products').insert([payload]);
          if (error) setActionError(`Create Product Error: ${error.message}`);
          else {
            await fetchProducts();
            cancelProductForm();
          }
        } else if (editingProductId) {
          const { error } = await supabase.from('products').update(payload).eq('id', editingProductId);
          if (error) setActionError(`Update Product Error: ${error.message}`);
          else {
            await fetchProducts();
            cancelProductForm();
          }
        }
        setIsSubmitting(false);
      },
    });
  };

  const handleDeleteProduct = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Product',
      message: 'Are you sure you want to delete this product? This action cannot be undone.',
      confirmText: 'Delete',
      confirmVariant: 'danger',
      onConfirm: async () => {
        closeConfirmModal();
        setActionError(null);
        setIsSubmitting(true);
        const { error } = await supabase.from('products').delete().eq('id', id);
        if (error) setActionError(`Delete Product Error: ${error.message}`);
        else {
          if (editingProductId === id) cancelProductForm();
          await fetchProducts();
        }
        setIsSubmitting(false);
      },
    });
  };

  const cancelProductForm = () => {
    setEditingProductId(null);
    setIsAddingProduct(false);
    setProductForm(emptyProductForm);
    setGalleryInput('');
  };

  // Digital File Handlers
  const handleEditFile = (file: DigitalFile) => {
    setActionError(null);
    setSavedScrollPos(window.scrollY);
    setEditingFileId(file.id);
    setIsAddingFile(false);
    setIsFileProductPickerOpen(false);
    setFileProductFilter('');
    setFileForm({
      product_id: file.product_id || '',
      source_type: file.source_type || 'external_link',
      file_path: file.file_path || '',
      external_url: file.external_url || '',
      file_name: file.file_name || '',
      color: file.color || '',
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFile(true);
    setActionError(null);

    const filePath = `digital-assets/${Date.now()}_${file.name}`;
    const { error: uploadError } = await supabase.storage.from('digital_files').upload(filePath, file);

    if (uploadError) {
      setActionError(`File Upload Failed: ${uploadError.message}`);
    } else {
      setFileForm((prev) => ({
        ...prev,
        file_path: filePath,
        file_name: prev.file_name || file.name,
        source_type: 'storage_path',
      }));
    }
    setUploadingFile(false);
  };

  const handleDuplicateFile = async (file: DigitalFile) => {
    setActionError(null);
    setIsSubmitting(true);
    const duplicatedPayload = {
      product_id: file.product_id,
      source_type: file.source_type,
      file_path: file.file_path,
      external_url: file.external_url,
      file_name: `${file.file_name} (copy)`,
      color: file.color || null,
    };

    const { error } = await supabase.from('digital_files').insert([duplicatedPayload]);
    if (error) setActionError(`Duplicate File Error: ${error.message}`);
    else {
      await fetchFiles();
    }
    setIsSubmitting(false);
  };

  const handleSaveFile = () => {
    if (!fileForm.product_id) {
      setActionError('Please select a valid product for this digital file.');
      return;
    }

    const shouldAlsoSync = isAddingFile && syncToCounterpartProduct && Boolean(counterpartProduct);
    const actionText = isAddingFile
      ? shouldAlsoSync
        ? `create this digital file for both "${productById[fileForm.product_id]?.name}" and "${counterpartProduct?.name}"`
        : 'create this digital file record'
      : 'save changes to this file record';

    setConfirmModal({
      isOpen: true,
      title: isAddingFile ? 'Create Digital File' : 'Save File Changes',
      message: `Are you sure you want to ${actionText}?`,
      confirmText: 'Save File',
      confirmVariant: 'primary',
      onConfirm: async () => {
        closeConfirmModal();
        setActionError(null);
        setIsSubmitting(true);

        if (isAddingFile) {
          const rowsToInsert = [
            {
              ...fileForm,
              color: fileForm.color?.trim() || null,
            },
          ];

          if (shouldAlsoSync && counterpartProduct) {
            rowsToInsert.push({
              ...fileForm,
              product_id: counterpartProduct.id,
              color: fileForm.color?.trim() || null,
            });
          }

          const { error } = await supabase.from('digital_files').insert(rowsToInsert);
          if (error) setActionError(`Create File Error: ${error.message}`);
          else {
            await fetchFiles();
            cancelFileForm();
          }
        } else if (editingFileId) {
          const { error } = await supabase
            .from('digital_files')
            .update({
              ...fileForm,
              color: fileForm.color?.trim() || null,
            })
            .eq('id', editingFileId);
          if (error) setActionError(`Update File Error: ${error.message}`);
          else {
            await fetchFiles();
            cancelFileForm();
          }
        }
        setIsSubmitting(false);
      },
    });
  };

  const handleDeleteFile = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Digital File',
      message: 'Are you sure you want to delete this file record? This action cannot be undone.',
      confirmText: 'Delete',
      confirmVariant: 'danger',
      onConfirm: async () => {
        closeConfirmModal();
        setActionError(null);
        setIsSubmitting(true);
        const { error } = await supabase.from('digital_files').delete().eq('id', id);
        if (error) setActionError(`Delete File Error: ${error.message}`);
        else {
          if (editingFileId === id) cancelFileForm();
          await fetchFiles();
        }
        setIsSubmitting(false);
      },
    });
  };

  const cancelFileForm = () => {
    setEditingFileId(null);
    setIsAddingFile(false);
    setIsFileProductPickerOpen(false);
    setFileProductFilter('');
    setFileForm(emptyFileForm);
  };

  // Integrated Order Handlers
  const handleEditOrder = (order: Order) => {
    setActionError(null);
    setSavedScrollPos(window.scrollY);
    setEditingOrderId(order.id);
    setIsAddingOrder(false);
    setOrderForm({
      user_id: order.user_id || '',
      visitor_id: order.visitor_id || '',
      stripe_session_id: order.stripe_session_id || '',
      currency: order.currency || 'USD',
      amount: order.total ?? order.amount ?? 0,
      download_count: order.download_count ?? 0,
      email: order.email || '',
      full_name: order.full_name || '',
      phone: order.phone || '',
      shipping_address: order.shipping_address || '',
      city: order.city || '',
      postal_code: order.postal_code || '',
      country: order.country || '',
      status: order.status || 'pending',
      coupon_code: order.coupon_code || '',
      discount_amount: order.discount_amount ?? '',
      notes: order.notes || '',
    });
  };

  const handleSaveOrder = () => {
    if (!editingOrderId) return;
    setConfirmModal({
      isOpen: true,
      title: 'Save Order Status',
      message: 'Are you sure you want to update this order?',
      confirmText: 'Save Changes',
      confirmVariant: 'primary',
      onConfirm: async () => {
        closeConfirmModal();
        setActionError(null);
        setIsSubmitting(true);

        const { error } = await supabase
          .from('orders')
          .update({
            status: orderForm.status,
            email: orderForm.email,
            full_name: orderForm.full_name,
            phone: orderForm.phone,
            shipping_address: orderForm.shipping_address,
            city: orderForm.city,
            postal_code: orderForm.postal_code,
            country: orderForm.country,
            total: orderForm.amount,
            notes: orderForm.notes,
          })
          .eq('id', editingOrderId);

        if (error) {
          setActionError(`Update Order Error: ${error.message}`);
        } else {
          await fetchOrdersAndItems();
          cancelOrderForm();
        }
        setIsSubmitting(false);
      },
    });
  };

  const handleDeleteOrder = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Order',
      message: 'Are you sure you want to delete this order? This action cannot be undone.',
      confirmText: 'Delete',
      confirmVariant: 'danger',
      onConfirm: async () => {
        closeConfirmModal();
        setActionError(null);
        setIsSubmitting(true);

        await supabase.from('order_items').delete().eq('order_id', id);

        const { error } = await supabase.from('orders').delete().eq('id', id);
        if (error) {
          setActionError(`Delete Order Error: ${error.message}`);
        } else {
          if (editingOrderId === id) cancelOrderForm();
          await fetchOrdersAndItems();
        }
        setIsSubmitting(false);
      },
    });
  };

  const handleDuplicateOrder = async (order: Order) => {
    setActionError(null);
    setIsSubmitting(true);

    const duplicatedPayload = {
      user_id: order.user_id || null,
      visitor_id: order.visitor_id || null,
      stripe_session_id: null,
      currency: order.currency || 'USD',
      total: order.total ?? order.amount ?? 0,
      download_count: order.download_count ?? 0,
      email: order.email || null,
      full_name: order.full_name || null,
      phone: order.phone || null,
      shipping_address: order.shipping_address || null,
      city: order.city || null,
      postal_code: order.postal_code || null,
      country: order.country || null,
      status: order.status || 'pending',
      coupon_code: order.coupon_code || null,
      discount_amount: order.discount_amount ?? 0,
      notes: order.notes || null,
    };

    const { data: newOrder, error: orderError } = await supabase
      .from('orders')
      .insert([duplicatedPayload])
      .select()
      .single();

    if (orderError) {
      setActionError(`Duplicate Order Error: ${orderError.message}`);
      setIsSubmitting(false);
      return;
    }

    const currentItems = orderItemsByOrderId[order.id] || [];
    if (currentItems.length > 0 && newOrder) {
      const duplicatedItems = currentItems.map((item) => ({
        order_id: newOrder.id,
        product_id: item.product_id,
        product_name: item.product_name,
        thumbnail: item.thumbnail || item.image_url,
        unit_price: item.unit_price ?? item.price,
        quantity: item.quantity,
        color: item.color || item.selected_color,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(duplicatedItems);

      if (itemsError) {
        setActionError(`Duplicate Items Error: ${itemsError.message}`);
      }
    }

    await fetchOrdersAndItems();
    setIsSubmitting(false);
  };

  const cancelOrderForm = () => {
    setEditingOrderId(null);
    setIsAddingOrder(false);
    setOrderForm(emptyOrderForm);
  };

  // Message Handlers
  const handleDeleteMessage = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Message',
      message: 'Are you sure you want to delete this message? This action cannot be undone.',
      confirmText: 'Delete',
      confirmVariant: 'danger',
      onConfirm: async () => {
        closeConfirmModal();
        setActionError(null);
        setIsSubmitting(true);
        const { error } = await supabase.from('contact_messages').delete().eq('id', id);
        if (error) setActionError(`Delete Message Error: ${error.message}`);
        else {
          await fetchMessages();
        }
        setIsSubmitting(false);
      },
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-neutral-600 dark:text-neutral-400">
        <Loader2 className="w-8 h-8 animate-spin mr-3 text-neutral-900 dark:text-white" />
        <span>Verifying admin permissions...</span>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl text-center space-y-4 shadow-sm">
        <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/80 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Access Denied</h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          You must be signed in with an authorized administrator account to access this page.
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-semibold rounded-lg text-sm hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
        >
          Return to Home
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-neutral-950 min-h-screen text-neutral-900 dark:text-neutral-100 transition-colors duration-200">
      {mounted && confirmModal.isOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-neutral-950/60 dark:bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-3">
              <div
                className={`p-2.5 rounded-full ${
                  confirmModal.confirmVariant === 'danger'
                    ? 'bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white">{confirmModal.title}</h3>
            </div>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">{confirmModal.message}</p>
            <div className="flex justify-end gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button
                onClick={closeConfirmModal}
                className="px-4 py-2 border border-neutral-200 dark:border-neutral-800 rounded-lg text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmModal.onConfirm}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  confirmModal.confirmVariant === 'danger'
                    ? 'bg-red-600 hover:bg-red-500 text-white'
                    : 'bg-neutral-900 dark:bg-white hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-neutral-950'
                }`}
              >
                {confirmModal.confirmText}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Header Banner */}
      <div className="pt-16 md:pt-20 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8 md:pt-16 md:pb-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Layers className="w-7 h-7 text-neutral-900 dark:text-white" />
                <h1 className="text-4xl md:text-5xl font-bold text-neutral-900 dark:text-white tracking-tight">Admin Panel</h1>
              </div>
              <p className="text-neutral-500 dark:text-neutral-400">
                Manage store analytics, database tables, orders, game rewards, and digital assets
              </p>
            </div>

            {/* Custom Dropdown Menu */}
            <div className="relative w-full sm:w-auto min-w-[240px]" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-full flex items-center justify-between gap-3 bg-white hover:bg-neutral-50 dark:bg-neutral-900/90 dark:hover:bg-neutral-900 text-neutral-900 dark:text-white font-medium px-4 py-3 rounded-2xl border border-neutral-200 dark:border-neutral-800/80 shadow-sm dark:shadow-lg transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <CurrentIcon className="w-4 h-4 text-neutral-600 dark:text-neutral-300" />
                  <span className="text-sm">
                    {currentTab.label}
                    {currentTab.count !== null && ` (${currentTab.count})`}
                  </span>
                </div>
                <ChevronDown className={`w-4 h-4 text-neutral-500 dark:text-neutral-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isDropdownOpen && (
                <div className="absolute right-0 left-0 sm:left-auto sm:w-64 mt-2 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-800/90 rounded-2xl shadow-xl dark:shadow-2xl py-2 z-50 divide-y divide-neutral-100 dark:divide-neutral-800/60 overflow-hidden">
                  <div className="px-3.5 py-2">
                    <span className="text-[10px] font-semibold tracking-wider text-neutral-400 dark:text-neutral-500 uppercase block">
                      Database Views
                    </span>
                  </div>

                  <div className="py-1">
                    {tabItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;

                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveTab(item.id as AdminTab);
                            setActionError(null);
                            setActionNotice(null);
                            setIsDropdownOpen(false);
                            navigate(TAB_ROUTES[item.id as AdminTab]);
                          }}
                          className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm transition-colors text-left ${
                            isActive
                              ? 'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-900 dark:text-white font-medium'
                              : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800/50 dark:hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Icon className={`w-4 h-4 ${isActive ? 'text-neutral-900 dark:text-white' : 'text-neutral-500 dark:text-neutral-400'}`} />
                            <span>{item.label}</span>
                          </div>
                          {item.count !== null && (
                            <span className="text-xs text-neutral-400 dark:text-neutral-500 font-mono">
                              {item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {actionError && (
          <div className="flex items-center gap-2 p-4 mb-6 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-600 dark:text-red-400" />
            <span>{actionError}</span>
          </div>
        )}

        {actionNotice && (
          <div className="flex items-center gap-2 p-4 mb-6 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-700 dark:text-emerald-300 text-sm">
            <Check className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{actionNotice}</span>
          </div>
        )}

        {/* ANALYTICS TAB */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 rounded-2xl shadow-sm">
              <div className="flex items-center gap-2 text-neutral-700 dark:text-neutral-300 text-sm font-medium shrink-0">
                <Calendar className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                <span>Time Period:</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                {TIME_RANGE_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setTimeRange(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      timeRange === item.id
                        ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950'
                        : 'bg-neutral-100 dark:bg-neutral-950 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white border border-neutral-200 dark:border-neutral-800'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {loadingAnalytics ? (
              <div className="p-12 flex justify-center text-neutral-500 dark:text-neutral-400">
                <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading Supabase Analytics...
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 rounded-2xl space-y-3 shadow-sm">
                    <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
                      <span className="text-xs uppercase font-medium tracking-wider">Unique Visitors</span>
                      <div className="p-2 bg-indigo-50 dark:bg-neutral-950 rounded-lg border border-indigo-100 dark:border-neutral-800">
                        <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      </div>
                    </div>
                    <div className="text-3xl font-bold">{analytics.visitors.toLocaleString()}</div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Unique visitor sessions tracked via Supabase</p>
                  </div>

                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 rounded-2xl space-y-3 shadow-sm">
                    <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
                      <span className="text-xs uppercase font-medium tracking-wider">Page Views</span>
                      <div className="p-2 bg-cyan-50 dark:bg-neutral-950 rounded-lg border border-cyan-100 dark:border-neutral-800">
                        <Eye className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                      </div>
                    </div>
                    <div className="text-3xl font-bold">{analytics.pageViews.toLocaleString()}</div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Live view logs recorded in page_views</p>
                  </div>

                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 rounded-2xl space-y-3 shadow-sm">
                    <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
                      <span className="text-xs uppercase font-medium tracking-wider">Total Revenue</span>
                      <div className="p-2 bg-emerald-50 dark:bg-neutral-950 rounded-lg border border-emerald-100 dark:border-neutral-800">
                        <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      </div>
                    </div>
                    <div className="text-3xl font-bold">${analytics.revenue.toLocaleString()}</div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Sum of paid orders in selected period</p>
                  </div>

                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 rounded-2xl space-y-3 shadow-sm">
                    <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
                      <span className="text-xs uppercase font-medium tracking-wider">Paid Orders</span>
                      <div className="p-2 bg-amber-50 dark:bg-neutral-950 rounded-lg border border-amber-100 dark:border-neutral-800">
                        <ShoppingBag className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      </div>
                    </div>
                    <div className="text-3xl font-bold">{analytics.paidOrders.toLocaleString()}</div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Successful database transaction rows</p>
                  </div>

                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 rounded-2xl space-y-3 sm:col-span-2 lg:col-span-1 shadow-sm">
                    <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
                      <span className="text-xs uppercase font-medium tracking-wider">Paying Buyers</span>
                      <div className="p-2 bg-purple-50 dark:bg-neutral-950 rounded-lg border border-purple-100 dark:border-neutral-800">
                        <UserCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      </div>
                    </div>
                    <div className="text-3xl font-bold">{analytics.payingBuyers.toLocaleString()}</div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Distinct customer accounts/visitors</p>
                  </div>
                </div>

                {/* CART ADD-TO-CART BY MODEL */}
                <div className="mt-6 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-sm overflow-hidden">
                  <div className="px-5 py-5 border-b border-neutral-200 dark:border-neutral-800">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                          <ShoppingCart className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                          <span>Cart Add-to-Cart by Model</span>
                        </h2>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                          Unique users/visitors who added each model vs. total add clicks in the selected period
                        </p>
                      </div>
                      <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                        {cartAddStats.length.toLocaleString()} models
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left">
                      <thead className="bg-neutral-50 dark:bg-neutral-950/60 border-b border-neutral-200 dark:border-neutral-800">
                        <tr>
                          <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Model / Product</th>
                          <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Color / Variant</th>
                          <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 text-right">Users Added</th>
                          <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 text-right">Add Clicks</th>
                          <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 text-right">Total Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                        {cartAddStats.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-5 py-12 text-center text-sm text-neutral-500 dark:text-neutral-400">
                              No add-to-cart events recorded in this period.
                            </td>
                          </tr>
                        ) : (
                          cartAddStats.map((item) => (
                            <tr
                              key={`${item.productId}::${item.name}`}
                              className="hover:bg-neutral-50 dark:hover:bg-neutral-950/50 transition-colors"
                            >
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shrink-0">
                                    {item.imageUrl ? (
                                      <img
                                        src={item.imageUrl}
                                        alt={item.name}
                                        className="w-full h-full object-cover"
                                        draggable={false}
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center text-neutral-400 dark:text-neutral-500">
                                        <ImageIcon className="w-5 h-5" />
                                      </div>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-neutral-900 dark:text-white truncate">{item.name}</div>
                                    {item.slug && (
                                      <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">/{item.slug}</div>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-4 text-xs text-neutral-600 dark:text-neutral-300">
                                {item.variantsSummary}
                              </td>
                              <td className="px-5 py-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                                {item.uniqueUsers.toLocaleString()}
                              </td>
                              <td className="px-5 py-4 text-right font-semibold text-neutral-900 dark:text-white">
                                {item.addClicks.toLocaleString()}
                              </td>
                              <td className="px-5 py-4 text-right font-semibold text-neutral-900 dark:text-white">
                                {item.totalQuantity.toLocaleString()}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* ITEM CLICK RATE */}
                <div className="mt-6 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-sm overflow-hidden">
                  <div className="px-5 py-5 border-b border-neutral-200 dark:border-neutral-800">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Item Click Rate</h2>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                          Store, Instructions and Custom Parts clicks in the selected period
                        </p>
                      </div>
                      <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                        {itemClickRates.length.toLocaleString()} items
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left">
                      <thead className="bg-neutral-50 dark:bg-neutral-950/60 border-b border-neutral-200 dark:border-neutral-800">
                        <tr>
                          <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Item</th>
                          <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Section</th>
                          <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 text-right">Clicks</th>
                          <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 text-right">Click Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                        {itemClickRates.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-5 py-12 text-center text-sm text-neutral-500 dark:text-neutral-400">
                              No item clicks recorded in this period.
                            </td>
                          </tr>
                        ) : (
                          itemClickRates.map((item) => (
                            <tr key={`${item.type}:${item.id}`} className="hover:bg-neutral-50 dark:hover:bg-neutral-950/50 transition-colors">
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shrink-0">
                                    {item.imageUrl ? (
                                      <img
                                        src={item.imageUrl}
                                        alt={item.name}
                                        className="w-full h-full object-cover"
                                        draggable={false}
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center text-neutral-400 dark:text-neutral-500">
                                        <ImageIcon className="w-5 h-5" />
                                      </div>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-neutral-900 dark:text-white truncate">{item.name}</div>
                                    {item.slug && (
                                      <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">/{item.slug}</div>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-4">
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                                  {item.type === 'store' ? 'Store' : item.type === 'instructions' ? 'Instructions' : 'Custom Parts'}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-right font-semibold text-neutral-900 dark:text-white">
                                {item.clicks.toLocaleString()}
                              </td>
                              <td className="px-5 py-4 text-right font-semibold text-neutral-900 dark:text-white">
                                {item.clickRate.toFixed(2)}%
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <>
            <div className="mb-6">
              <h2 className="text-xl font-bold mb-3">public.products</h2>
              {!isAddingProduct && !editingProductId && (
                <div className="grid grid-cols-2 gap-3 w-full">
                  <div className="relative flex-1 basis-0 min-w-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
                    <input
                      type="search"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search by name or slug..."
                      className="w-full h-11 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg pl-9 pr-3 text-base sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      cancelProductForm();
                      setIsAddingProduct(true);
                    }}
                    className="w-full min-w-0 h-11 flex items-center justify-center gap-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-semibold px-4 rounded-lg text-sm whitespace-nowrap hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                  >
                    <Plus className="w-4 h-4 shrink-0" /> Add Product
                  </button>
                </div>
              )}
            </div>

            {(isAddingProduct || editingProductId) ? (
              <div id="edit-product-form" className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 mb-8 space-y-4 shadow-sm scroll-mt-24">
                <h3 className="text-lg font-bold border-b border-neutral-200 dark:border-neutral-800 pb-2">
                  {isAddingProduct ? 'Create Product' : 'Edit Product'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {editingProductId && (
                    <div className="md:col-span-2 lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">id (uuid)</label>
                        <input
                          type="text"
                          readOnly
                          value={editingProductId}
                          className="w-full bg-neutral-100 dark:bg-neutral-950/50 border border-neutral-200 dark:border-neutral-800/80 rounded-lg px-3 py-2 text-base sm:text-sm font-mono text-neutral-500 dark:text-neutral-400 cursor-not-allowed focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">created_at</label>
                        <input
                          type="text"
                          readOnly
                          value={productForm.created_at || 'N/A'}
                          className="w-full bg-neutral-100 dark:bg-neutral-950/50 border border-neutral-200 dark:border-neutral-800/80 rounded-lg px-3 py-2 text-base sm:text-sm font-mono text-neutral-500 dark:text-neutral-400 cursor-not-allowed focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">name</label>
                    <input
                      type="text"
                      value={productForm.name || ''}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">slug</label>
                    <input
                      type="text"
                      value={productForm.slug || ''}
                      onChange={(e) => setProductForm({ ...productForm, slug: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">price</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="NULL"
                      value={productForm.price ?? ''}
                      onChange={(e) => setProductForm({ ...productForm, price: e.target.value === '' ? '' : Number(e.target.value) })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">compare_at_price (auto save %)</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="Optional (e.g. 8.70)"
                      value={productForm.compare_at_price ?? ''}
                      onChange={(e) => setProductForm({ ...productForm, compare_at_price: e.target.value === '' ? '' : Number(e.target.value) })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">badge_text (purple badge override)</label>
                    <input
                      type="text"
                      placeholder="Optional (e.g. 4-PACK BUNDLE)"
                      value={productForm.badge_text || ''}
                      onChange={(e) => setProductForm({ ...productForm, badge_text: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">category</label>
                    <input
                      type="text"
                      value={productForm.category || ''}
                      onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">theme</label>
                    <input
                      type="text"
                      value={productForm.theme || ''}
                      onChange={(e) => setProductForm({ ...productForm, theme: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">piece_count</label>
                    <input
                      type="number"
                      placeholder="NULL"
                      value={productForm.piece_count ?? ''}
                      onChange={(e) => setProductForm({ ...productForm, piece_count: e.target.value === '' ? '' : Number(e.target.value) })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">stock_quantity</label>
                    <input
                      type="number"
                      placeholder="0"
                      value={productForm.stock_quantity ?? ''}
                      onChange={(e) => setProductForm({ ...productForm, stock_quantity: e.target.value === '' ? '' : Number(e.target.value) })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">rating</label>
                    <input
                      type="number"
                      min="0"
                      max="5"
                      step="0.1"
                      placeholder="0.0 - 5.0"
                      value={productForm.rating ?? ''}
                      onChange={(e) => setProductForm({ ...productForm, rating: e.target.value === '' ? 0 : Number(e.target.value) })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">image_url</label>
                    <input
                      type="text"
                      value={productForm.image_url || ''}
                      onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">section</label>
                    <input
                      type="text"
                      value={productForm.section || ''}
                      onChange={(e) => setProductForm({ ...productForm, section: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>

                  <div className="md:col-span-2 lg:col-span-3">
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">description</label>
                    <textarea
                      rows={3}
                      value={productForm.description || ''}
                      onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>

                  <div className="md:col-span-2 lg:col-span-3">
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">gallery (Comma separated URLs)</label>
                    <input
                      type="text"
                      value={galleryInput}
                      onChange={(e) => setGalleryInput(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>

                  <div className="md:col-span-2 lg:col-span-3">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div>
                        <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400">colors (JSONB)</label>
                        <p className="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1">Each color uses: hex, name, gallery[], thumbnail</p>
                      </div>
                      <button
                        type="button"
                        onClick={addProductColor}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Color
                      </button>
                    </div>

                    <div className="space-y-4">
                      {productForm.colors.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-5 text-center text-sm text-neutral-500 dark:text-neutral-400">
                          No colors added. Click “Add Color” to create the first color.
                        </div>
                      ) : (
                        productForm.colors.map((color, index) => (
                          <div key={`product-color-${index}`} className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 p-4">
                            <div className="flex items-center justify-between gap-3 mb-4">
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-7 h-7 rounded-full border border-neutral-300 dark:border-neutral-700 shrink-0"
                                  style={{ backgroundColor: color.hex || 'transparent' }}
                                />
                                <span className="text-sm font-semibold text-neutral-900 dark:text-white">Color {index + 1}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeProductColor(index)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Remove
                              </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">name</label>
                                <input
                                  type="text"
                                  value={color.name}
                                  onChange={(e) => updateProductColor(index, 'name', e.target.value)}
                                  placeholder="red"
                                  className="w-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                                />
                              </div>

                              <div>
                                <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">hex</label>
                                <div className="flex gap-2">
                                  <input
                                    type="color"
                                    value={/^#[0-9A-Fa-f]{6}$/.test(color.hex) ? color.hex : '#000000'}
                                    onChange={(e) => updateProductColor(index, 'hex', e.target.value.toUpperCase())}
                                    className="w-11 h-10 p-1 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg cursor-pointer shrink-0"
                                    aria-label={`Pick color ${index + 1}`}
                                  />
                                  <input
                                    type="text"
                                    value={color.hex}
                                    onChange={(e) => updateProductColor(index, 'hex', e.target.value.toUpperCase())}
                                    placeholder="#FF0F00"
                                    className="flex-1 min-w-0 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                                  />
                                </div>
                              </div>

                              <div className="md:col-span-2">
                                <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">thumbnail</label>
                                <input
                                  type="text"
                                  value={color.thumbnail}
                                  onChange={(e) => updateProductColor(index, 'thumbnail', e.target.value)}
                                  placeholder="https://.../0.webp"
                                  className="w-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                                />
                              </div>

                              <div className="md:col-span-2">
                                <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">gallery (Comma separated URLs)</label>
                                <textarea
                                  rows={3}
                                  value={color.gallery.join(', ')}
                                  onChange={(e) => setProductColorGallery(index, e.target.value)}
                                  placeholder="https://.../1.webp, https://.../2.webp, https://.../3.webp"
                                  className="w-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700 resize-y"
                                />
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-6 md:col-span-2 lg:col-span-3 pt-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={productForm.featured}
                        onChange={(e) => setProductForm({ ...productForm, featured: e.target.checked })}
                        className="rounded border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white focus:ring-0"
                      />
                      <span className="text-sm font-medium">featured</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={productForm.in_stock}
                        onChange={(e) => setProductForm({ ...productForm, in_stock: e.target.checked })}
                        className="rounded border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white focus:ring-0"
                      />
                      <span className="text-sm font-medium">in_stock</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={productForm.exclusive}
                        onChange={(e) => setProductForm({ ...productForm, exclusive: e.target.checked })}
                        className="rounded border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white focus:ring-0"
                      />
                      <span className="text-sm font-medium">exclusive (KITS EXCLUSIVE)</span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={cancelProductForm}
                    className="px-4 py-2 border border-neutral-200 dark:border-neutral-800 rounded-lg text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleSaveProduct}
                    className="flex items-center gap-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-semibold px-4 py-2 rounded-lg text-sm hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors disabled:opacity-50"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Product
                  </button>
                </div>
              </div>
            ) : loadingProducts ? (
              <div className="p-12 flex justify-center text-neutral-500 dark:text-neutral-400">
                <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading Products...
              </div>
            ) : (
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-neutral-50 dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                      <tr>
                        <th className="p-4 font-medium whitespace-nowrap">Image</th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[220px]" onClick={() => handleProductSort('name')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Name / Slug <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[120px]" onClick={() => handleProductSort('price')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Price <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[190px]" onClick={() => handleProductSort('category')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Category <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[100px]" onClick={() => handleProductSort('stock_quantity')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Stock <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium text-right whitespace-nowrap min-w-[140px]">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {sortedProducts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                            {productSearch.trim() ? 'No products match your search.' : 'No products found.'}
                          </td>
                        </tr>
                      ) : sortedProducts.map((product) => (
                        <tr key={product.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/50 transition-colors">
                          <td className="p-4 whitespace-nowrap">
                            {product.image_url ? (
                              <img src={product.image_url} alt={product.name} className="w-10 h-10 object-cover rounded-lg border border-neutral-200 dark:border-neutral-800" />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center">
                                <ImageIcon className="w-5 h-5 text-neutral-400" />
                              </div>
                            )}
                          </td>
                          <td className="p-4 min-w-[220px]">
                            <div className="font-semibold text-neutral-900 dark:text-white whitespace-nowrap">{product.name}</div>
                            <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono whitespace-nowrap">{product.slug}</div>
                          </td>
                          <td className="p-4 font-mono whitespace-nowrap">
                            {product.price !== null ? `$${product.price.toFixed(2)}` : 'NULL'}
                          </td>
                          <td className="p-4 min-w-[190px] whitespace-nowrap">
                            <div className="flex items-center gap-1.5 flex-nowrap whitespace-nowrap">
                              {(Array.isArray(product.category) ? product.category : [product.category]).filter(Boolean).map((category, index) => (
                                <span
                                  key={`${product.id}-category-${index}`}
                                  className="inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                                >
                                  {category}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="p-4 font-mono whitespace-nowrap">
                            {product.stock_quantity ?? 0}
                          </td>
                          <td className="p-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDuplicateProduct(product)}
                                className="w-9 h-9 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
                                title="Duplicate Product"
                                aria-label="Duplicate Product"
                              >
                                <Copy className="w-[18px] h-[18px]" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEditProduct(product)}
                                className="w-9 h-9 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
                                title="Edit Product"
                                aria-label="Edit Product"
                              >
                                <PencilLine className="w-[18px] h-[18px]" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(product.id)}
                                className="w-9 h-9 flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg text-red-500 transition-colors"
                                title="Delete Product"
                                aria-label="Delete Product"
                              >
                                <Trash2 className="w-[18px] h-[18px]" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* DIGITAL FILES TAB */}
        {activeTab === 'digital_files' && (
          <>
            <div className="mb-6">
              <h2 className="text-xl font-bold mb-3">public.digital_files</h2>
              {!isAddingFile && !editingFileId && (
                <div className="grid grid-cols-2 gap-3 w-full">
                  <div className="relative flex-1 basis-0 min-w-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
                    <input
                      type="search"
                      value={fileSearch}
                      onChange={(e) => setFileSearch(e.target.value)}
                      placeholder="Search by product, color, or file name..."
                      className="w-full h-11 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg pl-9 pr-3 text-base sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      cancelFileForm();
                      setIsAddingFile(true);
                    }}
                    className="w-full min-w-0 h-11 flex items-center justify-center gap-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-semibold px-4 rounded-lg text-sm whitespace-nowrap hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                  >
                    <Plus className="w-4 h-4 shrink-0" /> Add Digital File
                  </button>
                </div>
              )}
            </div>

            {(isAddingFile || editingFileId) ? (() => {
              const selectedProduct = fileForm.product_id ? productById[fileForm.product_id] : undefined;
              const selectedProductColors = selectedProduct ? normalizeProductColors(selectedProduct.colors) : [];
              const livePreviewThumb = getDigitalFileThumbnail(selectedProduct, fileForm.color || null);
              const liveMatchedColor = getDigitalFileColor(selectedProduct, fileForm.color || null);

              return (
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 mb-8 space-y-5 shadow-sm">
                  <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
                    <h3 className="text-lg font-bold">
                      {isAddingFile ? 'Create Digital File' : 'Edit Digital File'}
                    </h3>
                    <button
                      type="button"
                      onClick={cancelFileForm}
                      className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                    >
                      Back to List
                    </button>
                  </div>

                  {selectedProduct && (
                    <div className="flex items-center gap-4 p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-950/80 border border-neutral-200 dark:border-neutral-800">
                      <div
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shrink-0 shadow-sm"
                        style={liveMatchedColor?.hex ? { backgroundColor: liveMatchedColor.hex } : undefined}
                      >
                        {livePreviewThumb ? (
                          <img
                            src={livePreviewThumb}
                            alt={selectedProduct.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-neutral-400">
                            <ImageIcon className="w-7 h-7" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white truncate">
                            {selectedProduct.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                            {selectedProduct.section || 'product'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="text-neutral-500 dark:text-neutral-400">Selected Color:</span>
                          {fileForm.color ? (
                            <span
                              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold border border-black/10 dark:border-white/15"
                              style={
                                liveMatchedColor?.hex
                                  ? {
                                      backgroundColor: liveMatchedColor.hex,
                                      color: getColorContrastText(liveMatchedColor.hex),
                                    }
                                  : undefined
                              }
                            >
                              {fileForm.color}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-semibold bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                              General / All Colors
                            </span>
                          )}
                        </div>

                        {fileForm.file_name && (
                          <div className="text-xs font-mono text-neutral-500 dark:text-neutral-400 truncate">
                            File: {fileForm.file_name}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="md:col-span-2 relative">
                      <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1.5">
                        Product (Click to search with thumbnails)
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsFileProductPickerOpen((prev) => !prev)}
                        className="w-full flex items-center justify-between gap-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 rounded-xl px-3.5 py-2.5 text-left transition-colors"
                      >
                        {selectedProduct ? (
                          <div className="flex items-center gap-3 min-w-0">
                            {selectedProduct.image_url ? (
                              <img
                                src={selectedProduct.image_url}
                                alt={selectedProduct.name}
                                className="w-9 h-9 rounded-lg object-cover border border-neutral-200 dark:border-neutral-800 shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center shrink-0">
                                <ImageIcon className="w-4 h-4 text-neutral-400" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                                {selectedProduct.name}
                              </div>
                              <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 truncate">
                                {selectedProduct.section} · {selectedProduct.slug}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <span className="text-sm text-neutral-400">Select a product...</span>
                        )}
                        <ChevronDown className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform ${isFileProductPickerOpen ? 'rotate-180' : ''}`} />
                      </button>

                      {isFileProductPickerOpen && (
                        <div className="mt-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 shadow-xl overflow-hidden z-30">
                          <div className="p-2.5 border-b border-neutral-200 dark:border-neutral-800">
                            <div className="relative">
                              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                              <input
                                type="text"
                                autoFocus
                                value={fileProductFilter}
                                onChange={(e) => setFileProductFilter(e.target.value)}
                                placeholder="Type model name (e.g. Miata, Rexy, GT3)..."
                                className="w-full bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg pl-9 pr-3 py-2 text-sm text-neutral-900 dark:text-white focus:outline-none"
                              />
                            </div>
                          </div>
                          <div
                            data-lenis-prevent
                            onWheel={(e) => e.stopPropagation()}
                            className="max-h-72 overflow-y-auto overscroll-contain divide-y divide-neutral-100 dark:divide-neutral-800/70"
                          >
                            {filteredProductsForFilePicker.length === 0 ? (
                              <div className="p-4 text-center text-xs text-neutral-500">No matching products</div>
                            ) : (
                              filteredProductsForFilePicker.map((p) => {
                                const isCurrent = p.id === fileForm.product_id;
                                return (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => {
                                      setFileForm((prev) => ({
                                        ...prev,
                                        product_id: p.id,
                                        color: '',
                                      }));
                                      setIsFileProductPickerOpen(false);
                                      setFileProductFilter('');
                                    }}
                                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                                      isCurrent
                                        ? 'bg-neutral-100 dark:bg-neutral-800'
                                        : 'hover:bg-neutral-50 dark:hover:bg-neutral-900'
                                    }`}
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      {p.image_url ? (
                                        <img
                                          src={p.image_url}
                                          alt={p.name}
                                          className="w-10 h-10 rounded-lg object-cover border border-neutral-200 dark:border-neutral-800 shrink-0"
                                        />
                                      ) : (
                                        <div className="w-10 h-10 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center shrink-0">
                                          <ImageIcon className="w-4 h-4 text-neutral-400" />
                                        </div>
                                      )}
                                      <div className="min-w-0">
                                        <div className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                                          {p.name}
                                        </div>
                                        <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                                          {p.section} · {(Array.isArray(p.colors) ? p.colors.length : 0)} colors
                                        </div>
                                      </div>
                                    </div>
                                    {isCurrent && <Check className="w-4 h-4 text-emerald-500 shrink-0" />}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-2">
                        Instruction Color
                      </label>

                      {!selectedProduct ? (
                        <div className="text-xs text-neutral-400 py-2">Select a product first...</div>
                      ) : (
                        <div className="flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            onClick={() => setFileForm({ ...fileForm, color: '' })}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
                              !fileForm.color
                                ? 'border-neutral-900 dark:border-white bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 shadow-sm'
                                : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
                            }`}
                          >
                            {selectedProduct.image_url && (
                              <img
                                src={selectedProduct.image_url}
                                alt="General"
                                className="w-6 h-6 rounded-md object-cover border border-black/10"
                              />
                            )}
                            <span>General / All Colors</span>
                          </button>

                          {selectedProductColors.map((colorObj, index) => {
                            const normalizedName = colorObj.name.trim();
                            if (!normalizedName) return null;
                            const isSelected = fileForm.color?.trim().toLowerCase() === normalizedName.toLowerCase();
                            const colorThumb = getDigitalFileThumbnail(selectedProduct, normalizedName);

                            return (
                              <button
                                key={`${normalizedName}-${index}`}
                                type="button"
                                onClick={() => setFileForm({ ...fileForm, color: normalizedName })}
                                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
                                  isSelected
                                    ? 'border-neutral-900 dark:border-white bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 shadow-sm'
                                    : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
                                }`}
                              >
                                {colorThumb && (
                                  <img
                                    src={colorThumb}
                                    alt={normalizedName}
                                    className="w-6 h-6 rounded-md object-cover border border-black/15 shrink-0"
                                  />
                                )}
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-black/20 dark:border-white/30 shrink-0"
                                  style={{ backgroundColor: colorObj.hex || '#737373' }}
                                />
                                <span>{normalizedName}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                      <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                        Multi-color models only need specific color records (no need to duplicate General unless single-color).
                      </p>
                    </div>

                    {isAddingFile && counterpartProduct && (
                      <div className="md:col-span-2">
                        <label className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={syncToCounterpartProduct}
                            onChange={(e) => setSyncToCounterpartProduct(e.target.checked)}
                            className="w-4 h-4 rounded border-emerald-400 text-emerald-600 focus:ring-0"
                          />
                          <div className="text-xs">
                            <div className="font-bold text-neutral-900 dark:text-white">
                              Also create identical record for &quot;{counterpartProduct.name}&quot; ({counterpartProduct.section})
                            </div>
                            <div className="text-neutral-500 dark:text-neutral-400 mt-0.5">
                              Save once to update both Kit and Instruction digital downloads automatically.
                            </div>
                          </div>
                        </label>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">file_name</label>
                      <input
                        type="text"
                        value={fileForm.file_name}
                        onChange={(e) => setFileForm({ ...fileForm, file_name: e.target.value })}
                        placeholder="Auto-filled from URL or enter manually"
                        className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">source_type</label>
                      <select
                        value={fileForm.source_type}
                        onChange={(e) => setFileForm({ ...fileForm, source_type: e.target.value })}
                        className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                      >
                        <option value="external_link">external_link</option>
                        <option value="storage_path">storage_path</option>
                      </select>
                    </div>

                    {fileForm.source_type === 'external_link' ? (
                      <div className="md:col-span-2">
                        <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">
                          external_url (Auto-fills file_name when pasted)
                        </label>
                        <input
                          type="text"
                          value={fileForm.external_url || ''}
                          onChange={(e) => {
                            const urlVal = e.target.value;
                            const extractedName = decodeURIComponent(
                              urlVal.split('?')[0].split('/').pop() || ''
                            ).trim();
                            setFileForm((prev) => ({
                              ...prev,
                              external_url: urlVal,
                              file_name: !prev.file_name && extractedName ? extractedName : prev.file_name,
                            }));
                          }}
                          placeholder="https://raw.githubusercontent.com/..."
                          className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                        />
                      </div>
                    ) : (
                      <div className="md:col-span-2 space-y-2">
                        <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">file_path / Storage Upload</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={fileForm.file_path || ''}
                            onChange={(e) => setFileForm({ ...fileForm, file_path: e.target.value })}
                            placeholder="digital-assets/filename.zip"
                            className="flex-1 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                          />
                          <label className="flex items-center gap-2 px-4 py-2 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg cursor-pointer text-xs font-semibold transition-colors">
                            {uploadingFile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                            <span>Upload File</span>
                            <input type="file" onChange={handleFileUpload} className="hidden" disabled={uploadingFile} />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                    <button
                      type="button"
                      onClick={cancelFileForm}
                      className="px-4 py-2 border border-neutral-200 dark:border-neutral-800 rounded-lg text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleSaveFile}
                      className="flex items-center gap-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-semibold px-4 py-2 rounded-lg text-sm hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors disabled:opacity-50"
                    >
                      {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      Save Digital File
                    </button>
                  </div>
                </div>
              );
            })() : loadingFiles ? (
              <div className="p-12 flex justify-center text-neutral-500 dark:text-neutral-400">
                <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading Digital Files...
              </div>
            ) : (
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-sm">
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/50">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Multiple files for the same product/color are supported. Each file stays as its own database record, while the product color controls the thumbnail and color appearance.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-neutral-50 dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                      <tr>
                        <th className="p-4 font-medium whitespace-nowrap">Image</th>
                        <th className="p-4 font-medium whitespace-nowrap min-w-[240px]">Product</th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[220px]" onClick={() => handleFileSort('file_name')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">File Name <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[180px]" onClick={() => handleFileSort('color')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Color <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[150px]" onClick={() => handleFileSort('source_type')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Source <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium text-right whitespace-nowrap min-w-[90px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {sortedFiles.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                            {fileSearch.trim() ? 'No digital files match your search.' : 'No digital files found.'}
                          </td>
                        </tr>
                      ) : sortedFiles.map((f) => {
                        const product = productById[f.product_id];
                        const matchedColor = getDigitalFileColor(product, f.color);
                        const thumbnail = getDigitalFileThumbnail(product, f.color);
                        const groupKey = `${f.product_id}::${(f.color || '').trim().toLowerCase()}`;
                        const groupCount = digitalFileGroupCounts[groupKey] || 1;
                        const hasHex = Boolean(matchedColor?.hex?.trim());
                        const colorText = f.color || 'General / All Colors';

                        return (
                          <tr key={f.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/50 transition-colors">
                            <td className="p-4 whitespace-nowrap">
                              {thumbnail ? (
                                <div
                                  className="w-12 h-12 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 shrink-0"
                                  style={hasHex ? { backgroundColor: matchedColor!.hex } : undefined}
                                >
                                  <img
                                    src={thumbnail}
                                    alt={`${product?.name || f.file_name}${f.color ? ` - ${f.color}` : ''}`}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              ) : (
                                <div
                                  className="w-12 h-12 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center border border-neutral-200 dark:border-neutral-700"
                                  style={hasHex ? { backgroundColor: matchedColor!.hex } : undefined}
                                >
                                  <ImageIcon className="w-5 h-5 text-neutral-400" />
                                </div>
                              )}
                            </td>
                            <td className="p-4 min-w-[240px]">
                              <div className="flex items-center gap-3">
                                <div className="min-w-0">
                                  <div className="font-semibold text-neutral-900 dark:text-white whitespace-nowrap">
                                    {product?.name || 'Unknown Product'}
                                  </div>
                                  <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono truncate max-w-[280px]">
                                    {product?.slug || f.product_id}
                                  </div>
                                </div>
                                {groupCount > 1 && (
                                  <span className="shrink-0 inline-flex items-center rounded-full px-2 py-1 text-[10px] font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700">
                                    {groupCount} files
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-4 min-w-[220px]">
                              <div className="font-semibold text-neutral-900 dark:text-white whitespace-nowrap truncate max-w-[300px]" title={f.file_name}>
                                {f.file_name}
                              </div>
                            </td>
                            <td className="p-4 whitespace-nowrap">
                              {f.color ? (
                                <span
                                  className={`inline-flex items-center px-2.5 py-1.5 rounded-full text-xs font-semibold ${hasHex ? '' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'}`}
                                  style={hasHex
                                    ? {
                                        backgroundColor: matchedColor!.hex,
                                        color: getColorContrastText(matchedColor!.hex),
                                      }
                                    : undefined}
                                >
                                  {colorText}
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-1.5 rounded-full text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700">
                                  {colorText}
                                </span>
                              )}
                            </td>
                            <td className="p-4 whitespace-nowrap">
                              <span className="inline-flex whitespace-nowrap px-2.5 py-1.5 rounded-full text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700">
                                {f.source_type}
                              </span>
                            </td>
                            <td className="p-4 text-right whitespace-nowrap">
                              <div className="inline-flex" data-file-action-menu>
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();

                                    if (openFileMenuId === f.id) {
                                      setOpenFileMenuId(null);
                                      setFileMenuPosition(null);
                                      return;
                                    }

                                    const rect = event.currentTarget.getBoundingClientRect();
                                    const menuWidth = 176;
                                    const menuHeight = 130;
                                    const gap = 8;
                                    const viewportPadding = 8;

                                    const left = Math.min(
                                      Math.max(viewportPadding, rect.right - menuWidth),
                                      Math.max(viewportPadding, window.innerWidth - menuWidth - viewportPadding),
                                    );

                                    const spaceBelow = window.innerHeight - rect.bottom;
                                    const top = spaceBelow >= menuHeight + gap
                                      ? rect.bottom + gap
                                      : Math.max(viewportPadding, rect.top - menuHeight - gap);

                                    setFileMenuPosition({ top, left });
                                    setOpenFileMenuId(f.id);
                                  }}
                                  className="w-9 h-9 flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 transition-colors"
                                  title="File actions"
                                  aria-label={`Actions for ${f.file_name}`}
                                  aria-expanded={openFileMenuId === f.id}
                                >
                                  <MoreHorizontal className="w-[19px] h-[19px]" />
                                </button>
                              </div>

                              {mounted && openFileMenuId === f.id && fileMenuPosition && createPortal(
                                <div
                                  data-file-action-menu
                                  className="fixed w-44 z-[9998] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-2xl overflow-hidden text-left"
                                  style={{ top: fileMenuPosition.top, left: fileMenuPosition.left }}
                                  role="menu"
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenFileMenuId(null);
                                      setFileMenuPosition(null);
                                      handleEditFile(f);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                                  >
                                    <PencilLine className="w-4 h-4" />
                                    Edit File
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenFileMenuId(null);
                                      setFileMenuPosition(null);
                                      handleDuplicateFile(f);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                                  >
                                    <Copy className="w-4 h-4" />
                                    Duplicate File
                                  </button>
                                  <div className="border-t border-neutral-100 dark:border-neutral-800" />
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenFileMenuId(null);
                                      setFileMenuPosition(null);
                                      handleDeleteFile(f.id);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    Delete File
                                  </button>
                                </div>,
                                document.body,
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
              <div>
                <h2 className="text-xl font-bold">public.orders &amp; order_items</h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Orders with Eliminator Polybag gifts or promo codes are highlighted automatically.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setGiftOrdersOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors ${
                    giftOrdersOnly
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-emerald-500/60'
                  }`}
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>Gifts Only ({giftOrderCount})</span>
                </button>
                <div className="relative flex-1 sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search ID, email, user ID, login/guest..."
                    className="w-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg pl-9 pr-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                  />
                </div>
              </div>
            </div>

            {editingOrderId ? (
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 mb-8 space-y-4 shadow-sm">
                <h3 className="text-lg font-bold border-b border-neutral-200 dark:border-neutral-800 pb-2">
                  Edit Order #{editingOrderId.slice(0, 8)}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">Status</label>
                    <select
                      value={orderForm.status}
                      onChange={(e) => setOrderForm({ ...orderForm, status: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    >
                      <option value="pending">pending</option>
                      <option value="paid">paid</option>
                      <option value="shipped">shipped</option>
                      <option value="done">done</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={orderForm.full_name}
                      onChange={(e) => setOrderForm({ ...orderForm, full_name: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">Email</label>
                    <input
                      type="email"
                      value={orderForm.email}
                      onChange={(e) => setOrderForm({ ...orderForm, email: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">Phone</label>
                    <input
                      type="text"
                      value={orderForm.phone}
                      onChange={(e) => setOrderForm({ ...orderForm, phone: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">Total Amount (minor units)</label>
                    <input
                      type="number"
                      value={orderForm.amount}
                      onChange={(e) => setOrderForm({ ...orderForm, amount: e.target.value === '' ? '' : Number(e.target.value) })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>

                  <div className="md:col-span-2 lg:col-span-3">
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">Shipping Address</label>
                    <input
                      type="text"
                      value={orderForm.shipping_address}
                      onChange={(e) => setOrderForm({ ...orderForm, shipping_address: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>

                  <div className="md:col-span-2 lg:col-span-3">
                    <label className="block text-xs uppercase text-neutral-500 dark:text-neutral-400 mb-1">Notes</label>
                    <textarea
                      rows={2}
                      value={orderForm.notes}
                      onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={cancelOrderForm}
                    className="px-4 py-2 border border-neutral-200 dark:border-neutral-800 rounded-lg text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleSaveOrder}
                    className="flex items-center gap-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-semibold px-4 py-2 rounded-lg text-sm hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors disabled:opacity-50"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Order
                  </button>
                </div>
              </div>
            ) : loadingOrders ? (
              <div className="p-12 flex justify-center text-neutral-500 dark:text-neutral-400">
                <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading Orders &amp; Items...
              </div>
            ) : (
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1140px] text-left text-sm">
                    <thead className="bg-neutral-50 dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                      <tr>
                        <th className="p-4 w-14 whitespace-nowrap"></th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[150px]" onClick={() => handleOrderSort('id')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Order ID <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[230px]" onClick={() => handleOrderSort('email')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Customer <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[160px]" onClick={() => handleOrderSort('user_id')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Account <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium whitespace-nowrap min-w-[170px]">Gifts / Promo</th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[120px]" onClick={() => handleOrderSort('status')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Status <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[120px]" onClick={() => handleOrderSort('total')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Total <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[120px]" onClick={() => handleOrderSort('created_at')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Date <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium text-right whitespace-nowrap min-w-[140px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {sortedOrders.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                            {orderSearch.trim() || giftOrdersOnly ? 'No orders match your filter.' : 'No orders found.'}
                          </td>
                        </tr>
                      ) : sortedOrders.map((order) => {
                        const rawItems = orderItemsByOrderId[order.id] || [];
                        const giftQty = giftQtyByOrderId[order.id] || 0;
                        const hasGiftRow = rawItems.some(
                          (item) => !item.product_id || item.product_name === 'Random Polybag Gift'
                        );
                        const items: OrderItem[] =
                          giftQty > 0 && !hasGiftRow
                            ? [
                                ...rawItems,
                                {
                                  id: `gift-${order.id}`,
                                  order_id: order.id,
                                  product_id: null,
                                  product_name: 'Random Polybag Gift',
                                  quantity: giftQty,
                                  unit_price: 0,
                                  color: 'random',
                                  created_at: order.created_at || '',
                                },
                              ]
                            : rawItems;
                        const isExpanded = !!expandedOrders[order.id];
                        const isLoggedInOrder = Boolean(order.user_id && order.user_id.trim());

                        return (
                          <React.Fragment key={order.id}>
                            <tr
                              className={`transition-colors ${
                                isExpanded
                                  ? 'bg-neutral-50 dark:bg-neutral-950/60'
                                  : giftQty > 0
                                  ? 'bg-emerald-500/[0.03] hover:bg-emerald-500/[0.07]'
                                  : 'hover:bg-neutral-50/50 dark:hover:bg-neutral-800/50'
                              }`}
                            >
                              <td className="p-4 w-14">
                                <button
                                  type="button"
                                  onClick={() => toggleOrderExpand(order.id)}
                                  aria-expanded={isExpanded}
                                  aria-label={isExpanded ? `Collapse order ${order.id}` : `Expand order ${order.id}`}
                                  title={isExpanded ? 'Hide order details' : 'View order details'}
                                  className="w-9 h-9 flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
                                >
                                  <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                                </button>
                              </td>

                              <td className="p-4 font-mono font-semibold text-neutral-900 dark:text-white whitespace-nowrap">
                                #{order.id.slice(0, 8)}
                              </td>

                              <td className="p-4 min-w-[230px]">
                                <div className="font-semibold text-neutral-900 dark:text-white whitespace-nowrap">{order.full_name || 'Guest'}</div>
                                <div className="text-xs text-neutral-500 dark:text-neutral-400">{order.email || 'No email'}</div>
                              </td>

                              <td className="p-4 whitespace-nowrap">
                                {isLoggedInOrder ? (
                                  <div className="space-y-1">
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                      <UserCheck className="w-3.5 h-3.5" />
                                      LOGGED IN
                                    </span>
                                    <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                                      {order.user_id!.slice(0, 8)}…
                                    </div>
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-neutral-200/80 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border border-neutral-300/60 dark:border-neutral-700">
                                    <UserX className="w-3.5 h-3.5" />
                                    GUEST
                                  </span>
                                )}
                              </td>

                              <td className="p-4 whitespace-nowrap">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {giftQty > 0 && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                      <Gift className="w-3.5 h-3.5" />
                                      {giftQty}× POLYBAG
                                    </span>
                                  )}
                                  {order.coupon_code && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
                                      <Tag className="w-3 h-3" />
                                      {order.coupon_code}
                                    </span>
                                  )}
                                  {giftQty === 0 && !order.coupon_code && (
                                    <span className="text-xs text-neutral-400 dark:text-neutral-600">—</span>
                                  )}
                                </div>
                              </td>

                              <td className="p-4 whitespace-nowrap">
                                <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                                  order.status === 'paid'
                                    ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-400'
                                    : order.status === 'done'
                                    ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400'
                                    : order.status === 'shipped'
                                    ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-400'
                                    : order.status === 'cancelled'
                                    ? 'bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-400'
                                    : 'bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400'
                                }`}>
                                  {order.status}
                                </span>
                              </td>

                              <td className="p-4 font-mono font-semibold text-neutral-900 dark:text-white whitespace-nowrap">
                                {order.currency || 'USD'} {((order.total ?? order.amount ?? 0) / 100).toFixed(2)}
                              </td>

                              <td className="p-4 text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                                {order.created_at ? new Date(order.created_at).toLocaleDateString() : 'N/A'}
                              </td>

                              <td className="p-4 text-right whitespace-nowrap">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button type="button" onClick={() => handleDuplicateOrder(order)} className="w-9 h-9 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors" title="Duplicate Order">
                                    <Copy className="w-[18px] h-[18px]" />
                                  </button>
                                  <button type="button" onClick={() => handleEditOrder(order)} className="w-9 h-9 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors" title="Edit Order">
                                    <PencilLine className="w-[18px] h-[18px]" />
                                  </button>
                                  <button type="button" onClick={() => handleDeleteOrder(order.id)} className="w-9 h-9 flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg text-red-500 transition-colors" title="Delete Order">
                                    <Trash2 className="w-[18px] h-[18px]" />
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {/* Expanded Order Details */}
                            {isExpanded && (
                              <tr className="bg-neutral-50 dark:bg-neutral-950/60">
                                <td colSpan={9} className="p-4 sm:p-5 border-b border-neutral-200 dark:border-neutral-800">
                                  <div className="pl-0 sm:pl-14 space-y-5">
                                    {giftQty > 0 && (
                                      <div className="rounded-xl p-3.5 bg-emerald-500/15 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-300">
                                          <Gift className="w-5 h-5 shrink-0" />
                                          <div>
                                            <div className="text-xs font-black uppercase tracking-wider">
                                              PACK {giftQty}× RANDOM POLYBAG GIFT{giftQty > 1 ? 'S' : ''} WITH THIS ORDER
                                            </div>
                                            <div className="text-[11px] opacity-85">
                                              Eliminator Run physical reward included automatically with this shipment.
                                            </div>
                                          </div>
                                        </div>
                                        {order.coupon_code && (
                                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-emerald-600 text-white">
                                            <Tag className="w-3 h-3" />
                                            {order.coupon_code}
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                      <div>
                                        <h4 className="text-sm font-bold text-neutral-900 dark:text-white">Order Details</h4>
                                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                                          {items.length} item{items.length === 1 ? '' : 's'} · Order #{order.id.slice(0, 8)}
                                        </p>
                                      </div>
                                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                                        {order.created_at ? new Date(order.created_at).toLocaleString() : 'N/A'}
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                      <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                                        <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-3">Customer</div>
                                        <div className="space-y-2 text-sm">
                                          <div>
                                            <div className="text-xs text-neutral-500 dark:text-neutral-400">Account</div>
                                            <div className="mt-0.5">
                                              {isLoggedInOrder ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                                  <UserCheck className="w-3.5 h-3.5" />
                                                  Logged In
                                                </span>
                                              ) : (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-neutral-200/80 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                                                  <UserX className="w-3.5 h-3.5" />
                                                  Guest (Not Logged In)
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                          <div>
                                            <div className="text-xs text-neutral-500 dark:text-neutral-400">
                                              {isLoggedInOrder ? 'User ID' : 'Visitor ID'}
                                            </div>
                                            <div className="font-mono text-xs text-neutral-700 dark:text-neutral-300 break-all">
                                              {isLoggedInOrder ? order.user_id : (order.visitor_id || 'N/A')}
                                            </div>
                                          </div>
                                          <div><div className="text-xs text-neutral-500 dark:text-neutral-400">Name</div><div className="font-semibold text-neutral-900 dark:text-white">{order.full_name || 'Guest'}</div></div>
                                          <div><div className="text-xs text-neutral-500 dark:text-neutral-400">Email</div><div className="font-medium text-neutral-900 dark:text-white break-all">{order.email || 'N/A'}</div></div>
                                          <div><div className="text-xs text-neutral-500 dark:text-neutral-400">Phone</div><div className="font-medium text-neutral-900 dark:text-white">{order.phone || 'N/A'}</div></div>
                                        </div>
                                      </div>

                                      <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                                        <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-3">Shipping</div>
                                        <div className="space-y-2 text-sm">
                                          <div><div className="text-xs text-neutral-500 dark:text-neutral-400">Address</div><div className="font-medium text-neutral-900 dark:text-white whitespace-pre-wrap break-words">{order.shipping_address || 'N/A'}</div></div>
                                          <div className="grid grid-cols-2 gap-3">
                                            <div><div className="text-xs text-neutral-500 dark:text-neutral-400">City</div><div className="font-medium text-neutral-900 dark:text-white">{order.city || 'N/A'}</div></div>
                                            <div><div className="text-xs text-neutral-500 dark:text-neutral-400">Postal</div><div className="font-medium text-neutral-900 dark:text-white">{order.postal_code || 'N/A'}</div></div>
                                          </div>
                                          <div><div className="text-xs text-neutral-500 dark:text-neutral-400">Country</div><div className="font-medium text-neutral-900 dark:text-white">{order.country || 'N/A'}</div></div>
                                        </div>
                                      </div>

                                      <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                                        <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-3">Order Notes</div>
                                        <div className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap break-words min-h-[60px]">
                                          {order.notes?.trim() || 'No order notes.'}
                                        </div>
                                      </div>
                                    </div>

                                    <div>
                                      <div className="flex items-center justify-between gap-3 mb-3">
                                        <div>
                                          <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">Ordered Items</div>
                                          <div className="text-sm font-semibold text-neutral-900 dark:text-white mt-0.5">
                                            {items.length} item{items.length === 1 ? '' : 's'}
                                          </div>
                                        </div>
                                        {items.length > 0 && (
                                          <div className="text-xs text-neutral-500 dark:text-neutral-400">
                                            {items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)} total qty
                                          </div>
                                        )}
                                      </div>

                                      {items.length === 0 ? (
                                        <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-5">
                                          <p className="text-sm text-neutral-500 dark:text-neutral-400">No line items recorded for this order.</p>
                                        </div>
                                      ) : (
                                        <div className="space-y-3">
                                          {items.map((item) => {
                                            const isGiftItem = !item.product_id || item.product_name === 'Random Polybag Gift';
                                            const img = getItemImage(item);
                                            const price = Number(item.unit_price ?? item.price ?? 0);
                                            const quantity = Number(item.quantity) || 0;
                                            const subtotal = price * quantity;
                                            const itemColor = item.color || item.selected_color;
                                            const itemCategories = Array.isArray(item.products?.category)
                                              ? item.products.category.filter((value) => typeof value === 'string' && value.trim())
                                              : typeof item.products?.category === 'string' && item.products.category.trim()
                                              ? [item.products.category]
                                              : [];

                                            return (
                                              <div
                                                key={item.id}
                                                className={`rounded-xl border p-3 sm:p-4 ${
                                                  isGiftItem
                                                    ? 'bg-emerald-500/5 border-emerald-500/35'
                                                    : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800'
                                                }`}
                                              >
                                                <div className="flex flex-col sm:flex-row gap-4">
                                                  <div className="shrink-0">
                                                    {isGiftItem && !img ? (
                                                      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center">
                                                        <Gift className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
                                                      </div>
                                                    ) : img ? (
                                                      <img src={img} alt={item.product_name || 'Ordered item'} className="w-24 h-24 sm:w-28 sm:h-28 object-cover rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-950" />
                                                    ) : (
                                                      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center border border-neutral-200 dark:border-neutral-800">
                                                        <Package className="w-8 h-8 text-neutral-400" />
                                                      </div>
                                                    )}
                                                  </div>

                                                  <div className="min-w-0 flex-1">
                                                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                                                      <div className="min-w-0">
                                                        <div className="text-base font-bold text-neutral-900 dark:text-white break-words min-w-0">{item.product_name || 'Product'}</div>
                                                        {isGiftItem ? (
                                                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                                                            <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                                              Eliminator Free Gift
                                                            </span>
                                                          </div>
                                                        ) : itemCategories.length > 0 && (
                                                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                                                            {itemCategories.map((itemCategory, categoryIndex) => (
                                                              <span
                                                                key={`${item.id}-item-category-${categoryIndex}`}
                                                                className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full text-[11px] font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
                                                              >
                                                                {itemCategory}
                                                              </span>
                                                            ))}
                                                          </div>
                                                        )}
                                                      </div>
                                                      <div className="shrink-0 sm:text-right">
                                                        <div className="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-500">Subtotal</div>
                                                        <div className={`text-lg font-mono font-bold ${isGiftItem ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-900 dark:text-white'}`}>
                                                          {isGiftItem && subtotal === 0
                                                            ? 'FREE'
                                                            : `${order.currency || 'USD'} ${(subtotal / 100).toFixed(2)}`}
                                                        </div>
                                                      </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                                                      <div><div className="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-500">Quantity</div><div className="mt-1 text-sm font-bold text-neutral-900 dark:text-white">{quantity}</div></div>
                                                      <div><div className="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-500">Unit Price</div><div className="mt-1 text-sm font-mono font-semibold text-neutral-900 dark:text-white">{isGiftItem && price === 0 ? 'FREE' : `${order.currency || 'USD'} ${(price / 100).toFixed(2)}`}</div></div>
                                                      <div><div className="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-500">Color</div><div className="mt-1 text-sm font-semibold capitalize text-neutral-900 dark:text-white">{itemColor || 'N/A'}</div></div>
                                                      <div><div className="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-500">Product ID</div><div className="mt-1 text-xs font-mono truncate text-neutral-900 dark:text-white">{item.product_id || (isGiftItem ? 'GIFT' : 'N/A')}</div></div>
                                                    </div>
                                                  </div>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>

                                    <div className="flex justify-end">
                                      <div className="w-full sm:w-80 space-y-2">
                                        <div className="flex justify-between gap-4 text-sm text-neutral-500 dark:text-neutral-400">
                                          <span>Discount</span>
                                          <span className="font-mono">-{order.currency || 'USD'} {((order.discount_amount ?? 0) / 100).toFixed(2)}</span>
                                        </div>
                                        {order.coupon_code && (
                                          <div className="flex justify-between gap-4 text-xs text-neutral-500 dark:text-neutral-400">
                                            <span>Coupon</span>
                                            <span className="font-mono font-bold text-sky-600 dark:text-sky-400">{order.coupon_code}</span>
                                          </div>
                                        )}
                                        <div className="flex justify-between items-center gap-4 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                                          <span className="font-semibold text-neutral-900 dark:text-white">Order Total</span>
                                          <span className="text-lg font-mono font-bold text-neutral-900 dark:text-white">
                                            {order.currency || 'USD'} {((order.total ?? order.amount ?? 0) / 100).toFixed(2)}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* GAME REWARDS TAB */}
        {activeTab === 'rewards' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <span>public.paddock_rewards</span>
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  One-time Polybag gift &amp; GAME10 coupon controls. Reset any player or mark rewards manually at any time.
                </p>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={fetchRewards}
                  disabled={loadingRewards}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingRewards ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <div className="relative flex-1 sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
                  <input
                    type="search"
                    value={rewardSearch}
                    onChange={(e) => setRewardSearch(e.target.value)}
                    placeholder="Search email, user ID, order ID..."
                    className="w-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg pl-9 pr-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                  />
                </div>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: `All Players (${rewards.length})` },
                  {
                    id: 'unclaimed',
                    label: `Unclaimed Rewards (${rewards.filter((r) => (r.paddock_wins >= 10 && !r.polybag_claimed) || (r.paddock_wins >= 20 && !r.coupon_claimed)).length})`,
                  },
                  {
                    id: 'claimed',
                    label: `Claimed (${rewards.filter((r) => r.polybag_claimed || r.coupon_claimed).length})`,
                  },
                  {
                    id: 'lv20',
                    label: `LV 20 Cleared (${rewards.filter((r) => r.paddock_wins >= 20).length})`,
                  },
                  {
                    id: 'lv30',
                    label: `LV ${MAX_GAME_LEVEL} Cleared (${rewards.filter((r) => r.paddock_wins >= MAX_GAME_LEVEL).length})`,
                  },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setRewardFilter(pill.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    rewardFilter === pill.id
                      ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950'
                      : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {loadingRewards ? (
              <div className="p-12 flex justify-center text-neutral-500 dark:text-neutral-400">
                <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading Game Rewards...
              </div>
            ) : (
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1060px] text-left text-sm">
                    <thead className="bg-neutral-50 dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                      <tr>
                        <th className="p-4 font-medium min-w-[230px]">Player</th>
                        <th className="p-4 font-medium min-w-[150px]">Level Progress</th>
                        <th className="p-4 font-medium min-w-[220px]">Polybag Gift (LV 10 / 15)</th>
                        <th className="p-4 font-medium min-w-[210px]">GAME10 Coupon (LV 20)</th>
                        <th className="p-4 font-medium text-right min-w-[220px]">Controls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {filteredRewards.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                            No player reward records match your filter.
                          </td>
                        </tr>
                      ) : filteredRewards.map((row) => {
                        const isBusy = updatingRewardUserId === row.user_id;
                        const eligiblePolybagQty =
                          row.paddock_wins >= 15 ? 2 : row.paddock_wins >= 10 ? 1 : 0;
                        const eligibleCoupon = row.paddock_wins >= 20;

                        return (
                          <tr key={row.user_id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/50 transition-colors">
                            <td className="p-4">
                              <div className="font-semibold text-neutral-900 dark:text-white break-all">
                                {row.email || 'No email'}
                              </div>
                              <div className="text-[11px] font-mono text-neutral-400 dark:text-neutral-500 mt-0.5">
                                {row.user_id.slice(0, 12)}...
                              </div>
                            </td>

                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <select
                                  disabled={isBusy}
                                  value={row.paddock_wins}
                                  onChange={(e) => handleChangePlayerWins(row, Number(e.target.value))}
                                  className="bg-neutral-100 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-neutral-900 dark:text-white focus:outline-none cursor-pointer"
                                >
                                  {Array.from({ length: MAX_GAME_LEVEL + 1 }, (_, lv) => (
                                    <option key={lv} value={lv}>
                                      LV {lv}/{MAX_GAME_LEVEL}
                                    </option>
                                  ))}
                                </select>
                                {row.paddock_wins >= MAX_GAME_LEVEL && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/15 text-amber-600 dark:text-amber-400">
                                    MAX
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="p-4">
                              {row.polybag_claimed ? (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                                    SENT ({row.polybag_claimed_qty || 1}×)
                                  </span>
                                  <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                                    {row.polybag_claimed_order_id ? (
                                      <button
                                        type="button"
                                        onClick={() => jumpToOrderDetails(row.polybag_claimed_order_id!)}
                                        className="font-mono text-sky-600 dark:text-sky-400 hover:underline"
                                      >
                                        Order #{row.polybag_claimed_order_id.slice(0, 8)}
                                      </button>
                                    ) : (
                                      <span>Manual</span>
                                    )}
                                    {row.polybag_claimed_at && (
                                      <span>· {new Date(row.polybag_claimed_at).toLocaleDateString()}</span>
                                    )}
                                  </div>
                                </div>
                              ) : eligiblePolybagQty > 0 ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                  <Gift className="w-3.5 h-3.5" />
                                  READY ({eligiblePolybagQty}× UNCLAIMED)
                                </span>
                              ) : (
                                <span className="text-xs text-neutral-400 dark:text-neutral-500">
                                  Locked (Need LV 10)
                                </span>
                              )}
                            </td>

                            <td className="p-4">
                              {row.coupon_claimed ? (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                                    USED (GAME10)
                                  </span>
                                  <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                                    {row.coupon_claimed_order_id ? (
                                      <button
                                        type="button"
                                        onClick={() => jumpToOrderDetails(row.coupon_claimed_order_id!)}
                                        className="font-mono text-sky-600 dark:text-sky-400 hover:underline"
                                      >
                                        Order #{row.coupon_claimed_order_id.slice(0, 8)}
                                      </button>
                                    ) : (
                                      <span>Manual</span>
                                    )}
                                    {row.coupon_claimed_at && (
                                      <span>· {new Date(row.coupon_claimed_at).toLocaleDateString()}</span>
                                    )}
                                  </div>
                                </div>
                              ) : eligibleCoupon ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
                                  <Tag className="w-3.5 h-3.5" />
                                  AVAILABLE (GAME10)
                                </span>
                              ) : (
                                <span className="text-xs text-neutral-400 dark:text-neutral-500">
                                  Locked (Need LV 20)
                                </span>
                              )}
                            </td>

                            <td className="p-4 text-right whitespace-nowrap">
                              <div className="flex flex-wrap items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleTogglePolybagClaimed(row)}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors disabled:opacity-50 ${
                                    row.polybag_claimed
                                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
                                      : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                                  }`}
                                >
                                  {row.polybag_claimed ? 'Reset Gift' : 'Mark Sent'}
                                </button>

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleToggleCouponClaimed(row)}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors disabled:opacity-50 ${
                                    row.coupon_claimed
                                      ? 'bg-sky-500/10 border-sky-500/30 text-sky-600 dark:text-sky-400 hover:bg-sky-500/20'
                                      : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                                  }`}
                                >
                                  {row.coupon_claimed ? 'Reset GAME10' : 'Mark Used'}
                                </button>

                                {(row.polybag_claimed || row.coupon_claimed) && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleResetAllRewardsForUser(row)}
                                    title="Reset both Polybag Gift & GAME10"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors disabled:opacity-50"
                                  >
                                    {isBusy ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <RotateCcw className="w-3.5 h-3.5" />
                                    )}
                                    <span>All</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MESSAGES TAB */}
        {activeTab === 'messages' && (
          <>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
              <h2 className="text-xl font-bold">public.contact_messages</h2>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
                <input
                  type="search"
                  value={messageSearch}
                  onChange={(e) => setMessageSearch(e.target.value)}
                  placeholder="Search by email address..."
                  className="w-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg pl-9 pr-3 py-2 text-base sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-700"
                />
              </div>
            </div>

            {loadingMessages ? (
              <div className="p-12 flex justify-center text-neutral-500 dark:text-neutral-400">
                <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading Messages...
              </div>
            ) : (
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-neutral-50 dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                      <tr>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[190px]" onClick={() => handleMessageSort('name')}>
                          <div className="flex items-center gap-1">Sender <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[180px]" onClick={() => handleMessageSort('subject')}>
                          <div className="flex items-center gap-1">Subject <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium whitespace-nowrap min-w-[300px]">Message</th>
                        <th className="p-4 font-medium cursor-pointer whitespace-nowrap min-w-[140px]" onClick={() => handleMessageSort('created_at')}>
                          <div className="flex items-center gap-2 whitespace-nowrap">Date <ArrowUpDown className="w-4 h-4 shrink-0" /></div>
                        </th>
                        <th className="p-4 font-medium text-right whitespace-nowrap min-w-[140px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {sortedMessages.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                            {messageSearch.trim() ? 'No messages match your search.' : 'No messages found.'}
                          </td>
                        </tr>
                      ) : sortedMessages.map((msg) => (
                        <tr key={msg.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/50 transition-colors">
                          <td className="p-4 min-w-[190px]">
                            <div className="font-semibold text-neutral-900 dark:text-white whitespace-nowrap">{msg.name}</div>
                            <div className="text-xs text-neutral-500 dark:text-neutral-400">{msg.email}</div>
                          </td>
                          <td className="p-4 font-medium text-neutral-900 dark:text-white min-w-[180px]">
                            <div className="whitespace-nowrap">{msg.subject || 'No Subject'}</div>
                          </td>
                          <td className="p-4 text-xs min-w-[300px] max-w-[360px] truncate text-neutral-600 dark:text-neutral-300">
                            {msg.message}
                          </td>
                          <td className="p-4 text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                            {msg.created_at ? new Date(msg.created_at).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="p-4 text-right whitespace-nowrap min-w-[140px]">
                            <div className="flex items-center justify-end">
                              <button
                                type="button"
                                onClick={() => handleDeleteMessage(msg.id)}
                                className="w-9 h-9 flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg text-red-500 transition-colors"
                                title="Delete Message"
                              >
                                <Trash2 className="w-[18px] h-[18px]" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
