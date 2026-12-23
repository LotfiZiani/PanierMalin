import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FRENCH_HALAL_CERTIFIERS, HALAL_ADDITIVES_DB } from '../data/halalAdditives';
import { PRODUCTS } from '../data/products';
import { SUPERMARKETS } from '../data/frenchMarket';
import { getBestStoreForProduct } from '../engines/pricingEngine';
import { HalalStatusBadge } from '../components/ProductBadge';
import { ProductDetailModal, ProductModalTarget } from '../components/ProductDetailModal';
import {
  convertOffToCatalogProduct,
  LiveOffProduct,
  searchOpenFoodFactsFrance,
} from '../services/frenchOpenApis';

export const HalalModeScreen: React.FC = () => {
  const { account, updatePreferences, addToShoppingList, addLiveProductToShoppingList, showToast } = useApp();
  const prefs = account.preferences;
  const halal = prefs.halal;

  const [ingredientQuery, setIngredientQuery] = useState('');
  const [liveScanQuery, setLiveScanQuery] = useState('');
  const [liveScanResults, setLiveScanResults] = useState<LiveOffProduct[]>([]);
  const [liveScanning, setLiveScanning] = useState(false);
  const [liveScanError, setLiveScanError] = useState<string | null>(null);
  const [catalogTab, setCatalogTab] = useState<'certified' | 'compatible' | 'flagged'>('certified');
  const [detailTarget, setDetailTarget] = useState<ProductModalTarget | null>(null);

  const runLiveHalalScan = async (qText?: string) => {
    const q = (qText ?? liveScanQuery).trim();
    if (!q) return;
    setLiveScanQuery(q);
    setLiveScanning(true);
    setLiveScanError(null);
    try {
      const items = await searchOpenFoodFactsFrance(q);
      setLiveScanResults(items.slice(0, 5));
      if (items.length === 0) setLiveScanError('Aucun produit trouvé pour cette recherche.');
    } catch {
      setLiveScanError('Impossible de joindre Open Food Facts pour le moment.');
    } finally {
      setLiveScanning(false);
    }
  };

  const updateHalal = (patch: Partial<typeof halal>) => {
    const nextHalal = { ...halal, ...patch };
    const nextDiets = nextHalal.enabled
      ? Array.from(new Set([...prefs.diets, 'halal' as const]))
      : prefs.diets.filter((d) => d !== 'halal');
    updatePreferences({ halal: nextHalal, diets: nextDiets });
  };

  // Interactive ingredient & E-number scanner
  const queryLower = ingredientQuery.toLowerCase();
  const matchedAdditives = ingredientQuery.trim()
    ? HALAL_ADDITIVES_DB.filter(
        (item) =>
          queryLower.includes(item.code.toLowerCase()) ||
          item.code.toLowerCase().includes(queryLower) ||
          item.name.toLowerCase().includes(queryLower) ||
          queryLower.includes(item.name.toLowerCase().split(' ')[0]) ||
          item.commonIn.some((c) => c.toLowerCase().includes(queryLower))
      )
    : HALAL_ADDITIVES_DB.slice(0, 6);

  const certifiedProducts = PRODUCTS.filter((p) => p.halalStatus === 'certified_halal');
  const compatibleProducts = PRODUCTS.filter((p) => p.halalStatus === 'halal_compatible');
  const flaggedProducts = PRODUCTS.filter(
    (p) => p.halalStatus === 'needs_verification' || p.halalStatus === 'not_halal'
  );

  const displayedCatalog =
    catalogTab === 'certified'
      ? certifiedProducts
      : catalogTab === 'compatible'
      ? compatibleProducts
      : flaggedProducts;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#12372A]">
          Mode Halal & Vérification des Ingrédients
        </h1>
        <p className="text-sm text-[#5A6B62] mt-1">
          Filtrage transparent et honnête conçu pour la grande distribution en France. Nous ne
          marquons jamais un produit comme « Certifié Halal » sans certification vérifiée.
        </p>
      </div>

      {/* Master Control Card */}
      <section
        className={`card-premium p-6 border-2 transition-all ${
          halal.enabled ? 'border-[#1B7A4E] bg-[#F1FAF5]/60' : 'border-[#EAE4D7]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 max-w-2xl">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                halal.enabled ? 'bg-[#1B7A4E] text-white' : 'bg-[#EFEAE0] text-[#5A6B62]'
              }`}
            >
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#12372A]">
                Mode Halal {halal.enabled ? 'Activé' : 'Désactivé'}
              </h2>
              <p className="text-xs text-[#415C4E] mt-1 leading-relaxed">
                Exclut automatiquement le porc, la gélatine porcine, l’alcool et le vin de cuisine.
                Adapte vos recettes, met en avant les viandes certifiées (AVS, Achahada, ARGML) et
                signale les additifs ambigus (E120, E441, E471, E422).
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              updateHalal({ enabled: !halal.enabled });
              showToast(
                !halal.enabled ? 'Mode Halal activé partout dans l’app' : 'Mode Halal désactivé',
                'info'
              );
            }}
            className={`px-6 py-3 rounded-2xl text-sm font-bold transition-colors cursor-pointer ${
              halal.enabled
                ? 'bg-[#1B7A4E] hover:bg-[#156540] text-white'
                : 'bg-[#12372A] hover:bg-[#1B7A4E] text-white'
            }`}
          >
            {halal.enabled ? 'Désactiver le Mode Halal' : 'Activer le Mode Halal'}
          </button>
        </div>

        {halal.enabled && (
          <div className="grid md:grid-cols-3 gap-3 mt-5 pt-5 border-t border-[#CBEAD7]">
            <label className="p-3.5 rounded-2xl bg-white border border-[#D4ECE0] flex items-center justify-between gap-2 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-[#12372A]">Priorité aux produits certifiés</div>
                <div className="text-[11px] text-[#5A6B62]">Remonte AVS / Achahada / ARGML en premier</div>
              </div>
              <input
                type="checkbox"
                checked={halal.prioritizeCertified}
                onChange={(e) => updateHalal({ prioritizeCertified: e.target.checked })}
                className="w-4 h-4 accent-[#1B7A4E]"
              />
            </label>

            <label className="p-3.5 rounded-2xl bg-white border border-[#D4ECE0] flex items-center justify-between gap-2 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-[#12372A]">Signaler les additifs douteux</div>
                <div className="text-[11px] text-[#5A6B62]">Alerte visuelle sur E471, E422, présure</div>
              </div>
              <input
                type="checkbox"
                checked={halal.flagQuestionableAdditives}
                onChange={(e) => updateHalal({ flagQuestionableAdditives: e.target.checked })}
                className="w-4 h-4 accent-[#1B7A4E]"
              />
            </label>

            <label className="p-3.5 rounded-2xl bg-white border border-[#D4ECE0] flex items-center justify-between gap-2 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-[#12372A]">Mode Strict (exclure « À vérifier »)</div>
                <div className="text-[11px] text-[#5A6B62]">Masque tout additif d’origine incertaine</div>
              </div>
              <input
                type="checkbox"
                checked={halal.strictMode}
                onChange={(e) => updateHalal({ strictMode: e.target.checked })}
                className="w-4 h-4 accent-[#1B7A4E]"
              />
            </label>
          </div>
        )}
      </section>

      {/* Honesty Guide: Certified vs Compatible vs Check vs Not Halal */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[#E5F5EC] border border-[#BDE5CE]">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#125B38]">
            <ShieldCheck className="w-4 h-4" /> Certifié Halal
          </div>
          <p className="text-xs text-[#2E5943] mt-1">
            Porte un certificat officiel vérifiable (AVS, Achahada, ARGML). Indispensable pour les viandes.
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#DCE6DF]">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#355A47]">
            <CheckCircle2 className="w-4 h-4" /> Compatible Halal
          </div>
          <p className="text-xs text-[#5A6B62] mt-1">
            Aliments bruts sans porc ni alcool (légumes, pâtes nature, poisson, huile d’olive). Non faussement labellisés « certifiés ».
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-[#FEF8EC] border border-[#F6DFB0]">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#92400E]">
            <AlertTriangle className="w-4 h-4" /> À vérifier
          </div>
          <p className="text-xs text-[#784A16] mt-1">
            Contient E471, E422, présure animale ou fermentation susceptible de varier selon la marque.
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-red-700">
            <XCircle className="w-4 h-4" /> Non Halal (Exclu)
          </div>
          <p className="text-xs text-red-700/85 mt-1">
            Porc, gélatine porcine (E441), cochenille (E120), alcool/vin ou viande conventionnelle non halal.
          </p>
        </div>
      </section>

      {/* Live Real French Product & Barcode Halal Verifier (Open Food Facts) */}
      <section className="card-premium p-6 space-y-4 border-[#BFE6D0]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#1B7A4E]">
              <Globe className="w-3.5 h-3.5" />
              Vérification en direct · Open Food Facts France
            </div>
            <h2 className="font-display text-xl font-bold text-[#12372A] mt-0.5">
              Analyser un vrai produit ou code-barres EAN
            </h2>
            <p className="text-xs text-[#5A6B62]">
              Inspecte la vraie liste d’ingrédients, les additifs E-xxx et les labels Halal déclarés.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runLiveHalalScan();
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="flex-1 min-w-[230px] flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB]">
            <Search className="w-4 h-4 text-[#6A7B72]" />
            <input
              type="text"
              value={liveScanQuery}
              onChange={(e) => setLiveScanQuery(e.target.value)}
              placeholder="Ex : Isla Délice, Haribo, Barilla, 3017620422003..."
              className="flex-1 text-sm bg-transparent focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={liveScanning}
            className="px-5 py-2.5 rounded-xl bg-[#1B7A4E] hover:bg-[#156540] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {liveScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Analyser'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#6A7B72] font-semibold">Exemples réels :</span>
          {['Isla Délice', 'Haribo Tagada', 'Barilla Penne', 'Herta lardons'].map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => runLiveHalalScan(ex)}
              className="px-2.5 py-1 rounded-lg bg-[#F3EFE6] hover:bg-[#E5F5EC] text-[#12372A] font-semibold cursor-pointer"
            >
              {ex}
            </button>
          ))}
        </div>

        {liveScanError && (
          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
            {liveScanError}
          </div>
        )}

        {liveScanResults.length > 0 && (
          <div className="space-y-3 pt-1">
            {liveScanResults.map((item) => {
              const badgeStyle =
                item.halalStatus === 'certified_halal'
                  ? 'bg-[#E5F5EC] text-[#125B38] border-[#BFE6D0]'
                  : item.halalStatus === 'halal_compatible'
                  ? 'bg-[#F3F7F4] text-[#355A47] border-[#D7E4DC]'
                  : item.halalStatus === 'needs_verification'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-red-50 text-red-700 border-red-200';
              const badgeText =
                item.halalStatus === 'certified_halal'
                  ? `Certifié Halal (${item.halalCertifier})`
                  : item.halalStatus === 'halal_compatible'
                  ? 'Compatible Halal (non certifié)'
                  : item.halalStatus === 'needs_verification'
                  ? 'À vérifier'
                  : 'Non Halal (Exclu)';

              return (
                <div
                  key={item.code}
                  onClick={() =>
                    setDetailTarget({
                      product: convertOffToCatalogProduct(item),
                      eanOverride: item.code,
                      cityLabel: prefs.city,
                    })
                  }
                  className="p-4 rounded-2xl bg-[#FAF8F3] hover:bg-[#F1F6F3] border border-[#EAE4D7] flex flex-wrap sm:flex-nowrap items-start justify-between gap-4 cursor-pointer transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-14 h-14 rounded-xl object-contain bg-white border border-[#EAE4D7] shrink-0"
                      />
                    )}
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#12372A]">{item.name}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeStyle}`}>
                          {badgeText}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#6A7B72]">
                        {item.brand} · {item.quantity} · EAN {item.code}
                      </div>
                      <ul className="text-xs text-[#35463E] space-y-0.5">
                        {item.halalReasons.map((r, i) => (
                          <li key={i}>• {r}</li>
                        ))}
                      </ul>
                      {item.additives.length > 0 && (
                        <div className="text-[11px] text-[#5A6B62]">
                          Additifs détectés : <strong>{item.additives.slice(0, 8).join(', ')}</strong>
                        </div>
                      )}
                      {item.ingredientsText && (
                        <p className="text-[11px] text-[#6A7B72] line-clamp-2">
                          Ingrédients : {item.ingredientsText.replace(/_([^_]+)_/g, '$1')}
                        </p>
                      )}
                    </div>
                  </div>

                  {item.halalStatus !== 'not_halal' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addLiveProductToShoppingList(item);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#12372A] hover:bg-[#1B7A4E] text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      + Ma liste
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Interactive Additive & Ingredient Checker */}
      <section className="card-premium p-6 space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#12372A]">
            Vérificateur d’additifs (E-xxx) & d’ingrédients
          </h2>
          <p className="text-xs text-[#5A6B62]">
            Tapez un code additif ou collez une liste d’ingrédients française (ex: E120, E441, E471, vin blanc, présure).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="flex-1 min-w-[240px] flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB]">
            <Search className="w-4 h-4 text-[#6A7B72]" />
            <input
              type="text"
              value={ingredientQuery}
              onChange={(e) => setIngredientQuery(e.target.value)}
              placeholder="Ex : E471, E120, gélatine, vin blanc, lécithine..."
              className="flex-1 text-sm bg-transparent focus:outline-none"
            />
          </div>
          {['E120', 'E441', 'E471', 'VIN', 'PRESURE', 'E322'].map((code) => (
            <button
              key={code}
              onClick={() => setIngredientQuery(code)}
              className="px-3 py-2 rounded-xl bg-[#F3EFE6] hover:bg-[#E5F5EC] text-xs font-bold text-[#12372A] cursor-pointer"
            >
              {code}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          {matchedAdditives.map((add) => {
            const pillStyle =
              add.status === 'haram'
                ? 'bg-red-100 text-red-700'
                : add.status === 'doubtful' || add.status === 'depends'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-[#E5F5EC] text-[#125B38]';
            const pillLabel =
              add.status === 'haram'
                ? 'Exclu (Non Halal)'
                : add.status === 'doubtful'
                ? 'Douteux · À vérifier'
                : add.status === 'depends'
                ? 'Selon origine'
                : 'Compatible Halal';

            return (
              <div
                key={add.code}
                className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm text-[#12372A]">
                    {add.code} — {add.name}
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${pillStyle}`}>
                    {pillLabel}
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-[#5A6B62]">
                  Origine : {add.origin}
                </div>
                <p className="text-xs text-[#3F5148] leading-relaxed">{add.explanation}</p>
                <div className="text-[11px] text-[#6A7B72]">
                  Souvent présent dans : {add.commonIn.join(', ')}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* French Certifiers + Verified Product Browser */}
      <section className="card-premium p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#12372A]">
              Catalogue filtré Halal (France)
            </h2>
            <p className="text-xs text-[#5A6B62]">
              Distinction stricte entre produits certifiés, compatibles et signalés/exclus.
            </p>
          </div>

          <div className="flex gap-1.5 bg-[#F3EFE6] p-1 rounded-xl">
            {[
              { id: 'certified', label: `Certifiés (${certifiedProducts.length})` },
              { id: 'compatible', label: `Compatibles (${compatibleProducts.length})` },
              { id: 'flagged', label: `Signalés / Exclus (${flaggedProducts.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCatalogTab(tab.id as typeof catalogTab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  catalogTab === tab.id ? 'bg-white text-[#12372A] shadow-2xs' : 'text-[#5A6B62]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          {displayedCatalog.slice(0, 10).map((p) => {
            const best = getBestStoreForProduct(p, prefs);
            return (
              <div
                key={p.id}
                onClick={() =>
                  setDetailTarget({
                    product: p,
                    highlightStoreId: best.storeId,
                    cityLabel: prefs.city,
                  })
                }
                className="p-4 rounded-2xl bg-[#FAF8F3] hover:bg-[#F1F6F3] border border-[#EAE4D7] flex items-center justify-between gap-3 cursor-pointer transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <HalalStatusBadge product={p} />
                  <div className="text-sm font-bold text-[#12372A] truncate">{p.name}</div>
                  <div className="text-xs text-[#5A6B62]">
                    {p.halalNotes || `${p.brand} · ${p.unitLabel}`}
                  </div>
                </div>
                <div className="text-right shrink-0 flex items-center gap-2.5">
                  <div>
                    <div className="font-display font-bold text-base text-[#12372A]">
                      {best.finalPrice.toFixed(2)} €
                    </div>
                    <div className="text-[11px] text-[#5A6B62]">
                      {SUPERMARKETS[best.storeId].shortName}
                    </div>
                  </div>
                  {p.halalStatus !== 'not_halal' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addToShoppingList(p.id, 1, 'manual');
                      }}
                      className="p-2 rounded-xl bg-[#12372A] hover:bg-[#1B7A4E] text-white cursor-pointer"
                      title="Ajouter à la liste"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid sm:grid-cols-3 gap-3 pt-3 border-t border-[#EFEAE0]">
          {FRENCH_HALAL_CERTIFIERS.map((c) => (
            <div key={c.id} className="p-3.5 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7]">
              <div className="text-xs font-extrabold text-[#12372A]">{c.name}</div>
              <p className="text-[11px] text-[#5A6B62] mt-1">{c.trustNote}</p>
            </div>
          ))}
        </div>
      </section>
      <ProductDetailModal target={detailTarget} onClose={() => setDetailTarget(null)} />
    </div>
  );
};
