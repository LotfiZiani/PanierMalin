import {
  AllergenId,
  CuisinePreference,
  DayOfWeek,
  DietType,
  FrenchCity,
  IntoleranceId,
  ProductCategory,
  SupermarketId,
  SupermarketInfo,
} from '../types';

export const SUPERMARKETS: Record<SupermarketId, SupermarketInfo> = {
  leclerc: {
    id: 'leclerc',
    name: 'E.Leclerc',
    shortName: 'Leclerc',
    color: '#0055A4',
    bgColor: '#EBF3FB',
    loyaltyProgram: 'Carte E.Leclerc (Tickets E.Leclerc)',
    positioning: 'Hyper prix bas & Marque Repère',
    distanceKmBase: 2.1,
    hasDrive: true,
    typicalSavingsNote: 'Souvent le moins cher sur le panier complet hors hard-discount',
  },
  lidl: {
    id: 'lidl',
    name: 'Lidl',
    shortName: 'Lidl',
    color: '#0050AA',
    bgColor: '#FFF7DF',
    loyaltyProgram: 'Lidl Plus (coupons hebdo)',
    positioning: 'Hard-discount frais & fruits/légumes',
    distanceKmBase: 1.4,
    hasDrive: false,
    typicalSavingsNote: 'Imbattable sur les légumes de saison, produits laitiers et boulangerie',
  },
  aldi: {
    id: 'aldi',
    name: 'Aldi',
    shortName: 'Aldi',
    color: '#002F6C',
    bgColor: '#EBF2FA',
    loyaltyProgram: 'Promos semaine Aldi',
    positioning: 'Essentiels petits prix sans fioritures',
    distanceKmBase: 1.9,
    hasDrive: false,
    typicalSavingsNote: 'Très compétitif sur les basiques secs, surgelés et conserves',
  },
  carrefour: {
    id: 'carrefour',
    name: 'Carrefour',
    shortName: 'Carrefour',
    color: '#1D4ED8',
    bgColor: '#EEF2FF',
    loyaltyProgram: 'Carte Carrefour & Prime Fidélité',
    positioning: 'Large choix, rayon Halal fourni & promos fidélité',
    distanceKmBase: 1.1,
    hasDrive: true,
    typicalSavingsNote: 'Large gamme certifiée Halal (AVS/Achahada) et cagnottage jusqu’à -34%',
  },
  intermarche: {
    id: 'intermarche',
    name: 'Intermarché',
    shortName: 'Intermarché',
    color: '#C8102E',
    bgColor: '#FDF0F2',
    loyaltyProgram: 'Carte Intermarché (Avantage Carte)',
    positioning: 'Producteurs & Commerçants, promos viande/frais',
    distanceKmBase: 1.6,
    hasDrive: true,
    typicalSavingsNote: 'Fortes remises fidélité sur les produits frais et marques propres',
  },
  auchan: {
    id: 'auchan',
    name: 'Auchan',
    shortName: 'Auchan',
    color: '#D62828',
    bgColor: '#FEF2F2',
    loyaltyProgram: 'Carte Waaoh!',
    positioning: 'Grand choix familial, rayon monde & Halal',
    distanceKmBase: 3.2,
    hasDrive: true,
    typicalSavingsNote: 'Intéressant sur les formats familiaux, épicerie du monde et promos Waaoh',
  },
  superu: {
    id: 'superu',
    name: 'Super U',
    shortName: 'Super U',
    color: '#0B63A3',
    bgColor: '#EDF6FC',
    loyaltyProgram: 'Carte U',
    positioning: 'Proximité, qualité produits U & terroir',
    distanceKmBase: 2.4,
    hasDrive: true,
    typicalSavingsNote: 'Bon rapport qualité-prix sur la gamme U et produits locaux de saison',
  },
};

export const SUPERMARKET_LIST: SupermarketInfo[] = Object.values(SUPERMARKETS);

