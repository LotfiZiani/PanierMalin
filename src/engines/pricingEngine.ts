import {
  Product,
  Recipe,
  ShoppingListItem,
  SupermarketId,
  UserPreferences,
} from '../types';
import { findFrenchCity, SUPERMARKET_LIST, SUPERMARKETS } from '../data/frenchMarket';
import { PRODUCT_MAP } from '../data/products';
import { checkProductSafety } from './dietaryEngine';

export interface EffectivePrice {
  storeId: SupermarketId;
  regularPrice: number;
  finalPrice: number;
  hasPromo: boolean;
  discountPercent: number;
  loyaltyBack: number;
  effectiveAfterLoyalty: number;
  unitPrice: number;
  unitSuffix: string;
  promoLabel?: string;
}

export function getRegionalPriceIndex(prefs: UserPreferences): number {
  const city = findFrenchCity(prefs.postalCode || prefs.city);
  return city.priceIndex;
}

export function getEffectiveStorePrice(
  product: Product,
  storeId: SupermarketId,
  priceIndex: number
): EffectivePrice {
  const sp = product.prices[storeId];
  const regularPrice = Number((sp.regularPrice * priceIndex).toFixed(2));
  const rawFinal = sp.promoPrice && sp.promoPrice < sp.regularPrice ? sp.promoPrice : sp.regularPrice;
  const finalPrice = Number((rawFinal * priceIndex).toFixed(2));
  const hasPromo = finalPrice < regularPrice;
  const discountPercent = hasPromo ? Math.round(((regularPrice - finalPrice) / regularPrice) * 100) : 0;
  const loyaltyBack = sp.loyaltyBack ? Number(sp.loyaltyBack.toFixed(2)) : 0;
  const effectiveAfterLoyalty = Number(Math.max(0.1, finalPrice - loyaltyBack).toFixed(2));
  const unitPrice = Number((finalPrice / Math.max(0.05, product.unitAmountKgOrL)).toFixed(2));
  const unitSuffix =
    product.unitMetric === 'kg' ? '€/kg' : product.unitMetric === 'L' ? '€/L' : '€/unité';

  return {
    storeId,
    regularPrice,
    finalPrice,
    hasPromo,
    discountPercent,
    loyaltyBack,
    effectiveAfterLoyalty,
    unitPrice,
    unitSuffix,
    promoLabel: sp.promoLabel,
  };
}

export function getBestStoreForProduct(
  product: Product,
  prefs: UserPreferences,
  restrictToUsual: boolean = false
): EffectivePrice {
  const priceIndex = getRegionalPriceIndex(prefs);
  const candidateStores: SupermarketId[] =
    restrictToUsual && prefs.usualSupermarkets.length > 0
      ? prefs.usualSupermarkets
      : SUPERMARKET_LIST.map((s) => s.id);

  let best = getEffectiveStorePrice(product, candidateStores[0], priceIndex);
  for (const sid of candidateStores.slice(1)) {
    const p = getEffectiveStorePrice(product, sid, priceIndex);
    if (p.finalPrice < best.finalPrice) {
      best = p;
    }
  }
  return best;
}

export interface StoreBasketSummary {
  storeId: SupermarketId;
  storeName: string;
  totalPrice: number;
  regularTotal: number;
  promoSavings: number;
  loyaltyBackTotal: number;
  netAfterLoyalty: number;
  isPreferredStore: boolean;
  promoItemsCount: number;
}

export interface SplitStorePlan {
  primaryStoreId: SupermarketId;
  secondaryStoreId: SupermarketId;
  splitTotal: number;
  savingsVsBestSingle: number;
  savingsVsMostExpensive: number;
  assignments: Record<string, SupermarketId>; // shoppingListItem.id -> storeId
}

export interface BasketComparisonResult {
  storeSummaries: StoreBasketSummary[];
  cheapestSingleStore: StoreBasketSummary;
  mostExpensiveStore: StoreBasketSummary;
  preferredCheapestStore: StoreBasketSummary;
  savingsSingleVsWorst: number;
  splitPlan: SplitStorePlan | null;
}

