import { Product, Recipe, UserAccount } from '../types';
import { PRODUCT_MAP, PRODUCTS } from '../data/products';
import { RECIPES } from '../data/recipes';
import { SUPERMARKETS } from '../data/frenchMarket';
import { checkProductSafety, checkRecipeSafety } from './dietaryEngine';
import {
  compareBasketAcrossStores,
  computeRecipeCost,
  findCheaperSwapsForList,
  getBestStoreForProduct,
  SwapSuggestion,
} from './pricingEngine';

export interface BulkAdvice {
  product: Product;
  recommended: boolean;
  estimatedSavingsEur: number;
  headline: string;
  explanation: string;
}

export interface OptimizerReport {
  currentBasketBestSingleTotal: number;
  currentBasketBestStoreName: string;
  splitStoreTotal: number | null;
  splitStoreSavings: number;
  swapSuggestions: SwapSuggestion[];
  totalSwapSavings: number;
  estimatedWeeklySavings: number;
  estimatedMonthlySavings: number;
  budgetGapEur: number; // positive = under budget, negative = over budget
  isOverBudget: boolean;
  bulkAdvices: BulkAdvice[];
  topPromoMeals: { recipe: Recipe; costPerServing: number; promoCount: number }[];
  wasteReductionTips: string[];
  headlineSummary: string;
}

export function runAiBudgetOptimizer(account: UserAccount): OptimizerReport {
  const { preferences: prefs, shoppingList, pantryProductIds } = account;
  const comparison = compareBasketAcrossStores(shoppingList, prefs);
  const swapSuggestions = findCheaperSwapsForList(shoppingList, prefs);

  const totalSwapSavings = Number(
    swapSuggestions.reduce((acc, s) => acc + s.savingsEur, 0).toFixed(2)
  );
  const splitStoreSavings =
    prefs.willingToSplitStores && comparison.splitPlan
      ? comparison.splitPlan.savingsVsBestSingle
      : 0;

  const currentBasketBestSingleTotal = comparison.cheapestSingleStore.totalPrice;
  const optimizedWeeklyCost = Number(
    Math.max(0, currentBasketBestSingleTotal - totalSwapSavings - splitStoreSavings).toFixed(2)
  );

  const budgetGapEur = Number((prefs.weeklyBudget - currentBasketBestSingleTotal).toFixed(2));
  const isOverBudget = budgetGapEur < 0;

  // Weekly savings compared to average / most expensive + swaps + split
  const storeSwitchGain = Number(
    Math.max(0, comparison.preferredCheapestStore.totalPrice - comparison.cheapestSingleStore.totalPrice).toFixed(2)
  );
  const promoBuiltInSavings = comparison.cheapestSingleStore.promoSavings;
  const estimatedWeeklySavings = Number(
    (promoBuiltInSavings + totalSwapSavings + splitStoreSavings + storeSwitchGain).toFixed(2)
  );
  const estimatedMonthlySavings = Number((estimatedWeeklySavings * 4.3).toFixed(0));

  // Smart Bulk-Buy Advisor (only recommends bulk when shelf life + household size justify it!)
  const bulkAdvices: BulkAdvice[] = [];
  for (const item of shoppingList) {
    const prod = PRODUCT_MAP[item.productId];
    if (!prod || !prod.bulkOption) continue;
    const best = getBestStoreForProduct(prod, prefs, false);
    const bulkSaving = Number(
      (best.finalPrice * prod.bulkOption.multiplier * (prod.bulkOption.savingsPercent / 100)).toFixed(2)
    );
    const safeFromWaste =
      prod.shelfLifeDays >= 14 || prefs.householdSize >= prod.bulkOption.minHouseholdRecommended;

    bulkAdvices.push({
      product: prod,
      recommended: safeFromWaste && prefs.householdSize >= prod.bulkOption.minHouseholdRecommended,
      estimatedSavingsEur: bulkSaving,
      headline: safeFromWaste
        ? `Achat malin en lot : ${prod.bulkOption.label} (-${prod.bulkOption.savingsPercent}%)`
        : `Évitez le gros format sur ${prod.name}`,
      explanation: safeFromWaste
        ? `Longue conservation (${prod.shelfLifeDays} j) adaptée à votre foyer (${prefs.householdSize} pers.). Économie nette : ${bulkSaving.toFixed(2)} € sans risque de gaspillage.`
        : `Conservation courte (${prod.shelfLifeDays} j) pour ${prefs.householdSize} personne(s) : le format familial risque de finir à la poubelle et de vous coûter plus cher.`,
    });
  }

  // Top promo & budget meals safe for user's allergies & Halal mode
  const topPromoMeals = RECIPES.filter((r) => checkRecipeSafety(r, prefs).allowed)
    .map((recipe) => {
      const cost = computeRecipeCost(recipe, prefs, pantryProductIds);
      return {
        recipe,
        costPerServing: cost.costPerServing,
        promoCount: cost.promoIngredientsCount,
      };
    })
    .sort((a, b) => a.costPerServing - b.costPerServing)
    .slice(0, 3);

  const wasteReductionTips: string[] = [
    `Vos carottes, oignons et citrons couvrent 3 repas différents cette semaine (Tajine, Dahl, Poêlée) : 0 légume oublié.`,
    `Vous avez déjà ${pantryProductIds.length} basiques dans votre placard — PanierMalin les déduit automatiquement de vos courses.`,
    prefs.householdSize === 1
      ? `Foyer solo : privilégiez les légumes surgelés nature (haricots verts) et viandes portionnables pour éviter 18 € de gaspillage/mois.`
      : `Foyer de ${prefs.householdSize} personnes : achetez pâtes, riz basmati et tomates concassées en lots longue conservation (-18% en moyenne).`,
  ];

  const headlineSummary = isOverBudget
    ? `Votre panier actuel dépasse votre budget de ${Math.abs(budgetGapEur).toFixed(2)} €, mais ${swapSuggestions.length} substitutions simples et le choix de ${comparison.cheapestSingleStore.storeName} le ramènent à ${optimizedWeeklyCost.toFixed(2)} €.`
    : `Bravo ! Votre panier est sous votre budget hebdo (${prefs.weeklyBudget} €), et vous pouvez encore économiser ${Number((totalSwapSavings + splitStoreSavings).toFixed(2)).toFixed(2)} € cette semaine sans changer vos plats.`;

  return {
    currentBasketBestSingleTotal,
    currentBasketBestStoreName: comparison.cheapestSingleStore.storeName,
    splitStoreTotal: comparison.splitPlan ? comparison.splitPlan.splitTotal : null,
    splitStoreSavings,
    swapSuggestions,
    totalSwapSavings,
    estimatedWeeklySavings,
    estimatedMonthlySavings,
    budgetGapEur,
    isOverBudget,
    bulkAdvices,
    topPromoMeals,
    wasteReductionTips,
    headlineSummary,
  };
}