export const FRENCH_CITIES: FrenchCity[] = [
  {
    city: 'Lyon',
    postalCode: '69003',
    region: 'Auvergne-Rhône-Alpes',
    priceIndex: 1.02,
    lat: 45.758,
    lon: 4.859,
    nearbyChains: ['carrefour', 'lidl', 'leclerc', 'intermarche', 'aldi', 'auchan', 'superu'],
  },
  {
    city: 'Paris',
    postalCode: '75011',
    region: 'Île-de-France',
    priceIndex: 1.12,
    lat: 48.859,
    lon: 2.38,
    nearbyChains: ['carrefour', 'lidl', 'aldi', 'intermarche', 'auchan', 'leclerc', 'superu'],
  },
  {
    city: 'Marseille',
    postalCode: '13008',
    region: "Provence-Alpes-Côte d'Azur",
    priceIndex: 1.01,
    lat: 43.268,
    lon: 5.388,
    nearbyChains: ['carrefour', 'lidl', 'auchan', 'leclerc', 'intermarche', 'aldi', 'superu'],
  },
  {
    city: 'Lille',
    postalCode: '59000',
    region: 'Hauts-de-France',
    priceIndex: 0.96,
    lat: 50.629,
    lon: 3.057,
    nearbyChains: ['auchan', 'lidl', 'aldi', 'carrefour', 'leclerc', 'intermarche', 'superu'],
  },
  {
    city: 'Toulouse',
    postalCode: '31000',
    region: 'Occitanie',
    priceIndex: 0.99,
    lat: 43.604,
    lon: 1.444,
    nearbyChains: ['carrefour', 'leclerc', 'lidl', 'intermarche', 'auchan', 'aldi', 'superu'],
  },
  {
    city: 'Nantes',
    postalCode: '44000',
    region: 'Pays de la Loire',
    priceIndex: 0.96,
    lat: 47.218,
    lon: -1.553,
    nearbyChains: ['leclerc', 'superu', 'lidl', 'carrefour', 'intermarche', 'aldi', 'auchan'],
  },
  {
    city: 'Bordeaux',
    postalCode: '33000',
    region: 'Nouvelle-Aquitaine',
    priceIndex: 1.01,
    lat: 44.837,
    lon: -0.579,
    nearbyChains: ['leclerc', 'carrefour', 'auchan', 'lidl', 'intermarche', 'superu', 'aldi'],
  },
  {
    city: 'Strasbourg',
    postalCode: '67000',
    region: 'Grand Est',
    priceIndex: 0.98,
    lat: 48.573,
    lon: 7.752,
    nearbyChains: ['leclerc', 'auchan', 'lidl', 'aldi', 'superu', 'carrefour', 'intermarche'],
  },
  {
    city: 'Montpellier',
    postalCode: '34000',
    region: 'Occitanie',
    priceIndex: 0.99,
    lat: 43.611,
    lon: 3.876,
    nearbyChains: ['carrefour', 'lidl', 'leclerc', 'intermarche', 'auchan', 'superu', 'aldi'],
  },
  {
    city: 'Rennes',
    postalCode: '35000',
    region: 'Bretagne',
    priceIndex: 0.95,
    lat: 48.117,
    lon: -1.677,
    nearbyChains: ['leclerc', 'superu', 'carrefour', 'lidl', 'intermarche', 'aldi', 'auchan'],
  },
  {
    city: 'Brest',
    postalCode: '29200',
    region: 'Bretagne',
    priceIndex: 0.95,
    lat: 48.3904,
    lon: -4.4861,
    nearbyChains: ['leclerc', 'superu', 'carrefour', 'lidl', 'intermarche', 'aldi', 'auchan'],
  },
];

export function findFrenchCity(cityOrPostal: string): FrenchCity {
  const q = cityOrPostal.trim().toLowerCase();
  const matched = FRENCH_CITIES.find(
    (c) =>
      c.city.toLowerCase() === q ||
      c.postalCode === q ||
      q.startsWith(c.postalCode.slice(0, 2)) ||
      c.city.toLowerCase().includes(q)
  );
  if (matched) return matched;
  // Infer regional price index by postal code prefix if user enters another French postal code
  if (/^75|^92|^93|^94/.test(q)) {
    return {
      city: cityOrPostal || 'Île-de-France',
      postalCode: q.slice(0, 5) || '75001',
      region: 'Île-de-France',
      priceIndex: 1.1,
      lat: 48.8566,
      lon: 2.3522,
      nearbyChains: ['carrefour', 'lidl', 'aldi', 'intermarche', 'auchan', 'leclerc', 'superu'],
    };
  }
  return FRENCH_CITIES[0];
}

export const DAYS_OF_WEEK: { id: DayOfWeek; labelFr: string; labelEn: string; shortFr: string; jsIndex: number }[] = [
  { id: 'lundi', labelFr: 'Lundi', labelEn: 'Monday', shortFr: 'Lun', jsIndex: 1 },
  { id: 'mardi', labelFr: 'Mardi', labelEn: 'Tuesday', shortFr: 'Mar', jsIndex: 2 },
  { id: 'mercredi', labelFr: 'Mercredi', labelEn: 'Wednesday', shortFr: 'Mer', jsIndex: 3 },
  { id: 'jeudi', labelFr: 'Jeudi', labelEn: 'Thursday', shortFr: 'Jeu', jsIndex: 4 },
  { id: 'vendredi', labelFr: 'Vendredi', labelEn: 'Friday', shortFr: 'Ven', jsIndex: 5 },
  { id: 'samedi', labelFr: 'Samedi', labelEn: 'Saturday', shortFr: 'Sam', jsIndex: 6 },
  { id: 'dimanche', labelFr: 'Dimanche', labelEn: 'Sunday', shortFr: 'Dim', jsIndex: 0 },
];

