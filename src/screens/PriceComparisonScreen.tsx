import React, { useState } from 'react';
import { Award, Scale, Split, Store, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUPERMARKET_LIST, SUPERMARKETS } from '../data/frenchMarket';
import { PRODUCT_MAP, PRODUCTS } from '../data/products';
import { filterProductsForUser } from '../engines/dietaryEngine';
import {
  compareBasketAcrossStores,
  getEffectiveStorePrice,
  getRegionalPriceIndex,
} from '../engines/pricingEngine';
import { SupermarketLogo } from '../components/SupermarketLogo';

export const PriceComparisonScreen: React.FC = () => {
  const { account, addToShoppingList } = useApp();
  const prefs = account.preferences;
  const priceIndex = getRegionalPriceIndex(prefs);
  const comparison = compareBasketAcrossStores(account.shoppingList, prefs);

  const safeProducts = filterProductsForUser(PRODUCTS, prefs);
  const [selectedProductId, setSelectedProductId] = useState<string>(
    account.shoppingList[0]?.productId || safeProducts[0]?.id || 'pates-barilla'
  );

  const selectedProduct = PRODUCT_MAP[selectedProductId] || safeProducts[0];
  const productComparison = selectedProduct
    ? SUPERMARKET_LIST.map((store) => ({
        store,
        price: getEffectiveStorePrice(selectedProduct, store.id, priceIndex),
      })).sort((a, b) => a.price.finalPrice - b.price.finalPrice)
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#12372A]">
          Comparateur de Prix Supermarchés
        </h1>
        <p className="text-sm text-[#5A6B62] mt-1">
          Comparez votre liste complète ({account.shoppingList.length} articles) entre les 7 grandes
          enseignes françaises autour de {prefs.city}.
        </p>
      </div>

      {/* Winner Summary Banner */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-[1.25rem] p-6 bg-[#173B2C] text-white space-y-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9BEEC0]">
            <Award className="w-4 h-4" />
            Meilleur magasin unique cette semaine
          </div>
          <div className="flex items-baseline justify-between">
            <div className="font-display text-3xl font-bold">
              {comparison.cheapestSingleStore.storeName}
            </div>
            <div className="font-display text-3xl font-bold text-[#9BEEC0]">
              {comparison.cheapestSingleStore.totalPrice.toFixed(2)} €
            </div>
          </div>
          <p className="text-xs text-white/85">
            Vous économisez{' '}
            <strong>{comparison.savingsSingleVsWorst.toFixed(2)} €</strong> par rapport à{' '}
            {comparison.mostExpensiveStore.storeName} (
            {comparison.mostExpensiveStore.totalPrice.toFixed(2)} €), dont{' '}
            {comparison.cheapestSingleStore.promoSavings.toFixed(2)} € de promos actives.
          </p>
        </div>

        {comparison.splitPlan && (
          <div className="card-premium p-6 bg-[#F1FAF5] border-[#BFE6D0] space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#156540]">
              <Split className="w-4 h-4" />
              Stratégie optimale en 2 supermarchés
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="font-display text-2xl font-bold text-[#12372A]">
                {SUPERMARKETS[comparison.splitPlan.primaryStoreId].name} +{' '}
                {SUPERMARKETS[comparison.splitPlan.secondaryStoreId].name}
              </div>
              <div className="font-display text-3xl font-bold text-[#1B7A4E]">
                {comparison.splitPlan.splitTotal.toFixed(2)} €
              </div>
            </div>
            <p className="text-xs text-[#355A47]">
              Économie supplémentaire de{' '}
              <strong>{comparison.splitPlan.savingsVsBestSingle.toFixed(2)} €</strong> vs le
              meilleur magasin unique, et{' '}
              <strong>{comparison.splitPlan.savingsVsMostExpensive.toFixed(2)} €</strong> vs le plus
              cher !
            </p>
          </div>
        )}
      </div>

      {/* Full Basket Ranking across all 7 chains */}
      <section className="card-premium p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#12372A] flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#1B7A4E]" />
            Classement des 7 enseignes pour votre panier
          </h2>
        </div>

        <div className="space-y-3">
          {comparison.storeSummaries.map((s, idx) => {
            const store = SUPERMARKETS[s.storeId];
            const maxVal = comparison.mostExpensiveStore.totalPrice || 1;
            const barWidth = Math.max(25, Math.round((s.totalPrice / maxVal) * 100));
            const diffFromBest = Number((s.totalPrice - comparison.cheapestSingleStore.totalPrice).toFixed(2));

            return (
              <div key={s.storeId} className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center ${
                        idx === 0 ? 'bg-[#1B7A4E] text-white' : 'bg-[#E5DEC9] text-[#35463E]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <SupermarketLogo storeId={s.storeId} size="sm" />
                    {s.isPreferredStore && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#DED6C6] text-[#4A5B52]">
                        Enseigne habituelle
                      </span>
                    )}
                    {s.promoItemsCount > 0 && (
                      <span className="text-[11px] font-bold text-[#C86419]">
                        {s.promoItemsCount} promo(s)
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-3">
                    {diffFromBest > 0 ? (
                      <span className="text-xs font-semibold text-[#8A5A3A]">
                        +{diffFromBest.toFixed(2)} €
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-[#1B7A4E]">Le moins cher</span>
                    )}
                    <span className="font-display text-xl font-bold text-[#12372A]">
                      {s.totalPrice.toFixed(2)} €
                    </span>
                  </div>
                </div>

                <div className="w-full h-2.5 bg-[#EAE4D7] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${idx === 0 ? 'bg-[#1B7A4E]' : 'bg-[#8FA69A]'}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
                <div className="flex flex-wrap justify-between text-[11px] text-[#66776E] mt-1.5">
                  <span>{store.typicalSavingsNote}</span>
                  {s.loyaltyBackTotal > 0 && (
                    <span className="font-bold text-blue-700">
                      +{s.loyaltyBackTotal.toFixed(2)} € cagnottés ({store.loyaltyProgram.split(' ')[0]})
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Product-by-Product Price Inspector */}
      {selectedProduct && (
        <section className="card-premium p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#12372A]">
                Comparateur produit par produit
              </h2>
              <p className="text-xs text-[#5A6B62]">
                Comparez le prix exact et le prix au kilo/litre dans chaque enseigne.
              </p>
            </div>
            <select
              value={selectedProduct.id}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-bold text-[#12372A] max-w-full"
            >
              {safeProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.unitLabel})
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {productComparison.map(({ store, price }, idx) => (
              <div
                key={store.id}
                className={`p-4 rounded-2xl border ${
                  idx === 0
                    ? 'bg-[#F1FAF5] border-[#1B7A4E] ring-1 ring-[#1B7A4E]'
                    : 'bg-[#FAF8F3] border-[#EAE4D7]'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-[#12372A]">{store.name}</span>
                  {idx === 0 && (
                    <span className="text-[10px] font-extrabold text-[#1B7A4E] flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3" /> Top
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-2xl font-bold text-[#12372A]">
                    {price.finalPrice.toFixed(2)} €
                  </span>
                  {price.hasPromo && (
                    <span className="text-xs line-through text-[#8A9991]">
                      {price.regularPrice.toFixed(2)} €
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#5A6B62] mt-1">
                  {price.unitPrice.toFixed(2)} {price.unitSuffix}
                </div>
                {price.hasPromo && (
                  <div className="mt-2 text-[11px] font-bold text-[#C86419]">
                    -{price.discountPercent}% · {price.promoLabel || 'Promo'}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => addToShoppingList(selectedProduct.id, 1, 'manual')}
              className="px-4 py-2 rounded-xl bg-[#12372A] hover:bg-[#1B7A4E] text-white text-xs font-bold cursor-pointer"
            >
              + Ajouter « {selectedProduct.name} » à ma liste
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
