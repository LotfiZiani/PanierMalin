import {
  AllergenId,
  HalalStatus,
  Product,
  ProductCategory,
  SupermarketId,
} from '../types';
import { HALAL_ADDITIVES_DB } from '../data/halalAdditives';
import { SUPERMARKET_LIST } from '../data/frenchMarket';

// ============================================================================
// 1. FRENCH GOVERNMENT ADRESSE API (api-adresse.data.gouv.fr)
// ============================================================================

export interface FrenchAddressResult {
  label: string;
  city: string;
  postalCode: string;
  region: string;
  lat: number;
  lon: number;
}

export async function searchFrenchCities(query: string): Promise<FrenchAddressResult[]> {
  if (!query || query.trim().length < 2) return [];
  const url = `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(
    query.trim()
  )}&type=municipality&limit=6`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Adresse API unavailable');
  const data = await res.json();

  return (data.features || []).map((f: any) => ({
    label: f.properties.label || f.properties.city,
    city: f.properties.city || f.properties.name,
    postalCode: f.properties.postcode || '',
    region: (f.properties.context || '').split(',').pop()?.trim() || 'France',
    lat: f.geometry.coordinates[1],
    lon: f.geometry.coordinates[0],
  }));
}

export async function reverseGeocodeFrance(
  lat: number,
  lon: number
): Promise<FrenchAddressResult | null> {
  const url = `https://api-adresse.data.gouv.fr/reverse/?lon=${lon}&lat=${lat}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const f = data.features?.[0];
  if (!f) return null;
  return {
    label: f.properties.label,
    city: f.properties.city || f.properties.name || 'France',
    postalCode: f.properties.postcode || '75001',
    region: (f.properties.context || '').split(',').pop()?.trim() || 'France',
    lat,
    lon,
  };
}

// ============================================================================
// 2. NEARBY REAL FRENCH SUPERMARKETS (OpenStreetMap Overpass API)
// ============================================================================

export interface RealNearbyStore {
  id: string;
  name: string;
  chainId: SupermarketId | 'other';
  address: string;
  distanceKm: number;
  openingHours?: string;
  lat: number;
  lon: number;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function detectFrenchChain(rawName: string): SupermarketId | 'other' {
  const s = rawName.toLowerCase();
  if (s.includes('carrefour')) return 'carrefour';
  if (s.includes('leclerc')) return 'leclerc';
  if (s.includes('lidl')) return 'lidl';
  if (s.includes('aldi')) return 'aldi';
  if (s.includes('intermarch') || s.includes('netto')) return 'intermarche';
  if (s.includes('auchan')) return 'auchan';
  if (s.includes('super u') || s.includes('hyper u') || s.includes('u express') || s.includes('système u'))
    return 'superu';
  return 'other';
}

export async function fetchRealNearbySupermarkets(
  lat: number,
  lon: number,
  radiusMeters: number = 4000
): Promise<RealNearbyStore[]> {
  const cacheKey = `pm_osm_stores_${lat.toFixed(2)}_${lon.toFixed(2)}`;
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch {
    // ignore storage errors
  }

  const query = `[out:json][timeout:12];(node["shop"="supermarket"](around:${radiusMeters},${lat},${lon});way["shop"="supermarket"](around:${radiusMeters},${lat},${lon}););out center 30;`;
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!res.ok) throw new Error('Overpass API busy');
  const data = await res.json();

  const stores: RealNearbyStore[] = [];
  const seen = new Set<string>();

  for (const el of data.elements || []) {
    const tags = el.tags || {};
    const name: string = tags.name || tags.brand || '';
    if (!name) continue;
    const elLat = el.lat ?? el.center?.lat;
    const elLon = el.lon ?? el.center?.lon;
    if (!elLat || !elLon) continue;

    const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
    const cityPart = [tags['addr:postcode'], tags['addr:city']].filter(Boolean).join(' ');
    const address = [street, cityPart].filter(Boolean).join(', ') || 'Adresse locale OSM';
    const dedupKey = `${name.toLowerCase()}-${address.toLowerCase()}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    stores.push({
      id: `osm-${el.type}-${el.id}`,
      name,
      chainId: detectFrenchChain(`${name} ${tags.brand || ''}`),
      address,
      distanceKm: haversineKm(lat, lon, elLat, elLon),
      openingHours: tags.opening_hours,
      lat: elLat,
      lon: elLon,
    });
  }

  const sorted = stores.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 14);
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(sorted));
  } catch {
    // ignore
  }
  return sorted;
}

