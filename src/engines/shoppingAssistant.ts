import { DayOfWeek, UserAccount } from '../types';
import { DAYS_OF_WEEK, SUPERMARKETS } from '../data/frenchMarket';
import { compareBasketAcrossStores, findCheaperSwapsForList } from './pricingEngine';

export interface ShoppingTimelineStep {
  dayOffset: number; // -2, -1, 0
  dayLabel: string;
  phaseTitle: string;
  description: string;
  status: 'completed' | 'active' | 'upcoming';
  actionLabel: string;
  targetScreen: 'shopping-list' | 'deals' | 'price-comparison' | 'meal-planner';
}

export interface ShoppingDayAssistantPlan {
  shoppingDayLabel: string;
  preferredTimeLabel: string;
  daysUntilShopping: number;
  estimatedBasketTotal: number;
  bestStoreName: string;
  isOverBudget: boolean;
  overBudgetAmount: number;
  recommendedSwapCount: number;
  recommendedSwapSavings: number;
  timeline: ShoppingTimelineStep[];
  proactiveMessage: string;
}

const ORDERED_DAYS: DayOfWeek[] = [
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi',
  'dimanche',
];

function getDayOffsetName(targetDay: DayOfWeek, offset: number): string {
  const idx = ORDERED_DAYS.indexOf(targetDay);
  const shifted = (idx + offset + 7) % 7;
  const match = DAYS_OF_WEEK.find((d) => d.id === ORDERED_DAYS[shifted]);
  return match ? match.labelFr : 'Jour';
}

export function buildShoppingDayAssistant(account: UserAccount): ShoppingDayAssistantPlan {
  const prefs = account.preferences;
  const targetDayMeta = DAYS_OF_WEEK.find((d) => d.id === prefs.usualShoppingDay) || DAYS_OF_WEEK[5];
  const todayJsDay = new Date().getDay(); // 0=Sun..6=Sat
  const daysUntil = (targetDayMeta.jsIndex - todayJsDay + 7) % 7;

  const comparison = compareBasketAcrossStores(account.shoppingList, prefs);
  const swaps = findCheaperSwapsForList(account.shoppingList, prefs);
  const swapSavings = Number(swaps.reduce((s, x) => s + x.savingsEur, 0).toFixed(2));
  const estimatedBasketTotal = comparison.cheapestSingleStore.totalPrice;
  const isOverBudget = estimatedBasketTotal > prefs.weeklyBudget;
  const overBudgetAmount = Number(Math.max(0, estimatedBasketTotal - prefs.weeklyBudget).toFixed(2));

  const timeLabels = {
    morning: 'le matin (9h–11h)',
    afternoon: 'l’après-midi (14h–17h)',
    evening: 'en fin de journée (18h–20h)',
  };

  const dayMinus2 = getDayOffsetName(prefs.usualShoppingDay, -2);
  const dayMinus1 = getDayOffsetName(prefs.usualShoppingDay, -1);
  const dayZero = targetDayMeta.labelFr;

  const timeline: ShoppingTimelineStep[] = [
    {
      dayOffset: -2,
      dayLabel: `${dayMinus2} (J-2)`,
      phaseTitle: 'Liste intelligente & menu économe préparés',
      description: `${account.shoppingList.length} articles prêts à partir de votre planning de ${account.mealPlan.length} repas et de vos basiques déjà en stock.`,
      status: daysUntil <= 2 ? 'completed' : 'upcoming',
      actionLabel: 'Voir le planning',
      targetScreen: 'meal-planner',
    },
    {
      dayOffset: -1,
      dayLabel: `${dayMinus1} (J-1)`,
      phaseTitle: 'Meilleures promos & comparaison enseignes',
      description: `${comparison.cheapestSingleStore.storeName} vous fait économiser ${comparison.savingsSingleVsWorst.toFixed(2)} € par rapport au magasin le plus cher de ${prefs.city}.`,
      status: daysUntil === 1 ? 'active' : daysUntil === 0 ? 'completed' : 'upcoming',
      actionLabel: 'Comparer les prix',
      targetScreen: 'price-comparison',
    },
    {
      dayOffset: 0,
      dayLabel: `${dayZero} (Jour J)`,
      phaseTitle: isOverBudget
        ? `Alerte budget (+${overBudgetAmount.toFixed(2)} €) — Substitutions prêtes`
        : `Panier prêt : ${estimatedBasketTotal.toFixed(2)} € (sous votre budget de ${prefs.weeklyBudget} €)`,
      description:
        swaps.length > 0
          ? `${swaps.length} remplacements malins disponibles pour économiser encore ${swapSavings.toFixed(2)} € avant de passer en caisse.`
          : `Votre panier est déjà optimisé au meilleur prix chez ${SUPERMARKETS[comparison.cheapestSingleStore.storeId].name}.`,
      status: daysUntil === 0 ? 'active' : 'upcoming',
      actionLabel: 'Ouvrir ma liste',
      targetScreen: 'shopping-list',
    },
  ];

  let proactiveMessage = '';
  if (daysUntil === 0) {
    proactiveMessage = `C’est votre jour de courses (${dayZero} ${timeLabels[prefs.preferredTimeOfDay]}) ! Votre liste optimisée chez ${comparison.cheapestSingleStore.storeName} est prête à ${estimatedBasketTotal.toFixed(2)} €.`;
  } else if (daysUntil === 1) {
    proactiveMessage = `Courses demain (${dayZero}) ! PanierMalin a repéré ${comparison.cheapestSingleStore.promoItemsCount} promos actives sur votre liste et identifié ${comparison.cheapestSingleStore.storeName} comme magasin le moins cher.`;
  } else {
    proactiveMessage = `Prochaines courses dans ${daysUntil} jours (${dayZero} ${timeLabels[prefs.preferredTimeOfDay]}). Dès ${dayMinus2}, votre liste et vos promos locales à ${prefs.city} sont prêtes.`;
  }

  return {
    shoppingDayLabel: dayZero,
    preferredTimeLabel: timeLabels[prefs.preferredTimeOfDay],
    daysUntilShopping: daysUntil,
    estimatedBasketTotal,
    bestStoreName: comparison.cheapestSingleStore.storeName,
    isOverBudget,
    overBudgetAmount,
    recommendedSwapCount: swaps.length,
    recommendedSwapSavings: swapSavings,
    timeline,
    proactiveMessage,
  };
}
