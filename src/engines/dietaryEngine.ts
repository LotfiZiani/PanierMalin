import { Product, Recipe, UserPreferences } from '../types';
import { PRODUCT_MAP } from '../data/products';

export interface SafetyCheckResult {
  allowed: boolean;
  reasons: string[];
  warnings: string[]; // Non-blocking warnings like intolerances or doubtful additives (when not strict)
  halalBadge: 'certified' | 'compatible' | 'verify' | 'not_halal';
}

export function checkProductSafety(product: Product, prefs: UserPreferences): SafetyCheckResult {
  const reasons: string[] = [];
  const warnings: string[] = [];

  // 1. STRICT ALLERGIES (zero compromise)
  const matchedAllergens = product.allergens.filter((a) => prefs.allergies.includes(a));
  if (matchedAllergens.length > 0) {
    reasons.push(`Allergène strict exclu : ${matchedAllergens.join(', ')}`);
  }

  // 2. HALAL MODE
  let halalBadge: SafetyCheckResult['halalBadge'] = 'compatible';
  if (product.halalStatus === 'certified_halal') halalBadge = 'certified';
  else if (product.halalStatus === 'halal_compatible') halalBadge = 'compatible';
  else if (product.halalStatus === 'needs_verification') halalBadge = 'verify';
  else halalBadge = 'not_halal';

  if (prefs.halal.enabled) {
    if (product.containsPork) {
      reasons.push('Contient du porc ou un dérivé porcin (exclu en Mode Halal)');
    }
    if (product.containsAlcohol) {
      reasons.push('Contient de l’alcool (exclu en Mode Halal)');
    }
    if (product.halalStatus === 'not_halal') {
      reasons.push(product.halalNotes || 'Produit non conforme au Mode Halal');
    }
    if (product.halalStatus === 'needs_verification') {
      if (prefs.halal.strictMode) {
        reasons.push(
          `Additif/ingrédient douteux (${product.flaggedAdditives.join(', ')}) exclu en Mode Halal strict`
        );
      } else if (prefs.halal.flagQuestionableAdditives) {
        warnings.push(
          product.halalNotes ||
            `À vérifier en Mode Halal (${product.flaggedAdditives.join(', ')})`
        );
      }
    }
  }

  // 3. DIETS
  if (prefs.diets.includes('vegan') && !product.dietTags.includes('vegan')) {
    reasons.push('Non compatible avec le régime végan');
  } else if (
    prefs.diets.includes('vegetarian') &&
    !product.dietTags.includes('vegetarian') &&
    !product.dietTags.includes('vegan')
  ) {
    reasons.push('Non compatible avec le régime végétarien');
  }
  if (prefs.diets.includes('gluten_free') && product.allergens.includes('gluten')) {
    reasons.push('Contient du gluten');
  }

  // 4. AVOIDED INGREDIENTS (strict text match)
  const lowerName = `${product.name} ${product.nameEn}`.toLowerCase();
  for (const avoided of prefs.avoidedIngredients) {
    if (avoided.trim() && lowerName.includes(avoided.trim().toLowerCase())) {
      reasons.push(`Ingrédient évité : ${avoided}`);
    }
  }

  // 5. INTOLERANCES (warning or exclude)
  const matchedIntolerances = product.intolerances.filter((i) => prefs.intolerances.includes(i));
  if (matchedIntolerances.length > 0) {
    warnings.push(`Intolérance signalée : ${matchedIntolerances.join(', ')}`);
  }

  // 6. DISLIKED FOODS
  for (const disliked of prefs.dislikedFoods) {
    if (disliked.trim() && lowerName.includes(disliked.trim().toLowerCase())) {
      warnings.push(`Aliment non apprécié : ${disliked}`);
    }
  }

  return {
    allowed: reasons.length === 0,
    reasons,
    warnings,
    halalBadge,
  };
}

export function filterProductsForUser(products: Product[], prefs: UserPreferences): Product[] {
  const safe = products.filter((p) => checkProductSafety(p, prefs).allowed);
  if (prefs.halal.enabled && prefs.halal.prioritizeCertified) {
    return [...safe].sort((a, b) => {
      const score = (p: Product) =>
        p.halalStatus === 'certified_halal' ? 0 : p.halalStatus === 'halal_compatible' ? 1 : 2;
      return score(a) - score(b);
    });
  }
  return safe;
}

export interface RecipeSafetyResult {
  allowed: boolean;
  reasons: string[];
  warnings: string[];
  halalLabel: string;
}

export function checkRecipeSafety(recipe: Recipe, prefs: UserPreferences): RecipeSafetyResult {
  const reasons: string[] = [];
  const warnings: string[] = [];

  for (const ing of recipe.ingredients) {
    const product = PRODUCT_MAP[ing.productId];
    if (!product) continue;
    const check = checkProductSafety(product, prefs);
    if (!check.allowed) {
      // Check if cheaper swap makes it allowed (for non-allergen swaps)
      const swap = ing.cheaperSwapProductId ? PRODUCT_MAP[ing.cheaperSwapProductId] : undefined;
      if (swap && checkProductSafety(swap, prefs).allowed) {
        warnings.push(`Adaptation auto recommandée : utilisez ${swap.name}`);
      } else {
        reasons.push(`${product.name} — ${check.reasons[0]}`);
      }
    } else if (check.warnings.length > 0) {
      warnings.push(`${product.name} : ${check.warnings[0]}`);
    }
  }

  let halalLabel = 'Standard';
  if (prefs.halal.enabled) {
    if (recipe.requiresCertifiedMeatIfHalal) {
      halalLabel = 'Certifié Halal requis (AVS/Achahada)';
    } else if (recipe.isNaturallyHalalCompatible) {
      halalLabel = 'Compatible Halal (sans porc ni alcool)';
    }
  }

  return {
    allowed: reasons.length === 0,
    reasons,
    warnings,
    halalLabel,
  };
}
