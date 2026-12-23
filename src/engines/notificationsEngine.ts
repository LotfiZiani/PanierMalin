import { GeneratedAlert, UserAccount } from '../types';
import { buildWeeklyDeals } from '../data/deals';
import { PRODUCT_MAP } from '../data/products';
import { SUPERMARKETS } from '../data/frenchMarket';
import { checkProductSafety } from './dietaryEngine';
import { compareBasketAcrossStores, getRegionalPriceIndex } from './pricingEngine';
import { buildShoppingDayAssistant } from './shoppingAssistant';

export function generatePersonalizedAlerts(account: UserAccount): GeneratedAlert[] {
  const { preferences: prefs, notifications: settings, shoppingList } = account;
  if (!settings.enabled) return [];

  const priceIndex = getRegionalPriceIndex(prefs);
  const allDeals = buildWeeklyDeals(priceIndex);
  const listProductIds = new Set(shoppingList.map((i) => i.productId));
  const alerts: GeneratedAlert[] = [];

  // 1. Shopping Day Proactive Reminder
  if (settings.alertBeforeShoppingDay) {
    const assistant = buildShoppingDayAssistant(account);
    alerts.push({
      id: 'alert-shopping-day-prep',
      type: 'shopping_day_prep',
      title: `Préparation courses de ${assistant.shoppingDayLabel}`,
      message: assistant.proactiveMessage,
      savingsEur: assistant.recommendedSwapSavings,
      createdAt: "Aujourd'hui · 09:00",
      isUrgent: assistant.daysUntilShopping <= 1,
      read: false,
    });
  }

  // 2. Better total basket price at another nearby supermarket
  if (settings.alertNearbyStoreBetterPrice && shoppingList.length > 0) {
    const cmp = compareBasketAcrossStores(shoppingList, prefs);
    if (cmp.savingsSingleVsWorst >= 2) {
      alerts.push({
        id: `alert-basket-switch-${cmp.cheapestSingleStore.storeId}`,
        type: 'store_switch',
        title: `Votre liste coûte ${cmp.savingsSingleVsWorst.toFixed(2)} € moins cher chez ${cmp.cheapestSingleStore.storeName}`,
        message: `À ${prefs.city}, votre panier complet revient à ${cmp.cheapestSingleStore.totalPrice.toFixed(2)} € chez ${cmp.cheapestSingleStore.storeName} contre ${cmp.mostExpensiveStore.totalPrice.toFixed(2)} € chez ${cmp.mostExpensiveStore.storeName}.`,
        storeId: cmp.cheapestSingleStore.storeId,
        savingsEur: cmp.savingsSingleVsWorst,
        createdAt: "Aujourd'hui · 08:30",
        read: false,
      });
    }
  }

  // 3. Deals on watched products & shopping list items matching minDiscountPercent & safety rules
  for (const deal of allDeals) {
    if (deal.discountPercent < settings.minDiscountPercent) continue;
    const prod = PRODUCT_MAP[deal.productId];
    if (!prod) continue;
    if (!checkProductSafety(prod, prefs).allowed) continue;

    const isWatched = settings.watchedProductIds.includes(prod.id);
    const isOnList = listProductIds.has(prod.id);
    const isHalalDeal = prefs.halal.enabled && prod.halalStatus === 'certified_halal';

    if (isHalalDeal && settings.alertHalalCertifiedDeals) {
      alerts.push({
        id: `alert-halal-${deal.id}`,
        type: 'halal_promo',
        title: `Promo Certifié Halal (${prod.halalCertifier}) : -${deal.discountPercent}%`,
        message: `${prod.name} passe à ${deal.dealPrice.toFixed(2)} € au lieu de ${deal.regularPrice.toFixed(2)} € chez ${SUPERMARKETS[deal.storeId].name} jusqu’à ${deal.validUntil}.`,
        storeId: deal.storeId,
        productId: prod.id,
        discountPercent: deal.discountPercent,
        savingsEur: Number((deal.regularPrice - deal.dealPrice).toFixed(2)),
        createdAt: 'Hier · 18:15',
        isUrgent: deal.discountPercent >= 22,
        read: false,
      });
    } else if (isOnList && settings.alertShoppingListDeals) {
      alerts.push({
        id: `alert-list-${deal.id}`,
        type: 'list_discount',
        title: `Article de votre liste en promo (-${deal.discountPercent}%)`,
        message: `${prod.name} est à ${deal.dealPrice.toFixed(2)} € chez ${SUPERMARKETS[deal.storeId].name} (valable jusqu’à ${deal.validUntil}).`,
        storeId: deal.storeId,
        productId: prod.id,
        discountPercent: deal.discountPercent,
        savingsEur: Number((deal.regularPrice - deal.dealPrice).toFixed(2)),
        createdAt: 'Hier · 14:40',
        read: false,
      });
    } else if (isWatched) {
      alerts.push({
        id: `alert-watch-${deal.id}`,
        type: 'favorite_sale',
        title: `Produit suivi à -${deal.discountPercent}% chez ${SUPERMARKETS[deal.storeId].name}`,
        message: `${prod.name} baisse à ${deal.dealPrice.toFixed(2)} € (au lieu de ${deal.regularPrice.toFixed(2)} €).`,
        storeId: deal.storeId,
        productId: prod.id,
        discountPercent: deal.discountPercent,
        savingsEur: Number((deal.regularPrice - deal.dealPrice).toFixed(2)),
        createdAt: 'Il y a 2 jours',
        read: true,
      });
    }
  }

  // Deduplicate by id & respect dismissed alerts
  const seen = new Set<string>();
  return alerts
    .filter((a) => !settings.dismissedAlertIds.includes(a.id))
    .filter((a) => {
      if (seen.has(a.id)) return false;
      seen.add(a.id);
      return true;
    })
    .slice(0, 10);
}
