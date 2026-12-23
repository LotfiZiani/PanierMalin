import React, { useState } from 'react';
import {
  Check,
  Plus,
  Minus,
  Trash2,
  Sparkles,
  Search,
  Store,
  ShoppingBag,
  ArrowRightLeft,
  CheckCircle2,
  Home,
  Globe,
  Loader2,
  AlertTriangle,
  ScanBarcode,
} from 'lucide-react';
import { ProductCategory, SupermarketId } from '../types';
import { useApp } from '../context/AppContext';
import { CATEGORY_META, SUPERMARKETS } from '../data/frenchMarket';
import { PRODUCT_MAP, PRODUCTS } from '../data/products';
import { getProductEan, ProductThumb } from '../components/ProductThumb';
import { SupermarketLogo } from '../components/SupermarketLogo';
import { ProductDetailModal, ProductModalTarget } from '../components/ProductDetailModal';
import { filterProductsForUser } from '../engines/dietaryEngine';
import {
  compareBasketAcrossStores,
  findCheaperSwapsForList,
  getBestStoreForProduct,
  getEffectiveStorePrice,
  getRegionalPriceIndex,
} from '../engines/pricingEngine';
import { HalalStatusBadge, NutriScorePill } from '../components/ProductBadge';
import {
  convertOffToCatalogProduct,
  fetchOpenPricesForBarcode,
  LiveOffProduct,
  searchOpenFoodFactsFrance,
} from '../services/frenchOpenApis';

