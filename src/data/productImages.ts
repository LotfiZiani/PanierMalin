import { Product } from '../types';

/**
 * Generates clean, warm, flat illustrated thumbnails (SVG data URIs) for built-in French grocery items
 * when a real Open Food Facts packaging photo is not present.
 * Real scanned/searched Open Food Facts products always display their real packaging photo first.
 */
function makeThumbSvg(bg: string, accent: string, emoji: string, sub?: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
    <rect width="96" height="96" rx="20" fill="${bg}"/>
    <circle cx="48" cy="46" r="28" fill="${accent}" opacity="0.28"/>
    <text x="48" y="57" text-anchor="middle" font-size="36" font-family="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif">${emoji}</text>
    ${sub ? `<text x="48" y="84" text-anchor="middle" font-size="10" font-weight="700" fill="#3B4A42" font-family="system-ui, sans-serif">${sub}</text>` : ''}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const PRODUCT_THUMBS: Record<string, string> = {
  'poulet-halal-avs': makeThumbSvg('#FDF3E7', '#E6A267', '🍗', 'HALAL'),
  'cuisses-poulet-halal': makeThumbSvg('#FDF3E7', '#E6A267', '🍗', 'HALAL'),
  'poulet-fermier-std': makeThumbSvg('#FDF3E7', '#E6A267', '🍗'),
  'poulet-mdd-std': makeThumbSvg('#FDF3E7', '#E6A267', '🍗'),
  'steak-hache-halal': makeThumbSvg('#FBECEB', '#D97B76', '🥩', 'HALAL'),
  'saumon-paves': makeThumbSvg('#FDEEE9', '#EA8B6E', '🐟'),
  'colin-surgele': makeThumbSvg('#EAF4F8', '#78B6CE', '🐟'),
  'lardons-fumes': makeThumbSvg('#FBECEB', '#D97B76', '🥓'),
  'allumettes-volaille-halal': makeThumbSvg('#FDF3E7', '#E6A267', '🍗', 'HALAL'),
  'courgettes-fraiches': makeThumbSvg('#ECF6EE', '#78B987', '🥒'),
  'carottes-sable': makeThumbSvg('#FEF2E6', '#EB9A56', '🥕'),
  'pommes-de-terre': makeThumbSvg('#F7F1E3', '#CFB078', '🥔'),
  'tomates-grappe': makeThumbSvg('#FDECEB', '#E3746B', '🍅'),
  'epinards-frais': makeThumbSvg('#EAF5EC', '#6BB57E', '🥬'),
  'champignons-paris': makeThumbSvg('#F4EFE8', '#B8A690', '🍄'),
  'patates-douces': makeThumbSvg('#FDEEE4', '#E5945E', '🍠'),
  'citrons-jaunes': makeThumbSvg('#FEF9E3', '#E8CE56', '🍋'),
  'oignons-jaunes': makeThumbSvg('#F8F2E4', '#CFA96E', '🧅'),
  'haricots-verts-surgeles': makeThumbSvg('#EAF5EE', '#6DB386', '🫛'),
  'clementines-corse': makeThumbSvg('#FEF1E2', '#ED9846', '🍊'),
  'pates-barilla': makeThumbSvg('#FBF5E4', '#DFB85C', '🍝'),
  'pates-mdd': makeThumbSvg('#FBF5E4', '#DFB85C', '🍝'),
  'riz-basmati': makeThumbSvg('#F6F4EE', '#C8C0AE', '🍚'),
  'semoule-couscous': makeThumbSvg('#FAF4E1', '#DCBA62', '🥣'),
  'lentilles-corail': makeThumbSvg('#FDEEE5', '#DF8E5E', '🫘'),
  'pois-chiches-boite': makeThumbSvg('#F8F2E4', '#CBB17D', '🥫'),
  'tomates-pelees-boite': makeThumbSvg('#FDECEB', '#DF756D', '🥫'),
  'lait-coco': makeThumbSvg('#F4F6F5', '#B9C7C0', '🥥'),
  'olives-vertes': makeThumbSvg('#EFF5EA', '#8EB26B', '🥗'),
  'quinoa-france': makeThumbSvg('#F6F2E8', '#C6B692', '🌾'),
  'oeufs-plein-air': makeThumbSvg('#FAF4E8', '#D7BA84', '🥚'),
  'creme-fraiche-legere': makeThumbSvg('#F2F6FA', '#9BBAD6', '🥛'),
  'creme-mdd': makeThumbSvg('#F2F6FA', '#9BBAD6', '🥛'),
  'yaourts-nature': makeThumbSvg('#F1F6FA', '#9BBAD6', '🥣'),
  'emmental-rape': makeThumbSvg('#FDF7E2', '#E5C65A', '🧀'),
  'lait-demi-ecreme': makeThumbSvg('#EFF5FA', '#92B7D9', '🥛'),
  'boisson-avoine': makeThumbSvg('#F5F1E8', '#C8B99D', '🌾'),
  'huile-olive': makeThumbSvg('#F1F5E6', '#A0B866', '🍾'),
  'huile-olive-mdd': makeThumbSvg('#F1F5E6', '#A0B866', '🍾'),
  'pain-complet-boulangerie': makeThumbSvg('#F8EFE2', '#CFA56E', '🥖'),
  'pain-mie-indus': makeThumbSvg('#F8EFE2', '#CFA56E', '🍞'),
  'vin-blanc-cuisine': makeThumbSvg('#F5EEF3', '#B992AE', '🍷'),
  'sauce-soja-salee': makeThumbSvg('#F2EEEA', '#A8988A', '🍶'),
  'tahini-sesame': makeThumbSvg('#F6F1E6', '#C8B38B', '🫙'),
  'yaourt-fraise-e120': makeThumbSvg('#FDECF0', '#E490A4', '🍓'),
};

const CATEGORY_FALLBACK: Record<Product['category'], string> = {
  fruits_legumes: makeThumbSvg('#ECF6EE', '#78B987', '🥬'),
  viandes_poissons: makeThumbSvg('#FDF3E7', '#E6A267', '🍗'),
  produits_laitiers: makeThumbSvg('#F2F6FA', '#9BBAD6', '🥛'),
  epicerie_salee: makeThumbSvg('#FBF5E4', '#DFB85C', '🍝'),
  boulangerie: makeThumbSvg('#F8EFE2', '#CFA56E', '🥖'),
  surgeles: makeThumbSvg('#EAF4F8', '#78B6CE', '❄️'),
  boissons: makeThumbSvg('#F1F5E6', '#A0B866', '🍾'),
};

export function getProductImage(product: Product): string {
  if (product.imageUrl) return product.imageUrl;
  return PRODUCT_THUMBS[product.id] || CATEGORY_FALLBACK[product.category];
}