// ============================================================================
// 3. OPEN FOOD FACTS FRANCE (Real Products, Allergens & Halal Analysis)
// ============================================================================

export interface LiveOffProduct {
  code: string;
  name: string;
  brand: string;
  quantity: string;
  imageUrl?: string;
  nutriScore: Product['nutriScore'];
  allergens: AllergenId[];
  rawAllergens: string[];
  additives: string[]; // e.g. ['E471', 'E322']
  ingredientsText: string;
  labels: string[];
  halalStatus: HalalStatus;
  halalCertifier?: string;
  halalReasons: string[];
  containsPork: boolean;
  containsAlcohol: boolean;
  flaggedAdditives: string[];
}

function mapOffAllergens(tags: string[]): AllergenId[] {
  const out = new Set<AllergenId>();
  for (const tag of tags || []) {
    const t = tag.toLowerCase();
    if (t.includes('peanut') || t.includes('arachide')) out.add('peanuts');
    if (t.includes('nut') || t.includes('coque') || t.includes('almond') || t.includes('hazelnut'))
      out.add('tree_nuts');
    if (t.includes('milk') || t.includes('lait')) out.add('milk');
    if (t.includes('egg') || t.includes('oeuf')) out.add('eggs');
    if (t.includes('gluten') || t.includes('wheat') || t.includes('blé')) out.add('gluten');
    if (t.includes('soy') || t.includes('soja')) out.add('soy');
    if (t.includes('crustacean') || t.includes('shellfish') || t.includes('crustac'))
      out.add('shellfish');
    if (t.includes('fish') || t.includes('poisson')) out.add('fish');
    if (t.includes('sesame') || t.includes('sésame')) out.add('sesame');
  }
  return Array.from(out);
}

