import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  ExternalLink,
  Plus,
  ScanBarcode,
  ShoppingBasket,
  Tag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUPERMARKET_LIST } from '../data/frenchMarket';
import { PRODUCT_MAP } from '../data/products';
import { ProductThumb } from '../components/ProductThumb';
import { SupermarketLogo } from '../components/SupermarketLogo';
import { ProductDetailModal, ProductModalTarget } from '../components/ProductDetailModal';
import { runAiBudgetOptimizer } from '../engines/aiOptimizer';
import { compareBasketAcrossStores } from '../engines/pricingEngine';
import { buildShoppingDayAssistant } from '../engines/shoppingAssistant';
import { buildCityFlyerLinks } from '../services/localFlyerOcr';
import {
  loadCountryWeeklyCatalog,
  WeeklyCatalogBundle,
} from '../services/weeklyCatalogService';

export const DashboardScreen: React.FC = () => {
  const {
    account,
    setActiveScreen,
    openRecipeDetail,
    addToShoppingList,
    applyAllCheaperSwaps,
  } = useApp();

  const prefs = account.preferences;
  const optimizer = runAiBudgetOptimizer(account);
  const assistant = buildShoppingDayAssistant(account);
  const comparison = compareBasketAcrossStores(account.shoppingList, prefs);
  const cityFlyers = buildCityFlyerLinks(prefs.city, prefs.postalCode);

  const [weeklyBundle, setWeeklyBundle] = useState<WeeklyCatalogBundle | null>(null);
  const [detailTarget, setDetailTarget] = useState<ProductModalTarget | null>(null);

  useEffect(() => {
    let active = true;
    loadCountryWeeklyCatalog(prefs.country, prefs.city).then((b) => {
      if (active) setWeeklyBundle(b);
    });
    return () => {
      active = false;
    };
  }, [prefs.country, prefs.city]);

  const weeklyTopPromos = (weeklyBundle?.promotions || [])
    .filter((p) => {
      if (p.allergens.some((a) => prefs.allergies.includes(a))) return false;
      if (prefs.halal.enabled && p.halalStatus === 'not_halal') return false;
      return true;
    })
    .slice(0, 3);

  const spentThisWeek = account.shoppingHistory
    .slice(0, 1)
    .reduce((sum, trip) => sum + trip.totalSpent, 0);
  const remainingWeekly = Number(Math.max(0, prefs.weeklyBudget - spentThisWeek).toFixed(2));
  const spentPct = Math.min(100, Math.round((spentThisWeek / Math.max(1, prefs.weeklyBudget)) * 100));
  const remainingItems = account.shoppingList.filter((i) => !i.checked).length;
  const topMeals = optimizer.topPromoMeals.slice(0, 2);

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Calm, Human Greeting + Primary Actions */}
      <section className="card-premium p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#5A6B62]">
              {prefs.city} ({prefs.postalCode}) · Prochaines courses : {assistant.shoppingDayLabel}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17261F] mt-1">
              Bonjour {account.name.split(' ')[0]}
            </h1>
          </div>
          <button
            onClick={() => setActiveScreen('price-comparison')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F6B48] bg-[#EEF6F1] hover:bg-[#E1F0E7] px-3 py-1.5 rounded-full cursor-pointer"
          >
            <SupermarketLogo
              storeId={comparison.cheapestSingleStore.storeId}
              size="sm"
              showName={false}
            />
            <span>
              {comparison.cheapestSingleStore.storeName} :{' '}
              {comparison.cheapestSingleStore.totalPrice.toFixed(2)} €
            </span>
          </button>
        </div>

        {/* Simple Weekly Budget Bar */}
        <div
          onClick={() => setActiveScreen('budget')}
          className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7] space-y-2 cursor-pointer"
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-bold text-[#4A5B52]">Budget de la semaine</span>
            <span className="text-sm font-bold text-[#17261F]">
              {spentThisWeek.toFixed(2)} €{' '}
              <span className="text-xs font-normal text-[#6A7B72]">/ {prefs.weeklyBudget} €</span>
            </span>
          </div>
          <div className="w-full h-2 bg-[#E8E2D6] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${spentPct > 90 ? 'bg-[#C86419]' : 'bg-[#1F6B48]'}`}
              style={{ width: `${spentPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-[#5A6B62]">
            <span>Reste {remainingWeekly.toFixed(2)} €</span>
            <span className="font-semibold text-[#1F6B48]">
              ~{optimizer.estimatedMonthlySavings} € économisés / mois
            </span>
          </div>
        </div>

        {/* Two Simple Everyday Actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setActiveScreen('scanner')}
            className="py-3.5 px-4 rounded-2xl bg-[#1F6B48] hover:bg-[#175438] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ScanBarcode className="w-4 h-4 shrink-0" />
            <span>Scanner un prix</span>
          </button>
          <button
            onClick={() => setActiveScreen('shopping-list')}
            className="py-3.5 px-4 rounded-2xl bg-[#F4F0E6] hover:bg-[#EAE3D5] text-[#17261F] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShoppingBasket className="w-4 h-4 text-[#1F6B48] shrink-0" />
            <span>Ma liste ({remainingItems})</span>
          </button>
        </div>

        {/* Clear brand-to-store-brand swap tip */}
        {optimizer.swapSuggestions.length > 0 && (
          <div className="pt-3 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#4A5B52]">
              Remplacez <strong>{optimizer.swapSuggestions.length} produit(s) de marque</strong> par
              des équivalents moins chers :{' '}
              <strong className="text-[#1F6B48]">
                -{optimizer.totalSwapSavings.toFixed(2)} €
              </strong>{' '}
              (pas des coupons).
            </span>
            <button
              onClick={() => applyAllCheaperSwaps()}
              className="font-bold text-[#1F6B48] hover:underline cursor-pointer"
            >
              Remplacer maintenant
            </button>
          </div>
        )}
      </section>

      {/* Next Shopping Trip Compact Summary */}
      <section className="card-premium p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F4F0E6] text-[#1F6B48] flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#17261F]">
              Prochaines courses : {assistant.shoppingDayLabel}
            </div>
            <div className="text-xs text-[#5A6B62]">
              Panier estimé à{' '}
              <strong>{comparison.cheapestSingleStore.totalPrice.toFixed(2)} €</strong> chez{' '}
              {comparison.cheapestSingleStore.storeName}
            </div>
          </div>
        </div>
        <button
          onClick={() => setActiveScreen('price-comparison')}
          className="text-xs font-bold text-[#1F6B48] inline-flex items-center gap-1 cursor-pointer"
        >
          Comparer <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* Quick Weekly Catalogues & Top Weekly Promos */}
      <section className="card-premium p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#17261F]">
              Catalogues & promos · {weeklyBundle?.isoWeek || 'Cette semaine'}
            </h2>
            {weeklyBundle && (
              <p className="text-[11px] text-[#5A6B62]">
                Valable jusqu’au {weeklyBundle.validUntil} ({prefs.country})
              </p>
            )}
          </div>
          <button
            onClick={() => setActiveScreen('deals')}
            className="text-xs font-bold text-[#1F6B48] inline-flex items-center gap-1 cursor-pointer"
          >
            Tout voir <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {SUPERMARKET_LIST.filter((s) => prefs.usualSupermarkets.includes(s.id) || s.id === 'lidl').slice(0, 4).map((store) => (
            <a
              key={store.id}
              href={cityFlyers.storeUrls[store.id]}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FAF8F3] hover:bg-[#EEF6F1] border border-[#EAE4D7] text-xs font-bold text-[#17261F]"
            >
              <SupermarketLogo storeId={store.id} size="sm" />
              <ExternalLink className="w-3 h-3 text-[#7A8A81]" />
            </a>
          ))}
        </div>

        {weeklyTopPromos.length > 0 && (
          <div className="divide-y divide-[#F0EAE0] pt-1">
            {weeklyTopPromos.map((promo) => {
              const prod = promo.productId ? PRODUCT_MAP[promo.productId] : undefined;
              const reg = Number(promo.regularPrice.toFixed(2));
              const deal = Number(promo.promoPrice.toFixed(2));
              return (
                <div
                  key={promo.id}
                  onClick={() =>
                    prod &&
                    setDetailTarget({
                      product: prod,
                      highlightStoreId: promo.storeId,
                      promoPriceOverride: deal,
                      regularPriceOverride: reg,
                      promoLabel: promo.promoLabel,
                      eanOverride: promo.ean,
                      cityLabel: promo.city || prefs.city,
                    })
                  }
                  className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FAF8F3] rounded-xl px-1.5 -mx-1.5 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {prod ? (
                      <ProductThumb product={prod} />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#FAF8F3] border border-[#EAE4D7] flex items-center justify-center text-xs font-bold text-[#5A6B62] shrink-0">
                        €
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#17261F] truncate">
                        {promo.productName}
                      </div>
                      <div className="text-xs text-[#5A6B62] flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="font-bold text-[#C86419]">-{promo.discountPercent}%</span>
                        <SupermarketLogo storeId={promo.storeId} size="sm" />
                        <span>· {promo.city || prefs.city}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div className="text-[11px] line-through text-[#8D9A93]">
                        {reg.toFixed(2)} €
                      </div>
                      <div className="font-bold text-sm text-[#1F6B48]">{deal.toFixed(2)} €</div>
                    </div>
                    {promo.productId && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          addToShoppingList(
                            promo.productId!,
                            1,
                            'deal',
                            promo.storeId,
                            `Catalogue ${weeklyBundle?.isoWeek || ''} · -${promo.discountPercent}%`
                          );
                        }}
                        className="p-2 rounded-xl bg-[#17261F] hover:bg-[#1F6B48] text-white cursor-pointer"
                        title="Ajouter à ma liste"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2 Simple Meal Ideas */}
      <section className="card-premium p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#17261F]">
            Idées repas économiques
          </h2>
          <button
            onClick={() => setActiveScreen('recipes')}
            className="text-xs font-bold text-[#1F6B48] inline-flex items-center gap-1 cursor-pointer"
          >
            Toutes les recettes <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {topMeals.map(({ recipe, costPerServing, promoCount }) => (
            <div
              key={recipe.id}
              onClick={() => openRecipeDetail(recipe.id)}
              className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#FAF8F3] hover:bg-[#F1F6F3] border border-[#EAE4D7] transition-colors cursor-pointer"
            >
              <img
                src={recipe.image}
                alt={recipe.title}
                className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#EFEAE0]"
              />
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#17261F] line-clamp-2 leading-snug">
                  {recipe.title}
                </div>
                <div className="flex items-center gap-2 text-xs mt-1">
                  <span className="font-bold text-[#1F6B48]">
                    {costPerServing.toFixed(2)} € / part
                  </span>
                  {promoCount > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-[11px] text-[#C86419] font-semibold">
                      <Tag className="w-3 h-3" /> Éco
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      <ProductDetailModal target={detailTarget} onClose={() => setDetailTarget(null)} />
    </div>
  );
};
