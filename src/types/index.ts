export type Language = 'fr' | 'en';

export type ScreenId =
  | 'onboarding'
  | 'dashboard'
  | 'scanner'
  | 'budget'
  | 'shopping-list'
  | 'deals'
  | 'price-comparison'
  | 'meal-planner'
  | 'recipes'
  | 'recipe-detail'
  | 'halal-mode'
  | 'allergies'
  | 'history'
  | 'analytics'
  | 'notifications'
  | 'settings';

export type SupermarketId =
  | 'carrefour'
  | 'leclerc'
  | 'lidl'
  | 'aldi'
  | 'intermarche'
  | 'auchan'
  | 'superu';

export type DayOfWeek =
  | 'lundi'
  | 'mardi'
  | 'mercredi'
  | 'jeudi'
  | 'vendredi'
  | 'samedi'
  | 'dimanche';

export type ShoppingFrequency =
  | 'once_week'
  | 'twice_week'
  | 'every_few_days'
  | 'as_needed';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening';
export type ShoppingChannel = 'in_store' | 'online' | 'both';
export type TripPreference = 'single_trip' | 'split_stores';
export type HouseholdType = 'solo' | 'couple' | 'family';

export type AllergenId =
  | 'peanuts'
  | 'tree_nuts'
  | 'milk'
  | 'eggs'
  | 'gluten'
  | 'soy'
  | 'shellfish'
  | 'fish'
  | 'sesame';

export type IntoleranceId = 'lactose' | 'fructose' | 'histamine' | 'sulfites';

export type DietType =
  | 'none'
  | 'vegetarian'
  | 'vegan'
  | 'halal'
  | 'low_carb'
  | 'high_protein'
  | 'gluten_free';

export type CuisinePreference =
  | 'french'
  | 'mediterranean'
  | 'asian'
  | 'north_african'
  | 'international';

export type CookingSpeed = 'quick' | 'balanced' | 'elaborate';
export type IngredientStyle = 'fresh' | 'frozen' | 'mixed';
export type MainPriority = 'healthy' | 'save_money' | 'convenience' | 'balanced';

export type HalalStatus =
  | 'certified_halal'    // Explicitly certified (e.g., AVS, Achahada, ARGML)
  | 'halal_compatible'   // Naturally halal (produce, plain pasta, olive oil) - NOT falsely marked certified
  | 'needs_verification' // Contains E-additives / ambiguous mono-diglycerides / cheese rennet
  | 'not_halal';         // Contains pork, pork gelatin, or alcohol

export type ProductCategory =
  | 'fruits_legumes'
  | 'viandes_poissons'
  | 'produits_laitiers'
  | 'epicerie_salee'
  | 'boulangerie'
  | 'surgeles'
  | 'boissons';

export interface FrenchCity {
  city: string;
  postalCode: string;
  region: string;
  priceIndex: number; // 1.00 = national avg, Paris ~1.12, Lille/Nantes ~0.97
  lat: number;
  lon: number;
  nearbyChains: SupermarketId[];
}

export interface SupermarketInfo {
  id: SupermarketId;
  name: string;
  shortName: string;
  color: string;
  bgColor: string;
  loyaltyProgram: string;
  positioning: string;
  distanceKmBase: number;
  hasDrive: boolean;
  typicalSavingsNote: string;
}

export interface StorePrice {
  storeId: SupermarketId;
  regularPrice: number; // EUR (base national price before regional index)
  promoPrice?: number;
  loyaltyBack?: number; // EUR credited to loyalty card
  promoLabel?: string;
  promoValidUntil?: string;
}

export interface Product {
  id: string;
  name: string;
  nameEn: string;
  brand: string;
  imageUrl?: string;
  isStoreBrand: boolean; // MDD (Marque de Distributeur)
  category: ProductCategory;
  unitLabel: string; // e.g., "500 g", "1 L", "x6"
  unitAmountKgOrL: number;
  unitMetric: 'kg' | 'L' | 'unit';
  nutriScore: 'A' | 'B' | 'C' | 'D' | 'E';
  isSeasonal: boolean;
  seasonMonths?: number[];
  shelfLifeDays: number; // Used by AI to avoid recommending bulk that causes waste
  bulkOption?: {
    label: string;
    multiplier: number;
    savingsPercent: number;
    minHouseholdRecommended: number;
  };
  allergens: AllergenId[];
  intolerances: IntoleranceId[];
  containsPork: boolean;
  containsAlcohol: boolean;
  flaggedAdditives: string[]; // e.g., ['E471', 'E441']
  halalStatus: HalalStatus;
  halalCertifier?: string; // e.g., 'AVS', 'Achahada', 'ARGML (Mosquée de Lyon)'
  halalNotes?: string;
  dietTags: ('vegetarian' | 'vegan' | 'low_carb' | 'high_protein' | 'gluten_free')[];
  cheaperAlternativeId?: string;
  isFrequentlyBought?: boolean;
  prices: Record<SupermarketId, StorePrice>;
}

export interface Deal {
  id: string;
  productId: string;
  storeId: SupermarketId;
  title: string;
  titleEn: string;
  discountPercent: number;
  regularPrice: number;
  dealPrice: number;
  loyaltyBonus?: number;
  loyaltyProgram?: string;
  validUntil: string;
  isFlashDeal?: boolean;
  reasonTag: 'favorite' | 'shopping_list' | 'seasonal' | 'recipe_match' | 'halal_certified';
}