export function analyzeOffHalalStatus(raw: any): {
  halalStatus: HalalStatus;
  halalCertifier?: string;
  halalReasons: string[];
  containsPork: boolean;
  containsAlcohol: boolean;
  flaggedAdditives: string[];
} {
  const ingredients = String(raw.ingredients_text_fr || raw.ingredients_text || '').toLowerCase();
  const labelsTags: string[] = (raw.labels_tags || []).map((l: string) => l.toLowerCase());
  const labelsStr = String(raw.labels || '').toLowerCase();
  const categoriesStr = String(raw.categories || '').toLowerCase();
  const additivesCodes: string[] = (raw.additives_tags || []).map((a: string) =>
    a.replace(/^en:/i, '').toUpperCase()
  );

  const reasons: string[] = [];
  const flaggedAdditives: string[] = [];

  // 1. Pork & pork derivatives detection
  const porkRegex = /\b(porc|porcine|jambon|lardon|lardons|saindoux|bacon|chorizo de porc|gelatine de porc|gélatine de porc)\b/i;
  const containsPork = porkRegex.test(ingredients) || porkRegex.test(raw.product_name || '');
  if (containsPork) reasons.push('Présence de porc ou dérivé porcin détectée dans les ingrédients.');

  // 2. Alcohol detection
  const alcoholRegex = /\b(alcool|éthanol|ethanol|vin blanc|vin rouge|vin rosé|bière|rhum|cognac|liqueur|kirsch|armagnac|brandy)\b/i;
  const containsAlcohol = alcoholRegex.test(ingredients) || categoriesStr.includes('boissons alcoolisées');
  if (containsAlcohol) reasons.push('Présence d’alcool ou vin de cuisine détectée.');

  // 3. EU Additives cross-check against our Halal DB
  let hasHaramAdditive = false;
  let hasDoubtfulAdditive = false;
  for (const code of additivesCodes) {
    const match = HALAL_ADDITIVES_DB.find((db) => code.startsWith(db.code));
    if (match) {
      if (match.status === 'haram') {
        hasHaramAdditive = true;
        flaggedAdditives.push(code);
        reasons.push(`${code} (${match.name}) : non-halal.`);
      } else if (match.status === 'doubtful' || match.status === 'depends') {
        hasDoubtfulAdditive = true;
        flaggedAdditives.push(code);
        reasons.push(`${code} (${match.name}) : origine animale/végétale à vérifier.`);
      }
    }
  }

  if (/\bgélatine\b|\bgelatine\b/i.test(ingredients) && !/poisson|bovine halal|végétale/i.test(ingredients)) {
    hasHaramAdditive = true;
    flaggedAdditives.push('E441');
    reasons.push('Gélatine non précisée (souvent porcine en France).');
  }

  // 4. Official Halal certification detection (strict & honest)
  const hasHalalLabel =
    labelsTags.some((l) => l.includes('halal')) || labelsStr.includes('halal');
  let certifier: string | undefined;
  if (labelsStr.includes('avs')) certifier = 'AVS';
  else if (labelsStr.includes('achahada')) certifier = 'Achahada';
  else if (labelsStr.includes('argml') || labelsStr.includes('mosquée de lyon'))
    certifier = 'ARGML';
  else if (labelsStr.includes('mosquée de paris') || labelsStr.includes('sfcvh'))
    certifier = 'SFCVH (Mosquée de Paris)';
  else if (hasHalalLabel) certifier = 'Label Halal déclaré (Open Food Facts)';

  if (containsPork || containsAlcohol || hasHaramAdditive) {
    return {
      halalStatus: 'not_halal',
      halalReasons: reasons,
      containsPork,
      containsAlcohol,
      flaggedAdditives,
    };
  }

  if (hasHalalLabel) {
    return {
      halalStatus: 'certified_halal',
      halalCertifier: certifier,
      halalReasons:
        reasons.length > 0
          ? reasons
          : [`Produit déclaré certifié Halal (${certifier}) sur Open Food Facts.`],
      containsPork: false,
      containsAlcohol: false,
      flaggedAdditives,
    };
  }

  // Meat/poultry without Halal label must NEVER be marked halal-compatible!
  const meatRegex = /\b(viande|poulet|dinde|bœuf|boeuf|veau|agneau|canard|volaille|charcuterie|saucisse)\b/i;
  if (meatRegex.test(`${raw.product_name || ''} ${categoriesStr} ${ingredients}`)) {
    return {
      halalStatus: 'not_halal',
      halalReasons: [
        'Contient de la viande/volaille sans certification Halal déclarée sur l’étiquette.',
      ],
      containsPork: false,
      containsAlcohol: false,
      flaggedAdditives,
    };
  }

  if (hasDoubtfulAdditive || /\bprésure\b/i.test(ingredients)) {
    return {
      halalStatus: 'needs_verification',
      halalReasons:
        reasons.length > 0
          ? reasons
          : ['Contient de la présure ou un additif dont l’origine doit être vérifiée.'],
      containsPork: false,
      containsAlcohol: false,
      flaggedAdditives,
    };
  }

  return {
    halalStatus: 'halal_compatible',
    halalReasons: [
      'Aucun porc, alcool ni additif douteux détecté. Naturellement compatible Halal (non labellisé certifié).',
    ],
    containsPork: false,
    containsAlcohol: false,
    flaggedAdditives,
  };
}

function parseOffRawProduct(raw: any): LiveOffProduct | null {
  const code = String(raw.code || raw._id || '').trim();
  const name = String(raw.product_name_fr || raw.product_name || '').trim();
  if (!code || !name) return null;

  const gradeRaw = String(raw.nutriscore_grade || 'b').toUpperCase();
  const nutriScore: Product['nutriScore'] = ['A', 'B', 'C', 'D', 'E'].includes(gradeRaw)
    ? (gradeRaw as Product['nutriScore'])
    : 'B';

  const halalAnalysis = analyzeOffHalalStatus(raw);
  const additives = (raw.additives_tags || []).map((a: string) =>
    a.replace(/^en:/i, '').toUpperCase()
  );

  return {
    code,
    name,
    brand: String(raw.brands || 'Marque France').split(',')[0].trim(),
    quantity: String(raw.quantity || '1 unité').trim(),
    imageUrl: raw.image_front_small_url || raw.image_small_url || undefined,
    nutriScore,
    allergens: mapOffAllergens(raw.allergens_tags || []),
    rawAllergens: (raw.allergens_tags || []).map((t: string) => t.replace(/^en:|^fr:/, '')),
    additives,
    ingredientsText: String(raw.ingredients_text_fr || raw.ingredients_text || '').trim(),
    labels: (raw.labels_tags || []).map((l: string) => l.replace(/^en:|^fr:/, '')),
    ...halalAnalysis,
  };
}

