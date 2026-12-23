import React, { useState } from 'react';
import {
  Sparkles,
  TrendingDown,
  Wallet,
  Send,
  ArrowRightLeft,
  PackageCheck,
  AlertTriangle,
  Leaf,
  Check,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { askBudgetAdvisor, runAiBudgetOptimizer } from '../engines/aiOptimizer';
import { SUPERMARKETS } from '../data/frenchMarket';

export const BudgetScreen: React.FC = () => {
  const { account, updatePreferences, applySwapToItem, applyAllCheaperSwaps, showToast } = useApp();
  const prefs = account.preferences;
  const report = runAiBudgetOptimizer(account);

  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; text: string }[]>([
    {
      role: 'ai',
      text: report.headlineSummary,
    },
  ]);

  const spentThisMonth = account.shoppingHistory
    .filter((t) => t.date.startsWith('2026-12'))
    .reduce((acc, t) => acc + t.totalSpent, 0);
  const monthlyPct = Math.min(100, Math.round((spentThisMonth / Math.max(1, prefs.monthlyBudget)) * 100));

  const quickPrompts = [
    'Comment dépenser moins cette semaine ?',
    'Quel supermarché est le moins cher ?',
    'Que cuisiner avec les promos ?',
    'Dois-je acheter en gros ?',
    'Vérifier mon panier Halal',
  ];

  const handleAsk = (textToAsk: string) => {
    const trimmed = textToAsk.trim();
    if (!trimmed) return;
    const answer = askBudgetAdvisor(trimmed, account);
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }, { role: 'ai', text: answer }]);
    setQuestion('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#12372A]">
            Budget Courses & Optimiseur IA
          </h1>
          <p className="text-sm text-[#5A6B62] mt-1">
            Pilotez vos dépenses hebdomadaires et appliquez les recommandations d’économies réelles.
          </p>
        </div>
        {report.swapSuggestions.length > 0 && (
          <button
            onClick={() => applyAllCheaperSwaps()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B7A4E] hover:bg-[#156540] text-white text-sm font-bold shadow-sm cursor-pointer"
          >
            <TrendingDown className="w-4 h-4" />
            Tout optimiser (-{report.totalSwapSavings.toFixed(2)} €)
          </button>
        )}
      </div>

      {/* Budget Overview Cards */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="card-premium p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5A6B62]">
              Budget Hebdomadaire
            </span>
            <Wallet className="w-4 h-4 text-[#1B7A4E]" />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={20}
              max={500}
              value={prefs.weeklyBudget}
              onChange={(e) => {
                const v = Math.max(20, Number(e.target.value) || 20);
                updatePreferences({ weeklyBudget: v, monthlyBudget: Math.round(v * 4.3) });
              }}
              className="w-24 font-display text-2xl font-bold text-[#12372A] bg-[#FAF8F3] px-2.5 py-1 rounded-xl border border-[#E2DACB]"
            />
            <span className="text-sm font-semibold text-[#5A6B62]">€ / semaine</span>
          </div>
          <p className="text-xs text-[#5A6B62]">
            Panier actuel : <strong>{report.currentBasketBestSingleTotal.toFixed(2)} €</strong> chez{' '}
            {report.currentBasketBestStoreName} (
            <span className={report.isOverBudget ? 'text-red-600 font-bold' : 'text-[#1B7A4E] font-bold'}>
              {report.isOverBudget
                ? `+${Math.abs(report.budgetGapEur).toFixed(2)} € au-dessus`
                : `-${report.budgetGapEur.toFixed(2)} € sous le budget`}
            </span>
            )
          </p>
        </div>

        <div className="card-premium p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5A6B62]">
              Budget Mensuel (Décembre)
            </span>
            <span className="text-xs font-bold text-[#1B7A4E]">{monthlyPct}% utilisé</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-[#12372A]">
              {spentThisMonth.toFixed(2)} €
            </span>
            <span className="text-xs text-[#6A7B72]">/ {prefs.monthlyBudget} €</span>
          </div>
          <div className="w-full h-2.5 bg-[#EFEAE0] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${monthlyPct > 85 ? 'bg-[#D97706]' : 'bg-[#1B7A4E]'}`}
              style={{ width: `${monthlyPct}%` }}
            />
          </div>
          <p className="text-xs text-[#5A6B62]">
            Reste <strong>{Math.max(0, prefs.monthlyBudget - spentThisMonth).toFixed(2)} €</strong>{' '}
            pour finir le mois sereinement.
          </p>
        </div>

        <div className="card-premium p-5 bg-[#F1FAF5] border-[#C5E8D3] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#156540]">
              Objectif Économies / Mois
            </span>
            <Sparkles className="w-4 h-4 text-[#1B7A4E]" />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={10}
              max={300}
              value={prefs.monthlySavingsGoal}
              onChange={(e) => {
                updatePreferences({ monthlySavingsGoal: Math.max(5, Number(e.target.value) || 10) });
                showToast('Objectif mensuel mis à jour', 'info');
              }}
              className="w-24 font-display text-2xl font-bold text-[#125B38] bg-white px-2.5 py-1 rounded-xl border border-[#BCE5CE]"
            />
            <span className="text-sm font-semibold text-[#3E5C4D]">€ visés</span>
          </div>
          <p className="text-xs text-[#156540] font-semibold">
            Potentiel détecté : <strong>+{report.estimatedMonthlySavings} € / mois</strong> (~
            {report.estimatedWeeklySavings.toFixed(2)} €/sem).
          </p>
        </div>
      </div>

      {/* Interactive AI Budget Advisor */}
      <section className="card-premium p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#12372A] text-[#8CE8B2] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#12372A]">
              Conseiller IA Budget PanierMalin
            </h2>
            <p className="text-xs text-[#5A6B62]">
              Analyse en temps réel votre panier, votre ville ({prefs.city}), votre foyer (
              {prefs.householdSize} pers.) et vos promos locales.
            </p>
          </div>
        </div>

        {/* Chat history */}
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-2xl text-sm whitespace-pre-line leading-relaxed ${
                m.role === 'ai'
                  ? 'bg-[#FAF8F3] border border-[#EAE4D7] text-[#17261F]'
                  : 'bg-[#12372A] text-white ml-auto max-w-[85%]'
              }`}
            >
              {m.text}
            </div>
          ))}
        </div>

        {/* Quick prompts */}
        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((p) => (
            <button
              key={p}
              onClick={() => handleAsk(p)}
              className="px-3 py-1.5 rounded-full bg-[#F3EFE6] hover:bg-[#E5F5EC] text-[#12372A] hover:text-[#125B38] text-xs font-semibold border border-[#E2DACB] transition-colors cursor-pointer"
            >
              {p}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(question);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Posez une question sur votre budget, vos courses ou les promos..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm focus:outline-none focus:border-[#1B7A4E]"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#1B7A4E] hover:bg-[#156540] text-white font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Demander
          </button>
        </form>
      </section>

      {/* Swaps + Bulk-Buy Anti-Waste Analysis */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Cheaper Substitutes */}
        <section className="card-premium p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-[#12372A]">
                Substitutions moins chères détectées
              </h2>
              <p className="text-xs text-[#5A6B62]">
                Même qualité nutritionnelle, respect strict de vos préférences.
              </p>
            </div>
            <ArrowRightLeft className="w-5 h-5 text-[#1B7A4E]" />
          </div>

          {report.swapSuggestions.length === 0 ? (
            <div className="p-5 rounded-2xl bg-[#F1FAF5] border border-[#C6E8D4] text-sm text-[#125B38] flex items-center gap-3">
              <Check className="w-5 h-5 shrink-0" />
              Votre liste actuelle utilise déjà les alternatives les plus économiques !
            </div>
          ) : (
            <div className="space-y-3">
              {report.swapSuggestions.map((swap) => (
                <div
                  key={swap.itemId}
                  className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs">
                      <div className="text-[#7A8A81] line-through">
                        {swap.currentProduct.name} ({swap.currentPrice.toFixed(2)} €)
                      </div>
                      <div className="text-sm font-bold text-[#12372A] mt-0.5">
                        → {swap.alternativeProduct.name}{' '}
                        <span className="text-[#1B7A4E]">({swap.alternativePrice.toFixed(2)} €)</span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#E5F5EC] text-[#125B38] text-xs font-extrabold shrink-0">
                      -{swap.savingsEur.toFixed(2)} €
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#5A6B62]">{swap.reason}</span>
                    <button
                      onClick={() => applySwapToItem(swap.itemId, swap.alternativeProduct.id)}
                      className="px-3 py-1.5 rounded-xl bg-[#12372A] hover:bg-[#1B7A4E] text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Remplacer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Smart Bulk-Buy & Anti-Waste */}
        <section className="card-premium p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-[#12372A]">
                Achats en gros & Anti-gaspillage
              </h2>
              <p className="text-xs text-[#5A6B62]">
                Recommandé uniquement si rentable pour {prefs.householdSize} pers. sans perte.
              </p>
            </div>
            <Leaf className="w-5 h-5 text-[#1B7A4E]" />
          </div>

          <div className="space-y-3">
            {report.bulkAdvices.map((b) => (
              <div
                key={b.product.id}
                className={`p-4 rounded-2xl border ${
                  b.recommended
                    ? 'bg-[#F1FAF5] border-[#C5E8D3]'
                    : 'bg-[#FEF8EC] border-[#F6DFB0]'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#12372A]">
                  {b.recommended ? (
                    <PackageCheck className="w-4 h-4 text-[#1B7A4E] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
                  )}
                  {b.headline}
                </div>
                <p className="text-xs text-[#4A5B52] mt-1 leading-relaxed">{b.explanation}</p>
              </div>
            ))}

            <div className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7] space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#1B7A4E]">
                Réduction du gaspillage cette semaine
              </div>
              <ul className="space-y-1.5 text-xs text-[#3F5148] list-disc pl-4">
                {report.wasteReductionTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
              {report.splitStoreTotal !== null && prefs.willingToSplitStores && (
                <div className="pt-2 border-t border-[#E5DEC9] text-xs font-semibold text-[#125B38]">
                  Astuce multi-enseignes : combiner 2 magasins baisse encore votre panier à{' '}
                  <strong>{report.splitStoreTotal.toFixed(2)} €</strong> (
                  {SUPERMARKETS[prefs.usualSupermarkets[0] || 'lidl'].name} + voisin).
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
