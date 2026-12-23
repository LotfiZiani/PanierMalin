import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Leaf,
  ShieldCheck,
  ShoppingBasket,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PRODUCT_MAP } from '../data/products';
import { RECIPE_MAP, RECIPES } from '../data/recipes';
import { SUPERMARKETS } from '../data/frenchMarket';
import { checkRecipeSafety } from '../engines/dietaryEngine';
import { computeRecipeCost, getBestStoreForProduct } from '../engines/pricingEngine';
import { HalalStatusBadge } from '../components/ProductBadge';

export const RecipeDetailScreen: React.FC = () => {
  const {
    account,
    selectedRecipeId,
    setActiveScreen,
    addRecipeMissingToShoppingList,
    setMealSlot,
  } = useApp();

  const prefs = account.preferences;
  const recipe = RECIPE_MAP[selectedRecipeId] || RECIPES[0];
  const safety = checkRecipeSafety(recipe, prefs);
  const cost = computeRecipeCost(recipe, prefs, account.pantryProductIds);

  const [useCheaperSwaps, setUseCheaperSwaps] = useState(false);

  const displayedTotal = useCheaperSwaps ? cost.costWithSwaps : cost.totalCost;
  const displayedPerServing = useCheaperSwaps
    ? cost.costPerServingWithSwaps
    : cost.costPerServing;

  return (
    <div className="space-y-6">
      <button
        onClick={() => setActiveScreen('recipes')}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#125B38] hover:text-[#1B7A4E] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Retour aux recettes
      </button>

      {/* Hero Split */}
      <div className="card-premium overflow-hidden grid lg:grid-cols-12">
        <div className="lg:col-span-5 bg-[#EFE9DB]">
          <img
            src={recipe.image}
            alt={recipe.title}
            className="w-full h-full min-h-[260px] object-cover"
          />
        </div>
        <div className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {recipe.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-full bg-[#F3EFE6] text-[#35463E] text-xs font-bold"
                >
                  {tag}
                </span>
              ))}
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-[#12372A]">
              {recipe.title}
            </h1>
            <p className="text-sm text-[#4A5B52]">{recipe.subtitle}</p>

            <div className="flex flex-wrap gap-4 pt-1 text-xs font-bold text-[#35463E]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#1B7A4E]" />
                Prépa {recipe.prepMinutes} min · Cuisson {recipe.cookMinutes} min
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#1B7A4E]" />
                {recipe.servings} parts ({recipe.nutritionPerServing.kcal} kcal / part)
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#156540]">
                <Leaf className="w-4 h-4" />
                {recipe.sharedIngredientGroup}
              </span>
            </div>

            {prefs.halal.enabled && recipe.halalAdaptationNote && (
              <div className="p-3.5 rounded-2xl bg-[#E5F5EC] border border-[#BDE5CE] text-xs text-[#125B38] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>{safety.halalLabel} :</strong> {recipe.halalAdaptationNote}
                </div>
              </div>
            )}
          </div>

          {/* Cost & Actions */}
          <div className="pt-4 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#5A6B62]">
                Coût estimé à {prefs.city}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold text-[#1B7A4E]">
                  {displayedPerServing.toFixed(2)} €
                </span>
                <span className="text-xs font-semibold text-[#5A6B62]">
                  / part ({displayedTotal.toFixed(2)} € au total)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setMealSlot(prefs.usualShoppingDay, 'dinner', recipe.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F3EFE6] hover:bg-[#E7E0D2] text-[#12372A] text-xs font-bold cursor-pointer"
              >
                <CalendarPlus className="w-4 h-4 text-[#1B7A4E]" />
                Planifier
              </button>
              <button
                onClick={() => addRecipeMissingToShoppingList(recipe.id, useCheaperSwaps)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1B7A4E] hover:bg-[#156540] text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                <ShoppingBasket className="w-4 h-4" />
                Ajouter les manquants à ma liste
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Ingredients + Cheaper Swap Toggle & Steps */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 card-premium p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#12372A]">
              Ingrédients & Prix locaux
            </h2>
            {cost.potentialSwapSavings > 0 && (
              <button
                onClick={() => setUseCheaperSwaps((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  useCheaperSwaps
                    ? 'bg-[#1B7A4E] text-white'
                    : 'bg-[#FEF8EC] text-[#9A4D09] border border-[#F5DAA0]'
                }`}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                {useCheaperSwaps
                  ? `Mode Éco actif (-${cost.potentialSwapSavings.toFixed(2)} €)`
                  : `Activer versions éco (-${cost.potentialSwapSavings.toFixed(2)} €)`}
              </button>
            )}
          </div>

          <div className="divide-y divide-[#F0EAE0]">
            {recipe.ingredients.map((ing) => {
              const targetId =
                useCheaperSwaps && ing.cheaperSwapProductId
                  ? ing.cheaperSwapProductId
                  : ing.productId;
              const prod = PRODUCT_MAP[targetId];
              if (!prod) return null;
              const best = getBestStoreForProduct(prod, prefs);
              const owned = account.pantryProductIds.includes(prod.id);

              return (
                <div key={ing.productId} className="py-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-[#12372A] flex items-center gap-2 flex-wrap">
                        <span>{ing.quantityLabel}</span>
                        {owned && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E5F5EC] text-[#125B38] text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" /> Déjà chez vous
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#5A6B62] flex items-center gap-2 flex-wrap mt-0.5">
                        <span>{prod.name}</span>
                        {prefs.halal.enabled && <HalalStatusBadge product={prod} compact />}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-[#12372A]">
                        {(best.finalPrice * ing.fractionOfPack).toFixed(2)} €
                      </div>
                      <div className="text-[11px] text-[#5A6B62]">
                        {SUPERMARKETS[best.storeId].shortName}
                        {best.hasPromo ? ` (-${best.discountPercent}%)` : ''}
                      </div>
                    </div>
                  </div>

                  {ing.cheaperSwapNote && !useCheaperSwaps && (
                    <div className="text-[11px] text-[#156540] bg-[#F1FAF5] px-2.5 py-1.5 rounded-lg">
                      💡 Astuce budget : {ing.cheaperSwapNote}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-6 card-premium p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#12372A]">
            Étapes de préparation
          </h2>
          <ol className="space-y-3.5">
            {recipe.steps.map((stepText, idx) => (
              <li key={idx} className="flex gap-3.5">
                <span className="w-7 h-7 rounded-full bg-[#E5F5EC] text-[#125B38] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <p className="text-sm text-[#35463E] leading-relaxed">{stepText}</p>
              </li>
            ))}
          </ol>

          <div className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7] grid grid-cols-4 gap-2 text-center mt-4">
            <div>
              <div className="text-[11px] text-[#6A7B72]">Énergie</div>
              <div className="font-bold text-sm text-[#12372A]">{recipe.nutritionPerServing.kcal} kcal</div>
            </div>
            <div>
              <div className="text-[11px] text-[#6A7B72]">Protéines</div>
              <div className="font-bold text-sm text-[#1B7A4E]">{recipe.nutritionPerServing.proteinG} g</div>
            </div>
            <div>
              <div className="text-[11px] text-[#6A7B72]">Glucides</div>
              <div className="font-bold text-sm text-[#12372A]">{recipe.nutritionPerServing.carbsG} g</div>
            </div>
            <div>
              <div className="text-[11px] text-[#6A7B72]">Lipides</div>
              <div className="font-bold text-sm text-[#12372A]">{recipe.nutritionPerServing.fatG} g</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