export const CATEGORY_META: Record<ProductCategory, { labelFr: string; labelEn: string; color: string; emoji: string }> = {
  fruits_legumes: { labelFr: 'Fruits & Légumes', labelEn: 'Produce', color: '#1B7A4E', emoji: '🥬' },
  viandes_poissons: { labelFr: 'Viandes & Poissons', labelEn: 'Meat & Fish', color: '#C86419', emoji: '🍗' },
  produits_laitiers: { labelFr: 'Crèmerie & Œufs', labelEn: 'Dairy & Eggs', color: '#2563EB', emoji: '🥛' },
  epicerie_salee: { labelFr: 'Épicerie & Féculents', labelEn: 'Pantry & Grains', color: '#A16207', emoji: '🍝' },
  boulangerie: { labelFr: 'Boulangerie', labelEn: 'Bakery', color: '#B45309', emoji: '🥖' },
  surgeles: { labelFr: 'Surgelés', labelEn: 'Frozen', color: '#0891B2', emoji: '❄️' },
  boissons: { labelFr: 'Boissons & Huiles', labelEn: 'Drinks & Oils', color: '#4F46E5', emoji: '🍋' },
};

export const ALLERGEN_LIST: { id: AllergenId; labelFr: string; labelEn: string }[] = [
  { id: 'peanuts', labelFr: 'Arachides', labelEn: 'Peanuts' },
  { id: 'tree_nuts', labelFr: 'Fruits à coque', labelEn: 'Tree nuts' },
  { id: 'milk', labelFr: 'Lait / Produits laitiers', labelEn: 'Milk / Dairy' },
  { id: 'eggs', labelFr: 'Œufs', labelEn: 'Eggs' },
  { id: 'gluten', labelFr: 'Gluten', labelEn: 'Gluten' },
  { id: 'soy', labelFr: 'Soja', labelEn: 'Soy' },
  { id: 'shellfish', labelFr: 'Crustacés', labelEn: 'Shellfish' },
  { id: 'fish', labelFr: 'Poissons', labelEn: 'Fish' },
  { id: 'sesame', labelFr: 'Sésame', labelEn: 'Sesame' },
];

export const INTOLERANCE_LIST: { id: IntoleranceId; labelFr: string; labelEn: string }[] = [
  { id: 'lactose', labelFr: 'Lactose', labelEn: 'Lactose' },
  { id: 'fructose', labelFr: 'Fructose', labelEn: 'Fructose' },
  { id: 'histamine', labelFr: 'Histamine', labelEn: 'Histamine' },
  { id: 'sulfites', labelFr: 'Sulfites', labelEn: 'Sulfites' },
];

export const DIET_LIST: { id: DietType; labelFr: string; labelEn: string; descFr: string }[] = [
  { id: 'halal', labelFr: 'Halal', labelEn: 'Halal', descFr: 'Sans porc, sans alcool, priorité aux produits certifiés' },
  { id: 'vegetarian', labelFr: 'Végétarien', labelEn: 'Vegetarian', descFr: 'Sans viande ni poisson' },
  { id: 'vegan', labelFr: 'Végan / Végétalien', labelEn: 'Vegan', descFr: '100% végétal' },
  { id: 'high_protein', labelFr: 'Riche en protéines', labelEn: 'High-protein', descFr: 'Focus satiété & protéines abordables' },
  { id: 'low_carb', labelFr: 'Faible en glucides', labelEn: 'Low-carb', descFr: 'Légumes, protéines & bonnes graisses' },
  { id: 'gluten_free', labelFr: 'Sans gluten', labelEn: 'Gluten-free', descFr: 'Riz, quinoa, légumineuses, pommes de terre' },
];

export const CUISINE_LIST: { id: CuisinePreference; labelFr: string; labelEn: string; emoji: string }[] = [
  { id: 'french', labelFr: 'Française traditionnelle', labelEn: 'Traditional French', emoji: '🇫🇷' },
  { id: 'mediterranean', labelFr: 'Méditerranéenne', labelEn: 'Mediterranean', emoji: '🍅' },
  { id: 'north_african', labelFr: 'Maghrébine / Nord-Africaine', labelEn: 'North African', emoji: '🍲' },
  { id: 'asian', labelFr: 'Asiatique', labelEn: 'Asian', emoji: '🥢' },
  { id: 'international', labelFr: 'Internationale & Rapide', labelEn: 'International', emoji: '🌍' },
];

export const SEASONAL_PRODUCE_DEC_FR = [
  'Carottes de sable',
  'Poireaux',
  'Pommes de terre',
  'Courges & patates douces',
  'Choux-fleurs & brocolis',
  'Épinards frais',
  'Clémentines de Corse',
  'Pommes & Poires de France',
];
