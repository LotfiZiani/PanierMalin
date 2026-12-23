import { createWorker } from 'tesseract.js';
import { SupermarketId } from '../types';

export interface LocalScannedPromo {
  id: string;
  productName: string;
  priceEur: number;
  oldPriceEur?: number;
  discountPercent?: number;
  storeId: SupermarketId;
  city: string;
  createdAt: string;
}

const LOCAL_PROMOS_KEY = 'pm_local_ocr_promos_v1';

export function loadSavedLocalPromos(): LocalScannedPromo[] {
  try {
    const raw = localStorage.getItem(LOCAL_PROMOS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalPromos(promos: LocalScannedPromo[]): void {
  try {
    localStorage.setItem(LOCAL_PROMOS_KEY, JSON.stringify(promos));
  } catch {
    // ignore quota errors
  }
}

export function slugifyFrenchCity(city: string): string {
  return city
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Generates city-tailored French catalogue & flyer links (Zero API keys).
 */
export function buildCityFlyerLinks(city: string, postalCode: string): {
  aggregatorUrl: string;
  storeUrls: Record<SupermarketId, string>;
} {
  const slug = slugifyFrenchCity(city || 'paris');
  const qCity = encodeURIComponent(`${city} ${postalCode}`.trim());

  return {
    aggregatorUrl: `https://www.bonial.fr/villes/${slug}/prospectus-supermarches`,
    storeUrls: {
      lidl: `https://www.lidl.fr/c/prospectus-en-ligne/s10008074`,
      leclerc: `https://www.e.leclerc/cat/promotions?q=${qCity}`,
      carrefour: `https://www.carrefour.fr/catalogue?q=${qCity}`,
      aldi: `https://www.aldi.fr/offres-de-la-semaine.html`,
      intermarche: `https://www.intermarche.com/catalogues`,
      auchan: `https://www.auchan.fr/catalogues`,
      superu: `https://www.coursesu.com/promotions`,
    },
  };
}

/**
 * Parses raw French OCR text from a flyer screenshot or supermarket price tag
 * into structured LocalScannedPromo entries (100% on-device, zero API keys).
 */
export function parseFrenchFlyerText(
  rawText: string,
  storeId: SupermarketId,
  city: string
): LocalScannedPromo[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 2);

  const results: LocalScannedPromo[] = [];
  const priceRegex = /(\d{1,3})\s*[.,€]\s*(\d{2})\s*€?/g;
  const discountRegex = /-\s*(\d{1,2})\s*%/;
  const today = new Date().toISOString().slice(0, 10);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const matches = Array.from(line.matchAll(priceRegex));
    if (matches.length === 0) continue;

    const prices = matches
      .map((m) => Number(`${m[1]}.${m[2]}`))
      .filter((n) => n >= 0.2 && n <= 150);
    if (prices.length === 0) continue;

    const promoPrice = Math.min(...prices);
    const oldPrice = prices.length >= 2 ? Math.max(...prices) : undefined;

    // Look for discount % on same line or adjacent line
    const discMatch =
      line.match(discountRegex) ||
      lines[i - 1]?.match(discountRegex) ||
      lines[i + 1]?.match(discountRegex);
    let discountPercent = discMatch ? Number(discMatch[1]) : undefined;
    if (!discountPercent && oldPrice && oldPrice > promoPrice) {
      discountPercent = Math.round(((oldPrice - promoPrice) / oldPrice) * 100);
    }

    // Extract product name: strip prices & symbols from same line, or take previous descriptive line
    let nameCandidate = line
      .replace(priceRegex, '')
      .replace(discountRegex, '')
      .replace(/[€%*|_~]/g, '')
      .trim();

    if (nameCandidate.length < 4 && i > 0) {
      const prev = lines[i - 1]
        .replace(priceRegex, '')
        .replace(discountRegex, '')
        .replace(/[€%*|_~]/g, '')
        .trim();
      if (prev.length >= 4) nameCandidate = prev;
    }

    if (nameCandidate.length < 3) {
      nameCandidate = `Produit promo (${promoPrice.toFixed(2)} €)`;
    }

    results.push({
      id: `ocr-${Date.now()}-${i}`,
      productName: nameCandidate.slice(0, 72),
      priceEur: Number(promoPrice.toFixed(2)),
      oldPriceEur: oldPrice && oldPrice > promoPrice ? Number(oldPrice.toFixed(2)) : undefined,
      discountPercent: discountPercent && discountPercent <= 80 ? discountPercent : undefined,
      storeId,
      city,
      createdAt: today,
    });
  }

  // Deduplicate by name + price
  const seen = new Set<string>();
  return results
    .filter((r) => {
      const k = `${r.productName.toLowerCase()}-${r.priceEur}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 12);
}

/**
 * Runs 100% local on-device French OCR (Tesseract.js, zero API keys).
 */
export async function scanFlyerImageLocal(
  file: File,
  storeId: SupermarketId,
  city: string,
  onProgress?: (pct: number) => void
): Promise<{ promos: LocalScannedPromo[]; rawText: string }> {
  const worker = await createWorker('fra', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number' && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    },
  });

  try {
    const { data } = await worker.recognize(file);
    const rawText = data.text || '';
    const promos = parseFrenchFlyerText(rawText, storeId, city);
    return { promos, rawText };
  } finally {
    await worker.terminate();
  }
}