export const ShoppingListScreen: React.FC = () => {
  const {
    account,
    addToShoppingList,
    addLiveProductToShoppingList,
    addCustomTextItemToShoppingList,
    removeFromShoppingList,
    updateShoppingItemQty,
    toggleShoppingItemChecked,
    applySwapToItem,
    applyAllCheaperSwaps,
    clearCheckedItems,
    completeShoppingTrip,
    togglePantryItem,
    setActiveScreen,
  } = useApp();

  const prefs = account.preferences;
  const priceIndex = getRegionalPriceIndex(prefs);
  const comparison = compareBasketAcrossStores(account.shoppingList, prefs);
  const swaps = findCheaperSwapsForList(account.shoppingList, prefs);
  const swapByItemId = new Map(swaps.map((s) => [s.itemId, s]));

  const [viewMode, setViewMode] = useState<'single' | 'split'>('single');
  const [groupBy, setGroupBy] = useState<'aisle' | 'store'>('aisle');
  const [selectedStore, setSelectedStore] = useState<SupermarketId>(
    comparison.cheapestSingleStore.storeId
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSource, setSearchSource] = useState<'local' | 'live_off'>('live_off');
  const [liveResults, setLiveResults] = useState<LiveOffProduct[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [addingCode, setAddingCode] = useState<string | null>(null);
  const [showPantry, setShowPantry] = useState(false);
  const [showStoreOptions, setShowStoreOptions] = useState(false);
  const [detailTarget, setDetailTarget] = useState<ProductModalTarget | null>(null);

  const safeCatalog = filterProductsForUser(PRODUCTS, prefs);
  const searchResults =
    searchSource === 'local' && searchQuery.trim()
      ? safeCatalog
          .filter((p) =>
            `${p.name} ${p.nameEn} ${p.brand}`.toLowerCase().includes(searchQuery.toLowerCase())
          )
          .slice(0, 6)
      : [];

  const handleLiveSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;
    setLiveLoading(true);
    setLiveError(null);
    try {
      const res = await searchOpenFoodFactsFrance(searchQuery);
      setLiveResults(res);
      if (res.length === 0) setLiveError('Aucun produit trouvé sur Open Food Facts France.');
    } catch {
      setLiveError('Open Food Facts est momentanément indisponible. Utilisez le catalogue rapide.');
    } finally {
      setLiveLoading(false);
    }
  };

  const handleAddLiveProduct = async (off: LiveOffProduct) => {
    setAddingCode(off.code);
    try {
      const prices = await fetchOpenPricesForBarcode(off.code);
      const latestPrice = prices[0]?.priceEur;
      addLiveProductToShoppingList(off, latestPrice);
      setSearchQuery('');
      setLiveResults([]);
    } catch {
      addLiveProductToShoppingList(off);
    } finally {
      setAddingCode(null);
    }
  };

  const activeTotal =
    viewMode === 'split' && comparison.splitPlan
      ? comparison.splitPlan.splitTotal
      : comparison.storeSummaries.find((s) => s.storeId === selectedStore)?.totalPrice ??
        comparison.cheapestSingleStore.totalPrice;

  const overBudget = activeTotal > prefs.weeklyBudget;
  const budgetPct = Math.min(100, Math.round((activeTotal / Math.max(1, prefs.weeklyBudget)) * 100));

  // Items queued for a specific cheaper next store (from Scanner)
  const queuedNextShopItems = account.shoppingList.filter((i) => !i.checked && i.preferredStoreId);

  // Group items by category
  const grouped = new Map<ProductCategory, typeof account.shoppingList>();
  for (const item of account.shoppingList) {
    const prod = PRODUCT_MAP[item.productId];
    if (!prod) continue;
    const arr = grouped.get(prod.category) || [];
    arr.push(item);
    grouped.set(prod.category, arr);
  }

  // Group items by next store to go
  const groupedByStore = new Map<SupermarketId, typeof account.shoppingList>();
  for (const item of account.shoppingList) {
    if (!PRODUCT_MAP[item.productId]) continue;
    const targetStore =
      item.preferredStoreId ||
      (viewMode === 'split' && comparison.splitPlan
        ? comparison.splitPlan.assignments[item.id]
        : selectedStore) ||
      selectedStore;
    const arr = groupedByStore.get(targetStore) || [];
    arr.push(item);
    groupedByStore.set(targetStore, arr);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#12372A]">
            Ma Liste de Courses Intelligente
          </h1>
          <p className="text-sm text-[#5A6B62] mt-1">
            Triée par rayon · Prix estimés à {prefs.city} ({prefs.postalCode}) · Substitutions en 1 clic
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowPantry((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#E2DACB] hover:bg-[#F3EFE6] text-xs font-bold text-[#12372A] cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#1B7A4E]" />
            Mon placard ({account.pantryProductIds.length})
          </button>
          <button
            onClick={() => completeShoppingTrip(selectedStore)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#12372A] hover:bg-[#1B7A4E] text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            Valider mes courses ({activeTotal.toFixed(2)} €)
          </button>
        </div>
      </div>

      {/* Live Budget Bar & Store Mode */}
      <section className="card-premium p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#5A6B62]">
              Total estimé du panier
            </div>
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 mt-0.5">
              <span
                className={`font-display text-3xl font-bold whitespace-nowrap ${
                  overBudget ? 'text-red-600' : 'text-[#12372A]'
                }`}
              >
                {activeTotal.toFixed(2)} €
              </span>
              <span className="text-sm text-[#5A6B62] whitespace-nowrap">/ budget {prefs.weeklyBudget} €</span>
              <span className="text-xs font-bold text-[#1B7A4E] bg-[#E5F5EC] px-2.5 py-0.5 rounded-full whitespace-nowrap">
                -{comparison.savingsSingleVsWorst.toFixed(2)} € vs le plus cher
              </span>
            </div>
          </div>

          {/* Toggle Single Store vs 2-Store Split */}
          <div className="flex items-center gap-2 bg-[#F3EFE6] p-1 rounded-xl">
            <button
              onClick={() => setViewMode('single')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                viewMode === 'single' ? 'bg-white text-[#12372A] shadow-2xs' : 'text-[#5A6B62]'
              }`}
            >
              1 magasin
            </button>
            <button
              onClick={() => setViewMode('split')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                viewMode === 'split' ? 'bg-white text-[#12372A] shadow-2xs' : 'text-[#5A6B62]'
              }`}
            >
              Split malin 2 magasins
              {comparison.splitPlan && comparison.splitPlan.savingsVsBestSingle > 0
                ? ` (-${comparison.splitPlan.savingsVsBestSingle.toFixed(2)} €)`
                : ''}
            </button>
          </div>
        </div>

        {/* Budget Progress Bar */}
        <div className="w-full h-2.5 bg-[#EFEAE0] rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              overBudget ? 'bg-red-500' : 'bg-[#1B7A4E]'
            }`}
            style={{ width: `${budgetPct}%` }}
          />
        </div>

        {/* Store selector toggle (kept tucked away so the list stays clean on mobile) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="text-xs text-[#5A6B62]">
            Magasin sélectionné :{' '}
            <strong className="text-[#17261F]">{SUPERMARKETS[selectedStore].name}</strong>
          </div>
          <button
            type="button"
            onClick={() => setShowStoreOptions((v) => !v)}
            className="text-xs font-bold text-[#1F6B48] hover:underline cursor-pointer"
          >
            {showStoreOptions ? 'Masquer les magasins' : 'Changer de magasin'}
          </button>
        </div>

        {showStoreOptions &&
          (viewMode === 'single' ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {comparison.storeSummaries.map((s, idx) => (
                <button
                  key={s.storeId}
                  onClick={() => setSelectedStore(s.storeId)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    selectedStore === s.storeId
                      ? 'bg-[#17261F] text-white border-[#17261F]'
                      : 'bg-[#FAF8F3] text-[#35463E] border-[#E5DEC9] hover:border-[#1F6B48]'
                  }`}
                >
                  {s.storeName} · {s.totalPrice.toFixed(2)} €
                  {idx === 0 && (
                    <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-[#1F6B48] text-white">
                      Top
                    </span>
                  )}
                </button>
              ))}
            </div>
          ) : (
            comparison.splitPlan && (
              <div className="p-3.5 rounded-2xl bg-[#F1F8F3] border border-[#CBE4D4] flex flex-wrap items-center justify-between gap-2 text-xs text-[#125B38]">
                <div className="flex items-center gap-2 font-semibold">
                  <Store className="w-4 h-4" />
                  Répartition :{' '}
                  <strong>{SUPERMARKETS[comparison.splitPlan.primaryStoreId].name}</strong> +{' '}
                  <strong>{SUPERMARKETS[comparison.splitPlan.secondaryStoreId].name}</strong> ={' '}
                  <strong>{comparison.splitPlan.splitTotal.toFixed(2)} €</strong>
                </div>
                <button
                  onClick={() => setActiveScreen('price-comparison')}
                  className="font-bold underline cursor-pointer"
                >
                  Voir le détail
                </button>
              </div>
            )
          ))}

        {/* Swap optimization banner (clearly explained as brand-to-store-brand swaps, NOT coupons) */}
        {swaps.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-[#FAF8F3] border border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-[#3F5148]">
              <Sparkles className="w-4 h-4 shrink-0 text-[#1F6B48]" />
              <span>
                <strong>{swaps.length} produit(s) de marque</strong> peuvent être remplacés par des
                équivalents moins chers (économie :{' '}
                <strong className="text-[#1F6B48]">
                  -{swaps.reduce((acc, s) => acc + s.savingsEur, 0).toFixed(2)} €
                </strong>
                ).
              </span>
            </div>
            <button
              onClick={() => applyAllCheaperSwaps()}
              className="px-3.5 py-1.5 rounded-xl bg-[#1F6B48] hover:bg-[#175438] text-white text-xs font-bold cursor-pointer"
            >
              Remplacer les marques
            </button>
          </div>
        )}
      </section>

      {/* Pantry Quick Drawer */}
      {showPantry && (
        <section className="card-cream p-5 space-y-3 animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-[#12372A]">
                Déjà dans votre placard / frigo (Anti-gaspillage)
              </h3>
              <p className="text-xs text-[#5A6B62]">
                Cochez ce que vous avez déjà : PanierMalin évite de vous le faire racheter.
              </p>
            </div>
            <button
              onClick={() => setShowPantry(false)}
              className="text-xs font-bold text-[#1B7A4E] cursor-pointer"
            >
              Fermer
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {safeCatalog.slice(0, 18).map((p) => {
              const owned = account.pantryProductIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => togglePantryItem(p.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    owned
                      ? 'bg-[#1B7A4E] text-white border-[#1B7A4E]'
                      : 'bg-white text-[#35463E] border-[#E2DACB]'
                  }`}
                >
                  {owned ? '✓ ' : '+ '}
                  {p.name}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Quick Add Product Search (Local + Live Open Food Facts France) */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5 bg-[#F3EFE6] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setSearchSource('live_off')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                searchSource === 'live_off' ? 'bg-white text-[#125B38] shadow-2xs' : 'text-[#5A6B62]'
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-[#1B7A4E]" />
              Open Food Facts France (Live)
            </button>
            <button
              type="button"
              onClick={() => setSearchSource('local')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                searchSource === 'local' ? 'bg-white text-[#12372A] shadow-2xs' : 'text-[#5A6B62]'
              }`}
            >
              Catalogue rapide ({safeCatalog.length})
            </button>
          </div>
          {searchSource === 'live_off' && (
            <span className="text-[11px] text-[#5A6B62]">
              Tapez un nom de produit ou code-barres EAN (ex: Barilla, Isla Délice, Danone) + Entrée
            </span>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchSource === 'live_off') handleLiveSearch();
          }}
          className="space-y-2"
        >
          <div className="flex items-center gap-2 bg-white border border-[#E2DACB] rounded-2xl px-3.5 py-2.5 shadow-2xs">
            <Search className="w-4 h-4 text-[#6A7B72] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                searchSource === 'live_off'
                  ? 'Produit ou code-barres (ex: Barilla, Isla Délice)...'
                  : 'Ajouter un produit (poulet, pâtes, œufs)...'
              }
              className="flex-1 min-w-0 text-sm bg-transparent focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setLiveResults([]);
                  setLiveError(null);
                }}
                className="text-xs text-[#6A7B72] font-bold px-1.5 py-0.5 rounded-lg hover:bg-[#F3EFE6] shrink-0 cursor-pointer"
                aria-label="Effacer"
              >
                ✕
              </button>
            )}
          </div>

          {(searchQuery.trim() || searchSource === 'live_off') && (
            <div className="flex flex-wrap gap-2">
              {searchSource === 'live_off' && (
                <button
                  type="submit"
                  disabled={liveLoading || !searchQuery.trim()}
                  className="flex-1 min-w-[130px] py-2 px-3 rounded-xl bg-[#1F6B48] hover:bg-[#175438] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {liveLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Rechercher (Open Food Facts)'}
                </button>
              )}
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    addCustomTextItemToShoppingList(searchQuery.trim());
                    setSearchQuery('');
                    setLiveResults([]);
                    setLiveError(null);
                  }}
                  className="flex-1 min-w-[130px] py-2 px-3 rounded-xl bg-[#17261F] hover:bg-[#1F6B48] text-white text-xs font-bold cursor-pointer"
                >
                  + Ajouter « {searchQuery.trim().slice(0, 18)} »
                </button>
              )}
            </div>
          )}
        </form>

        {liveError && (
          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
            {liveError}
          </div>
        )}

        {/* Live Open Food Facts results */}
        {searchSource === 'live_off' && liveResults.length > 0 && (
          <div className="card-premium p-2 divide-y divide-[#EFEAE0]">
            {liveResults.map((off) => {
              const matchedAllergens = off.allergens.filter((a) => prefs.allergies.includes(a));
              const blockedByAllergy = matchedAllergens.length > 0;
              const blockedByHalal = prefs.halal.enabled && off.halalStatus === 'not_halal';
              const isBlocked = blockedByAllergy || blockedByHalal;

              return (
                <div
                  key={off.code}
                  onClick={() =>
                    setDetailTarget({
                      product: convertOffToCatalogProduct(off),
                      eanOverride: off.code,
                      cityLabel: prefs.city,
                    })
                  }
                  className="p-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FAF8F3] rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {off.imageUrl ? (
                      <img
                        src={off.imageUrl}
                        alt={off.name}
                        className="w-11 h-11 rounded-xl object-contain bg-[#FAF8F3] border border-[#EAE4D7] shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-[#F3EFE6] flex items-center justify-center text-xs font-bold text-[#5A6B62] shrink-0">
                        EAN
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#12372A] flex items-center gap-2 flex-wrap">
                        <span className="truncate">{off.name}</span>
                        <NutriScorePill score={off.nutriScore} />
                        {off.halalStatus === 'certified_halal' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F5EC] text-[#125B38]">
                            Certifié Halal ({off.halalCertifier})
                          </span>
                        )}
                        {off.halalStatus === 'halal_compatible' && prefs.halal.enabled && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F3F7F4] text-[#355A47]">
                            Compatible Halal
                          </span>
                        )}
                        {off.halalStatus === 'needs_verification' && prefs.halal.enabled && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            À vérifier ({off.flaggedAdditives.join(', ') || 'étiquette'})
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#5A6B62] truncate">
                        {off.brand} · {off.quantity} · EAN {off.code}
                      </div>
                      {isBlocked && (
                        <div className="text-[11px] font-bold text-red-600 flex items-center gap-1 mt-0.5">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          {blockedByAllergy
                            ? `Exclu (allergène : ${matchedAllergens.join(', ')})`
                            : off.halalReasons[0]}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    disabled={isBlocked || addingCode === off.code}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddLiveProduct(off);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                      isBlocked
                        ? 'bg-red-50 text-red-400 cursor-not-allowed'
                        : 'bg-[#1B7A4E] hover:bg-[#156540] text-white'
                    }`}
                  >
                    {addingCode === off.code
                      ? '...'
                      : isBlocked
                      ? 'Exclu'
                      : '+ Ajouter'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Local quick catalog results */}
        {searchResults.length > 0 && (
          <div className="mt-2 card-premium p-2 divide-y divide-[#EFEAE0]">
            {searchResults.map((p) => {
              const best = getBestStoreForProduct(p, prefs);
              return (
                <div
                  key={p.id}
                  onClick={() =>
                    setDetailTarget({
                      product: p,
                      highlightStoreId: best.storeId,
                      cityLabel: prefs.city,
                    })
                  }
                  className="p-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FAF8F3] rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProductThumb product={p} sizeClass="w-10 h-10" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#12372A] flex items-center gap-2 flex-wrap">
                        {p.name}
                        {prefs.halal.enabled && <HalalStatusBadge product={p} compact />}
                      </div>
                      <div className="text-xs text-[#5A6B62]">
                        {p.unitLabel} · Meilleur prix : {best.finalPrice.toFixed(2)} € chez{' '}
                        {SUPERMARKETS[best.storeId].name} ({best.unitPrice.toFixed(2)} {best.unitSuffix})
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      addToShoppingList(p.id, 1, 'manual');
                      setSearchQuery('');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#1B7A4E] text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    + Ajouter
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Queued for Next Cheaper Store Banner (from Barcode Scanner) */}
      {queuedNextShopItems.length > 0 && (
        <section className="p-4 rounded-2xl bg-[#E5F5EC] border border-[#BCE5CE] flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#125B38]">
            🎯 {queuedNextShopItems.length} article(s) scanné(s) réservé(s) pour votre prochain magasin moins cher.
          </div>
          <button
            onClick={() => setGroupBy(groupBy === 'store' ? 'aisle' : 'store')}
            className="px-3 py-1.5 rounded-xl bg-[#12372A] text-white text-xs font-bold cursor-pointer"
          >
            {groupBy === 'store' ? 'Voir par rayon' : 'Voir par prochain magasin'}
          </button>
        </section>
      )}

      {/* Group toggle (Aisle vs Next Store) */}
      {account.shoppingList.length > 0 && (
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5 bg-[#F3EFE6] p-1 rounded-xl">
            <button
              onClick={() => setGroupBy('aisle')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                groupBy === 'aisle' ? 'bg-white text-[#12372A] shadow-2xs' : 'text-[#5A6B62]'
              }`}
            >
              Par rayon
            </button>
            <button
              onClick={() => setGroupBy('store')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                groupBy === 'store' ? 'bg-white text-[#125B38] shadow-2xs' : 'text-[#5A6B62]'
              }`}
            >
              Par prochain magasin
            </button>
          </div>
        </div>
      )}

      {/* Shopping List Grouped by Aisle or Next Store */}
      {account.shoppingList.length === 0 ? (
        <div className="card-premium p-10 text-center space-y-3">
          <ShoppingBag className="w-10 h-10 text-[#9AA8A0] mx-auto" />
          <h3 className="font-display text-xl font-bold text-[#12372A]">
            Votre liste de courses est vide
          </h3>
          <p className="text-sm text-[#5A6B62]">
            Ajoutez des produits via la barre ci-dessus ou générez votre liste depuis les promos et
            votre planning de repas.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => setActiveScreen('deals')}
              className="px-4 py-2 rounded-xl bg-[#1B7A4E] text-white text-xs font-bold cursor-pointer"
            >
              Voir les promos locales
            </button>
            <button
              onClick={() => setActiveScreen('meal-planner')}
              className="px-4 py-2 rounded-xl bg-[#F3EFE6] text-[#12372A] text-xs font-bold cursor-pointer"
            >
              Ouvrir le planning repas
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {(groupBy === 'aisle'
            ? Array.from(grouped.entries()).map(([catId, items]) => ({
                key: catId,
                storeId: undefined as SupermarketId | undefined,
                title: `${CATEGORY_META[catId].emoji} ${CATEGORY_META[catId].labelFr}`,
                items,
              }))
            : Array.from(groupedByStore.entries()).map(([storeId, items]) => ({
                key: storeId,
                storeId,
                title: `Prochain passage : ${SUPERMARKETS[storeId].name}`,
                items,
              }))
          ).map(({ key, storeId, title, items }) => {
            return (
              <div key={key} className="card-premium overflow-hidden">
                <div className="px-5 py-3 bg-[#FAF8F3] border-b border-[#EFEAE0] flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-sm text-[#12372A]">
                    {storeId && <SupermarketLogo storeId={storeId} size="sm" showName={false} />}
                    <span>{title}</span>
                    <span className="text-xs font-semibold text-[#6A7B72]">({items.length})</span>
                  </div>
                </div>

                <div className="divide-y divide-[#F2EDE3]">
                  {items.map((item) => {
                    const prod = PRODUCT_MAP[item.productId];
                    if (!prod) return null;
                    const assignedStore =
                      item.preferredStoreId ||
                      (viewMode === 'split' && comparison.splitPlan
                        ? comparison.splitPlan.assignments[item.id] || selectedStore
                        : selectedStore);
                    const ep = getEffectiveStorePrice(prod, assignedStore, priceIndex);
                    const swap = swapByItemId.get(item.id);
                    const storeInfo = SUPERMARKETS[assignedStore];

                    return (
                      <div
                        key={item.id}
                        className={`p-4 transition-colors ${item.checked ? 'bg-[#FAF8F3]/70 opacity-65' : ''}`}
                      >
                        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              onClick={() => toggleShoppingItemChecked(item.id)}
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                                item.checked
                                  ? 'bg-[#1F6B48] border-[#1F6B48] text-white'
                                  : 'bg-white border-[#C8BFB0]'
                              }`}
                            >
                              {item.checked && <Check className="w-3.5 h-3.5" />}
                            </button>
                            <div
                              onClick={() =>
                                setDetailTarget({
                                  product: prod,
                                  highlightStoreId: assignedStore,
                                  cityLabel: prefs.city,
                                })
                              }
                              className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer group"
                            >
                              <ProductThumb product={prod} />
                              <div className="min-w-0 space-y-1">
                                <div
                                  className={`text-sm font-bold flex items-center gap-2 flex-wrap group-hover:text-[#1F6B48] ${
                                    item.checked ? 'line-through text-[#6E7E75]' : 'text-[#12372A]'
                                  }`}
                                >
                                  <span>{prod.name}</span>
                                  <NutriScorePill score={prod.nutriScore} />
                                  {prefs.halal.enabled && <HalalStatusBadge product={prod} compact />}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6B62]">
                                  <span>{prod.unitLabel}</span>
                                  <span>·</span>
                                  <span>
                                    {ep.unitPrice.toFixed(2)} {ep.unitSuffix}
                                  </span>
                                  <SupermarketLogo storeId={assignedStore} size="sm" />
                                  {ep.hasPromo && (
                                    <span className="px-1.5 py-0.5 rounded-md bg-[#FEF1E6] text-[#C86419] font-bold text-[11px]">
                                      -{ep.discountPercent}% promo
                                    </span>
                                  )}
                                  {item.swappedFromProductId && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1B7A4E]">
                                      <CheckCircle2 className="w-3 h-3" /> Optimisé
                                    </span>
                                  )}
                                  {item.note && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#156540] bg-[#E5F5EC] px-2 py-0.5 rounded-md">
                                      {item.note}
                                    </span>
                                  )}
                                  {getProductEan(prod) && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-[#4A5B52] bg-[#FAF8F3] border border-[#E5DEC9] px-1.5 py-0.5 rounded-md">
                                      <ScanBarcode className="w-3 h-3 text-[#1F6B48]" />
                                      {getProductEan(prod)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 ml-auto">
                            {/* Qty controls */}
                            <div className="flex items-center gap-1 bg-[#F3EFE6] rounded-xl p-1">
                              <button
                                onClick={() => updateShoppingItemQty(item.id, -1)}
                                className="w-6 h-6 rounded-lg hover:bg-white flex items-center justify-center cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-6 text-center text-xs font-bold">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateShoppingItemQty(item.id, 1)}
                                className="w-6 h-6 rounded-lg hover:bg-white flex items-center justify-center cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="text-right min-w-[64px]">
                              {ep.hasPromo && (
                                <div className="text-[11px] line-through text-[#8D9C94]">
                                  {(ep.regularPrice * item.quantity).toFixed(2)} €
                                </div>
                              )}
                              <div className="font-display font-bold text-base text-[#12372A]">
                                {(ep.finalPrice * item.quantity).toFixed(2)} €
                              </div>
                            </div>

                            <button
                              onClick={() => removeFromShoppingList(item.id)}
                              className="p-1.5 rounded-lg text-[#8A9890] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                              title="Supprimer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Inline swap hint */}
                        {swap && !item.checked && (
                          <div className="mt-2.5 ml-8 p-2.5 rounded-xl bg-[#F1FAF5] border border-[#C6E8D4] flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="text-[#155737] flex items-center gap-1.5">
                              <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                              Alternative moins chère :{' '}
                              <strong>{swap.alternativeProduct.name}</strong> (-
                              {swap.savingsEur.toFixed(2)} €)
                            </span>
                            <button
                              onClick={() => applySwapToItem(item.id, swap.alternativeProduct.id)}
                              className="px-2.5 py-1 rounded-lg bg-[#1B7A4E] text-white font-bold text-[11px] cursor-pointer"
                            >
                              Échanger
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {account.shoppingList.some((i) => i.checked) && (
            <div className="flex justify-end">
              <button
                onClick={clearCheckedItems}
                className="text-xs font-bold text-[#6A7B72] hover:text-red-600 cursor-pointer"
              >
                Retirer les articles cochés
              </button>
            </div>
          )}
        </div>
      )}
      <ProductDetailModal target={detailTarget} onClose={() => setDetailTarget(null)} />
    </div>
  );
};
