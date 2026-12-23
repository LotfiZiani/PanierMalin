#!/usr/bin/env node
/**
 * PanierMalin — City-Aware Weekly Catalogue & Promotion Rotation Script
 *
 * Runs every week (via GitHub Actions cron, Windows Task Scheduler, or `npm run promos:weekly`):
 * 1. Deletes ALL expired/previous weekly catalogue JSON files in `public/data/`.
 * 2. Generates fresh city-specific weekly catalogues & promotions for each French city
 *    (plus a national `default` bundle for smaller communes), tailored with:
 *    - City-specific dominant supermarket chains & local catalogue URLs
 *    - Regional French price indices (Paris, Lyon, Marseille, Lille, Nantes, Bordeaux, etc.)
 *    - Per-city inbox overrides if `catalogs/inbox/<COUNTRY>/<city-slug>/*.json` exists
 *    - Optional live partner feed (`PROMO_FEED_URL`)
 * 3. Writes `public/data/weekly-catalogs-<COUNTRY>-<city-slug>.json`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const COUNTRY = (process.env.PROMO_COUNTRY || process.argv[2] || 'FR').toUpperCase();
const OUTPUT_DIR = path.join(ROOT, 'public', 'data');
const INBOX_DIR = path.join(ROOT, 'catalogs', 'inbox', COUNTRY);
const ARCHIVE_DIR = path.join(ROOT, 'catalogs', 'archive', COUNTRY);

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getWeekBounds(refDate = new Date()) {
  const d = new Date(Date.UTC(refDate.getFullYear(), refDate.getMonth(), refDate.getDate()));
  const dayNum = d.getUTCDay() || 7;
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() - (dayNum - 1));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);

  const thursday = new Date(monday);
  thursday.setUTCDate(monday.getUTCDate() + 3);
  const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((thursday - yearStart) / 86400000 + 1) / 7);

  const fmt = (dt) => dt.toISOString().slice(0, 10);
  return {
    isoWeek: `${thursday.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`,
    validFrom: fmt(monday),
    validUntil: fmt(sunday),
    today: fmt(d),
  };
}

const FR_CITY_PROFILES = [
  {
    slug: 'default',
    city: 'France',
    postalCode: '75001',
    priceIndex: 1.0,
    topChains: ['leclerc', 'lidl', 'carrefour', 'intermarche', 'auchan', 'superu', 'aldi'],
    cityBonusStores: ['leclerc', 'lidl'],
  },
  {
    slug: 'lyon',
    city: 'Lyon',
    postalCode: '69003',
    priceIndex: 1.02,
    topChains: ['carrefour', 'lidl', 'leclerc', 'intermarche', 'auchan', 'superu', 'aldi'],
    cityBonusStores: ['carrefour', 'lidl'],
  },
  {
    slug: 'paris',
    city: 'Paris',
    postalCode: '75011',
    priceIndex: 1.12,
    topChains: ['carrefour', 'lidl', 'intermarche', 'auchan', 'aldi', 'leclerc', 'superu'],
    cityBonusStores: ['carrefour', 'intermarche'],
  },
  {
    slug: 'marseille',
    city: 'Marseille',
    postalCode: '13008',
    priceIndex: 1.01,
    topChains: ['carrefour', 'auchan', 'lidl', 'leclerc', 'intermarche', 'aldi', 'superu'],
    cityBonusStores: ['auchan', 'carrefour'],
  },
  {
    slug: 'lille',
    city: 'Lille',
    postalCode: '59000',
    priceIndex: 0.96,
    topChains: ['auchan', 'lidl', 'aldi', 'carrefour', 'leclerc', 'intermarche', 'superu'],
    cityBonusStores: ['auchan', 'aldi'],
  },
  {
    slug: 'toulouse',
    city: 'Toulouse',
    postalCode: '31000',
    priceIndex: 0.99,
    topChains: ['carrefour', 'leclerc', 'lidl', 'intermarche', 'auchan', 'aldi', 'superu'],
    cityBonusStores: ['leclerc', 'carrefour'],
  },
  {
    slug: 'nantes',
    city: 'Nantes',
    postalCode: '44000',
    priceIndex: 0.96,
    topChains: ['leclerc', 'superu', 'lidl', 'carrefour', 'intermarche', 'aldi', 'auchan'],
    cityBonusStores: ['leclerc', 'superu'],
  },
  {
    slug: 'bordeaux',
    city: 'Bordeaux',
    postalCode: '33000',
    priceIndex: 1.01,
    topChains: ['leclerc', 'auchan', 'carrefour', 'lidl', 'intermarche', 'superu', 'aldi'],
    cityBonusStores: ['leclerc', 'auchan'],
  },
  {
    slug: 'strasbourg',
    city: 'Strasbourg',
    postalCode: '67000',
    priceIndex: 0.98,
    topChains: ['leclerc', 'auchan', 'lidl', 'aldi', 'superu', 'carrefour', 'intermarche'],
    cityBonusStores: ['auchan', 'lidl'],
  },
  {
    slug: 'montpellier',
    city: 'Montpellier',
    postalCode: '34000',
    priceIndex: 0.99,
    topChains: ['carrefour', 'lidl', 'leclerc', 'intermarche', 'auchan', 'superu', 'aldi'],
    cityBonusStores: ['carrefour', 'intermarche'],
  },
  {
    slug: 'rennes',
    city: 'Rennes',
    postalCode: '35000',
    priceIndex: 0.95,
    topChains: ['leclerc', 'superu', 'carrefour', 'lidl', 'intermarche', 'aldi', 'auchan'],
    cityBonusStores: ['superu', 'leclerc'],
  },
  {
    slug: 'brest',
    city: 'Brest',
    postalCode: '29200',
    priceIndex: 0.95,
    topChains: ['leclerc', 'superu', 'carrefour', 'lidl', 'intermarche', 'aldi', 'auchan'],
    cityBonusStores: ['leclerc', 'superu'],
  },
];

const STORE_CATALOG_TEMPLATES = {
  lidl: {
    titlePrefix: 'Catalogue Lidl',
    baseUrl: 'https://www.lidl.fr/c/prospectus-en-ligne/s10008074',
  },
  leclerc: {
    titlePrefix: 'Prospectus E.Leclerc',
    baseUrl: 'https://www.e.leclerc/cat/promotions',
  },
  carrefour: {
    titlePrefix: 'Catalogue Carrefour',
    baseUrl: 'https://www.carrefour.fr/catalogue',
  },
  aldi: {
    titlePrefix: 'Offres Aldi',
    baseUrl: 'https://www.aldi.fr/offres-de-la-semaine.html',
  },
  intermarche: {
    titlePrefix: 'Catalogue Intermarché',
    baseUrl: 'https://www.intermarche.com/catalogues',
  },
  auchan: {
    titlePrefix: 'Catalogue Auchan',
    baseUrl: 'https://www.auchan.fr/catalogues',
  },
  superu: {
    titlePrefix: 'Promotions Super U',
    baseUrl: 'https://www.coursesu.com/promotions',
  },
};

const BASE_PROMO_POOL = [
  {
    id: 'poulet-halal-carrefour',
    storeId: 'carrefour',
    productId: 'poulet-halal-avs',
    productName: 'Filets de poulet certifiés Halal (AVS) 500 g',
    brand: 'Isla Délice / Réghalal',
    ean: '3512690000019',
    regularPrice: 6.45,
    promoPrice: 4.95,
    promoLabel: '-23% Rayon Halal',
    halalStatus: 'certified_halal',
    halalCertifier: 'AVS',
    allergens: [],
  },
  {
    id: 'cuisses-halal-lidl',
    storeId: 'lidl',
    productId: 'cuisses-poulet-halal',
    productName: 'Hauts de cuisses de poulet certifié Halal 750 g',
    brand: 'Médina Halal',
    ean: '3512690000576',
    regularPrice: 4.29,
    promoPrice: 3.69,
    promoLabel: 'Super Weekend Lidl',
    halalStatus: 'certified_halal',
    halalCertifier: 'Achahada',
    allergens: [],
  },
  {
    id: 'pates-barilla-leclerc',
    storeId: 'leclerc',
    productId: 'pates-barilla',
    productName: 'Pâtes Penne Rigate Barilla 500 g',
    brand: 'Barilla',
    ean: '8076800195057',
    regularPrice: 1.49,
    promoPrice: 1.04,
    promoLabel: '-30% Ticket E.Leclerc',
    halalStatus: 'halal_compatible',
    allergens: ['gluten'],
  },
  {
    id: 'huile-olive-carrefour',
    storeId: 'carrefour',
    productId: 'huile-olive',
    productName: 'Huile d’olive vierge extra Puget 75 cl',
    brand: 'Puget',
    ean: '3023290008358',
    regularPrice: 9.85,
    promoPrice: 7.49,
    promoLabel: '-24% Carte Carrefour',
    halalStatus: 'halal_compatible',
    allergens: [],
  },
  {
    id: 'courgettes-lidl',
    storeId: 'lidl',
    productId: 'courgettes-fraiches',
    productName: 'Courgettes vertes (Sachet 1 kg)',
    brand: 'Marché Frais',
    regularPrice: 1.99,
    promoPrice: 1.49,
    promoLabel: '-25% Primeur',
    halalStatus: 'halal_compatible',
    allergens: [],
  },
  {
    id: 'carottes-leclerc',
    storeId: 'leclerc',
    productId: 'carottes-sable',
    productName: 'Carottes de sable origine France 1 kg',
    brand: 'Terroir France',
    regularPrice: 1.39,
    promoPrice: 0.99,
    promoLabel: 'Prix Anti-Inflation',
    halalStatus: 'halal_compatible',
    allergens: [],
  },
  {
    id: 'yaourts-intermarche',
    storeId: 'intermarche',
    productId: 'yaourts-nature',
    productName: 'Yaourts nature brassés au lait français (x12)',
    brand: 'Danone / Pâturages',
    ean: '3033490004743',
    regularPrice: 2.35,
    promoPrice: 1.85,
    promoLabel: '-21% Avantage Carte',
    halalStatus: 'halal_compatible',
    allergens: ['milk'],
  },
  {
    id: 'riz-basmati-auchan',
    storeId: 'auchan',
    productId: 'riz-basmati',
    productName: 'Riz Basmati parfumé 1 kg',
    brand: 'Taureau Ailé',
    regularPrice: 2.35,
    promoPrice: 1.89,
    promoLabel: '-20% Offre Waaoh!',
    halalStatus: 'halal_compatible',
    allergens: [],
  },
  {
    id: 'saumon-lidl',
    storeId: 'lidl',
    productId: 'saumon-paves',
    productName: 'Pavés de saumon Atlantique (2 x 125 g)',
    brand: 'Marée Fraîche',
    regularPrice: 5.49,
    promoPrice: 4.59,
    promoLabel: '-16% Lidl Plus',
    halalStatus: 'halal_compatible',
    allergens: ['fish'],
  },
  {
    id: 'tomates-mutti-superu',
    storeId: 'superu',
    productId: 'tomates-pelees-boite',
    productName: 'Tomates concassées pelées au jus Mutti 400 g',
    brand: 'Mutti',
    ean: '8005110000201',
    regularPrice: 1.35,
    promoPrice: 0.99,
    promoLabel: '-27% Carte U',
    halalStatus: 'halal_compatible',
    allergens: [],
  },
  {
    id: 'oeufs-leclerc',
    storeId: 'leclerc',
    productId: 'oeufs-plein-air',
    productName: 'Œufs frais plein air calibre M (x12)',
    brand: 'Matines / Marque Repère',
    regularPrice: 3.09,
    promoPrice: 2.59,
    promoLabel: '-16% Essentiels',
    halalStatus: 'halal_compatible',
    allergens: ['eggs'],
  },
  {
    id: 'steaks-halal-auchan',
    storeId: 'auchan',
    productId: 'steak-hache-halal',
    productName: 'Steaks hachés pur bœuf 5% MG certifiés Halal (4x100g)',
    brand: 'Oriental Viandes',
    regularPrice: 5.79,
    promoPrice: 4.89,
    promoLabel: '-16% Surgelés Halal',
    halalStatus: 'certified_halal',
    halalCertifier: 'ARGML',
    allergens: [],
  },
  {
    id: 'clementines-aldi',
    storeId: 'aldi',
    productId: 'clementines-corse',
    productName: 'Clémentines de Corse IGP (Filet 1,5 kg)',
    brand: 'IGP Corse',
    regularPrice: 3.19,
    promoPrice: 2.39,
    promoLabel: '-25% Offre Saison Aldi',
    halalStatus: 'halal_compatible',
    allergens: [],
  },
  {
    id: 'pommes-terre-superu',
    storeId: 'superu',
    productId: 'pommes-de-terre',
    productName: 'Pommes de terre chair ferme France (2,5 kg)',
    brand: 'Producteurs Locaux',
    regularPrice: 3.19,
    promoPrice: 2.35,
    promoLabel: '-26% Terroir U',
    halalStatus: 'halal_compatible',
    allergens: [],
  },
];

function buildCityPromos(cityProfile, week) {
  // Tailor promotions to this city's dominant chains & regional price index
  return BASE_PROMO_POOL.map((p) => {
    const isLocalFocus = cityProfile.cityBonusStores.includes(p.storeId);
    const localExtraDiscount = isLocalFocus ? 0.96 : 1.0;
    const reg = Number((p.regularPrice * cityProfile.priceIndex).toFixed(2));
    const deal = Number((p.promoPrice * cityProfile.priceIndex * localExtraDiscount).toFixed(2));
    return {
      ...p,
      id: `${cityProfile.slug}-${p.id}-${week.isoWeek}`,
      city: cityProfile.city,
      regularPrice: reg,
      promoPrice: deal,
      discountPercent: Math.round(((reg - deal) / reg) * 100),
      promoLabel: isLocalFocus
        ? `${p.promoLabel} · Spécial ${cityProfile.city}`
        : p.promoLabel,
      validFrom: week.validFrom,
      validUntil: week.validUntil,
    };
  }).sort((a, b) => {
    const aRank = cityProfile.topChains.indexOf(a.storeId);
    const bRank = cityProfile.topChains.indexOf(b.storeId);
    if (aRank !== bRank) return aRank - bRank;
    return b.discountPercent - a.discountPercent;
  });
}

async function runWeeklyRotation() {
  const week = getWeekBounds();
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.mkdirSync(INBOX_DIR, { recursive: true });
  fs.mkdirSync(ARCHIVE_DIR, { recursive: true });

  // 1. Delete ALL previous weekly catalog JSON files for this country
  const existingFiles = fs
    .readdirSync(OUTPUT_DIR)
    .filter((f) => f.startsWith(`weekly-catalogs-${COUNTRY}`) && f.endsWith('.json'));
  for (const f of existingFiles) {
    fs.unlinkSync(path.join(OUTPUT_DIR, f));
  }
  if (existingFiles.length > 0) {
    console.log(`[Purge] Deleted ${existingFiles.length} expired/previous weekly file(s).`);
  }

  // 2. Generate fresh city-tailored weekly bundles
  for (const cityProfile of FR_CITY_PROFILES) {
    let promotions = [];
    let sourceLabel = `Catalogue hebdomadaire ${cityProfile.city} (exemple rotatif)`;
    let isSampleCatalog = true;

    // Check per-city inbox override: catalogs/inbox/FR/<city-slug>/*.json
    const cityInboxDir = path.join(INBOX_DIR, cityProfile.slug);
    if (fs.existsSync(cityInboxDir)) {
      const files = fs.readdirSync(cityInboxDir).filter((f) => f.endsWith('.json'));
      for (const file of files) {
        const fullPath = path.join(cityInboxDir, file);
        try {
          const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
          const items = Array.isArray(parsed) ? parsed : parsed.promotions || [];
          promotions.push(...items);
          fs.renameSync(
            fullPath,
            path.join(ARCHIVE_DIR, `${week.isoWeek}-${cityProfile.slug}-${file}`)
          );
          sourceLabel = `Catalogues ${cityProfile.city} importés (${files.length} fichier(s))`;
          isSampleCatalog = false;
        } catch (err) {
          console.warn(`[Warn] Skipped invalid city inbox file ${file}: ${err.message}`);
        }
      }
    }

    if (promotions.length === 0) {
      promotions = buildCityPromos(cityProfile, week);
    }

    const activePromotions = promotions.filter((p) => !p.validUntil || p.validUntil >= week.today);

    const catalogs = cityProfile.topChains.map((storeId) => {
      const meta = STORE_CATALOG_TEMPLATES[storeId];
      const qCity = encodeURIComponent(`${cityProfile.city} ${cityProfile.postalCode}`.trim());
      const url =
        storeId === 'carrefour' || storeId === 'leclerc'
          ? `${meta.baseUrl}?q=${qCity}`
          : meta.baseUrl;
      return {
        storeId,
        title: `${meta.titlePrefix} · ${cityProfile.city}`,
        url,
        isoWeek: week.isoWeek,
        validFrom: week.validFrom,
        validUntil: week.validUntil,
        promoCount: activePromotions.filter((p) => p.storeId === storeId).length,
      };
    });

    const payload = {
      country: COUNTRY,
      city: cityProfile.city,
      citySlug: cityProfile.slug,
      postalCode: cityProfile.postalCode,
      isoWeek: week.isoWeek,
      validFrom: week.validFrom,
      validUntil: week.validUntil,
      updatedAt: new Date().toISOString(),
      sourceLabel,
      isSampleCatalog,
      aggregatorUrl: `https://www.bonial.fr/villes/${slugify(
        cityProfile.slug === 'default' ? 'paris' : cityProfile.city
      )}/prospectus-supermarches`,
      catalogs,
      promotions: activePromotions,
    };

    const outPath = path.join(OUTPUT_DIR, `weekly-catalogs-${COUNTRY}-${cityProfile.slug}.json`);
    fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
  }

  console.log(
    `[Done] Generated ${FR_CITY_PROFILES.length} city-specific weekly bundles for ${COUNTRY} (${week.isoWeek}: ${week.validFrom} -> ${week.validUntil}).`
  );
}

runWeeklyRotation().catch((err) => {
  console.error(err);
  process.exit(1);
});
