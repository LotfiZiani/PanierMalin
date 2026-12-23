import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  Camera,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  ScanBarcode,
  ShieldCheck,
  Store,
  Trash2,
} from 'lucide-react';
import { SupermarketId } from '../types';
import { useApp } from '../context/AppContext';
import { findFrenchCity, FRENCH_CITIES, SUPERMARKET_LIST, SUPERMARKETS } from '../data/frenchMarket';
import { PRODUCT_MAP } from '../data/products';
import { ProductThumb } from '../components/ProductThumb';
import { SupermarketLogo } from '../components/SupermarketLogo';
import { ProductDetailModal, ProductModalTarget } from '../components/ProductDetailModal';
import {
  fetchRealNearbySupermarkets,
  RealNearbyStore,
  reverseGeocodeFrance,
} from '../services/frenchOpenApis';
import {
  buildCityFlyerLinks,
  loadSavedLocalPromos,
  LocalScannedPromo,
  saveLocalPromos,
  scanFlyerImageLocal,
} from '../services/localFlyerOcr';
import {
  loadCountryWeeklyCatalog,
  WeeklyCatalogBundle,
  WeeklyPromotionItem,
} from '../services/weeklyCatalogService';

export const DealsScreen: React.FC = () => {
  const {
    account,
    addToShoppingList,
    addLiveProductToShoppingList,
    updatePreferences,
    showToast,
  } = useApp();
  const prefs = account.preferences;

  const [weeklyBundle, setWeeklyBundle] = useState<WeeklyCatalogBundle | null>(null);
  const [selectedStore, setSelectedStore] = useState<SupermarketId | 'all'>('all');
  const [realStores, setRealStores] = useState<RealNearbyStore[]>([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [detailTarget, setDetailTarget] = useState<ProductModalTarget | null>(null);

  // Zero-API-key local flyer OCR state
  const [ocrStoreId, setOcrStoreId] = useState<SupermarketId>(
    prefs.usualSupermarkets[0] || 'lidl'
  );
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [savedLocalPromos, setSavedLocalPromos] = useState<LocalScannedPromo[]>(() =>
    loadSavedLocalPromos()
  );
  const flyerInputRef = useRef<HTMLInputElement | null>(null);

  const cityFlyers = buildCityFlyerLinks(prefs.city, prefs.postalCode);

  useEffect(() => {
    let active = true;
    setSelectedStore('all');
    loadCountryWeeklyCatalog(prefs.country, prefs.city).then((bundle) => {
      if (active) setWeeklyBundle(bundle);
    });

    const cityObj = findFrenchCity(prefs.postalCode || prefs.city);
    const lat = prefs.lat ?? cityObj.lat;
    const lon = prefs.lon ?? cityObj.lon;
    setStoresLoading(true);
    fetchRealNearbySupermarkets(lat, lon)
      .then((list) => {
        if (active) setRealStores(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setStoresLoading(false);
      });

    return () => {
      active = false;
    };
  }, [prefs.country, prefs.city, prefs.postalCode, prefs.lat, prefs.lon]);

  // Filter weekly promotions by strict allergies, Halal mode, and selected store
  const visiblePromos: WeeklyPromotionItem[] = (weeklyBundle?.promotions || []).filter((p) => {
    if (selectedStore !== 'all' && p.storeId !== selectedStore) return false;
    if (p.allergens.some((a) => prefs.allergies.includes(a))) return false;
    if (prefs.halal.enabled && p.halalStatus === 'not_halal') return false;
    return true;
  });

  const handleAddWeeklyPromo = (promo: WeeklyPromotionItem) => {
    if (promo.productId && PRODUCT_MAP[promo.productId]) {
      addToShoppingList(
        promo.productId,
        1,
        'deal',
        promo.storeId,
        `Catalogue ${weeklyBundle?.isoWeek || ''} · -${promo.discountPercent}%`
      );
      return;
    }
    addLiveProductToShoppingList(
      {
        code: promo.ean || promo.id,
        name: promo.productName,
        brand: promo.brand,
        quantity: '1 unité',
        nutriScore: 'B',
        allergens: promo.allergens,
        rawAllergens: promo.allergens,
        additives: [],
        ingredientsText: '',
        labels: [],
        halalStatus: promo.halalStatus,
        halalCertifier: promo.halalCertifier,
        halalReasons: [],
        containsPork: false,
        containsAlcohol: false,
        flaggedAdditives: [],
      },
      promo.promoPrice,
      promo.storeId,
      `Catalogue ${SUPERMARKETS[promo.storeId].name} (-${promo.discountPercent}%)`
    );
  };

  const handleGpsLocate = () => {
    if (!navigator.geolocation) {
      showToast('Géolocalisation non supportée par ce navigateur', 'warning');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const addr = await reverseGeocodeFrance(latitude, longitude);
        if (addr) {
          updatePreferences({
            city: addr.city,
            postalCode: addr.postalCode,
            region: addr.region,
            lat: latitude,
            lon: longitude,
          });
          showToast(`Position détectée : ${addr.city} (${addr.postalCode})`, 'success');
        }
      },
      () => showToast('Autorisez la géolocalisation ou choisissez votre ville dans Réglages', 'warning')
    );
  };

  const handleFlyerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrLoading(true);
    setOcrProgress(5);
    try {
      const { promos } = await scanFlyerImageLocal(file, ocrStoreId, prefs.city, (pct) =>
        setOcrProgress(pct)
      );
      if (promos.length === 0) {
        showToast(
          'Aucun prix détecté sur cette image — essayez une capture plus nette.',
          'warning'
        );
      } else {
        const updated = [...promos, ...savedLocalPromos];
        setSavedLocalPromos(updated);
        saveLocalPromos(updated);
        showToast(`${promos.length} promo(s) extraite(s) localement !`, 'success');
      }
    } catch {
      showToast('Erreur lors de la lecture locale de l’image', 'warning');
    } finally {
      setOcrLoading(false);
      setOcrProgress(0);
      if (flyerInputRef.current) flyerInputRef.current.value = '';
    }
  };

  const removeSavedPromo = (id: string) => {
    const next = savedLocalPromos.filter((p) => p.id !== id);
    setSavedLocalPromos(next);
    saveLocalPromos(next);
  };

  const addLocalPromoToList = (promo: LocalScannedPromo) => {
    addLiveProductToShoppingList(
      {
        code: promo.id,
        name: promo.productName,
        brand: SUPERMARKETS[promo.storeId].name,
        quantity: '1 unité',
        nutriScore: 'B',
        allergens: [],
        rawAllergens: [],
        additives: [],
        ingredientsText: '',
        labels: [],
        halalStatus: 'halal_compatible',
        halalReasons: ['Promo importée depuis votre prospectus local'],
        containsPork: false,
        containsAlcohol: false,
        flaggedAdditives: [],
      },
      promo.priceEur,
      promo.storeId,
      `Prospectus ${SUPERMARKETS[promo.storeId].name} (${promo.priceEur.toFixed(2)} €)`
    );
  };

  const listProductIds = new Set(account.shoppingList.map((i) => i.productId));

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17261F]">
            Catalogues & Promos · {prefs.city}
          </h1>
          <p className="text-xs sm:text-sm text-[#5A6B62] mt-1">
            Changez de ville pour mettre à jour instantanément les catalogues et promotions de la semaine.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Choisir votre ville"
            value={FRENCH_CITIES.some((c) => c.city === prefs.city) ? prefs.city : ''}
            onChange={(e) => {
              const m = findFrenchCity(e.target.value);
              updatePreferences({
                city: m.city,
                postalCode: m.postalCode,
                region: m.region,
                lat: m.lat,
                lon: m.lon,
              });
              showToast(`Catalogues & promos mis à jour pour ${m.city} (${m.postalCode})`, 'success');
            }}
            className="px-3 py-1.5 rounded-xl bg-white border border-[#E2DACB] text-xs font-bold text-[#17261F]"
          >
            {!FRENCH_CITIES.some((c) => c.city === prefs.city) && (
              <option value="">{prefs.city}</option>
            )}
            {FRENCH_CITIES.map((c) => (
              <option key={c.postalCode} value={c.city}>
                📍 {c.city} ({c.postalCode})
              </option>
            ))}
          </select>

          {weeklyBundle && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EEF6F1] text-[#1F6B48] text-xs font-bold">
              <CalendarDays className="w-3.5 h-3.5" />
              {weeklyBundle.isoWeek} · {weeklyBundle.validFrom} → {weeklyBundle.validUntil}
            </span>
          )}
        </div>
      </div>

      {/* 1. Country Weekly Catalogues (Filterable + Direct Official Link) */}
      <section className="card-premium p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#5A6B62]">
            Catalogues de la semaine · {prefs.city} ({prefs.postalCode})
          </div>
          <a
            href={cityFlyers.aggregatorUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1F6B48] hover:bg-[#175438] text-white text-xs font-bold"
          >
            <MapPin className="w-3.5 h-3.5" />
            Tous les prospectus à {prefs.city}
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {(weeklyBundle?.catalogs || SUPERMARKET_LIST.map((s) => ({ storeId: s.id, title: s.name, url: cityFlyers.storeUrls[s.id], promoCount: 0 }))).map((cat) => {
            const store = SUPERMARKETS[cat.storeId];
            const active = selectedStore === store.id;
            return (
              <div
                key={store.id}
                onClick={() => setSelectedStore(active ? 'all' : store.id)}
                className={`p-3 rounded-2xl border flex flex-col justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EEF6F1] border-[#1F6B48] ring-1 ring-[#1F6B48]'
                    : 'bg-[#FAF8F3] hover:bg-[#F1F6F3] border-[#EAE4D7]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <SupermarketLogo storeId={store.id} size="sm" showName={false} />
                  <a
                    href={cat.url || cityFlyers.storeUrls[store.id]}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="p-1 rounded-lg hover:bg-white text-[#6A7B72]"
                    title={`Ouvrir ${cat.title}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div>
                  <div className="text-xs font-bold text-[#17261F]">{store.shortName}</div>
                  <div className="text-[10px] text-[#5A6B62]">
                    {cat.promoCount} promo(s)
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Weekly Rotated Promotions Feed (loaded from public/data/weekly-catalogs-FR.json) */}
      <section className="card-premium p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-lg font-bold text-[#17261F]">
                Promotions de la semaine ({visiblePromos.length})
              </h2>
              {weeklyBundle?.isSampleCatalog && (
                <span className="px-2 py-0.5 rounded-full bg-[#F3EFE6] text-[#6A7B72] text-[10px] font-bold">
                  Catalogue rotatif exemple
                </span>
              )}
            </div>
            <p className="text-xs text-[#5A6B62] mt-0.5">
              Filtrées selon vos allergies{prefs.halal.enabled ? ' et le Mode Halal' : ''} · Valables jusqu’au{' '}
              <strong>{weeklyBundle?.validUntil || 'dimanche'}</strong>.
            </p>
          </div>
          {selectedStore !== 'all' && (
            <button
              onClick={() => setSelectedStore('all')}
              className="text-xs font-bold text-[#1F6B48] hover:underline cursor-pointer"
            >
              Voir toutes les enseignes
            </button>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          {visiblePromos.map((promo) => {
            const catalogProd = promo.productId ? PRODUCT_MAP[promo.productId] : undefined;
            const reg = Number(promo.regularPrice.toFixed(2));
            const deal = Number(promo.promoPrice.toFixed(2));
            const inList = promo.productId ? listProductIds.has(promo.productId) : false;

            return (
              <div
                key={promo.id}
                onClick={() =>
                  catalogProd &&
                  setDetailTarget({
                    product: catalogProd,
                    highlightStoreId: promo.storeId,
                    promoPriceOverride: deal,
                    regularPriceOverride: reg,
                    promoLabel: promo.promoLabel,
                    eanOverride: promo.ean,
                    cityLabel: promo.city || prefs.city,
                  })
                }
                className="p-4 rounded-2xl bg-[#FAF8F3] hover:bg-[#F1F6F3] border border-[#EAE4D7] flex items-center justify-between gap-3 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {catalogProd ? (
                    <ProductThumb product={catalogProd} sizeClass="w-14 h-14" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-white border border-[#EAE4D7] flex items-center justify-center text-xs font-bold text-[#5A6B62] shrink-0">
                      €
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-[#C86419] text-white text-[11px] font-extrabold">
                        -{promo.discountPercent}%
                      </span>
                      <SupermarketLogo storeId={promo.storeId} size="sm" />
                      <span className="text-[11px] font-semibold text-[#5A6B62]">
                        · {promo.city || prefs.city}
                      </span>
                      {prefs.halal.enabled && promo.halalStatus === 'certified_halal' && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#EEF6F1] text-[#1F6B48] text-[10px] font-bold">
                          <ShieldCheck className="w-3 h-3" />
                          {promo.halalCertifier || 'Halal'}
                        </span>
                      )}
                    </div>

                    <div className="text-sm font-bold text-[#17261F] line-clamp-2 leading-snug">
                      {promo.productName}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#5A6B62]">
                      {promo.ean && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-[#E5DEC9] text-[10px] font-mono font-semibold text-[#35463E]">
                          <ScanBarcode className="w-3 h-3 text-[#1F6B48]" />
                          {promo.ean}
                        </span>
                      )}
                      <span>Fin : {promo.validUntil}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-xs line-through text-[#8D9A93]">{reg.toFixed(2)} €</div>
                    <div className="font-display text-lg font-bold text-[#1F6B48]">
                      {deal.toFixed(2)} €
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddWeeklyPromo(promo);
                    }}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      inList
                        ? 'bg-[#EEF6F1] text-[#1F6B48]'
                        : 'bg-[#17261F] hover:bg-[#1F6B48] text-white'
                    }`}
                  >
                    {inList ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Ajouté
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" /> Liste
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Zero-API-Key On-Device Flyer / Price-Tag OCR Importer */}
      <section className="card-premium p-5 space-y-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#1F6B48]">
            Ajouter vos propres promos (Photo prospectus · Sans clé API)
          </div>
          <p className="text-xs text-[#5A6B62] mt-0.5">
            Capturez une page de prospectus local : PanierMalin lit les prix directement sur votre appareil.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={ocrStoreId}
            onChange={(e) => setOcrStoreId(e.target.value as SupermarketId)}
            className="px-3 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-xs font-bold text-[#17261F]"
          >
            {SUPERMARKET_LIST.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={ocrLoading}
            onClick={() => flyerInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#17261F] hover:bg-[#1F6B48] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {ocrLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Lecture locale ({ocrProgress}%)...
              </>
            ) : (
              <>
                <Camera className="w-4 h-4" />
                Photo / capture d’un prospectus
              </>
            )}
          </button>
          <input
            ref={flyerInputRef}
            type="file"
            accept="image/*"
            onChange={handleFlyerUpload}
            className="hidden"
          />
        </div>

        {savedLocalPromos.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[#EFEAE0]">
            <div className="text-xs font-bold text-[#17261F]">
              Vos promos importées ({savedLocalPromos.length})
            </div>
            <div className="grid md:grid-cols-2 gap-2.5">
              {savedLocalPromos.map((p) => (
                <div
                  key={p.id}
                  className="p-3.5 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <SupermarketLogo storeId={p.storeId} size="sm" />
                      {p.discountPercent && (
                        <span className="px-1.5 py-0.5 rounded bg-[#C86419] text-white text-[10px] font-bold">
                          -{p.discountPercent}%
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-bold text-[#17261F] truncate">{p.productName}</div>
                    <div className="text-[11px] text-[#5A6B62]">
                      {p.city} · {p.createdAt}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="font-display font-bold text-base text-[#1F6B48]">
                      {p.priceEur.toFixed(2)} €
                    </div>
                    <button
                      onClick={() => addLocalPromoToList(p)}
                      className="p-2 rounded-xl bg-[#1F6B48] text-white cursor-pointer"
                      title="Ajouter à ma liste"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => removeSavedPromo(p.id)}
                      className="p-1.5 rounded-lg text-[#8A9890] hover:text-red-600 cursor-pointer"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 4. Real Nearby Supermarkets (OpenStreetMap Live) */}
      <section className="card-premium p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#1F6B48]">
              Vrais supermarchés autour de {prefs.city} ({prefs.postalCode})
            </div>
            <p className="text-xs text-[#5A6B62]">
              Adresses et distances réelles (OpenStreetMap)
            </p>
          </div>
          <button
            onClick={handleGpsLocate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF6F1] hover:bg-[#E1F0E7] text-[#1F6B48] text-xs font-bold cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            Me géolocaliser
          </button>
        </div>

        {storesLoading ? (
          <div className="flex items-center gap-2 text-xs text-[#5A6B62] py-3">
            <Loader2 className="w-4 h-4 animate-spin text-[#1F6B48]" />
            Recherche des magasins autour de {prefs.city}...
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {realStores.slice(0, 6).map((st) => (
              <div
                key={st.id}
                className="p-3 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7] flex items-start justify-between gap-2"
              >
                <div className="min-w-0 flex items-start gap-2">
                  {st.chainId !== 'other' ? (
                    <SupermarketLogo storeId={st.chainId} size="sm" showName={false} />
                  ) : (
                    <Store
                      className="w-4 h-4 mt-0.5 shrink-0"
                      style={{ color: SUPERMARKETS.carrefour.color }}
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#17261F] truncate">{st.name}</div>
                    <div className="text-[11px] text-[#5A6B62] truncate mt-0.5">{st.address}</div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-white border border-[#E5DEC9] text-[11px] font-bold text-[#1F6B48] shrink-0">
                  {st.distanceKm.toFixed(1)} km
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
      <ProductDetailModal target={detailTarget} onClose={() => setDetailTarget(null)} />
    </div>
  );
};
