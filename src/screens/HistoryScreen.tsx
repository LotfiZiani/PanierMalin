import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Plus, Receipt, Store } from 'lucide-react';
import { SupermarketId } from '../types';
import { useApp } from '../context/AppContext';
import { CATEGORY_META, SUPERMARKET_LIST, SUPERMARKETS } from '../data/frenchMarket';

export const HistoryScreen: React.FC = () => {
  const { account, logManualTrip } = useApp();
  const [showAddForm, setShowAddForm] = useState(false);

  const [storeId, setStoreId] = useState<SupermarketId>('lidl');
  const [totalSpent, setTotalSpent] = useState('54.50');
  const [estimatedSavings, setEstimatedSavings] = useState('12.40');
  const [itemsCount, setItemsCount] = useState('16');
  const [notes, setNotes] = useState('');

  const totalHistoricSpend = account.shoppingHistory.reduce((s, t) => s + t.totalSpent, 0);
  const totalHistoricSavings = account.shoppingHistory.reduce((s, t) => s + t.estimatedSavings, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const spent = Math.max(1, Number(totalSpent) || 0);
    const saved = Math.max(0, Number(estimatedSavings) || 0);
    const count = Math.max(1, Number(itemsCount) || 1);

    logManualTrip({
      date: new Date().toISOString().slice(0, 10),
      storeId,
      totalSpent: Number(spent.toFixed(2)),
      estimatedSavings: Number(saved.toFixed(2)),
      itemsCount: count,
      withinBudget: spent <= account.preferences.weeklyBudget,
      categoryBreakdown: {
        fruits_legumes: Number((spent * 0.28).toFixed(2)),
        viandes_poissons: Number((spent * 0.27).toFixed(2)),
        produits_laitiers: Number((spent * 0.2).toFixed(2)),
        epicerie_salee: Number((spent * 0.25).toFixed(2)),
      },
      notes: notes || `Courses chez ${SUPERMARKETS[storeId].name}`,
    });
    setShowAddForm(false);
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#12372A]">
            Historique des Courses & Tickets
          </h1>
          <p className="text-sm text-[#5A6B62] mt-1">
            Suivez chaque passage en caisse, votre respect du budget et vos économies cumulées.
          </p>
        </div>
        <button
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1B7A4E] hover:bg-[#156540] text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Enregistrer un ticket
        </button>
      </div>

      {/* Add Receipt Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="card-premium p-5 space-y-4 animate-fade-in">
          <div className="font-bold text-sm text-[#12372A]">Ajouter un passage en caisse</div>
          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#5A6B62] mb-1">Supermarché</label>
              <select
                value={storeId}
                onChange={(e) => setStoreId(e.target.value as SupermarketId)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-semibold"
              >
                {SUPERMARKET_LIST.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5A6B62] mb-1">Montant payé (€)</label>
              <input
                type="number"
                step="0.01"
                value={totalSpent}
                onChange={(e) => setTotalSpent(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5A6B62] mb-1">Économies promos (€)</label>
              <input
                type="number"
                step="0.01"
                value={estimatedSavings}
                onChange={(e) => setEstimatedSavings(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-bold text-[#1B7A4E]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5A6B62] mb-1">Nb articles</label>
              <input
                type="number"
                value={itemsCount}
                onChange={(e) => setItemsCount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-bold"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Note optionnelle (ex: Fruits & légumes + promos Halal)"
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#12372A] text-white text-xs font-bold cursor-pointer"
            >
              Enregistrer
            </button>
          </div>
        </form>
      )}

      {/* Totals */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="card-premium p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-[#5A6B62]">
            Total enregistré
          </div>
          <div className="font-display text-2xl font-bold text-[#12372A] mt-1">
            {totalHistoricSpend.toFixed(2)} €
          </div>
          <div className="text-xs text-[#5A6B62]">{account.shoppingHistory.length} tickets</div>
        </div>
        <div className="card-premium p-4 bg-[#F1FAF5] border-[#C5E8D3]">
          <div className="text-xs font-bold uppercase tracking-wider text-[#156540]">
            Économies cumulées
          </div>
          <div className="font-display text-2xl font-bold text-[#125B38] mt-1">
            +{totalHistoricSavings.toFixed(2)} €
          </div>
          <div className="text-xs text-[#3E5C4D]">Grâce aux promos & choix d’enseigne</div>
        </div>
        <div className="card-premium p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-[#5A6B62]">
            Respect du budget
          </div>
          <div className="font-display text-2xl font-bold text-[#12372A] mt-1">
            {account.shoppingHistory.filter((t) => t.withinBudget).length} /{' '}
            {account.shoppingHistory.length}
          </div>
          <div className="text-xs text-[#1B7A4E] font-semibold">paniers sous le plafond hebdo</div>
        </div>
      </div>

      {/* Trip cards */}
      <div className="space-y-3">
        {account.shoppingHistory.map((trip) => {
          const store = SUPERMARKETS[trip.storeId];
          return (
            <div key={trip.id} className="card-premium p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: store.bgColor, color: store.color }}
                  >
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-base text-[#12372A]">{store.name}</span>
                      <span className="text-xs text-[#6A7B72]">{trip.date}</span>
                      {trip.withinBudget ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E5F5EC] text-[#125B38] text-[11px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> Sous budget
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                          <AlertTriangle className="w-3 h-3" /> Léger dépassement
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#5A6B62] mt-0.5">
                      {trip.itemsCount} articles {trip.notes ? `· ${trip.notes}` : ''}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-display text-2xl font-bold text-[#12372A]">
                    {trip.totalSpent.toFixed(2)} €
                  </div>
                  <div className="text-xs font-bold text-[#1B7A4E]">
                    +{trip.estimatedSavings.toFixed(2)} € économisés
                  </div>
                </div>
              </div>

              {/* Category breakdown pills */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EFEAE0]">
                {Object.entries(trip.categoryBreakdown).map(([cat, amount]) => {
                  const meta = CATEGORY_META[cat as keyof typeof CATEGORY_META];
                  if (!meta || !amount) return null;
                  return (
                    <span
                      key={cat}
                      className="px-2.5 py-1 rounded-lg bg-[#FAF8F3] border border-[#EAE4D7] text-[11px] font-semibold text-[#3F5148]"
                    >
                      {meta.emoji} {meta.labelFr} : {amount.toFixed(2)} €
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}

        {account.shoppingHistory.length === 0 && (
          <div className="card-premium p-10 text-center space-y-2">
            <Receipt className="w-9 h-9 text-[#9AA8A0] mx-auto" />
            <div className="font-bold text-[#12372A]">Aucun ticket enregistré pour le moment</div>
            <p className="text-xs text-[#5A6B62]">
              Validez votre liste de courses ou ajoutez un ticket ci-dessus pour suivre vos dépenses.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
