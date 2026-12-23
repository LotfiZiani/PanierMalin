import React, { useEffect, useState } from 'react';
import { Product } from '../types';
import { getProductImage } from '../data/productImages';

const IMG_CACHE_KEY = 'pm_off_img_cache_v2';

// Known real French Open Food Facts EAN barcodes / search terms for built-in catalog items
const CATALOG_OFF_HINTS: Record<string, { ean?: string; query?: string }> = {
  'pates-barilla': { ean: '8076800195057' },
  'pates-mdd': { query: 'penne rigate pates' },
  'poulet-halal-avs': { ean: '3512690000019' },
  'cuisses-poulet-halal': { query: 'poulet halal' },
  'steak-hache-halal': { query: 'steak hache halal' },
  'allumettes-volaille-halal': { query: 'allumettes volaille halal isla' },
  'huile-olive': { ean: '3023290008358' },
  'huile-olive-mdd': { query: 'huile olive vierge extra' },
  'creme-fraiche-legere': { ean: '3228021170039' },
  'creme-mdd': { query: 'creme liquide legere 15' },
  'yaourts-nature': { ean: '3033490004743' },
  'lait-demi-ecreme': { ean: '3428272970010' },
  'boisson-avoine': { query: 'boisson avoine bio' },
  'riz-basmati': { query: 'riz basmati taureau aile 1kg' },
  'semoule-couscous': { ean: '3111950000117' },
  'lentilles-corail': { query: 'lentilles corail 500g' },
  'pois-chiches-boite': { query: 'pois chiches au naturel' },
  'tomates-pelees-boite': { ean: '8005110000201' },
  'lait-coco': { query: 'lait de coco 400ml' },
  'olives-vertes': { query: 'olives vertes denoyautees' },
  'quinoa-france': { query: 'quinoa anjou' },
  'oeufs-plein-air': { query: 'oeufs plein air 12' },
  'emmental-rape': { ean: '3228020030099' },
  'pain-complet-boulangerie': { query: 'pain complet tranche' },
  'pain-mie-indus': { ean: '3228857000166' },
  'saumon-paves': { query: 'paves de saumon atlantique' },
  'colin-surgele': { query: 'filets colin alaska surgeles' },
  'haricots-verts-surgeles': { query: 'haricots verts extra fins surgeles' },
  'courgettes-fraiches': { query: 'courgettes fraiches' },
  'carottes-sable': { query: 'carottes france 1kg' },
  'pommes-de-terre': { query: 'pommes de terre chair ferme' },
  'tomates-grappe': { query: 'tomates grappe france' },
  'epinards-frais': { query: 'jeunes pousses epinards' },
  'champignons-paris': { query: 'champignons de paris frais' },
  'patates-douces': { query: 'patates douces' },
  'citrons-jaunes': { query: 'citrons jaunes' },
  'oignons-jaunes': { query: 'oignons jaunes' },
  'clementines-corse': { query: 'clementines de corse' },
};

let memoryCache: Record<string, string> | null = null;
const inflight = new Map<string, Promise<string | null>>();

function loadCache(): Record<string, string> {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(IMG_CACHE_KEY);
    memoryCache = raw ? JSON.parse(raw) : {};
  } catch {
    memoryCache = {};
  }
  return memoryCache!;
}

function saveToCache(productId: string, url: string) {
  const cache = loadCache();
  cache[productId] = url;
  try {
    localStorage.setItem(IMG_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage limits
  }
}

async function fetchRealOffImage(product: Product): Promise<string | null> {
  const hint = CATALOG_OFF_HINTS[product.id];
  if (!hint) return null;

  if (inflight.has(product.id)) {
    return inflight.get(product.id)!;
  }

  const req = (async () => {
    try {
      if (hint.ean) {
        const res = await fetch(
          `https://fr.openfoodfacts.org/api/v2/product/${hint.ean}.json?fields=image_front_small_url,image_small_url`
        );
        if (res.ok) {
          const data = await res.json();
          const img = data?.product?.image_front_small_url || data?.product?.image_small_url;
          if (img) {
            saveToCache(product.id, img);
            return img;
          }
        }
      }
      if (hint.query) {
        const res = await fetch(
          `https://search.openfoodfacts.org/search?q=${encodeURIComponent(
            hint.query
          )}&langs=fr&page_size=3`
        );
        if (res.ok) {
          const data = await res.json();
          const first = (data?.hits || []).find(
            (p: any) => p.image_front_small_url || p.image_small_url || p.image_url
          );
          const img = first?.image_front_small_url || first?.image_small_url || first?.image_url;
          if (img) {
            saveToCache(product.id, img);
            return img;
          }
        }
      }
    } catch {
      // fallback gracefully to local illustration
    }
    return null;
  })();

  inflight.set(product.id, req);
  const result = await req;
  inflight.delete(product.id);
  return result;
}

export function getProductEan(product: Product): string | null {
  if (product.id.startsWith('off-')) {
    return product.id.slice(4);
  }
  return CATALOG_OFF_HINTS[product.id]?.ean || null;
}

interface ProductThumbProps {
  product: Product;
  sizeClass?: string;
}

export const ProductThumb: React.FC<ProductThumbProps> = ({
  product,
  sizeClass = 'w-12 h-12',
}) => {
  const [src, setSrc] = useState<string>(() => {
    if (product.imageUrl) return product.imageUrl;
    const cached = loadCache()[product.id];
    return cached || getProductImage(product);
  });

  useEffect(() => {
    if (product.imageUrl) {
      setSrc(product.imageUrl);
      return;
    }
    const cached = loadCache()[product.id];
    if (cached) {
      setSrc(cached);
      return;
    }
    let mounted = true;
    fetchRealOffImage(product).then((url) => {
      if (mounted && url) setSrc(url);
    });
    return () => {
      mounted = false;
    };
  }, [product]);

  return (
    <img
      src={src}
      alt={product.name}
      loading="lazy"
      onError={() => setSrc(getProductImage(product))}
      className={`${sizeClass} rounded-xl object-contain bg-white border border-[#EAE4D7] p-0.5 shrink-0`}
    />
  );
};