export async function searchOpenFoodFactsFrance(query: string): Promise<LiveOffProduct[]> {
  const q = query.trim();
  if (!q) return [];

  // Direct EAN barcode lookup if numeric 8-14 digits
  if (/^\d{8,14}$/.test(q)) {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(q)}.json?fields=code,product_name,product_name_fr,brands,quantity,image_front_small_url,nutriscore_grade,allergens_tags,additives_tags,ingredients_text,ingredients_text_fr,labels,labels_tags,categories`
    );
    if (!res.ok) return [];
    const data = await res.json();
    if (data.status !== 1 || !data.product) return [];
    const parsed = parseOffRawProduct(data.product);
    return parsed ? [parsed] : [];
  }

  // Primary: Open Food Facts fast Search-a-licious API (avoids legacy cgi/search.pl 503s)
  try {
    const fastUrl = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(
      q
    )}&langs=fr&page_size=10`;
    const res = await fetch(fastUrl);
    if (res.ok) {
      const data = await res.json();
      const hits = (data.hits || []).map((h: any) => ({
        ...h,
        brands: Array.isArray(h.brands)
          ? h.brands.map((b: string) => String(b).replace(/^xx:/, '')).join(', ')
          : String(h.brands || '').replace(/^xx:/g, ''),
        image_front_small_url: h.image_front_small_url || h.image_small_url || h.image_url,
      }));
      const parsed = hits
        .map(parseOffRawProduct)
        .filter((p: LiveOffProduct | null): p is LiveOffProduct => Boolean(p));
      if (parsed.length > 0) return parsed;
    }
  } catch {
    // fall through to legacy endpoint
  }

  // Fallback: Legacy French search endpoint
  const url = `https://fr.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    q
  )}&search_simple=1&action=process&json=1&page_size=10&fields=code,product_name,product_name_fr,brands,quantity,image_front_small_url,nutriscore_grade,allergens_tags,additives_tags,ingredients_text,ingredients_text_fr,labels,labels_tags,categories`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Open Food Facts API unavailable');
  const data = await res.json();
  return (data.products || [])
    .map(parseOffRawProduct)
    .filter((p: LiveOffProduct | null): p is LiveOffProduct => Boolean(p));
}

// ============================================================================
// 4. OPEN PRICES API (Real Crowdsourced French Supermarket Prices)
// ============================================================================

export interface RealOpenPriceEntry {
  id: number;
  productCode: string;
  productName: string;
  imageUrl?: string;
  priceEur: number;
  pricePer?: string;
  isDiscounted: boolean;
  priceWithoutDiscount?: number;
  discountPercent?: number;
  storeName: string;
  storeCity: string;
  chainId: SupermarketId | 'other';
  distanceKm?: number;
  date: string;
}

export async function fetchOpenPricesForBarcode(ean: string): Promise<RealOpenPriceEntry[]> {
  const url = `https://prices.openfoodfacts.org/api/v1/prices?product_code=${encodeURIComponent(
    ean
  )}&currency=EUR&size=8&order_by=-date`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.items || []).map((item: any) => {
    const priceEur = Number(item.price);
    const oldPrice = item.price_without_discount ? Number(item.price_without_discount) : undefined;
    const discountPercent =
      oldPrice && oldPrice > priceEur
        ? Math.round(((oldPrice - priceEur) / oldPrice) * 100)
        : undefined;
    const storeName = item.location?.osm_name || 'Supermarché France';
    return {
      id: item.id,
      productCode: item.product_code || ean,
      productName: item.product_name || item.product?.product_name || `Produit ${ean}`,
      imageUrl: item.product?.image_url || undefined,
      priceEur,
      pricePer: item.price_per,
      isDiscounted: Boolean(item.price_is_discounted),
      priceWithoutDiscount: oldPrice,
      discountPercent,
      storeName,
      storeCity: item.location?.osm_address_city || 'France',
      chainId: detectFrenchChain(storeName),
      date: item.date || '',
    };
  });
}

