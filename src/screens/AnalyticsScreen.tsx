import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { Leaf, TrendingDown, PiggyBank, Award } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_META, SUPERMARKETS } from '../data/frenchMarket';
import { runAiBudgetOptimizer } from '../engines/aiOptimizer';

export const AnalyticsScreen: React.FC = () => {
  const { account } = useApp();
  const prefs = account.preferences;
  const optimizer = runAiBudgetOptimizer(account);

  // Build weekly spending vs budget dataset from history
  const tripSeries = [...account.shoppingHistory]
    .reverse()
    .map((t, idx) => ({
      name: t.date.slice(5) || `S${idx + 1}`,
      depense: t.totalSpent,
      budget: prefs.weeklyBudget,
      economies: t.estimatedSavings,
    }));

  // Cumulative savings curve
  let runningSavings = 0;
  const cumulativeSeries = tripSeries.map((pt) => {
    runningSavings = Number((runningSavings + pt.economies).toFixed(2));
    return {
      name: pt.name,
      cumul: runningSavings,
    };
  });

  // Category aggregation
  const catTotals: Record<string, number> = {};
  for (const trip of account.shoppingHistory) {
    for (const [k, v] of Object.entries(trip.categoryBreakdown)) {
      if (v) catTotals[k] = Number(((catTotals[k] || 0) + v).toFixed(2));
    }
  }
  const categoryData = Object.entries(catTotals).map(([key, value]) => {
    const meta = CATEGORY_META[key as keyof typeof CATEGORY_META];
    return {
      name: meta?.labelFr || key,
      value,
      color: meta?.color || '#1B7A4E',
    };
  });

  // Savings by supermarket
  const storeSavingsMap: Record<string, number> = {};
  for (const trip of account.shoppingHistory) {
    const label = SUPERMARKETS[trip.storeId].shortName;
    storeSavingsMap[label] = Number(((storeSavingsMap[label] || 0) + trip.estimatedSavings).toFixed(2));
  }
  const storeSavingsData = Object.entries(storeSavingsMap).map(([store, savings]) => ({
    store,
    savings,
  }));

  const totalSaved = account.shoppingHistory.reduce((acc, t) => acc + t.estimatedSavings, 0);
  const annualProjection = Math.round(optimizer.estimatedMonthlySavings * 12);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#12372A]">
          Analyses des Dépenses & Économies
        </h1>
        <p className="text-sm text-[#5A6B62] mt-1">
          Visualisez clairement où part votre budget alimentaire et combien PanierMalin vous fait économiser.
        </p>
      </div>

      {/* KPI Highlights */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-premium p-5 bg-[#F1FAF5] border-[#C5E8D3]">
          <div className="flex items-center justify-between text-xs font-bold text-[#156540]">
            <span>ÉCONOMIES ENREGISTRÉES</span>
            <PiggyBank className="w-4 h-4" />
          </div>
          <div className="font-display text-3xl font-bold text-[#125B38] mt-1.5">
            +{totalSaved.toFixed(2)} €
          </div>
          <div className="text-xs text-[#3E5C4D] mt-1">Sur vos derniers tickets</div>
        </div>

        <div className="card-premium p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#5A6B62]">
            <span>PROJECTION ANNUELLE</span>
            <TrendingDown className="w-4 h-4 text-[#1B7A4E]" />
          </div>
          <div className="font-display text-3xl font-bold text-[#12372A] mt-1.5">
            ~{annualProjection} €
          </div>
          <div className="text-xs text-[#1B7A4E] font-semibold mt-1">
            Économisés sur 12 mois
          </div>
        </div>

        <div className="card-premium p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#5A6B62]">
            <span>GASPILLAGE ÉVITÉ</span>
            <Leaf className="w-4 h-4 text-[#1B7A4E]" />
          </div>
          <div className="font-display text-3xl font-bold text-[#12372A] mt-1.5">
            3,8 kg
          </div>
          <div className="text-xs text-[#5A6B62] mt-1">Grâce aux ingrédients réutilisés</div>
        </div>

        <div className="card-premium p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#5A6B62]">
            <span>OBJECTIF MENSUEL</span>
            <Award className="w-4 h-4 text-[#D97706]" />
          </div>
          <div className="font-display text-3xl font-bold text-[#12372A] mt-1.5">
            {Math.min(140, Math.round((optimizer.estimatedMonthlySavings / Math.max(1, prefs.monthlySavingsGoal)) * 100))}%
          </div>
          <div className="text-xs text-[#5A6B62] mt-1">
            Visé : {prefs.monthlySavingsGoal} € / mois
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card-premium p-6 space-y-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#12372A]">
              Dépenses vs Budget hebdomadaire (€)
            </h2>
            <p className="text-xs text-[#5A6B62]">
              Comparaison de vos tickets réels face à votre plafond de {prefs.weeklyBudget} €.
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tripSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#5A6B62' }} />
                <YAxis tick={{ fontSize: 12, fill: '#5A6B62' }} unit="€" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #EAE4D7',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="depense" name="Dépensé (€)" fill="#12372A" radius={[8, 8, 0, 0]} />
                <Bar dataKey="economies" name="Économisé (€)" fill="#1B7A4E" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card-premium p-6 space-y-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#12372A]">
              Progression des économies cumulées (€)
            </h2>
            <p className="text-xs text-[#5A6B62]">
              Cumul des remises, substitutions et choix de supermarché moins cher.
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cumulativeSeries}>
                <defs>
                  <linearGradient id="savGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1B7A4E" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#1B7A4E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#5A6B62' }} />
                <YAxis tick={{ fontSize: 12, fill: '#5A6B62' }} unit="€" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #EAE4D7',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="cumul"
                  name="Économies cumulées (€)"
                  stroke="#1B7A4E"
                  strokeWidth={3}
                  fill="url(#savGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card-premium p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#12372A]">
            Répartition par rayon alimentaire
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {categoryData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => `${val.toFixed(2)} €`} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card-premium p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#12372A]">
            Économies réalisées par enseigne (€)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={storeSavingsData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" />
                <XAxis type="number" unit="€" tick={{ fontSize: 12, fill: '#5A6B62' }} />
                <YAxis type="category" dataKey="store" width={90} tick={{ fontSize: 12, fill: '#12372A' }} />
                <Tooltip
                  cursor={{ fill: 'rgba(31, 107, 72, 0.08)' }}
                  formatter={(val: number) => `+${val.toFixed(2)} €`}
                />
                <Bar dataKey="savings" name="Économies (€)" fill="#249661" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
};
