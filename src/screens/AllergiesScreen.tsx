import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, ShieldAlert, X } from 'lucide-react';
import { AllergenId, DietType, IntoleranceId } from '../types';
import { useApp } from '../context/AppContext';
import { ALLERGEN_LIST, DIET_LIST, INTOLERANCE_LIST } from '../data/frenchMarket';
import { PRODUCTS } from '../data/products';
import { RECIPES } from '../data/recipes';
import { checkProductSafety, checkRecipeSafety } from '../engines/dietaryEngine';

export const AllergiesScreen: React.FC = () => {
  const { account, updatePreferences, showToast } = useApp();
  const prefs = account.preferences;

  const [avoidText, setAvoidText] = useState('');
  const [dislikeText, setDislikeText] = useState('');

  const toggleAllergy = (id: AllergenId) => {
    const next = prefs.allergies.includes(id)
      ? prefs.allergies.filter((a) => a !== id)
      : [...prefs.allergies, id];
    updatePreferences({ allergies: next });
    showToast('Exclusions allergènes mises à jour instantanément', 'info');
  };

  const toggleIntolerance = (id: IntoleranceId) => {
    const next = prefs.intolerances.includes(id)
      ? prefs.intolerances.filter((i) => i !== id)
      : [...prefs.intolerances, id];
    updatePreferences({ intolerances: next });
  };

  const toggleDiet = (id: DietType) => {
    const next = prefs.diets.includes(id)
      ? prefs.diets.filter((d) => d !== id)
      : [...prefs.diets, id];
    updatePreferences({
      diets: next,
      halal: id === 'halal' ? { ...prefs.halal, enabled: next.includes('halal') } : prefs.halal,
    });
  };

  const safeProductsCount = PRODUCTS.filter((p) => checkProductSafety(p, prefs).allowed).length;
  const blockedProductsCount = PRODUCTS.length - safeProductsCount;
  const safeRecipesCount = RECIPES.filter((r) => checkRecipeSafety(r, prefs).allowed).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#12372A]">
          Allergies & Préférences Alimentaires
        </h1>
        <p className="text-sm text-[#5A6B62] mt-1">
          Vos allergies sont appliquées comme exclusions strictes sur les produits, promotions,
          substitutions IA et recettes.
        </p>
      </div>

      {/* Live Safety Impact Banner */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="card-premium p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-[#5A6B62]">Allergies verrouillées</div>
            <div className="font-display text-xl font-bold text-[#12372A]">
              {prefs.allergies.length} exclusion(s) stricte(s)
            </div>
          </div>
        </div>

        <div className="card-premium p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E5F5EC] text-[#1B7A4E] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-[#5A6B62]">Catalogue sécurisé</div>
            <div className="font-display text-xl font-bold text-[#12372A]">
              {safeProductsCount} produits sûrs
            </div>
            <div className="text-[11px] text-[#6A7B72]">{blockedProductsCount} filtré(s)</div>
          </div>
        </div>

        <div className="card-premium p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F3EFE6] text-[#12372A] flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5 text-[#1B7A4E]" />
          </div>
          <div>
            <div className="text-xs text-[#5A6B62]">Recettes compatibles</div>
            <div className="font-display text-xl font-bold text-[#12372A]">
              {safeRecipesCount} / {RECIPES.length} recettes
            </div>
          </div>
        </div>
      </div>

      {/* Strict Allergies */}
      <section className="card-premium p-6 space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#12372A]">
            Allergies alimentaires (Exclusions strictes)
          </h2>
          <p className="text-xs text-[#5A6B62]">
            Aucun produit ou plat contenant un allergène sélectionné ne vous sera proposé.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {ALLERGEN_LIST.map((a) => {
            const active = prefs.allergies.includes(a.id);
            return (
              <button
                key={a.id}
                onClick={() => toggleAllergy(a.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-red-600 text-white border-red-600 shadow-xs'
                    : 'bg-[#FAF8F3] text-[#35463E] border-[#E5DEC9] hover:border-red-300'
                }`}
              >
                {active ? '✕ Exclu : ' : '+ '}
                {a.labelFr}
              </button>
            );
          })}
        </div>
      </section>

      {/* Intolerances & Diets */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card-premium p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#12372A]">Intolérances</h2>
            <p className="text-xs text-[#5A6B62]">
              Affiche une alerte claire et privilégie les alternatives adaptées (ex: boisson avoine).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {INTOLERANCE_LIST.map((i) => {
              const active = prefs.intolerances.includes(i.id);
              return (
                <button
                  key={i.id}
                  onClick={() => toggleIntolerance(i.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    active
                      ? 'bg-[#D97706] text-white border-[#D97706]'
                      : 'bg-[#FAF8F3] text-[#35463E] border-[#E5DEC9]'
                  }`}
                >
                  {i.labelFr}
                </button>
              );
            })}
          </div>
        </section>

        <section className="card-premium p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#12372A]">Régimes alimentaires</h2>
            <p className="text-xs text-[#5A6B62]">Adapte automatiquement le catalogue et les repas.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {DIET_LIST.map((d) => {
              const active = prefs.diets.includes(d.id);
              return (
                <button
                  key={d.id}
                  onClick={() => toggleDiet(d.id)}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    active
                      ? 'bg-[#E5F5EC] border-[#1B7A4E]'
                      : 'bg-[#FAF8F3] border-[#E5DEC9]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#12372A]">{d.labelFr}</div>
                  <div className="text-[11px] text-[#5A6B62]">{d.descFr}</div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Avoided Ingredients & Disliked Foods */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card-premium p-6 space-y-3">
          <h3 className="font-display text-lg font-bold text-[#12372A]">
            Ingrédients à éviter absolument
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!avoidText.trim()) return;
              updatePreferences({
                avoidedIngredients: Array.from(
                  new Set([...prefs.avoidedIngredients, avoidText.trim()])
                ),
              });
              setAvoidText('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={avoidText}
              onChange={(e) => setAvoidText(e.target.value)}
              placeholder="Ajouter un ingrédient (ex: olives, soja...)"
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#12372A] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Ajouter
            </button>
          </form>
          <div className="flex flex-wrap gap-2">
            {prefs.avoidedIngredients.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-bold"
              >
                {item}
                <button
                  onClick={() =>
                    updatePreferences({
                      avoidedIngredients: prefs.avoidedIngredients.filter((x) => x !== item),
                    })
                  }
                  className="cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        </section>

        <section className="card-premium p-6 space-y-3">
          <h3 className="font-display text-lg font-bold text-[#12372A]">
            Aliments que vous n’aimez pas
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!dislikeText.trim()) return;
              updatePreferences({
                dislikedFoods: Array.from(new Set([...prefs.dislikedFoods, dislikeText.trim()])),
              });
              setDislikeText('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={dislikeText}
              onChange={(e) => setDislikeText(e.target.value)}
              placeholder="Ajouter un aliment (ex: champignons, saumon...)"
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#12372A] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Ajouter
            </button>
          </form>
          <div className="flex flex-wrap gap-2">
            {prefs.dislikedFoods.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3EFE6] text-[#35463E] border border-[#E2DACB] text-xs font-bold"
              >
                {item}
                <button
                  onClick={() =>
                    updatePreferences({
                      dislikedFoods: prefs.dislikedFoods.filter((x) => x !== item),
                    })
                  }
                  className="cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