export async function fetchRealFrenchDiscountedPromos(
  size: number = 16,
  userLocation?: { city?: string; lat?: number; lon?: number; halalEnabled?: boolean }
): Promise<RealOpenPriceEntry[]> {
  const cityKey = `${(userLocation?.city || 'fr').toLowerCase().trim()}_${userLocation?.halalEnabled ? 'h1' : 'h0'}`;
  const cacheKey = `pm_real_fr_promos_v3_${cityKey}`;
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch {
    // ignore
  }

  // Fetch both city-matched promos (when city provided) and national France discounted promos in parallel
  const urls = [
    `https://prices.openfoodfacts.org/api/v1/prices?price_is_discounted=true&currency=EUR&size=100&order_by=-date`,
  ];
  if (userLocation?.city && userLocation.city.trim().length >= 2) {
    urls.unshift(
      `https://prices.openfoodfacts.org/api/v1/prices?price_is_discounted=true&currency=EUR&location_osm_address_city__like=${encodeURIComponent(
        userLocation.city.trim()
      )}&size=30&order_by=-date`
    );
  }

  const responses = await Promise.all(
    urls.map((u) => fetch(u).then((r) => (r.ok ? r.json() : { items: [] })).catch(() => ({ items: [] })))
  );
  const combinedItems = responses.flatMap((d) => d.items || []);

  const seen = new Set<string>();
  const promos: RealOpenPriceEntry[] = [];

  for (const item of combinedItems) {
    const country = String(item.location?.osm_address_country || '').toLowerCase();
    if (!country.includes('france')) continue;

    // Exclude non-food hardware/beauty products (keep only Open Food Facts food items)
    const source = String(item.product?.source || 'off').toLowerCase();
    const imgUrl = String(item.product?.image_url || '');
    if (source !== 'off' || imgUrl.includes('openproductsfacts') || imgUrl.includes('openbeautyfacts')) {
      continue;
    }

    const name = String(item.product?.product_name || item.product_name || '').trim();
    if (!name || !item.price) continue;

    // Respect Halal Mode on live Open Prices promos (exclude alcohol & pork)
    if (userLocation?.halalEnabled) {
      const lowerCheck = `${name} ${item.product?.categories_tags?.join(' ') || ''}`.toLowerCase();
      if (
        /\b(porc|jambon|lardon|lardons|saucisson|rillettes|bacon|chorizo|rosette|foie gras|canard|magret|pâté|pate|terrine|vin|bière|biere|alcool|liqueur|vodka|whisky|rhum|champagne|cidre|rosé|bordeaux|cognac|pastis|apéritif|aperitif|gin)\b/i.test(
          lowerCheck
        )
      ) {
        continue;
      }
    }

    const priceEur = Number(item.price);
    const oldPrice = item.price_without_discount ? Number(item.price_without_discount) : undefined;
    const discountPercent =
      oldPrice && oldPrice > priceEur
        ? Math.round(((oldPrice - priceEur) / oldPrice) * 100)
        : undefined;
    const storeName = item.location?.osm_name || 'Supermarché France';
    const storeCity = item.location?.osm_address_city || 'France';
    const dedup = `${item.product_code || name}-${storeName}-${priceEur}`;
    if (seen.has(dedup)) continue;
    seen.add(dedup);

    let distanceKm: number | undefined;
    const locLat = Number(item.location?.osm_lat);
    const locLon = Number(item.location?.osm_lon);
    if (userLocation?.lat && userLocation?.lon && !Number.isNaN(locLat) && !Number.isNaN(locLon) && locLat !== 0) {
      distanceKm = haversineKm(userLocation.lat, userLocation.lon, locLat, locLon);
    }

    promos.push({
      id: item.id,
      productCode: item.product_code || '',
      productName: name,
      imageUrl: imgUrl || undefined,
      priceEur,
      pricePer: item.price_per,
      isDiscounted: true,
      priceWithoutDiscount: oldPrice,
      discountPercent,
      storeName,
      storeCity,
      chainId: detectFrenchChain(storeName),
      distanceKm,
      date: item.date || '',
    });
  }

  // Sort tailored to user's location: exact city match first, then closest distance in km, then newest date
  const targetCityLower = (userLocation?.city || '').toLowerCase();
  promos.sort((a, b) => {
    const aCity = targetCityLower && a.storeCity.toLowerCase().includes(targetCityLower) ? 0 : 1;
    const bCity = targetCityLower && b.storeCity.toLowerCase().includes(targetCityLower) ? 0 : 1;
    if (aCity !== bCity) return aCity - bCity;
    if (a.distanceKm !== undefined && b.distanceKm !== undefined) {
      return a.distanceKm - b.distanceKm;
    }
    if (a.distanceKm !== undefined) return -1;
    if (b.distanceKm !== undefined) return 1;
    return b.date.localeCompare(a.date);
  });

  const sliced = promos.slice(0, size);
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(sliced));
  } catch {
    // ignore
  }
  return sliced;
}

