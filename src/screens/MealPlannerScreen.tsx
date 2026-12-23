import React, { useState } from 'react';
import {
  CalendarDays,
  Leaf,
  Plus,
  ShoppingBasket,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { DayOfWeek } from '../types';
import { useApp } from '../context/AppContext';
import { DAYS_OF_WEEK } from '../data/frenchMarket';
import { RECIPE_MAP, RECIPES } from '../data/recipes';
import { checkRecipeSafety } from '../engines/dietaryEngine';
import { computeRecipeCost } from '../engines/pricingEngine';

export const MealPlannerScreen: React.FC = () => {
  const {
    account,
    setMealSlot,
    removeMealSlot,
    autoFillCheapestWeek,
    syncMealPlanToShoppingList,
    openRecipeDetail,
  } = useApp();

  const prefs = account.preferences;
  const safeRecipes = RECIPES.filter((r) => checkRecipeSafety(r, prefs).allowed);
  const [pickingDay, setPickingDay] = useState<{ day: DayOfWeek; slot: 'lunch' | 'dinner' } | null>(
    null
  );

  // Weekly meal cost calculation & shared ingredient waste metric
  let totalWeekMealCost = 0;
  let totalServings = 0;
  const ingredientReuseCounts = new Map<string, number>();

  for (const entry of account.mealPlan) {
    const rec = RECIPE_MAP[entry.recipeId];
    if (!rec) continue;
    const cost = computeRecipeCost(rec, prefs, account.pantryProductIds);
    totalWeekMealCost += cost.costPerServing * entry.servings;
    totalServings += entry.servings;
    for (const ing of rec.ingredients) {
      ingredientReuseCounts.set(ing.productId, (ingredientReuseCounts.get(ing.productId) || 0) + 1);
    }
  }

  const reusedCount = Array.from(ingredientReuseCounts.values()).filter((c) => c >= 2).length;
  const avgPerServing = totalServings > 0 ? totalWeekMealCost / totalServings : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#12372A]">
            Planning Repas Économe
          </h1>
          <p className="text-sm text-[#5A6B62] mt-1">
            Planifiez autour des promos et réutilisez vos ingrédients pour réduire la facture et le gaspillage.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={autoFillCheapestWeek}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E5F5EC] hover:bg-[#D4EEDF] text-[#125B38] text-xs font-bold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Semaine la moins chère (Auto)
          </button>
          <button
            onClick={() => syncMealPlanToShoppingList()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1B7A4E] hover:bg-[#156540] text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <ShoppingBasket className="w-4 h-4" />
            Générer ma liste de courses
          </button>
        </div>
      </div>

      {/* Summary bar */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="card-premium p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-[#5A6B62]">
            Coût estimé des repas planifiés
          </div>
          <div className="font-display text-2xl font-bold text-[#12372A] mt-1">
            {totalWeekMealCost.toFixed(2)} €
          </div>
          <div className="text-xs text-[#1B7A4E] font-semibold">
            Soit {avgPerServing.toFixed(2)} € / assiette en moyenne
          </div>
        </div>
        <div className="card-premium p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-[#5A6B62]">
            Repas programmés
          </div>
          <div className="font-display text-2xl font-bold text-[#12372A] mt-1">
            {account.mealPlan.length} repas
          </div>
          <div className="text-xs text-[#5A6B62]">
            Pour {prefs.householdSize} personne(s)
          </div>
        </div>
        <div className="card-premium p-4 bg-[#F1FAF5] border-[#C5E8D3]">
          <div className="text-xs font-bold uppercase tracking-wider text-[#156540] flex items-center gap-1">
            <Leaf className="w-3.5 h-3.5" />
            Score Anti-Gaspillage
          </div>
          <div className="font-display text-2xl font-bold text-[#125B38] mt-1">
            {reusedCount} ingrédients réutilisés
          </div>
          <div className="text-xs text-[#3E5C4D]">
            Partagés entre plusieurs recettes de la semaine
          </div>
        </div>
      </div>

      {/* 7-Day Grid */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {DAYS_OF_WEEK.map((day) => {
          const dayEntries = account.mealPlan.filter((m) => m.day === day.id);
          const isShoppingDay = prefs.usualShoppingDay === day.id;

          return (
            <div
              key={day.id}
              className={`card-premium p-4 space-y-3 ${
                isShoppingDay ? 'ring-2 ring-[#1B7A4E]/40 bg-[#FDFDFB]' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-[#1B7A4E]" />
                  <span className="font-display font-bold text-base text-[#12372A]">
                    {day.labelFr}
                  </span>
                </div>
                {isShoppingDay && (
                  <span className="px-2 py-0.5 rounded-full bg-[#E5F5EC] text-[#125B38] text-[10px] font-extrabold">
                    Jour de courses
                  </span>
                )}
              </div>

              {(['lunch', 'dinner'] as const).map((slot) => {
                const entry = dayEntries.find((e) => e.slot === slot);
                const rec = entry ? RECIPE_MAP[entry.recipeId] : null;
                const cost = rec ? computeRecipeCost(rec, prefs, account.pantryProductIds) : null;

                return (
                  <div
                    key={slot}
                    className="p-3 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7]"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#6A7B72] mb-1.5">
                      <span>{slot === 'lunch' ? 'Déjeuner' : 'Dîner'}</span>
                      {entry && (
                        <button
                          onClick={() => removeMealSlot(entry.id)}
                          className="text-[#8A9991] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {rec && cost ? (
                      <div
                        onClick={() => openRecipeDetail(rec.id)}
                        className="flex items-center gap-2.5 cursor-pointer group"
                      >
                        <img
                          src={rec.image}
                          alt={rec.title}
                          className="w-12 h-12 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#12372A] group-hover:text-[#1B7A4E] line-clamp-2">
                            {rec.title}
                          </div>
                          <div className="text-[11px] font-bold text-[#1B7A4E] mt-0.5">
                            {cost.costPerServing.toFixed(2)} € / part
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setPickingDay({ day: day.id, slot })}
                        className="w-full py-2 rounded-xl border border-dashed border-[#D3CBB9] hover:border-[#1B7A4E] hover:bg-white text-xs font-semibold text-[#5A6B62] hover:text-[#1B7A4E] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Choisir un plat
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Recipe Picker Modal */}
      {pickingDay && (
        <div className="fixed inset-0 z-50 bg-[#0F291E]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#EAE4D7] max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-lg text-[#12372A]">
                Choisir un repas ({pickingDay.day} ·{' '}
                {pickingDay.slot === 'lunch' ? 'Déjeuner' : 'Dîner'})
              </h3>
              <button
                onClick={() => setPickingDay(null)}
                className="text-xs font-bold text-[#5A6B62] hover:text-[#12372A] cursor-pointer"
              >
                Fermer
              </button>
            </div>
            <div className="overflow-y-auto space-y-2.5 pr-1">
              {safeRecipes.map((rec) => {
                const cost = computeRecipeCost(rec, prefs, account.pantryProductIds);
                return (
                  <button
                    key={rec.id}
                    onClick={() => {
                      setMealSlot(pickingDay.day, pickingDay.slot, rec.id);
                      setPickingDay(null);
                    }}
                    className="w-full p-3 rounded-2xl bg-[#FAF8F3] hover:bg-[#E5F5EC] border border-[#EAE4D7] flex items-center gap-3 text-left transition-colors cursor-pointer"
                  >
                    <img
                      src={rec.image}
                      alt={rec.title}
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#12372A]">{rec.title}</div>
                      <div className="text-xs text-[#5A6B62]">
                        {cost.costPerServing.toFixed(2)} € / part · {rec.prepMinutes + rec.cookMinutes} min
                        {cost.promoIngredientsCount > 0 ? ` · ${cost.promoIngredientsCount} promos` : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
