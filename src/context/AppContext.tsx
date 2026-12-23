import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  DayOfWeek,
  GeneratedAlert,
  Language,
  MealPlanEntry,
  NotificationSettings,
  Product,
  ScreenId,
  ShoppingListItem,
  ShoppingTrip,
  SupermarketId,
  UserAccount,
  UserPreferences,
} from '../types';
import { DEFAULT_PREFERENCES, SEED_ACCOUNTS } from '../data/seedAccounts';
import { PRODUCT_MAP, registerLiveProduct } from '../data/products';
import { convertOffToCatalogProduct, LiveOffProduct } from '../services/frenchOpenApis';
import { RECIPES, RECIPE_MAP } from '../data/recipes';
import { checkRecipeSafety } from '../engines/dietaryEngine';
import { computeRecipeCost, findCheaperSwapsForList, compareBasketAcrossStores } from '../engines/pricingEngine';
import { generatePersonalizedAlerts } from '../engines/notificationsEngine';

const STORAGE_KEY = 'paniermalin_app_v1';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning';
}

interface PersistedStore {
  accounts: UserAccount[];
  activeAccountId: string;
  language: Language;
  customProducts?: Product[];
}

interface AppContextValue {
  accounts: UserAccount[];
  account: UserAccount;
  language: Language;
  setLanguage: (lang: Language) => void;
  activeScreen: ScreenId;
  setActiveScreen: (screen: ScreenId) => void;
  selectedRecipeId: string;
  openRecipeDetail: (recipeId: string) => void;
  alerts: GeneratedAlert[];
  unreadAlertsCount: number;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;

  // Account management
  switchAccount: (accountId: string) => void;
  createAccountAndStartOnboarding: (name: string, email: string) => void;
  completeOnboarding: (prefs: UserPreferences) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  resetDemoData: () => void;

  // Shopping list
  addToShoppingList: (
    productId: string,
    quantity?: number,
    addedFrom?: ShoppingListItem['addedFrom'],
    preferredStoreId?: SupermarketId,
    note?: string
  ) => void;
  addLiveProductToShoppingList: (
    off: LiveOffProduct,
    realPriceEur?: number,
    preferredStoreId?: SupermarketId,
    note?: string
  ) => void;
  addCustomTextItemToShoppingList: (
    name: string,
    estimatedPriceEur?: number,
    category?: Product['category']
  ) => void;
  addProductObjectToShoppingList: (
    product: Product,
    preferredStoreId?: SupermarketId,
    note?: string
  ) => void;
  removeFromShoppingList: (itemId: string) => void;
  updateShoppingItemQty: (itemId: string, delta: number) => void;
  toggleShoppingItemChecked: (itemId: string) => void;
  applySwapToItem: (itemId: string, alternativeProductId: string) => void;
  applyAllCheaperSwaps: () => number;
  clearCheckedItems: () => void;
  completeShoppingTrip: (storeId: SupermarketId, notes?: string) => void;
  logManualTrip: (trip: Omit<ShoppingTrip, 'id'>) => void;

  // Pantry
  togglePantryItem: (productId: string) => void;

  // Meal plan
  setMealSlot: (day: DayOfWeek, slot: 'lunch' | 'dinner', recipeId: string, servings?: number) => void;
  removeMealSlot: (entryId: string) => void;
  autoFillCheapestWeek: () => void;
  syncMealPlanToShoppingList: () => number;
  addRecipeMissingToShoppingList: (recipeId: string, useSwaps?: boolean) => number;

  // Notifications
  updateNotificationSettings: (patch: Partial<NotificationSettings>) => void;
  toggleWatchedProduct: (productId: string) => void;
  dismissAlert: (alertId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadPersisted(): PersistedStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedStore;
      if (parsed.customProducts && Array.isArray(parsed.customProducts)) {
        parsed.customProducts.forEach(registerLiveProduct);
      }
      if (parsed.accounts && parsed.accounts.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return {
    accounts: SEED_ACCOUNTS,
    activeAccountId: SEED_ACCOUNTS[0].id,
    language: 'fr',
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<PersistedStore>(() => loadPersisted());
  const [activeScreen, setActiveScreen] = useState<ScreenId>(() => {
    const initial = loadPersisted();
    const acc = initial.accounts.find((a) => a.id === initial.activeAccountId) || initial.accounts[0];
    return acc.onboardingCompleted ? 'dashboard' : 'onboarding';
  });
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(RECIPES[0].id);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore quota errors
    }
  }, [store]);