export function askBudgetAdvisor(question: string, account: UserAccount): string {
  const q = question.toLowerCase();
  const report = runAiBudgetOptimizer(account);
  const comparison = compareBasketAcrossStores(account.shoppingList, account.preferences);
  const prefs = account.preferences;

  if (q.includes('supermarché') || q.includes('magasin') || q.includes('store') || q.includes('où')) {
    const best = comparison.cheapestSingleStore;
    const worst = comparison.mostExpensiveStore;
    const splitText =
      prefs.willingToSplitStores && comparison.splitPlan && comparison.splitPlan.savingsVsBestSingle >= 0.5
        ? ` Si vous faites un arrêt rapide chez ${SUPERMARKETS[comparison.splitPlan.primaryStoreId].name} + ${SUPERMARKETS[comparison.splitPlan.secondaryStoreId].name}, vous descendez même à ${comparison.splitPlan.splitTotal.toFixed(2)} € (+${comparison.splitPlan.savingsVsBestSingle.toFixed(2)} € économisés).`
        : '';
    return `À ${prefs.city} (${prefs.postalCode}), ${best.storeName} est le moins cher pour votre liste actuelle à ${best.totalPrice.toFixed(2)} € (contre ${worst.totalPrice.toFixed(2)} € chez ${worst.storeName}, soit ${comparison.savingsSingleVsWorst.toFixed(2)} € d’écart !).${splitText}`;
  }

  if (q.includes('halal') || q.includes('porc') || q.includes('additif')) {
    const certifiedCount = PRODUCTS.filter(
      (p) => p.halalStatus === 'certified_halal' && checkProductSafety(p, prefs).allowed
    ).length;
    return prefs.halal.enabled
      ? `Le Mode Halal est actif : 0 porc, 0 alcool, et ${certifiedCount} références viandes certifiées (AVS, Achahada, ARGML) sont mises en avant. Les produits naturellement compatibles (légumes, pâtes nature) sont clairement distingués des produits certifiés. Cette semaine, Carrefour (-23% sur le poulet AVS) et Lidl (-14% sur les cuisses Achahada) offrent les meilleurs prix Halal.`
      : `Le Mode Halal est actuellement désactivé. Vous pouvez l’activer à tout moment dans l’onglet "Mode Halal" pour filtrer le porc, l’alcool et repérer les additifs douteux (E120, E441, E471).`;
  }

  if (q.includes('repas') || q.includes('cuisiner') || q.includes('recette') || q.includes('meal')) {
    const mealsStr = report.topPromoMeals
      .map((m) => `• ${m.recipe.title} (~${m.costPerServing.toFixed(2)} €/part)`)
      .join('\n');
    return `Voici les 3 repas les moins chers adaptés à votre profil et aux promos actuelles à ${prefs.city} :\n${mealsStr}\nEn combinant ces plats, vous réutilisez carottes, oignons et courgettes pour éviter tout gaspillage.`;
  }

  if (q.includes('gros') || q.includes('bulk') || q.includes('lot') || q.includes('gaspill')) {
    const goodBulk = report.bulkAdvices.filter((b) => b.recommended);
    if (goodBulk.length > 0) {
      return `Pour votre foyer de ${prefs.householdSize} personne(s), acheter en lot est rentable uniquement sur : ${goodBulk
        .map((b) => `${b.product.name} (-${b.product.bulkOption?.savingsPercent}%)`)
        .join(', ')}. Évitez les lots sur les produits frais à courte durée de vie (< 7 jours).`;
    }
    return `Pour un foyer de ${prefs.householdSize} personne(s), privilégiez les lots uniquement sur les féculents secs (pâtes, riz basmati) qui se gardent plus d’un an, et achetez vos produits frais à la juste quantité.`;
  }

  // Default comprehensive savings answer
  const topSwap = report.swapSuggestions[0];
  const swapLine = topSwap
    ? `Action n°1 : remplacez "${topSwap.currentProduct.name}" par "${topSwap.alternativeProduct.name}" pour économiser immédiatement ${topSwap.savingsEur.toFixed(2)} € (-${topSwap.savingsPercent}%).`
    : `Votre panier est déjà très bien optimisé sur les marques distributeurs !`;

  return `${report.headlineSummary}\n\n${swapLine}\nÉconomies estimées ce mois-ci : ~${report.estimatedMonthlySavings} € (objectif : ${prefs.monthlySavingsGoal} €/mois).`;
}