export interface RecipeIngredient {
  productId: string;
  quantityLabel: string;
  fractionOfPack: number; // 0.5 means half a pack used in this recipe
  optional?: boolean;
  cheaperSwapProductId?: string;
  cheaperSwapNote?: string;
}

export interface Recipe {
  id: string;
  title: string;
  titleEn: string;
  subtitle: string;
  image: string;
  cuisine: CuisinePreference;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  difficulty: 'Facile' | 'Moyen';
  ingredients: RecipeIngredient[];
  steps: string[];
  tags: string[];
  sharedIngredientGroup: string; // Highlights waste-reduction reuse across week
  halalAdaptationNote?: string;
  isNaturallyHalalCompatible: boolean;
  requiresCertifiedMeatIfHalal: boolean;
  containsPorkInOriginal?: boolean;
  containsAlcoholInOriginal?: boolean;
  halalReplacementSummary?: string;
  nutritionPerServing: {
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
}

export interface MealPlanEntry {
  id: string;
  day: DayOfWeek;
  slot: 'lunch' | 'dinner';
  recipeId: string;
  servings: number;
}

export interface ShoppingListItem {
  id: string;
  productId: string;
  quantity: number;
  checked: boolean;
  preferredStoreId?: SupermarketId;
  addedFrom?: 'manual' | 'meal_plan' | 'ai_optimizer' | 'deal' | 'recipe';
  swappedFromProductId?: string;
  note?: string;
}

export interface ShoppingTrip {
  id: string;
  date: string; // YYYY-MM-DD
  storeId: SupermarketId;
  totalSpent: number;
  estimatedSavings: number;
  itemsCount: number;
  withinBudget: boolean;
  categoryBreakdown: Partial<Record<ProductCategory, number>>;
  notes?: string;
}

export interface NotificationSettings {
  enabled: boolean;
  minDiscountPercent: number;
  frequency: 'realtime' | 'daily_digest' | 'before_shopping_day' | 'weekly';
  alertBeforeShoppingDay: boolean;
  alertShoppingListDeals: boolean;
  alertNearbyStoreBetterPrice: boolean;
  alertHalalCertifiedDeals: boolean;
  alertBudgetThreshold: boolean;
  watchedProductIds: string[];
  dismissedAlertIds: string[];
}

export interface GeneratedAlert {
  id: string;
  type: 'favorite_sale' | 'list_discount' | 'store_switch' | 'shopping_day_prep' | 'halal_promo' | 'budget_guard';
  title: string;
  message: string;
  storeId?: SupermarketId;
  productId?: string;
  savingsEur?: number;
  discountPercent?: number;
  createdAt: string;
  isUrgent?: boolean;
  read: boolean;
}

export interface HalalPreferences {
  enabled: boolean;
  strictMode: boolean; // Excludes needs_verification additives too
  prioritizeCertified: boolean;
  preferredCertifiers: string[]; // ['AVS', 'Achahada', 'ARGML']
  flagQuestionableAdditives: boolean;
}

export interface UserPreferences {
  // Location
  country: string;
  city: string;
  postalCode: string;
  region: string;
  lat?: number;
  lon?: number;
  shareLocation: boolean;
  usualSupermarkets: SupermarketId[];
  willingToSplitStores: boolean;

  // Shopping habits
  shoppingFrequency: ShoppingFrequency;
  usualShoppingDay: DayOfWeek;
  preferredTimeOfDay: TimeOfDay;
  singleOrMultipleStores: 'one' | 'several';
  shoppingChannel: ShoppingChannel;
  tripPreference: TripPreference;

  // Budget
  weeklyBudget: number;
  monthlyBudget: number;
  householdSize: number;
  householdType: HouseholdType;
  activeSavingsSuggestions: boolean;
  monthlySavingsGoal: number;

  // Allergies & Dietary
  allergies: AllergenId[];
  intolerances: IntoleranceId[];
  diets: DietType[];
  avoidedIngredients: string[];
  dislikedFoods: string[];

  // Halal
  halal: HalalPreferences;

  // Food preferences
  cuisines: CuisinePreference[];
  usualGroceries?: string[]; // Product IDs or custom grocery names the user regularly buys
  usualHomeDishes?: string[]; // Recipes / dishes the person actually cooks at home
  customHomeDishes?: string[];
  cookingSpeed: CookingSpeed;
  cooksEveryDay: boolean;
  ingredientStyle: IngredientStyle;
  priority: MainPriority;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  avatarInitials: string;
  createdAt: string;
  onboardingCompleted: boolean;
  preferences: UserPreferences;
  shoppingList: ShoppingListItem[];
  pantryProductIds: string[];
  mealPlan: MealPlanEntry[];
  shoppingHistory: ShoppingTrip[];
  notifications: NotificationSettings;
}

export interface HalalAdditiveInfo {
  code: string;
  name: string;
  category: string;
  status: 'haram' | 'doubtful' | 'halal' | 'depends';
  origin: string;
  explanation: string;
  explanationEn: string;
  commonIn: string[];
}
