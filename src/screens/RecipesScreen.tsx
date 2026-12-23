import React, { useState } from 'react';
import { Clock, Home, Search, ShieldCheck, Tag } from 'lucide-react';
import { CuisinePreference } from '../types';
import { useApp } from '../context/AppContext';
import { CUISINE_LIST } from '../data/frenchMarket';
import { RECIPES } from '../data/recipes';
import { checkRecipeSafety } from '../engines/dietaryEngine';
import { computeRecipeCost } from '../engines/pricingEngine';

export const RecipesScreen: React.FC = () => {
  const { account, openRecipeDetail } = useApp();
  const prefs = account.preferences;

  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'promos' | 'pantry' | 'under2'>('all');
  const [cuisineFilter, setCuisineFilter] = useState<CuisinePreference | 'all'>('all');

  const evaluated = RECIPES.map((recipe) => ({
    recipe,
    safety: checkRecipeSafety(recipe, prefs),
    cost: computeRecipeCost(recipe, prefs, account.pantryProductIds),
  }));

  const blockedCount = evaluated.filter((e) => !e.safety.allowed).length;

  const visible = evaluated
    .filter((e) => e.safety.allowed)
    .filter((e) => {
      if (query.trim()) {
        const q = query.toLowerCase();
        if (!`${e.recipe.title} ${e.recipe.subtitle} ${e.recipe.tags.join(' ')}`.toLowerCase().includes(q)) {
          return false;
        }
      }
      if (cuisineFilter !== 'all' && e.recipe.cuisine !== cuisineFilter) return false;
      if (filterMode === 'promos' && e.cost.promoIngredientsCount === 0) return false;
      if (filterMode === 'pantry' && e.cost.ownedIngredientsCount === 0) return false;
      if (filterMode === 'under2' && e.cost.costPerServing > 2.2) return false;
      return true;
    })
    .sort((a, b) => {
      const aFav = (prefs.usualHomeDishes || []).includes(a.recipe.id) ? 0 : 1;
      const bFav = (prefs.usualHomeDishes || []).includes(b.recipe.id) ? 0 : 1;
      if (aFav !== bFav) return aFav - bFav;
      return a.cost.costPerServing - b.cost.costPerServing;
    });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#12372A]">
          Recettes Connectées à vos Économies
        </h1>
        <p className="text-sm text-[#5A6B62] mt-1">
          Chaque recette affiche son coût réel par assiette à {prefs.city}, vos ingrédients déjà en
          stock et les substitutions les moins chères.
        </p>
      </div>

      {/* Safety Filter Banner */}
      {(prefs.halal.enabled || prefs.allergies.length > 0) && (
        <div className="p-3.5 rounded-2xl bg-[#E5F5EC] border border-[#BDE5CE] flex flex-wrap items-center justify-between gap-2 text-xs text-[#125B38]">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Filtrage actif : {prefs.halal.enabled ? 'Mode Halal activé' : ''}{' '}
              {prefs.allergies.length > 0
                ? `· ${prefs.allergies.length} allergie(s) strictement exclue(s)`
                : ''}
            </span>
          </div>
          {blockedCount > 0 && (
            <span className="font-bold">{blockedCount} recette(s) masquée(s) pour votre sécurité</span>
          )}
        </div>
      )}

      {/* Search & Mode Tabs */}
      <div className="card-premium p-4 space-y-3">
        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-[220px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB]">
            <Search className="w-4 h-4 text-[#6A7B72]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un plat, ingrédient..."
              className="flex-1 text-sm bg-transparent focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'Toutes' },
              { id: 'promos', label: '🔥 Avec promos' },
              { id: 'pantry', label: '🏠 Avec mon placard' },
              { id: 'under2', label: '💶 Petit prix' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterMode(tab.id as typeof filterMode)}
                className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-[#12372A] text-white'
                    : 'bg-[#F3EFE6] text-[#35463E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCuisineFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
              cuisineFilter === 'all' ? 'bg-[#1B7A4E] text-white' : 'bg-[#FAF8F3] text-[#4A5B52]'
            }`}
          >
            Toutes cuisines
          </button>
          {CUISINE_LIST.map((c) => (
            <button
              key={c.id}
              onClick={() => setCuisineFilter(c.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                cuisineFilter === c.id ? 'bg-[#1B7A4E] text-white' : 'bg-[#FAF8F3] text-[#4A5B52]'
              }`}
            >
              {c.emoji} {c.labelFr}
            </button>
          ))}
        </div>
      </div>

      {/* Recipes Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visible.map(({ recipe, safety, cost }) => (
          <article
            key={recipe.id}
            onClick={() => openRecipeDetail(recipe.id)}
            className="card-premium overflow-hidden group cursor-pointer hover:border-[#1B7A4E]/60 transition-all flex flex-col"
          >
            <div className="relative aspect-[16/10] bg-[#EFE9DB] overflow-hidden">
              <img
                src={recipe.image}
                alt={recipe.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                <span className="px-2.5 py-1 rounded-xl bg-white/95 backdrop-blur-xs text-[#125B38] text-xs font-extrabold shadow-xs">
                  {cost.costPerServing.toFixed(2)} € / part
                </span>
                {(prefs.usualHomeDishes || []).includes(recipe.id) && (
                  <span className="px-2 py-1 rounded-xl bg-[#17261F] text-white text-[11px] font-bold">
                    ★ Votre plat habituel
                  </span>
                )}
                {cost.promoIngredientsCount > 0 && (
                  <span className="px-2 py-1 rounded-xl bg-[#D97706] text-white text-[11px] font-bold inline-flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    {cost.promoIngredientsCount} promos
                  </span>
                )}
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-lg text-[#12372A] group-hover:text-[#1B7A4E] leading-snug">
                  {recipe.title}
                </h3>
                <p className="text-xs text-[#5A6B62] line-clamp-2">{recipe.subtitle}</p>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#EFEAE0]">
                <div className="flex items-center justify-between text-xs text-[#5A6B62]">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-[#1B7A4E]" />
                    {recipe.prepMinutes + recipe.cookMinutes} min · {recipe.servings} parts
                  </span>
                  {cost.ownedIngredientsCount > 0 && (
                    <span className="inline-flex items-center gap-1 font-bold text-[#1B7A4E]">
                      <Home className="w-3.5 h-3.5" />
                      {cost.ownedIngredientsCount}/{recipe.ingredients.length} déjà chez vous
                    </span>
                  )}
                </div>

                {prefs.halal.enabled && (
                  <div className="text-[11px] font-bold text-[#125B38] bg-[#F1FAF5] px-2.5 py-1 rounded-lg">
                    ✓ {safety.halalLabel}
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