  const account = useMemo(
    () => store.accounts.find((a) => a.id === store.activeAccountId) || store.accounts[0],
    [store]
  );

  const alerts = useMemo(() => generatePersonalizedAlerts(account), [account]);
  const unreadAlertsCount = useMemo(() => alerts.filter((a) => !a.read).length, [alerts]);

  const showToast = (text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = String(Date.now());
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3400);
  };

  const mutateActiveAccount = (updater: (acc: UserAccount) => UserAccount) => {
    setStore((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => (a.id === prev.activeAccountId ? updater(a) : a)),
    }));
  };

  const setLanguage = (language: Language) => {
    setStore((prev) => ({ ...prev, language }));
  };

  const openRecipeDetail = (recipeId: string) => {
    setSelectedRecipeId(recipeId);
    setActiveScreen('recipe-detail');
  };

  const switchAccount = (accountId: string) => {
    const target = store.accounts.find((a) => a.id === accountId);
    if (!target) return;
    setStore((prev) => ({ ...prev, activeAccountId: accountId }));
    setActiveScreen(target.onboardingCompleted ? 'dashboard' : 'onboarding');
    showToast(`Profil activé : ${target.name} (${target.preferences.city})`, 'info');
  };

  const createAccountAndStartOnboarding = (name: string, email: string) => {
    const trimmedName = name.trim() || 'Nouveau membre';
    const initials = trimmedName
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    const newAcc: UserAccount = {
      id: `acc-${Date.now()}`,
      name: trimmedName,
      email: email.trim() || 'membre@paniermalin.fr',
      avatarInitials: initials || 'PM',
      createdAt: new Date().toISOString().slice(0, 10),
      onboardingCompleted: false,
      preferences: { ...DEFAULT_PREFERENCES },
      shoppingList: [],
      pantryProductIds: ['oignons-jaunes', 'riz-basmati', 'huile-olive-mdd'],
      mealPlan: [],
      shoppingHistory: [],
      notifications: {
        enabled: true,
        minDiscountPercent: 15,
        frequency: 'before_shopping_day',
        alertBeforeShoppingDay: true,
        alertShoppingListDeals: true,
        alertNearbyStoreBetterPrice: true,
        alertHalalCertifiedDeals: true,
        alertBudgetThreshold: true,
        watchedProductIds: ['poulet-halal-avs', 'pates-barilla', 'courgettes-fraiches', 'carottes-sable'],
        dismissedAlertIds: [],
      },
    };
    setStore((prev) => ({
      ...prev,
      accounts: [...prev.accounts, newAcc],
      activeAccountId: newAcc.id,
    }));
    setActiveScreen('onboarding');
  };

  const completeOnboarding = (prefs: UserPreferences) => {
    mutateActiveAccount((acc) => {
      // Seed shopping list with user's chosen usual groceries (from onboarding search bar) + safe defaults
      const chosenUsual = prefs.usualGroceries || [];
      let starterList = [...acc.shoppingList];

      if (chosenUsual.length > 0) {
        const existingIds = new Set(starterList.map((i) => i.productId));
        chosenUsual.forEach((entry, idx) => {
          if (PRODUCT_MAP[entry]) {
            if (!existingIds.has(entry)) {
              starterList.unshift({
                id: `sl-usual-${Date.now()}-${idx}`,
                productId: entry,
                quantity: 1,
                checked: false,
                addedFrom: 'manual',
              });
              existingIds.add(entry);
            }
          } else {
            // Custom typed grocery item from onboarding
            const customId = `custom-${entry.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
            if (!PRODUCT_MAP[customId]) {
              const basePrice = 2.5;
              const customProd: Product = {
                id: customId,
                name: entry,
                nameEn: entry,
                brand: 'Ajout personnalisé',
                isStoreBrand: true,
                category: 'epicerie_salee',
                unitLabel: '1 unité',
                unitAmountKgOrL: 1,
                unitMetric: 'unit',
                nutriScore: 'B',
                isSeasonal: false,
                shelfLifeDays: 14,
                allergens: [],
                intolerances: [],
                containsPork: false,
                containsAlcohol: false,
                flaggedAdditives: [],
                halalStatus: 'halal_compatible',
                dietTags: [],
                prices: {
                  carrefour: { storeId: 'carrefour', regularPrice: basePrice },
                  leclerc: { storeId: 'leclerc', regularPrice: Number((basePrice * 0.96).toFixed(2)) },
                  lidl: { storeId: 'lidl', regularPrice: Number((basePrice * 0.94).toFixed(2)) },
                  aldi: { storeId: 'aldi', regularPrice: Number((basePrice * 0.95).toFixed(2)) },
                  intermarche: { storeId: 'intermarche', regularPrice: basePrice },
                  auchan: { storeId: 'auchan', regularPrice: basePrice },
                  superu: { storeId: 'superu', regularPrice: basePrice },
                },
              };
              registerLiveProduct(customProd);
            }
            if (!existingIds.has(customId)) {
              starterList.unshift({
                id: `sl-usual-${Date.now()}-${idx}`,
                productId: customId,
                quantity: 1,
                checked: false,
                addedFrom: 'manual',
              });
              existingIds.add(customId);
            }
          }
        });
      } else if (starterList.length === 0) {
        const starterIds = [
          prefs.halal.enabled ? 'poulet-halal-avs' : 'poulet-mdd-std',
          'courgettes-fraiches',
          'carottes-sable',
          'pates-barilla',
          'tomates-pelees-boite',
          'oeufs-plein-air',
          'clementines-corse',
          'huile-olive',
        ].filter((id) => {
          const p = PRODUCT_MAP[id];
          if (!p) return false;
          if (p.allergens.some((a) => prefs.allergies.includes(a))) return false;
          if (prefs.diets.includes('vegan') && !p.dietTags.includes('vegan')) return false;
          if (prefs.diets.includes('vegetarian') && !p.dietTags.includes('vegetarian')) return false;
          return true;
        });
        starterList = starterIds.map((pid, idx) => ({
          id: `sl-init-${Date.now()}-${idx}`,
          productId: pid,
          quantity: 1,
          checked: false,
          addedFrom: 'ai_optimizer',
        }));
      }

      return {
        ...acc,
        onboardingCompleted: true,
        preferences: prefs,
        shoppingList: starterList,
        notifications: {
          ...acc.notifications,
          alertHalalCertifiedDeals: prefs.halal.enabled,
        },
      };
    });
    setActiveScreen('dashboard');
    showToast('Votre espace PanierMalin est personnalisé !', 'success');
  };

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    mutateActiveAccount((acc) => ({
      ...acc,
      preferences: { ...acc.preferences, ...patch },
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setStore({
      accounts: SEED_ACCOUNTS,
      activeAccountId: SEED_ACCOUNTS[0].id,
      language: 'fr',
    });
    setActiveScreen('dashboard');
    showToast('Données de démonstration réinitialisées', 'info');
  };

  const addToShoppingList = (
    productId: string,
    quantity: number = 1,
    addedFrom: ShoppingListItem['addedFrom'] = 'manual',
    preferredStoreId?: SupermarketId,
    note?: string
  ) => {
    if (!PRODUCT_MAP[productId]) return;
    mutateActiveAccount((acc) => {
      const existing = acc.shoppingList.find((i) => i.productId === productId);
      if (existing) {
        return {
          ...acc,
          shoppingList: acc.shoppingList.map((i) =>
            i.id === existing.id
              ? {
                  ...i,
                  quantity: i.quantity + quantity,
                  checked: false,
                  preferredStoreId: preferredStoreId ?? i.preferredStoreId,
                  note: note ?? i.note,
                }
              : i
          ),
        };
      }
      return {
        ...acc,
        shoppingList: [
          {
            id: `sl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            productId,
            quantity,
            checked: false,
            addedFrom,
            preferredStoreId,
            note,
          },
          ...acc.shoppingList,
        ],
      };
    });
    showToast(`${PRODUCT_MAP[productId].name} ajouté à votre liste`, 'success');
  };

  const addLiveProductToShoppingList = (
    off: LiveOffProduct,
    realPriceEur?: number,
    preferredStoreId?: SupermarketId,
    note?: string
  ) => {
    const product = convertOffToCatalogProduct(off, realPriceEur);
    registerLiveProduct(product);
    setStore((prev) => {
      const existingCustom = prev.customProducts || [];
      const nextCustom = [
        product,
        ...existingCustom.filter((p) => p.id !== product.id),
      ];
      return { ...prev, customProducts: nextCustom };
    });
    addToShoppingList(product.id, 1, 'manual', preferredStoreId, note);
  };

  const addCustomTextItemToShoppingList = (
    name: string,
    estimatedPriceEur: number = 2.5,
    category: Product['category'] = 'epicerie_salee'
  ) => {
    const clean = name.trim();
    if (!clean) return;
    const basePrice = estimatedPriceEur > 0 ? estimatedPriceEur : 2.5;
    const slug = clean
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = `custom-${slug || Date.now()}`;

    const customProd: Product = {
      id,
      name: clean,
      nameEn: clean,
      brand: 'Ajout libre',
      isStoreBrand: true,
      category,
      unitLabel: '1 unité',
      unitAmountKgOrL: 1,
      unitMetric: 'unit',
      nutriScore: 'B',
      isSeasonal: false,
      shelfLifeDays: 14,
      allergens: [],
      intolerances: [],
      containsPork: false,
      containsAlcohol: false,
      flaggedAdditives: [],
      halalStatus: 'halal_compatible',
      dietTags: [],
      prices: {
        carrefour: { storeId: 'carrefour', regularPrice: Number((basePrice * 1.02).toFixed(2)) },
        leclerc: { storeId: 'leclerc', regularPrice: Number((basePrice * 0.96).toFixed(2)) },
        lidl: { storeId: 'lidl', regularPrice: Number((basePrice * 0.94).toFixed(2)) },
        aldi: { storeId: 'aldi', regularPrice: Number((basePrice * 0.95).toFixed(2)) },
        intermarche: { storeId: 'intermarche', regularPrice: Number(basePrice.toFixed(2)) },
        auchan: { storeId: 'auchan', regularPrice: Number((basePrice * 1.01).toFixed(2)) },
        superu: { storeId: 'superu', regularPrice: Number((basePrice * 1.0).toFixed(2)) },
      },
    };

    registerLiveProduct(customProd);
    setStore((prev) => {
      const existingCustom = prev.customProducts || [];
      return {
        ...prev,
        customProducts: [customProd, ...existingCustom.filter((p) => p.id !== customProd.id)],
      };
    });
    addToShoppingList(customProd.id, 1, 'manual');
  };

  const addProductObjectToShoppingList = (
    product: Product,
    preferredStoreId?: SupermarketId,
    note?: string
  ) => {
    registerLiveProduct(product);
    if (product.id.startsWith('off-') || product.id.startsWith('custom-')) {
      setStore((prev) => {
        const existingCustom = prev.customProducts || [];
        return {
          ...prev,
          customProducts: [product, ...existingCustom.filter((p) => p.id !== product.id)],
        };
      });
    }
    addToShoppingList(product.id, 1, 'manual', preferredStoreId, note);
  };

  const removeFromShoppingList = (itemId: string) => {
    mutateActiveAccount((acc) => ({
      ...acc,
      shoppingList: acc.shoppingList.filter((i) => i.id !== itemId),
    }));
  };

  const updateShoppingItemQty = (itemId: string, delta: number) => {
    mutateActiveAccount((acc) => ({
      ...acc,
      shoppingList: acc.shoppingList
        .map((i) => (i.id === itemId ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i))
        .filter((i) => i.quantity > 0),
    }));
  };

  const toggleShoppingItemChecked = (itemId: string) => {
    mutateActiveAccount((acc) => ({
      ...acc,
      shoppingList: acc.shoppingList.map((i) =>
        i.id === itemId ? { ...i, checked: !i.checked } : i
      ),
    }));
  };

  const applySwapToItem = (itemId: string, alternativeProductId: string) => {
    const alt = PRODUCT_MAP[alternativeProductId];
    if (!alt) return;
    mutateActiveAccount((acc) => {
      const source = acc.shoppingList.find((i) => i.id === itemId);
      if (!source) return acc;
      const existingTarget = acc.shoppingList.find(
        (i) => i.id !== itemId && i.productId === alternativeProductId
      );
      if (existingTarget) {
        return {
          ...acc,
          shoppingList: acc.shoppingList
            .filter((i) => i.id !== itemId)
            .map((i) =>
              i.id === existingTarget.id
                ? {
                    ...i,
                    quantity: i.quantity + source.quantity,
                    swappedFromProductId: source.productId,
                  }
                : i
            ),
        };
      }
      return {
        ...acc,
        shoppingList: acc.shoppingList.map((i) =>
          i.id === itemId
            ? { ...i, swappedFromProductId: i.productId, productId: alternativeProductId }
            : i
        ),
      };
    });
    showToast(`Remplacé par ${alt.name} (économie appliquée !)`);
  };

  const applyAllCheaperSwaps = (): number => {
    const swaps = findCheaperSwapsForList(account.shoppingList, account.preferences);
    if (swaps.length === 0) return 0;
    const swapMap = new Map(swaps.map((s) => [s.itemId, s.alternativeProduct.id]));
    const totalSaved = swaps.reduce((acc, s) => acc + s.savingsEur, 0);

    mutateActiveAccount((acc) => {
      const merged: ShoppingListItem[] = [];
      for (const item of acc.shoppingList) {
        const nextId = swapMap.get(item.id) || item.productId;
        const swappedFrom = swapMap.has(item.id) ? item.productId : item.swappedFromProductId;
        const dup = merged.find((m) => m.productId === nextId);
        if (dup) {
          dup.quantity += item.quantity;
          if (swappedFrom) dup.swappedFromProductId = swappedFrom;
        } else {
          merged.push({ ...item, productId: nextId, swappedFromProductId: swappedFrom });
        }
      }
      return { ...acc, shoppingList: merged };
    });
    showToast(
      `${swaps.length} substitutions appliquées : -${totalSaved.toFixed(2)} € sur votre panier !`,
      'success'
    );
    return swaps.length;
  };

  const clearCheckedItems = () => {
    mutateActiveAccount((acc) => ({
      ...acc,
      shoppingList: acc.shoppingList.filter((i) => !i.checked),
    }));
  };

  const completeShoppingTrip = (storeId: SupermarketId, notes?: string) => {
    if (account.shoppingList.length === 0) return;
    const cmp = compareBasketAcrossStores(account.shoppingList, account.preferences);
    const chosenSummary =
      cmp.storeSummaries.find((s) => s.storeId === storeId) || cmp.cheapestSingleStore;

    const categoryBreakdown: ShoppingTrip['categoryBreakdown'] = {};
    for (const item of account.shoppingList) {
      const prod = PRODUCT_MAP[item.productId];
      if (!prod) continue;
      const share = chosenSummary.totalPrice / Math.max(1, account.shoppingList.length);
      categoryBreakdown[prod.category] = Number(
        ((categoryBreakdown[prod.category] || 0) + share).toFixed(2)
      );
    }

    const newTrip: ShoppingTrip = {
      id: `trip-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      storeId,
      totalSpent: chosenSummary.totalPrice,
      estimatedSavings: Number(
        (chosenSummary.promoSavings + (cmp.mostExpensiveStore.totalPrice - chosenSummary.totalPrice)).toFixed(2)
      ),
      itemsCount: account.shoppingList.reduce((acc, i) => acc + i.quantity, 0),
      withinBudget: chosenSummary.totalPrice <= account.preferences.weeklyBudget,
      categoryBreakdown,
      notes: notes || `Courses validées chez ${chosenSummary.storeName}`,
    };

    mutateActiveAccount((acc) => ({
      ...acc,
      shoppingHistory: [newTrip, ...acc.shoppingHistory],
      shoppingList: acc.shoppingList.map((i) => ({ ...i, checked: true })),
    }));
    showToast(`Courses enregistrées (${chosenSummary.totalPrice.toFixed(2)} €) dans votre historique !`);
  };

  const logManualTrip = (trip: Omit<ShoppingTrip, 'id'>) => {
    mutateActiveAccount((acc) => ({
      ...acc,
      shoppingHistory: [{ ...trip, id: `trip-${Date.now()}` }, ...acc.shoppingHistory],
    }));
    showToast('Ticket de caisse ajouté à votre historique', 'success');
  };

  const togglePantryItem = (productId: string) => {
    mutateActiveAccount((acc) => {
      const exists = acc.pantryProductIds.includes(productId);
      return {
        ...acc,
        pantryProductIds: exists
          ? acc.pantryProductIds.filter((id) => id !== productId)
          : [...acc.pantryProductIds, productId],
      };
    });
  };

  const setMealSlot = (
    day: DayOfWeek,
    slot: 'lunch' | 'dinner',
    recipeId: string,
    servings?: number
  ) => {
    mutateActiveAccount((acc) => {
      const filtered = acc.mealPlan.filter((m) => !(m.day === day && m.slot === slot));
      return {
        ...acc,
        mealPlan: [
          ...filtered,
          {
            id: `mp-${day}-${slot}-${Date.now()}`,
            day,
            slot,
            recipeId,
            servings: servings || acc.preferences.householdSize,
          },
        ],
      };
    });
    const rec = RECIPE_MAP[recipeId];
    if (rec) showToast(`"${rec.title}" planifié pour ${day}`, 'success');
  };

  const removeMealSlot = (entryId: string) => {
    mutateActiveAccount((acc) => ({
      ...acc,
      mealPlan: acc.mealPlan.filter((m) => m.id !== entryId),
    }));
  };

  const autoFillCheapestWeek = () => {
    const safeRecipes = RECIPES.filter((r) => checkRecipeSafety(r, account.preferences).allowed)
      .map((r) => ({
        recipe: r,
        cost: computeRecipeCost(r, account.preferences, account.pantryProductIds).costPerServing,
      }))
      .sort((a, b) => a.cost - b.cost);

    if (safeRecipes.length === 0) {
      showToast('Aucune recette compatible avec tous vos filtres actuels', 'warning');
      return;
    }

    const days: DayOfWeek[] = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
    const entries: MealPlanEntry[] = days.map((day, i) => ({
      id: `mp-auto-${day}-${Date.now()}-${i}`,
      day,
      slot: 'dinner',
      recipeId: safeRecipes[i % safeRecipes.length].recipe.id,
      servings: account.preferences.householdSize,
    }));

    mutateActiveAccount((acc) => ({
      ...acc,
      mealPlan: entries,
    }));
    showToast('Planning de la semaine généré avec les recettes promos les moins chères !', 'success');
  };

  const syncMealPlanToShoppingList = (): number => {
    const existingIds = new Set(account.shoppingList.map((i) => i.productId));
    const pantryIds = new Set(account.pantryProductIds);
    const toAdd: string[] = [];

    for (const entry of account.mealPlan) {
      const rec = RECIPE_MAP[entry.recipeId];
      if (!rec) continue;
      for (const ing of rec.ingredients) {
        if (!existingIds.has(ing.productId) && !pantryIds.has(ing.productId) && !toAdd.includes(ing.productId)) {
          toAdd.push(ing.productId);
        }
      }
    }

    if (toAdd.length === 0) {
      showToast('Tous les ingrédients de votre planning sont déjà sur votre liste ou chez vous !', 'info');
      return 0;
    }

    mutateActiveAccount((acc) => ({
      ...acc,
      shoppingList: [
        ...toAdd.map((pid, idx) => ({
          id: `sl-mp-${Date.now()}-${idx}`,
          productId: pid,
          quantity: 1,
          checked: false,
          addedFrom: 'meal_plan' as const,
        })),
        ...acc.shoppingList,
      ],
    }));
    showToast(`${toAdd.length} ingrédients manquants ajoutés depuis votre planning !`, 'success');
    return toAdd.length;
  };

  const addRecipeMissingToShoppingList = (recipeId: string, useSwaps: boolean = false): number => {
    const rec = RECIPE_MAP[recipeId];
    if (!rec) return 0;
    const existingIds = new Set(account.shoppingList.map((i) => i.productId));
    const pantryIds = new Set(account.pantryProductIds);
    const toAdd: string[] = [];

    for (const ing of rec.ingredients) {
      const targetId = useSwaps && ing.cheaperSwapProductId ? ing.cheaperSwapProductId : ing.productId;
      if (!existingIds.has(targetId) && !pantryIds.has(targetId) && !toAdd.includes(targetId)) {
        toAdd.push(targetId);
      }
    }

    if (toAdd.length === 0) {
      showToast('Vous avez déjà tous les ingrédients sur votre liste ou dans votre placard !', 'info');
      return 0;
    }

    mutateActiveAccount((acc) => ({
      ...acc,
      shoppingList: [
        ...toAdd.map((pid, idx) => ({
          id: `sl-rec-${Date.now()}-${idx}`,
          productId: pid,
          quantity: 1,
          checked: false,
          addedFrom: 'recipe' as const,
        })),
        ...acc.shoppingList,
      ],
    }));
    showToast(`${toAdd.length} ingrédients ajoutés à votre liste de courses`, 'success');
    return toAdd.length;
  };

  const updateNotificationSettings = (patch: Partial<NotificationSettings>) => {
    mutateActiveAccount((acc) => ({
      ...acc,
      notifications: { ...acc.notifications, ...patch },
    }));
  };

  const toggleWatchedProduct = (productId: string) => {
    mutateActiveAccount((acc) => {
      const exists = acc.notifications.watchedProductIds.includes(productId);
      return {
        ...acc,
        notifications: {
          ...acc.notifications,
          watchedProductIds: exists
            ? acc.notifications.watchedProductIds.filter((id) => id !== productId)
            : [...acc.notifications.watchedProductIds, productId],
        },
      };
    });
  };

  const dismissAlert = (alertId: string) => {
    mutateActiveAccount((acc) => ({
      ...acc,
      notifications: {
        ...acc.notifications,
        dismissedAlertIds: [...acc.notifications.dismissedAlertIds, alertId],
      },
    }));
  };

  return (
    <AppContext.Provider
      value={{
        accounts: store.accounts,
        account,
        language: store.language,
        setLanguage,
        activeScreen,
        setActiveScreen,
        selectedRecipeId,
        openRecipeDetail,
        alerts,
        unreadAlertsCount,
        toast,
        showToast,
        switchAccount,
        createAccountAndStartOnboarding,
        completeOnboarding,
        updatePreferences,
        resetDemoData,
        addToShoppingList,
        addLiveProductToShoppingList,
        addCustomTextItemToShoppingList,
        addProductObjectToShoppingList,
        removeFromShoppingList,
        updateShoppingItemQty,
        toggleShoppingItemChecked,
        applySwapToItem,
        applyAllCheaperSwaps,
        clearCheckedItems,
        completeShoppingTrip,
        logManualTrip,
        togglePantryItem,
        setMealSlot,
        removeMealSlot,
        autoFillCheapestWeek,
        syncMealPlanToShoppingList,
        addRecipeMissingToShoppingList,
        updateNotificationSettings,
        toggleWatchedProduct,
        dismissAlert,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
