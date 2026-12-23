import React, { useState } from 'react';
import {
  Download,
  Globe,
  Loader2,
  MapPin,
  Navigation,
  RotateCcw,
  Search,
  Sparkles,
  Store,
  UserPlus,
  Users,
} from 'lucide-react';
import { DayOfWeek, SupermarketId } from '../types';
import { useApp } from '../context/AppContext';
import {
  DAYS_OF_WEEK,
  findFrenchCity,
  FRENCH_CITIES,
  SUPERMARKET_LIST,
} from '../data/frenchMarket';
import {
  FrenchAddressResult,
  reverseGeocodeFrance,
  searchFrenchCities,
} from '../services/frenchOpenApis';

export const ProfileSettingsScreen: React.FC = () => {
  const {
    account,
    accounts,
    language,
    setLanguage,
    switchAccount,
    createAccountAndStartOnboarding,
    updatePreferences,
    setActiveScreen,
    resetDemoData,
    showToast,
  } = useApp();

  const prefs = account.preferences;
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [cityQuery, setCityQuery] = useState('');
  const [citySuggestions, setCitySuggestions] = useState<FrenchAddressResult[]>([]);
  const [citySearching, setCitySearching] = useState(false);

  const handleCitySearch = async (val: string) => {
    setCityQuery(val);
    if (val.trim().length < 2) {
      setCitySuggestions([]);
      return;
    }
    setCitySearching(true);
    try {
      const results = await searchFrenchCities(val);
      setCitySuggestions(results);
    } catch {
      setCitySuggestions([]);
    } finally {
      setCitySearching(false);
    }
  };

  const handleGpsLocate = () => {
    if (!navigator.geolocation) {
      showToast('Géolocalisation non disponible', 'warning');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const addr = await reverseGeocodeFrance(pos.coords.latitude, pos.coords.longitude);
        if (addr) {
          updatePreferences({
            city: addr.city,
            postalCode: addr.postalCode,
            region: addr.region,
            lat: addr.lat,
            lon: addr.lon,
          });
          showToast(`Localisation mise à jour : ${addr.city} (${addr.postalCode})`, 'success');
        }
      },
      () => showToast('Accès GPS refusé — recherchez votre commune ci-dessous', 'warning')
    );
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(account, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `paniermalin-${account.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Profil exporté en JSON', 'info');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#12372A]">
          Profil Utilisateur & Réglages
        </h1>
        <p className="text-sm text-[#5A6B62] mt-1">
          Gérez vos comptes persistants, votre ville en France, vos enseignes et vos préférences.
        </p>
      </div>

      {/* Account Switcher & Create Account */}
      <section className="card-premium p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#12372A] text-white font-display font-bold text-lg flex items-center justify-center">
              {account.avatarInitials}
            </div>
            <div>
              <div className="font-display text-xl font-bold text-[#12372A]">{account.name}</div>
              <div className="text-xs text-[#5A6B62]">
                {account.email} · Membre depuis {account.createdAt}
              </div>
            </div>
          </div>

          <button
            onClick={() => setActiveScreen('onboarding')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E5F5EC] hover:bg-[#D4EEDF] text-[#125B38] text-xs font-bold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Relancer le questionnaire guidé
          </button>
        </div>

        <div className="pt-3 border-t border-[#EFEAE0] space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#5A6B62] flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#1B7A4E]" />
            Changer de compte local ({accounts.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {accounts.map((acc) => (
              <button
                key={acc.id}
                onClick={() => switchAccount(acc.id)}
                className={`px-3.5 py-2 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                  acc.id === account.id
                    ? 'bg-[#12372A] text-white border-[#12372A]'
                    : 'bg-[#FAF8F3] text-[#12372A] border-[#E5DEC9] hover:border-[#1B7A4E]'
                }`}
              >
                <div className="font-bold">{acc.name}</div>
                <div className={acc.id === account.id ? 'text-white/75' : 'text-[#5A6B62]'}>
                  {acc.preferences.city} · {acc.preferences.weeklyBudget} €/sem
                </div>
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newName.trim()) return;
              createAccountAndStartOnboarding(newName, newEmail);
              setNewName('');
              setNewEmail('');
            }}
            className="grid sm:grid-cols-3 gap-2 pt-2"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Créer un compte (Prénom Nom)"
              className="px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Email (optionnel)"
              className="px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B7A4E] hover:bg-[#156540] text-white text-xs font-bold cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Créer & personnaliser
            </button>
          </form>
        </div>
      </section>

      {/* Location & Supermarkets & Schedule */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card-premium p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#12372A] flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#1B7A4E]" />
              Localisation & Supermarchés favoris
            </span>
            <button
              type="button"
              onClick={handleGpsLocate}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E5F5EC] text-[#125B38] text-xs font-bold cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5" /> GPS
            </button>
          </h2>

          {/* Live French Government Adresse API search (35,000 communes) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#5A6B62]">
              Rechercher n’importe quelle commune / code postal en France (data.gouv.fr)
            </label>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB]">
              <Search className="w-3.5 h-3.5 text-[#6A7B72]" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => handleCitySearch(e.target.value)}
                placeholder={`Actuel : ${prefs.city} (${prefs.postalCode}) — tapez une ville ou CP...`}
                className="flex-1 text-xs bg-transparent focus:outline-none"
              />
              {citySearching && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1B7A4E]" />}
            </div>
            {citySuggestions.length > 0 && (
              <div className="rounded-xl border border-[#EAE4D7] bg-white divide-y divide-[#F0EAE0] overflow-hidden">
                {citySuggestions.map((c) => (
                  <button
                    key={`${c.postalCode}-${c.city}`}
                    type="button"
                    onClick={() => {
                      updatePreferences({
                        city: c.city,
                        postalCode: c.postalCode,
                        region: c.region,
                        lat: c.lat,
                        lon: c.lon,
                      });
                      setCityQuery('');
                      setCitySuggestions([]);
                      showToast(`Marché local défini : ${c.city} (${c.postalCode})`, 'success');
                    }}
                    className="w-full px-3 py-2 text-left text-xs hover:bg-[#E5F5EC] flex items-center justify-between cursor-pointer"
                  >
                    <span className="font-bold text-[#12372A]">
                      {c.city} ({c.postalCode})
                    </span>
                    <span className="text-[#6A7B72]">{c.region}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#5A6B62] mb-1">Grandes villes rapides</label>
              <select
                value={FRENCH_CITIES.some((c) => c.city === prefs.city) ? prefs.city : ''}
                onChange={(e) => {
                  const m = findFrenchCity(e.target.value);
                  updatePreferences({
                    city: m.city,
                    postalCode: m.postalCode,
                    region: m.region,
                    lat: m.lat,
                    lon: m.lon,
                  });
                  showToast(`Marché local mis à jour : ${m.city}`, 'info');
                }}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-semibold"
              >
                {!FRENCH_CITIES.some((c) => c.city === prefs.city) && (
                  <option value="">
                    {prefs.city} ({prefs.postalCode})
                  </option>
                )}
                {FRENCH_CITIES.map((c) => (
                  <option key={c.postalCode} value={c.city}>
                    {c.city} ({c.postalCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5A6B62] mb-1">Jour de courses</label>
              <select
                value={prefs.usualShoppingDay}
                onChange={(e) => updatePreferences({ usualShoppingDay: e.target.value as DayOfWeek })}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-semibold"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.labelFr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-[#5A6B62] mb-2">Enseignes suivies :</div>
            <div className="flex flex-wrap gap-2">
              {SUPERMARKET_LIST.map((s) => {
                const active = prefs.usualSupermarkets.includes(s.id);
                return (
                  <button
                    key={s.id}
                    onClick={() =>
                      updatePreferences({
                        usualSupermarkets: active
                          ? prefs.usualSupermarkets.filter((x) => x !== s.id)
                          : [...prefs.usualSupermarkets, s.id as SupermarketId],
                      })
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      active
                        ? 'bg-[#E5F5EC] border-[#1B7A4E] text-[#125B38]'
                        : 'bg-[#FAF8F3] border-[#E5DEC9] text-[#5A6B62]'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" style={{ color: s.color }} />
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="card-premium p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#12372A] flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#1B7A4E]" />
            Langue, Export & Données
          </h2>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7]">
            <div>
              <div className="text-sm font-bold text-[#12372A]">Langue de l’interface</div>
              <div className="text-xs text-[#5A6B62]">Français (recommandé pour la France) ou English</div>
            </div>
            <div className="flex gap-1 bg-white p-1 rounded-xl border border-[#E2DACB]">
              <button
                onClick={() => setLanguage('fr')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  language === 'fr' ? 'bg-[#12372A] text-white' : 'text-[#5A6B62]'
                }`}
              >
                FR
              </button>
              <button
                onClick={() => setLanguage('en')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  language === 'en' ? 'bg-[#12372A] text-white' : 'text-[#5A6B62]'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F3EFE6] hover:bg-[#E7E0D2] text-[#12372A] text-xs font-bold cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#1B7A4E]" />
              Exporter mes données (JSON)
            </button>
            <button
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Réinitialiser les données démo
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
