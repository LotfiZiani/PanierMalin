import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ScanBarcode,
  Plus,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  Store,
} from 'lucide-react';
import { Product, SupermarketId } from '../types';
import { useApp } from '../context/AppContext';
import { SUPERMARKET_LIST, SUPERMARKETS } from '../data/frenchMarket';
import { PRODUCT_MAP } from '../data/products';
import { getEffectiveStorePrice, getRegionalPriceIndex } from '../engines/pricingEngine';
import { getProductEan, ProductThumb } from './ProductThumb';
import { HalalStatusBadge, NutriScorePill } from './ProductBadge';
import { SupermarketLogo } from './SupermarketLogo';
import { searchOpenFoodFactsFrance } from '../services/frenchOpenApis';
import { triggerIosHaptic } from '../utils/iosNative';

export interface ProductModalTarget {
  product: Product;
  highlightStoreId?: SupermarketId;
  promoPriceOverride?: number;
  regularPriceOverride?: number;
  promoLabel?: string;
  eanOverride?: string;
  cityLabel?: string;
}

interface Props {
  target: ProductModalTarget | null;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<Props> = ({ target, onClose }) => {
  const { account, addToShoppingList, addProductObjectToShoppingList } = useApp();
  const [liveIngredients, setLiveIngredients] = useState<string>('');
  const [liveAdditives, setLiveAdditives] = useState<string[]>([]);
  const [loadingOff, setLoadingOff] = useState(false);

  const product = target?.product;
  const ean = target?.eanOverride || (product ? getProductEan(product) : null);

  useEffect(() => {
    if (!target || !ean) {
      setLiveIngredients('');
      setLiveAdditives([]);
      return;
    }
    let mounted = true;
    setLoadingOff(true);
    searchOpenFoodFactsFrance(ean)
      .then((res) => {
        if (!mounted || res.length === 0) return;
        setLiveIngredients(res[0].ingredientsText || '');
        setLiveAdditives(res[0].additives || []);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingOff(false);
      });
    return () => {
      mounted = false;
    };
  }, [target, ean]);

  useEffect(() => {
    if (!target) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [target]);

  if (!target || !product) return null;

  const prefs = account.preferences;
  const priceIndex = getRegionalPriceIndex(prefs);
  const inList = account.shoppingList.some((i) => i.productId === product.id);
  const cheaperAlt = product.cheaperAlternativeId
    ? PRODUCT_MAP[product.cheaperAlternativeId]
    : undefined;

  const storePrices = SUPERMARKET_LIST.map((store) => ({
    store,
    ep: getEffectiveStorePrice(product, store.id, priceIndex),
  })).sort((a, b) => a.ep.finalPrice - b.ep.finalPrice);

  const bestStore = storePrices[0];

  const displayStoreName = target.highlightStoreId
    ? SUPERMARKETS[target.highlightStoreId].shortName
    : bestStore.store.shortName;

  return createPortal(
    <div
      className="fixed inset-0 z-[999] bg-[#0F291E]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-lg max-h-[88vh] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#EAE4D7] flex flex-col overflow-hidden animate-fade-in"
      >
        {/* Top drag handle (iPhone feel) + Close */}
        <div className="px-5 pt-3 pb-2 border-b border-[#EFEAE0] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <NutriScorePill score={product.nutriScore} />
            {prefs.halal.enabled && <HalalStatusBadge product={product} />}
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-[#FAF8F3] hover:bg-[#EFEAE0] text-[#4A5B52] cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Details */}
        <div className="overflow-y-auto p-5 space-y-5">
          {/* Big Photo + Title */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
            <ProductThumb product={product} sizeClass="w-32 h-32" />
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#5A6B62]">
                {product.brand} · {product.unitLabel}
                {target.cityLabel ? ` · ${target.cityLabel}` : ''}
              </div>
              <h2 className="font-display text-xl font-bold text-[#17261F] leading-snug">
                {product.name}
              </h2>

              {/* Big Price Highlight */}
              <div className="flex items-baseline justify-center sm:justify-start gap-2 pt-1">
                <span className="font-display text-2xl font-bold text-[#1F6B48]">
                  {(target.promoPriceOverride ?? bestStore.ep.finalPrice).toFixed(2)} €
                </span>
                {(target.regularPriceOverride || bestStore.ep.hasPromo) && (
                  <span className="text-sm line-through text-[#8D9A93]">
                    {(target.regularPriceOverride ?? bestStore.ep.regularPrice).toFixed(2)} €
                  </span>
                )}
                <span className="text-xs text-[#5A6B62]">
                  ({bestStore.ep.unitPrice.toFixed(2)} {bestStore.ep.unitSuffix})
                </span>
              </div>

              {target.promoLabel && (
                <div className="inline-block px-2.5 py-0.5 rounded-full bg-[#FEF1E6] text-[#C86419] text-xs font-bold">
                  {target.promoLabel}
                </div>
              )}
            </div>
          </div>

          {/* EAN Barcode Box (for verifying in the supermarket aisle) */}
          {ean && (
            <div className="p-3.5 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ScanBarcode className="w-5 h-5 text-[#1F6B48] shrink-0" />
                <div>
                  <div className="text-[11px] font-bold text-[#5A6B62]">
                    Code-barres à vérifier en rayon (EAN)
                  </div>
                  <div className="font-mono font-bold text-sm text-[#17261F] tracking-wider">
                    {ean}
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-white border border-[#E5DEC9] text-[#5A6B62]">
                Fin : …{ean.slice(-4)}
              </span>
            </div>
          )}

          {/* Halal & Allergy Notes */}
          {(product.halalNotes || product.allergens.length > 0) && (
            <div className="p-3.5 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7] space-y-1.5 text-xs">
              {product.halalNotes && (
                <div className="text-[#125B38]">
                  <strong>Info Halal :</strong> {product.halalNotes}
                </div>
              )}
              {product.allergens.length > 0 && (
                <div className="text-amber-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    <strong>Allergènes :</strong> {product.allergens.join(', ')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Live Open Food Facts Ingredients & Additives */}
          {(loadingOff || liveIngredients || liveAdditives.length > 0) && (
            <div className="p-3.5 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7] space-y-1.5 text-xs">
              <div className="font-bold text-[#17261F]">
                Ingrédients & Additifs (Open Food Facts)
              </div>
              {loadingOff ? (
                <div className="flex items-center gap-2 text-[#5A6B62]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1F6B48]" />
                  Chargement de la fiche produit...
                </div>
              ) : (
                <>
                  {liveAdditives.length > 0 && (
                    <div className="text-[#4A5B52]">
                      <strong>Additifs :</strong> {liveAdditives.slice(0, 10).join(', ')}
                    </div>
                  )}
                  {liveIngredients && (
                    <p className="text-[#5A6B62] leading-relaxed line-clamp-4">
                      {liveIngredients.replace(/_([^_]+)_/g, '$1')}
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {/* Prices Across All 7 French Supermarkets */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#5A6B62] flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-[#1F6B48]" />
              Prix comparés autour de {prefs.city}
            </div>
            <div className="rounded-2xl border border-[#EAE4D7] divide-y divide-[#F0EAE0] overflow-hidden">
              {storePrices.map(({ store, ep }, idx) => (
                <div
                  key={store.id}
                  className={`px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs ${
                    idx === 0 ? 'bg-[#EEF6F1]/70' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <SupermarketLogo storeId={store.id} size="sm" />
                    {idx === 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#1F6B48] text-white text-[10px] font-bold">
                        Top prix
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-2">
                    {ep.hasPromo && (
                      <span className="line-through text-[#8D9A93]">
                        {ep.regularPrice.toFixed(2)} €
                      </span>
                    )}
                    <span className="font-bold text-sm text-[#17261F]">
                      {ep.finalPrice.toFixed(2)} €
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cheaper Store-Brand Alternative Hint */}
          {cheaperAlt && (
            <div className="p-3.5 rounded-2xl bg-[#EEF6F1] border border-[#C6E4D1] flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <div className="font-bold text-[#125B38]">Équivalent moins cher disponible</div>
                <div className="text-[#355A47] truncate">{cheaperAlt.name}</div>
              </div>
              <button
                onClick={() => {
                  triggerIosHaptic('light');
                  addToShoppingList(cheaperAlt.id, 1, 'ai_optimizer');
                  onClose();
                }}
                className="px-3 py-1.5 rounded-xl bg-[#1F6B48] text-white font-bold shrink-0 cursor-pointer"
              >
                + Choisir
              </button>
            </div>
          )}
        </div>

        {/* Sticky Bottom CTA */}
        <div className="p-4 border-t border-[#EFEAE0] bg-[#FAF8F3] pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            onClick={() => {
              triggerIosHaptic('success');
              addProductObjectToShoppingList(
                product,
                target.highlightStoreId || bestStore.store.id,
                target.promoLabel
              );
              onClose();
            }}
            className="w-full py-3.5 rounded-2xl bg-[#1F6B48] hover:bg-[#175438] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {inList ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Ajouter 1 de plus à ma liste
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                Ajouter à ma liste ({displayStoreName} ·{' '}
                {(target.promoPriceOverride ?? bestStore.ep.finalPrice).toFixed(2)} €)
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
