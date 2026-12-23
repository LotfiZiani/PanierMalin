import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MapPin,
  CalendarClock,
  Wallet,
  AlertTriangle,
  ShieldCheck,
  UtensilsCrossed,
  Sparkles,
  Store,
  Navigation,
  UserPlus,
  Search,
  Plus,
  X,
} from 'lucide-react';
import {
  AllergenId,
  CuisinePreference,
  DayOfWeek,
  DietType,
  HouseholdType,
  IntoleranceId,
  SupermarketId,
  UserPreferences,
} from '../types';
import { useApp } from '../context/AppContext';
import {
  ALLERGEN_LIST,
  CUISINE_LIST,
  DAYS_OF_WEEK,
  DIET_LIST,
  findFrenchCity,
  FRENCH_CITIES,
  INTOLERANCE_LIST,
  SUPERMARKET_LIST,
} from '../data/frenchMarket';
import { FRENCH_HALAL_CERTIFIERS } from '../data/halalAdditives';
import { PRODUCT_MAP, PRODUCTS } from '../data/products';
import { RECIPES } from '../data/recipes';
import { BrandLogo } from '../components/BrandLogo';

const TOTAL_STEPS = 6; // Steps 1..6 (Step 0 is welcome screen)

export const OnboardingScreen: React.FC = () => {
  const {
    account,
    accounts,
    completeOnboarding,
    switchAccount,
    createAccountAndStartOnboarding,
  } = useApp();

  const [step, setStep] = useState<number>(account.onboardingCompleted ? 1 : 0);
  const [prefs, setPrefs] = useState<UserPreferences>({ ...account.preferences });
  const [avoidInput, setAvoidInput] = useState('');
  const [dislikeInput, setDislikeInput] = useState('');
  const [customDishInput, setCustomDishInput] = useState('');
  const [grocerySearch, setGrocerySearch] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const toggleInArray = <T,>(arr: T[], val: T): T[] =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const handleCitySelect = (cityOrPostal: string) => {
    const matched = findFrenchCity(cityOrPostal);
    setPrefs((p) => ({
      ...p,
      city: matched.city,
      postalCode: matched.postalCode,
      region: matched.region,
    }));
  };

  const handleWeeklyBudgetChange = (val: number) => {
    const clamped = Math.max(20, Math.min(400, val));
    setPrefs((p) => ({
      ...p,
      weeklyBudget: clamped,
      monthlyBudget: Math.round(clamped * 4.3),
    }));
  };

  const handleFinish = () => {
    completeOnboarding(prefs);
  };

  const stepHeaders = [
    { icon: Sparkles, title: 'Bienvenue', skippable: false },
    { icon: MapPin, title: 'Votre localisation en France', skippable: false },
    { icon: CalendarClock, title: 'Vos habitudes de courses', skippable: false },
    { icon: Wallet, title: 'Votre budget & foyer', skippable: false },
    { icon: AlertTriangle, title: 'Allergies & régimes', skippable: true },
    { icon: ShieldCheck, title: 'Mode Halal dédié', skippable: true },
    { icon: UtensilsCrossed, title: 'Vos préférences culinaires', skippable: true },
  ];

  // Step 0: Welcoming Brand Landing + Account Entry
  if (step === 0) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-4 md:p-8">
        <div className="max-w-5xl w-full grid lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-6 animate-fade-in">
            <BrandLogo />
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E5F5EC] text-[#125B38] text-xs font-bold border border-[#BFE6D0]">
              <Sparkles className="w-3.5 h-3.5" />
              Application courses anti-inflation · Marché Français
            </div>
            <h1 className="font-display text-4xl md:text-5xl font-bold text-[#12372A] leading-[1.12]">
              Dépensez moins en courses, <span className="text-[#1B7A4E]">mangez mieux</span> chaque semaine.
            </h1>
            <p className="text-base text-[#4A5B52] leading-relaxed">
              PanierMalin compare vos supermarchés locaux (Carrefour, E.Leclerc, Lidl, Aldi,
              Intermarché, Auchan, Super U), prépare votre liste avant votre jour de courses, suit
              votre budget et respecte strictement vos allergies et le Mode Halal.
            </p>

            {!showCreateForm ? (
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#1B7A4E] hover:bg-[#156540] text-white font-bold text-sm shadow-md shadow-[#1B7A4E]/20 transition-all cursor-pointer"
                >
                  Personnaliser mon profil (2 min)
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowCreateForm(true)}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-[#F3EFE6] text-[#12372A] font-bold text-sm border border-[#DFD7C8] transition-all cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-[#1B7A4E]" />
                  Créer un nouveau compte
                </button>
              </div>
            ) : (
              <div className="card-premium p-4 space-y-3">
                <div className="text-sm font-bold text-[#12372A]">Créer votre compte PanierMalin</div>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Prénom & Nom (ex. Karim L.)"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm focus:outline-none focus:border-[#1B7A4E]"
                  />
                  <input
                    type="email"
                    placeholder="Email (ex. karim@exemple.fr)"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm focus:outline-none focus:border-[#1B7A4E]"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      createAccountAndStartOnboarding(newName || 'Nouveau Membre', newEmail);
                      setStep(1);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#1B7A4E] text-white text-sm font-bold cursor-pointer"
                  >
                    Créer & démarrer le questionnaire
                  </button>
                  <button
                    onClick={() => setShowCreateForm(false)}
                    className="px-4 py-2 rounded-xl text-sm font-semibold text-[#5A6B62] hover:bg-[#F3EFE6] cursor-pointer"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}

            {/* Quick demo profiles switcher */}
            <div className="pt-3 border-t border-[#E7E0D2]">
              <div className="text-xs font-bold uppercase tracking-wider text-[#6D7D74] mb-2.5">
                Ou tester directement un profil de démonstration :
              </div>
              <div className="flex flex-wrap gap-2">
                {accounts.map((acc) => (
                  <button
                    key={acc.id}
                    onClick={() => switchAccount(acc.id)}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-[#E5F5EC] border border-[#E5DEC9] text-left transition-colors cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#12372A] text-white text-[11px] font-bold flex items-center justify-center">
                      {acc.avatarInitials}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[#12372A]">{acc.name}</div>
                      <div className="text-[11px] text-[#5A6B62]">
                        {acc.preferences.city} · {acc.preferences.weeklyBudget} €/sem
                        {acc.preferences.halal.enabled ? ' · Halal' : ''}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right visual hero */}
          <div className="relative animate-fade-in">
            <div className="rounded-[2rem] overflow-hidden shadow-xl border-4 border-white aspect-[4/3] bg-[#EFE9DB]">
              <img
                src="/images/hero-groceries.jpg"
                alt="Panier de courses fraîches françaises"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-5 left-5 right-5 sm:left-6 sm:right-auto bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-lg border border-[#EAE4D7] flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#E5F5EC] text-[#1B7A4E] flex items-center justify-center font-display font-bold text-lg shrink-0">
                -24%
              </div>
              <div>
                <div className="text-sm font-bold text-[#12372A]">
                  Jusqu’à 75 € à 110 € économisés / mois
                </div>
                <div className="text-xs text-[#5A6B62]">
                  Promos locales · Substitutions MDD · Zéro gaspillage
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentHeader = stepHeaders[step];
  const HeaderIcon = currentHeader.icon;
  const progressPct = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <div className="min-h-screen bg-[#FAF8F3] py-6 px-4 flex flex-col items-center">
      <div className="max-w-3xl w-full space-y-6">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <BrandLogo />
          <div className="text-xs font-bold text-[#5A6B62] bg-white px-3.5 py-1.5 rounded-full border border-[#E7E0D2]">
            Étape {step} sur {TOTAL_STEPS}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 bg-[#EBE5D8] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1F6B48] rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Step Card */}
        <div className="card-premium p-6 sm:p-8 space-y-6 animate-fade-in">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#E5F5EC] text-[#1B7A4E] flex items-center justify-center shrink-0">
              <HeaderIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-[#12372A]">
                {currentHeader.title}
              </h2>
              <p className="text-sm text-[#5A6B62]">
                {step === 1 && 'Adaptez les prix, supermarchés et promos à votre ville en France.'}
                {step === 2 && 'Pour préparer votre liste et vos alertes juste avant votre passage en magasin.'}
                {step === 3 && 'Définissez vos objectifs : vous pourrez les ajuster à tout moment.'}
                {step === 4 && 'Les allergies sont appliquées comme exclusions strictes partout dans l’app.'}
                {step === 5 && 'Activez un filtrage transparent et honnête dédié aux produits Halal.'}
                {step === 6 && 'Des repas simples qui réduisent la facture sans sacrifier le plaisir.'}
              </p>
            </div>
          </div>

          {/* STEP 1: LOCATION */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#4A5B52] mb-1.5">Pays</label>
                  <select
                    value={prefs.country}
                    onChange={(e) => setPrefs({ ...prefs, country: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-semibold"
                  >
                    <option value="France">France (EUR €)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A5B52] mb-1.5">
                    Ville ou code postal
                  </label>
                  <input
                    type="text"
                    value={prefs.postalCode}
                    onChange={(e) => {
                      const val = e.target.value;
                      const m = findFrenchCity(val);
                      setPrefs({
                        ...prefs,
                        postalCode: val,
                        city: val.length >= 2 ? m.city : prefs.city,
                        region: m.region,
                      });
                    }}
                    placeholder="Ex: 69003, 75011, Lyon..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-semibold"
                  />
                </div>
              </div>

              {/* Quick French cities */}
              <div>
                <div className="text-xs font-bold text-[#5A6B62] mb-2">
                  Villes populaires en France :
                </div>
                <div className="flex flex-wrap gap-2">
                  {FRENCH_CITIES.map((c) => {
                    const selected = prefs.city === c.city;
                    return (
                      <button
                        key={c.postalCode}
                        type="button"
                        onClick={() => handleCitySelect(c.city)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#12372A] text-white border-[#12372A]'
                            : 'bg-[#FAF8F3] text-[#35463E] border-[#E5DEC9] hover:border-[#1B7A4E]'
                        }`}
                      >
                        {c.city} ({c.postalCode})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Geolocation toggle */}
              <label className="flex items-center justify-between p-4 rounded-2xl bg-[#FAF8F3] border border-[#E7E0D2] cursor-pointer">
                <div className="flex items-center gap-3">
                  <Navigation className="w-5 h-5 text-[#1B7A4E]" />
                  <div>
                    <div className="text-sm font-bold text-[#12372A]">
                      Partager ma position approximative
                    </div>
                    <div className="text-xs text-[#5A6B62]">
                      Pour afficher les supermarchés et promos les plus proches de {prefs.city}.
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.shareLocation}
                  onChange={(e) => setPrefs({ ...prefs, shareLocation: e.target.checked })}
                  className="w-5 h-5 accent-[#1B7A4E]"
                />
              </label>

              {/* Usual supermarkets */}
              <div>
                <label className="block text-xs font-bold text-[#4A5B52] mb-2">
                  Dans quels supermarchés faites-vous habituellement vos courses ?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {SUPERMARKET_LIST.map((store) => {
                    const active = prefs.usualSupermarkets.includes(store.id);
                    return (
                      <button
                        key={store.id}
                        type="button"
                        onClick={() =>
                          setPrefs({
                            ...prefs,
                            usualSupermarkets: toggleInArray<SupermarketId>(
                              prefs.usualSupermarkets,
                              store.id
                            ),
                          })
                        }
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#E5F5EC] border-[#1B7A4E] ring-1 ring-[#1B7A4E]'
                            : 'bg-white border-[#E5DEC9] hover:bg-[#FAF8F3]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <Store className="w-4 h-4" style={{ color: store.color }} />
                          {active && <Check className="w-4 h-4 text-[#1B7A4E]" />}
                        </div>
                        <div className="text-sm font-bold text-[#12372A]">{store.name}</div>
                        <div className="text-[11px] text-[#66776E] truncate">{store.loyaltyProgram.split(' ')[0]}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Willing to split stores */}
              <label className="flex items-center justify-between p-4 rounded-2xl bg-[#F1FAF5] border border-[#C6E8D4] cursor-pointer">
                <div>
                  <div className="text-sm font-bold text-[#12372A]">
                    Êtes-vous prêt(e) à changer ou combiner 2 supermarchés pour économiser ?
                  </div>
                  <div className="text-xs text-[#3E5C4D]">
                    PanierMalin calculera aussi l’option optimale en 2 enseignes proches.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.willingToSplitStores}
                  onChange={(e) => setPrefs({ ...prefs, willingToSplitStores: e.target.checked })}
                  className="w-5 h-5 accent-[#1B7A4E]"
                />
              </label>
            </div>
          )}

          {/* STEP 2: GROCERY SHOPPING HABITS */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-[#4A5B52] mb-2">
                  À quelle fréquence faites-vous vos courses ?
                </label>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {[
                    { id: 'once_week', label: '1 fois par semaine', sub: 'Idéal pour maîtriser son budget' },
                    { id: 'twice_week', label: '2 fois par semaine', sub: 'Produits frais au plus juste' },
                    { id: 'every_few_days', label: 'Tous les 2–3 jours', sub: 'Petits paniers réguliers' },
                    { id: 'as_needed', label: 'Selon mes besoins', sub: 'Flexible au fil de la semaine' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setPrefs({
                          ...prefs,
                          shoppingFrequency: opt.id as UserPreferences['shoppingFrequency'],
                        })
                      }
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        prefs.shoppingFrequency === opt.id
                          ? 'bg-[#E5F5EC] border-[#1B7A4E]'
                          : 'bg-white border-[#E5DEC9] hover:bg-[#FAF8F3]'
                      }`}
                    >
                      <div className="text-sm font-bold text-[#12372A]">{opt.label}</div>
                      <div className="text-xs text-[#5A6B62]">{opt.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A5B52] mb-2">
                  Quel jour faites-vous habituellement vos courses ?
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {DAYS_OF_WEEK.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setPrefs({ ...prefs, usualShoppingDay: d.id as DayOfWeek })}
                      className={`py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        prefs.usualShoppingDay === d.id
                          ? 'bg-[#12372A] text-white border-[#12372A]'
                          : 'bg-white text-[#35463E] border-[#E5DEC9] hover:border-[#1B7A4E]'
                      }`}
                    >
                      {d.shortFr}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#4A5B52] mb-1.5">Moment préféré</label>
                  <select
                    value={prefs.preferredTimeOfDay}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        preferredTimeOfDay: e.target.value as UserPreferences['preferredTimeOfDay'],
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-semibold"
                  >
                    <option value="morning">Matin</option>
                    <option value="afternoon">Après-midi</option>
                    <option value="evening">Soir / Fin de journée</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A5B52] mb-1.5">Mode d’achat</label>
                  <select
                    value={prefs.shoppingChannel}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        shoppingChannel: e.target.value as UserPreferences['shoppingChannel'],
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-semibold"
                  >
                    <option value="in_store">En magasin</option>
                    <option value="online">Drive / Livraison</option>
                    <option value="both">Les deux</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A5B52] mb-1.5">Stratégie</label>
                  <select
                    value={prefs.tripPreference}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        tripPreference: e.target.value as UserPreferences['tripPreference'],
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-semibold"
                  >
                    <option value="single_trip">Tout en 1 seul trajet</option>
                    <option value="split_stores">Répartir entre 2 magasins</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: BUDGET & HOUSEHOLD */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  { id: 'solo', label: 'Solo', size: 1, hint: '45–65 €/sem' },
                  { id: 'couple', label: 'Couple', size: 2, hint: '75–110 €/sem' },
                  { id: 'family', label: 'Famille', size: 4, hint: '110–180 €/sem' },
                ].map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() =>
                      setPrefs({
                        ...prefs,
                        householdType: h.id as HouseholdType,
                        householdSize: h.size,
                      })
                    }
                    className={`p-4 rounded-2xl border text-left cursor-pointer ${
                      prefs.householdType === h.id
                        ? 'bg-[#E5F5EC] border-[#1B7A4E]'
                        : 'bg-white border-[#E5DEC9]'
                    }`}
                  >
                    <div className="text-base font-bold text-[#12372A]">{h.label}</div>
                    <div className="text-xs text-[#5A6B62]">Repère France : {h.hint}</div>
                  </button>
                ))}
              </div>

              <div className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#E7E0D2] space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#12372A]">Budget courses hebdomadaire</span>
                  <span className="font-display text-2xl font-bold text-[#1B7A4E]">
                    {prefs.weeklyBudget} € / sem
                  </span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={280}
                  step={5}
                  value={prefs.weeklyBudget}
                  onChange={(e) => handleWeeklyBudgetChange(Number(e.target.value))}
                  className="w-full accent-[#1B7A4E]"
                />
                <div className="grid sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-[#5A6B62] mb-1">
                      Budget mensuel (€)
                    </label>
                    <input
                      type="number"
                      value={prefs.monthlyBudget}
                      onChange={(e) => setPrefs({ ...prefs, monthlyBudget: Number(e.target.value) || 0 })}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2DACB] text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#5A6B62] mb-1">
                      Nombre de personnes
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={prefs.householdSize}
                      onChange={(e) => setPrefs({ ...prefs, householdSize: Math.max(1, Number(e.target.value)) })}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2DACB] text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#5A6B62] mb-1">
                      Objectif d’économie / mois (€)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={300}
                      value={prefs.monthlySavingsGoal}
                      onChange={(e) =>
                        setPrefs({ ...prefs, monthlySavingsGoal: Math.max(5, Number(e.target.value)) })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2DACB] text-sm font-bold text-[#1B7A4E]"
                    />
                  </div>
                </div>
              </div>

              <label className="flex items-center justify-between p-4 rounded-2xl bg-[#F1FAF5] border border-[#C6E8D4] cursor-pointer">
                <div>
                  <div className="text-sm font-bold text-[#12372A]">
                    Proposer activement des moyens de réduire mes dépenses
                  </div>
                  <div className="text-xs text-[#415C4E]">
                    Alternatives marques distributeurs, alertes promos et repas anti-inflation.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.activeSavingsSuggestions}
                  onChange={(e) => setPrefs({ ...prefs, activeSavingsSuggestions: e.target.checked })}
                  className="w-5 h-5 accent-[#1B7A4E]"
                />
              </label>
            </div>
          )}

          {/* STEP 4: ALLERGIES & DIETARY */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="p-3.5 rounded-2xl bg-[#FEF1E6] border border-[#F8D3B3] text-xs text-[#9A420C] font-medium">
                <strong>Sécurité stricte :</strong> toute allergie cochée ci-dessous exclut
                définitivement les produits et recettes concernés — jamais traitée comme une simple
                préférence.
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A5B52] mb-2">
                  Allergies alimentaires (exclusions strictes)
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALLERGEN_LIST.map((a) => {
                    const active = prefs.allergies.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() =>
                          setPrefs({
                            ...prefs,
                            allergies: toggleInArray<AllergenId>(prefs.allergies, a.id),
                          })
                        }
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          active
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-white text-[#35463E] border-[#E5DEC9] hover:border-red-300'
                        }`}
                      >
                        {active ? '✕ ' : '+ '}
                        {a.labelFr}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A5B52] mb-2">Intolérances</label>
                <div className="flex flex-wrap gap-2">
                  {INTOLERANCE_LIST.map((i) => {
                    const active = prefs.intolerances.includes(i.id);
                    return (
                      <button
                        key={i.id}
                        type="button"
                        onClick={() =>
                          setPrefs({
                            ...prefs,
                            intolerances: toggleInArray<IntoleranceId>(prefs.intolerances, i.id),
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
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
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A5B52] mb-2">Régimes suivis</label>
                <div className="grid sm:grid-cols-2 gap-2">
                  {DIET_LIST.map((d) => {
                    const active = prefs.diets.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          const nextDiets = toggleInArray<DietType>(prefs.diets, d.id);
                          setPrefs({
                            ...prefs,
                            diets: nextDiets,
                            halal:
                              d.id === 'halal'
                                ? { ...prefs.halal, enabled: nextDiets.includes('halal') }
                                : prefs.halal,
                          });
                        }}
                        className={`p-3 rounded-xl border text-left cursor-pointer ${
                          active
                            ? 'bg-[#E5F5EC] border-[#1B7A4E]'
                            : 'bg-white border-[#E5DEC9]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#12372A]">{d.labelFr}</div>
                        <div className="text-[11px] text-[#5A6B62]">{d.descFr}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#4A5B52] mb-1">
                    Ingrédients à éviter absolument (virgules)
                  </label>
                  <input
                    type="text"
                    value={avoidInput}
                    onChange={(e) => {
                      setAvoidInput(e.target.value);
                      setPrefs({
                        ...prefs,
                        avoidedIngredients: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      });
                    }}
                    placeholder="Ex: coriandre, olives..."
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A5B52] mb-1">
                    Aliments que vous n’aimez pas
                  </label>
                  <input
                    type="text"
                    value={dislikeInput}
                    onChange={(e) => {
                      setDislikeInput(e.target.value);
                      setPrefs({
                        ...prefs,
                        dislikedFoods: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      });
                    }}
                    placeholder="Ex: champignons, saumon..."
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: HALAL MODE */}
          {step === 5 && (
            <div className="space-y-5">
              <div
                className={`p-5 rounded-2xl border-2 transition-all ${
                  prefs.halal.enabled
                    ? 'bg-[#E5F5EC]/70 border-[#1B7A4E]'
                    : 'bg-[#FAF8F3] border-[#E5DEC9]'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-base font-bold text-[#12372A]">
                      Activer le Mode Halal dédié
                    </div>
                    <p className="text-xs text-[#415C4E] mt-1">
                      Exclut porc, dérivés porcins et alcool, signale les additifs douteux (E120,
                      E441, E471) et distingue clairement <strong>Certifié Halal</strong> vs{' '}
                      <strong>Compatible Halal</strong>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPrefs({
                        ...prefs,
                        halal: { ...prefs.halal, enabled: !prefs.halal.enabled },
                        diets: !prefs.halal.enabled
                          ? Array.from(new Set([...prefs.diets, 'halal']))
                          : prefs.diets.filter((d) => d !== 'halal'),
                      })
                    }
                    className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer shrink-0 ${
                      prefs.halal.enabled
                        ? 'bg-[#1B7A4E] text-white'
                        : 'bg-white border border-[#D8D0C0] text-[#12372A]'
                    }`}
                  >
                    {prefs.halal.enabled ? 'Activé ✓' : 'Activer'}
                  </button>
                </div>
              </div>

              {prefs.halal.enabled && (
                <div className="space-y-3 animate-fade-in">
                  <div className="text-xs font-bold text-[#4A5B52]">
                    Organismes certificateurs prioritaires en France :
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2.5">
                    {FRENCH_HALAL_CERTIFIERS.map((cert) => {
                      const active = prefs.halal.preferredCertifiers.includes(cert.id);
                      return (
                        <button
                          key={cert.id}
                          type="button"
                          onClick={() =>
                            setPrefs({
                              ...prefs,
                              halal: {
                                ...prefs.halal,
                                preferredCertifiers: toggleInArray(
                                  prefs.halal.preferredCertifiers,
                                  cert.id
                                ),
                              },
                            })
                          }
                          className={`p-3 rounded-xl border text-left cursor-pointer ${
                            active
                              ? 'bg-white border-[#1B7A4E] ring-1 ring-[#1B7A4E]'
                              : 'bg-[#FAF8F3] border-[#E5DEC9]'
                          }`}
                        >
                          <div className="text-xs font-bold text-[#12372A]">{cert.name}</div>
                          <div className="text-[11px] text-[#5A6B62] mt-1 line-clamp-2">
                            {cert.trustNote}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E7E0D2] cursor-pointer">
                    <div>
                      <div className="text-xs font-bold text-[#12372A]">
                        Mode strict sur les additifs douteux (E471, E422, présure)
                      </div>
                      <div className="text-[11px] text-[#5A6B62]">
                        Masque complètement les produits à vérifier au lieu de seulement les signaler.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs.halal.strictMode}
                      onChange={(e) =>
                        setPrefs({
                          ...prefs,
                          halal: { ...prefs.halal, strictMode: e.target.checked },
                        })
                      }
                      className="w-4 h-4 accent-[#1B7A4E]"
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {/* STEP 6: USUAL GROCERIES + HOME DISHES + FOOD PREFERENCES */}
          {step === 6 && (
            <div className="space-y-5">
              {/* Usual groceries search bar */}
              <div className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#E5DEC9] space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#17261F]">
                    Quelles courses achetez-vous d’habitude ?
                  </label>
                  <p className="text-[11px] text-[#5A6B62] mt-0.5">
                    Recherchez ou ajoutez vos produits habituels : ils seront pré-ajoutés dans votre liste.
                  </p>
                </div>

                <div className="flex gap-2">
                  <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#E2DACB]">
                    <Search className="w-4 h-4 text-[#6A7B72] shrink-0" />
                    <input
                      type="text"
                      value={grocerySearch}
                      onChange={(e) => setGrocerySearch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && grocerySearch.trim()) {
                          e.preventDefault();
                          const val = grocerySearch.trim();
                          setPrefs({
                            ...prefs,
                            usualGroceries: Array.from(
                              new Set([...(prefs.usualGroceries || []), val])
                            ),
                          });
                          setGrocerySearch('');
                        }
                      }}
                      placeholder="Rechercher ou taper un produit (ex: lait, baguette, poulet...)"
                      className="flex-1 text-sm bg-transparent focus:outline-none"
                    />
                  </div>
                  {grocerySearch.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        const val = grocerySearch.trim();
                        setPrefs({
                          ...prefs,
                          usualGroceries: Array.from(
                            new Set([...(prefs.usualGroceries || []), val])
                          ),
                        });
                        setGrocerySearch('');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#1F6B48] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Ajouter
                    </button>
                  )}
                </div>

                {/* Live catalog suggestions while typing */}
                {grocerySearch.trim().length >= 2 && (
                  <div className="rounded-xl bg-white border border-[#EAE4D7] divide-y divide-[#F0EAE0] overflow-hidden">
                    {PRODUCTS.filter((p) =>
                      `${p.name} ${p.brand}`.toLowerCase().includes(grocerySearch.toLowerCase())
                    )
                      .slice(0, 5)
                      .map((p) => {
                        const already = (prefs.usualGroceries || []).includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setPrefs({
                                ...prefs,
                                usualGroceries: Array.from(
                                  new Set([...(prefs.usualGroceries || []), p.id])
                                ),
                              });
                              setGrocerySearch('');
                            }}
                            className="w-full px-3 py-2 text-left text-xs hover:bg-[#EEF6F1] flex items-center justify-between cursor-pointer"
                          >
                            <span className="font-semibold text-[#17261F]">{p.name}</span>
                            <span className="text-[#1F6B48] font-bold">
                              {already ? '✓ Ajouté' : '+ Ajouter'}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                )}

                {/* Quick-tap French everyday essentials */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'poulet-halal-avs',
                    'pates-barilla',
                    'riz-basmati',
                    'oeufs-plein-air',
                    'lait-demi-ecreme',
                    'yaourts-nature',
                    'courgettes-fraiches',
                    'carottes-sable',
                    'pain-complet-boulangerie',
                    'huile-olive',
                  ].map((pid) => {
                    const prod = PRODUCT_MAP[pid];
                    if (!prod) return null;
                    const active = (prefs.usualGroceries || []).includes(pid);
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() =>
                          setPrefs({
                            ...prefs,
                            usualGroceries: toggleInArray<string>(prefs.usualGroceries || [], pid),
                          })
                        }
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer ${
                          active
                            ? 'bg-[#1F6B48] text-white border-[#1F6B48]'
                            : 'bg-white text-[#35463E] border-[#E5DEC9]'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {prod.name.split('(')[0].trim()}
                      </button>
                    );
                  })}
                </div>

                {/* Selected custom/searched items */}
                {(prefs.usualGroceries || []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#EAE4D7]">
                    {(prefs.usualGroceries || []).map((entry) => {
                      const label = PRODUCT_MAP[entry]?.name || entry;
                      return (
                        <span
                          key={entry}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEF6F1] text-[#125B38] text-[11px] font-bold"
                        >
                          {label}
                          <button
                            type="button"
                            onClick={() =>
                              setPrefs({
                                ...prefs,
                                usualGroceries: (prefs.usualGroceries || []).filter((x) => x !== entry),
                              })
                            }
                            className="cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A5B52] mb-2">
                  Quels plats cuisinez-vous d’habitude à la maison ?
                </label>
                <p className="text-xs text-[#5A6B62] mb-2.5">
                  Sélectionnez vos plats habituels pour que PanierMalin surveille en priorité les promos sur leurs ingrédients.
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {RECIPES.map((rec) => {
                    const selected = (prefs.usualHomeDishes || []).includes(rec.id);
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() =>
                          setPrefs({
                            ...prefs,
                            usualHomeDishes: toggleInArray<string>(
                              prefs.usualHomeDishes || [],
                              rec.id
                            ),
                          })
                        }
                        className={`p-2 rounded-2xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#EEF6F1] border-[#1F6B48] ring-1 ring-[#1F6B48]'
                            : 'bg-white border-[#E5DEC9] hover:bg-[#FAF8F3]'
                        }`}
                      >
                        <img
                          src={rec.image}
                          alt={rec.title}
                          className="w-11 h-11 rounded-xl object-cover shrink-0"
                        />
                        <span className="text-xs font-bold text-[#17261F] line-clamp-2 leading-snug">
                          {rec.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A5B52] mb-1">
                  D’autres plats que vous faites souvent ? (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={customDishInput}
                  onChange={(e) => {
                    setCustomDishInput(e.target.value);
                    setPrefs({
                      ...prefs,
                      customHomeDishes: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    });
                  }}
                  placeholder="Ex: Lasagnes, Omelette pommes de terre, Couscous, Soupe..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A5B52] mb-2">
                  Quelles cuisines appréciez-vous ?
                </label>
                <div className="flex flex-wrap gap-2">
                  {CUISINE_LIST.map((c) => {
                    const active = prefs.cuisines.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setPrefs({
                            ...prefs,
                            cuisines: toggleInArray<CuisinePreference>(prefs.cuisines, c.id),
                          })
                        }
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          active
                            ? 'bg-[#12372A] text-white border-[#12372A]'
                            : 'bg-white text-[#35463E] border-[#E5DEC9]'
                        }`}
                      >
                        {c.emoji} {c.labelFr}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#4A5B52] mb-1.5">Temps de cuisine</label>
                  <select
                    value={prefs.cookingSpeed}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        cookingSpeed: e.target.value as UserPreferences['cookingSpeed'],
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-semibold"
                  >
                    <option value="quick">Rapide (&lt; 25 min)</option>
                    <option value="balanced">Équilibré (25–40 min)</option>
                    <option value="elaborate">Plats mijotés</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A5B52] mb-1.5">Type d’ingrédients</label>
                  <select
                    value={prefs.ingredientStyle}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        ingredientStyle: e.target.value as UserPreferences['ingredientStyle'],
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-semibold"
                  >
                    <option value="fresh">Produits frais</option>
                    <option value="frozen">Surgelés malins</option>
                    <option value="mixed">Mélange frais & surgelés</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A5B52] mb-1.5">Priorité n°1</label>
                  <select
                    value={prefs.priority}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        priority: e.target.value as UserPreferences['priority'],
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-semibold"
                  >
                    <option value="save_money">Économiser au maximum</option>
                    <option value="healthy">Manger sainement</option>
                    <option value="convenience">Simplicité & rapidité</option>
                    <option value="balanced">Équilibre des trois</option>
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#E5F5EC]/80 border border-[#BCE5CE] text-xs text-[#124A2E] space-y-1">
                <div className="font-bold text-sm">Récapitulatif de votre assistant PanierMalin :</div>
                <div>
                  • Marché local : <strong>{prefs.city} ({prefs.postalCode})</strong> ·{' '}
                  {prefs.usualSupermarkets.length} enseigne(s) suivie(s)
                </div>
                <div>
                  • Budget : <strong>{prefs.weeklyBudget} €/semaine</strong> (objectif{' '}
                  <strong>-{prefs.monthlySavingsGoal} €/mois</strong>) · Courses le{' '}
                  <strong>{prefs.usualShoppingDay}</strong>
                </div>
                <div>
                  • Sécurité : {prefs.allergies.length} allergie(s) stricte(s) · Mode Halal{' '}
                  <strong>{prefs.halal.enabled ? 'ACTIVÉ' : 'désactivé'}</strong>
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-[#EFEAE0]">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold text-[#5A6B62] hover:bg-[#F3EFE6] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour
            </button>

            <div className="flex items-center gap-2">
              {currentHeader.skippable && step < TOTAL_STEPS && (
                <button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-[#5A6B62] hover:bg-[#F3EFE6] cursor-pointer"
                >
                  Passer cette étape
                </button>
              )}

              {step < TOTAL_STEPS ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1B7A4E] hover:bg-[#156540] text-white text-sm font-bold shadow-sm cursor-pointer"
                >
                  Continuer
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinish}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#12372A] hover:bg-[#1B7A4E] text-white text-sm font-bold shadow-md cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Accéder à mon espace personnalisé
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
