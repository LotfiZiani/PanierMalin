import { Deal, SupermarketId } from '../types';
import { PRODUCTS } from './products';
import { SUPERMARKETS } from './frenchMarket';

export function buildWeeklyDeals(priceIndex: number = 1.0): Deal[] {
  const deals: Deal[] = [];

  for (const product of PRODUCTS) {
    (Object.keys(product.prices) as SupermarketId[]).forEach((storeId) => {
      const sp = product.prices[storeId];
      if (sp.promoPrice && sp.promoPrice < sp.regularPrice) {
        const reg = Number((sp.regularPrice * priceIndex).toFixed(2));
        const deal = Number((sp.promoPrice * priceIndex).toFixed(2));
        const discountPercent = Math.round(((reg - deal) / reg) * 100);
        const store = SUPERMARKETS[storeId];

        let reasonTag: Deal['reasonTag'] = 'seasonal';
        if (product.halalStatus === 'certified_halal') reasonTag = 'halal_certified';
        else if (product.isFrequentlyBought) reasonTag = 'favorite';
        else if (product.isSeasonal) reasonTag = 'seasonal';
        else reasonTag = 'recipe_match';

        deals.push({
          id: `deal-${product.id}-${storeId}`,
          productId: product.id,
          storeId,
          title: sp.promoLabel ? `${sp.promoLabel} — ${product.name}` : `-${discountPercent}% sur ${product.name}`,
          titleEn: `-${discountPercent}% off ${product.nameEn}`,
          discountPercent,
          regularPrice: reg,
          dealPrice: deal,
          loyaltyBonus: sp.loyaltyBack,
          loyaltyProgram: sp.loyaltyBack ? store.loyaltyProgram : undefined,
          validUntil: sp.promoValidUntil || 'Dimanche',
          isFlashDeal: discountPercent >= 23,
          reasonTag,
        });
      }
    });
  }

  return deals.sort((a, b) => b.discountPercent - a.discountPercent);
}
