import { supabase } from './supabase';

const VISITOR_STORAGE_KEY = 'lcp_visitor_id_v1';

export interface TrackAddToCartInput {
  productId: string | number;
  productTitle: string;
  variant?: string | null;
  quantity?: number;
  userId?: string | null;
}

export interface ProductCartStat {
  productKey: string;
  productTitle: string;
  uniqueUsers: number;
  addCount: number;
  totalQuantity: number;
  variantsSummary: string;
}

function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `fallback_${Date.now()}`;
  }
}

export async function trackAddToCart({
  productId,
  productTitle,
  variant = null,
  quantity = 1,
  userId = null,
}: TrackAddToCartInput): Promise<void> {
  if (!productTitle || quantity <= 0) return;

  try {
    const actorKey = userId ? `user:${userId}` : `anon:${getOrCreateVisitorId()}`;

    const { error } = await supabase.from('cart_add_events').insert({
      product_id: String(productId ?? productTitle),
      product_title: productTitle.trim(),
      variant: variant ? String(variant).trim() : null,
      quantity: Math.max(1, Math.floor(quantity)),
      actor_key: actorKey,
      user_id: userId ?? null,
    });

    if (error) {
      console.warn('[cartAnalytics] Failed to insert cart_add_events:', error.message);
    }
  } catch (err) {
    console.warn('[cartAnalytics] Unexpected error:', err);
  }
}

export async function fetchCartAddStats(daysBack: number | null = 14): Promise<ProductCartStat[]> {
  let query = supabase
    .from('cart_add_events')
    .select('product_id, product_title, variant, quantity, actor_key, created_at')
    .order('created_at', { ascending: false });

  if (typeof daysBack === 'number' && daysBack > 0) {
    const sinceIso = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString();
    query = query.gte('created_at', sinceIso);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }

  const grouped = new Map<
    string,
    {
      productTitle: string;
      actors: Set<string>;
      addCount: number;
      totalQuantity: number;
      variantCounts: Map<string, number>;
    }
  >();

  for (const row of data ?? []) {
    const title = row.product_title || 'Unknown Product';
    const key = `${String(row.product_id || '')}::${title}`;

    if (!grouped.has(key)) {
      grouped.set(key, {
        productTitle: title,
        actors: new Set<string>(),
        addCount: 0,
        totalQuantity: 0,
        variantCounts: new Map<string, number>(),
      });
    }

    const entry = grouped.get(key)!;
    if (row.actor_key) {
      entry.actors.add(row.actor_key);
    }
    entry.addCount += 1;
    entry.totalQuantity += Number(row.quantity) || 1;

    if (row.variant) {
      const vKey = String(row.variant);
      entry.variantCounts.set(vKey, (entry.variantCounts.get(vKey) ?? 0) + (Number(row.quantity) || 1));
    }
  }

  return Array.from(grouped.entries())
    .map(([productKey, entry]) => {
      const variantsSummary =
        Array.from(entry.variantCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([vName, count]) => `${vName} (${count})`)
          .join(', ') || '—';

      return {
        productKey,
        productTitle: entry.productTitle,
        uniqueUsers: entry.actors.size,
        addCount: entry.addCount,
        totalQuantity: entry.totalQuantity,
        variantsSummary,
      };
    })
    .sort((a, b) => b.uniqueUsers - a.uniqueUsers || b.addCount - a.addCount);
}