export function compareBasketAcrossStores(
  shoppingList: ShoppingListItem[],
  prefs: UserPreferences
): BasketComparisonResult {
  const priceIndex = getRegionalPriceIndex(prefs);
  const activeItems = shoppingList.filter((i) => PRODUCT_MAP[i.productId]);

  const summaries: StoreBasketSummary[] = SUPERMARKET_LIST.map((store) => {
    let totalPrice = 0;
    let regularTotal = 0;
    let loyaltyBackTotal = 0;
    let promoItemsCount = 0;

    for (const item of activeItems) {
      const prod = PRODUCT_MAP[item.productId];
      if (!prod) continue;
      const ep = getEffectiveStorePrice(prod, store.id, priceIndex);
      totalPrice += ep.finalPrice * item.quantity;
      regularTotal += ep.regularPrice * item.quantity;
      loyaltyBackTotal += ep.loyaltyBack * item.quantity;
      if (ep.hasPromo) promoItemsCount++;
    }

    totalPrice = Number(totalPrice.toFixed(2));
    regularTotal = Number(regularTotal.toFixed(2));
    loyaltyBackTotal = Number(loyaltyBackTotal.toFixed(2));

    return {
      storeId: store.id,
      storeName: store.name,
      totalPrice,
      regularTotal,
      promoSavings: Number((regularTotal - totalPrice).toFixed(2)),
      loyaltyBackTotal,
      netAfterLoyalty: Number((totalPrice - loyaltyBackTotal).toFixed(2)),
      isPreferredStore: prefs.usualSupermarkets.includes(store.id),
      promoItemsCount,
    };
  }).sort((a, b) => a.totalPrice - b.totalPrice);

  const cheapestSingleStore = summaries[0];
  const mostExpensiveStore = summaries[summaries.length - 1];
  const preferredCheapestStore =
    summaries.find((s) => s.isPreferredStore) || cheapestSingleStore;

  // Compute optimal 2-store split (practical for real shoppers — never suggest 5 different stores!)
  let bestSplit: SplitStorePlan | null = null;
  if (activeItems.length >= 2) {
    const candidateIds: SupermarketId[] =
      prefs.usualSupermarkets.length >= 2
        ? prefs.usualSupermarkets
        : summaries.slice(0, 4).map((s) => s.storeId);

    for (let i = 0; i < candidateIds.length; i++) {
      for (let j = i + 1; j < candidateIds.length; j++) {
        const s1 = candidateIds[i];
        const s2 = candidateIds[j];
        let total = 0;
        const assignments: Record<string, SupermarketId> = {};

        for (const item of activeItems) {
          const prod = PRODUCT_MAP[item.productId];
          if (!prod) continue;
          const p1 = getEffectiveStorePrice(prod, s1, priceIndex).finalPrice;
          const p2 = getEffectiveStorePrice(prod, s2, priceIndex).finalPrice;
          if (p1 <= p2) {
            total += p1 * item.quantity;
            assignments[item.id] = s1;
          } else {
            total += p2 * item.quantity;
            assignments[item.id] = s2;
          }
        }

        total = Number(total.toFixed(2));
        if (!bestSplit || total < bestSplit.splitTotal) {
          bestSplit = {
            primaryStoreId: s1,
            secondaryStoreId: s2,
            splitTotal: total,
            savingsVsBestSingle: Number(Math.max(0, cheapestSingleStore.totalPrice - total).toFixed(2)),
            savingsVsMostExpensive: Number(Math.max(0, mostExpensiveStore.totalPrice - total).toFixed(2)),
            assignments,
          };
        }
      }
    }
  }

  return {
    storeSummaries: summaries,
    cheapestSingleStore,
    mostExpensiveStore,
    preferredCheapestStore,
    savingsSingleVsWorst: Number(
      Math.max(0, mostExpensiveStore.totalPrice - cheapestSingleStore.totalPrice).toFixed(2)
    ),
    splitPlan: bestSplit,
  };
}

export interface SwapSuggestion {
  itemId: string;
  currentProduct: Product;
  alternativeProduct: Product;
  currentPrice: number;
  alternativePrice: number;
  savingsEur: number;
  savingsPercent: number;
  bestStoreId: SupermarketId;
  reason: string;
}