export async function fetchRecentFrenchOpenPrices(size: number = 14): Promise<RealOpenPriceEntry[]> {
  const url = `https://prices.openfoodfacts.org/api/v1/prices?currency=EUR&size=60&order_by=-date`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Open Prices API unavailable');
  const data = await res.json();
  return (data.items || [])
    .filter((item: any) => {
      const country = String(item.location?.osm_address_country || '').toLowerCase();
      const source = String(item.product?.source || 'off').toLowerCase();
      return (
        item.price &&
        (item.product?.product_name || item.product_name) &&
        country.includes('france') &&
        source === 'off'
      );
    })
    .slice(0, size)
    .map((item: any) => {
      const priceEur = Number(item.price);
      const oldPrice = item.price_without_discount ? Number(item.price_without_discount) : undefined;
      const storeName = item.location?.osm_name || 'Magasin France';
      return {
        id: item.id,
        productCode: item.product_code || '',
        productName: item.product?.product_name || item.product_name || 'Produit scanné',
        imageUrl: item.product?.image_url || undefined,
        priceEur,
        pricePer: item.price_per,
        isDiscounted: Boolean(item.price_is_discounted),
        priceWithoutDiscount: oldPrice,
        discountPercent:
          oldPrice && oldPrice > priceEur
            ? Math.round(((oldPrice - priceEur) / oldPrice) * 100)
            : undefined,
        storeName,
        storeCity: item.location?.osm_address_city || 'France',
        chainId: detectFrenchChain(storeName),
        date: item.date || '',
      };
    });
}

/**
 * Converts a live Open Food Facts product + optional real Open Prices price
 * into our app's Product model so it works across Shopping List, Budget & Comparator.
 */
export function convertOffToCatalogProduct(
  off: LiveOffProduct,
  realPriceEur?: number
): Product {
  const basePrice = realPriceEur && realPriceEur > 0 ? realPriceEur : 2.95;
  const prices = Object.fromEntries(
    SUPERMARKET_LIST.map((s) => {
      const factor =
        s.id === 'lidl'
          ? 0.94
          : s.id === 'aldi'
          ? 0.95
          : s.id === 'leclerc'
          ? 0.96
          : s.id === 'carrefour'
          ? 1.02
          : 1.0;
      return [
        s.id,
        {
          storeId: s.id,
          regularPrice: Number((basePrice * factor).toFixed(2)),
        },
      ];
    })
  ) as Product['prices'];

  const category: ProductCategory = 'epicerie_salee';

  return {
    id: `off-${off.code}`,
    name: `${off.name} (${off.brand})`,
    nameEn: `${off.name} (${off.brand})`,
    brand: off.brand,
    imageUrl: off.imageUrl,
    isStoreBrand: false,
    category,
    unitLabel: off.quantity || '1 unité',
    unitAmountKgOrL: 1,
    unitMetric: 'unit',
    nutriScore: off.nutriScore,
    isSeasonal: false,
    shelfLifeDays: 60,
    allergens: off.allergens,
    intolerances: off.allergens.includes('milk') ? ['lactose'] : [],
    containsPork: off.containsPork,
    containsAlcohol: off.containsAlcohol,
    flaggedAdditives: off.flaggedAdditives,
    halalStatus: off.halalStatus,
    halalCertifier: off.halalCertifier,
    halalNotes: off.halalReasons[0],
    dietTags: off.allergens.includes('gluten') ? [] : ['gluten_free'],
    prices,
  };
}