export function findCheaperSwapsForList(
  shoppingList: ShoppingListItem[],
  prefs: UserPreferences
): SwapSuggestion[] {
  const swaps: SwapSuggestion[] = [];

  for (const item of shoppingList) {
    const prod = PRODUCT_MAP[item.productId];
    if (!prod || !prod.cheaperAlternativeId) continue;
    const alt = PRODUCT_MAP[prod.cheaperAlternativeId];
    if (!alt) continue;
    if (!checkProductSafety(alt, prefs).allowed) continue;

    const currentBest = getBestStoreForProduct(prod, prefs, false);
    const altBest = getBestStoreForProduct(alt, prefs, false);
    const diff = Number(((currentBest.finalPrice - altBest.finalPrice) * item.quantity).toFixed(2));

    if (diff >= 0.25) {
      swaps.push({
        itemId: item.id,
        currentProduct: prod,
        alternativeProduct: alt,
        currentPrice: Number((currentBest.finalPrice * item.quantity).toFixed(2)),
        alternativePrice: Number((altBest.finalPrice * item.quantity).toFixed(2)),
        savingsEur: diff,
        savingsPercent: Math.round((diff / (currentBest.finalPrice * item.quantity)) * 100),
        bestStoreId: altBest.storeId,
        reason: alt.isStoreBrand
          ? `Marque distributeur équivalente chez ${SUPERMARKETS[altBest.storeId].name} (Nutri-Score ${alt.nutriScore})`
          : `Alternative plus économique au kilo (${altBest.unitPrice.toFixed(2)} ${altBest.unitSuffix})`,
      });
    }
  }

  return swaps.sort((a, b) => b.savingsEur - a.savingsEur);
}

export interface RecipeCostResult {
  totalCost: number;
  costPerServing: number;
  costWithSwaps: number;
  costPerServingWithSwaps: number;
  potentialSwapSavings: number;
  promoIngredientsCount: number;
  ownedIngredientsCount: number;
  missingCostToBuy: number;
}

export function computeRecipeCost(
  recipe: Recipe,
  prefs: UserPreferences,
  pantryProductIds: string[] = []
): RecipeCostResult {
  let totalCost = 0;
  let costWithSwaps = 0;
  let promoIngredientsCount = 0;
  let ownedIngredientsCount = 0;
  let missingCostToBuy = 0;

  for (const ing of recipe.ingredients) {
    const prod = PRODUCT_MAP[ing.productId];
    if (!prod) continue;
    const best = getBestStoreForProduct(prod, prefs, false);
    if (best.hasPromo) promoIngredientsCount++;

    const lineCost = best.finalPrice * ing.fractionOfPack;
    totalCost += lineCost;

    let swapLineCost = lineCost;
    if (ing.cheaperSwapProductId) {
      const swapProd = PRODUCT_MAP[ing.cheaperSwapProductId];
      if (swapProd && checkProductSafety(swapProd, prefs).allowed) {
        const swapBest = getBestStoreForProduct(swapProd, prefs, false);
        swapLineCost = Math.min(lineCost, swapBest.finalPrice * ing.fractionOfPack);
      }
    }
    costWithSwaps += swapLineCost;

    if (pantryProductIds.includes(prod.id)) {
      ownedIngredientsCount++;
    } else {
      missingCostToBuy += best.finalPrice;
    }
  }

  totalCost = Number(totalCost.toFixed(2));
  costWithSwaps = Number(costWithSwaps.toFixed(2));

  return {
    totalCost,
    costPerServing: Number((totalCost / recipe.servings).toFixed(2)),
    costWithSwaps,
    costPerServingWithSwaps: Number((costWithSwaps / recipe.servings).toFixed(2)),
    potentialSwapSavings: Number(Math.max(0, totalCost - costWithSwaps).toFixed(2)),
    promoIngredientsCount,
    ownedIngredientsCount,
    missingCostToBuy: Number(missingCostToBuy.toFixed(2)),
  };
}
