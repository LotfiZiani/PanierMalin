import React from 'react';
import { Bell, Plus, Sparkles, X, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PRODUCTS } from '../data/products';
import { SUPERMARKETS } from '../data/frenchMarket';
import { filterProductsForUser } from '../engines/dietaryEngine';

export const NotificationsScreen: React.FC = () => {
  const {
    account,
    alerts,
    updateNotificationSettings,
    toggleWatchedProduct,
    dismissAlert,
    addToShoppingList,
    showToast,
  } = useApp();

  const settings = account.notifications;
  const prefs = account.preferences;
  const safeProducts = filterProductsForUser(PRODUCTS, prefs);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#12372A]">
            Alertes Promos & Notifications Utiles
          </h1>
          <p className="text-sm text-[#5A6B62] mt-1">
            Uniquement les vraies baisses de prix sur vos produits suivis, jamais de spam.
          </p>
        </div>
        <button
          onClick={() =>
            showToast(
              `Alerte test : -23% sur Filets de poulet Halal (AVS) chez Carrefour ${prefs.city} !`,
              'success'
            )
          }
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#12372A] hover:bg-[#1B7A4E] text-white text-xs font-bold cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          Tester une alerte promo
        </button>
      </div>

      {/* Active Alerts Inbox */}
      <section className="card-premium p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#12372A] flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#1B7A4E]" />
            Vos alertes personnalisées ({alerts.length})
          </h2>
          {settings.dismissedAlertIds.length > 0 && (
            <button
              onClick={() => updateNotificationSettings({ dismissedAlertIds: [] })}
              className="text-xs font-bold text-[#1B7A4E] cursor-pointer"
            >
              Réafficher les alertes masquées
            </button>
          )}
        </div>

        {!settings.enabled ? (
          <div className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7] text-sm text-[#5A6B62]">
            Les notifications sont actuellement en pause. Réactivez-les ci-dessous pour recevoir vos
            alertes avant votre jour de courses.
          </div>
        ) : alerts.length === 0 ? (
          <div className="p-5 rounded-2xl bg-[#F1FAF5] border border-[#C6E8D4] text-sm text-[#125B38]">
            Aucune nouvelle alerte au-dessus de -{settings.minDiscountPercent}% pour l’instant.
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => {
              const store = alert.storeId ? SUPERMARKETS[alert.storeId] : null;
              return (
                <div
                  key={alert.id}
                  className={`p-4 rounded-2xl border flex flex-wrap sm:flex-nowrap items-start justify-between gap-3 ${
                    alert.isUrgent
                      ? 'bg-[#FEF8EC] border-[#F5DAA0]'
                      : 'bg-[#FAF8F3] border-[#EAE4D7]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {alert.discountPercent && (
                        <span className="px-2 py-0.5 rounded-md bg-[#D97706] text-white text-[11px] font-extrabold">
                          -{alert.discountPercent}%
                        </span>
                      )}
                      {store && (
                        <span
                          className="px-2 py-0.5 rounded-md text-[11px] font-bold"
                          style={{ backgroundColor: store.bgColor, color: store.color }}
                        >
                          {store.name}
                        </span>
                      )}
                      <span className="text-[11px] text-[#7A8A81]">{alert.createdAt}</span>
                    </div>
                    <div className="text-sm font-bold text-[#12372A]">{alert.title}</div>
                    <p className="text-xs text-[#4A5B52]">{alert.message}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {alert.productId && (
                      <button
                        onClick={() => addToShoppingList(alert.productId!, 1, 'deal')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1B7A4E] text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Liste
                      </button>
                    )}
                    <button
                      onClick={() => dismissAlert(alert.id)}
                      className="p-1.5 rounded-lg text-[#7A8A81] hover:bg-white cursor-pointer"
                      title="Masquer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Preferences & Watched Products */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card-premium p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#12372A]">
            Réglages de fréquence & seuils
          </h2>

          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F1FAF5] border border-[#C6E8D4] cursor-pointer">
            <span className="text-sm font-bold text-[#12372A]">Activer les alertes promos</span>
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => updateNotificationSettings({ enabled: e.target.checked })}
              className="w-5 h-5 accent-[#1B7A4E]"
            />
          </label>

          <div>
            <div className="flex justify-between text-xs font-bold text-[#4A5B52] mb-1.5">
              <span>Remise minimale pour déclencher une alerte</span>
              <span className="text-[#1B7A4E]">-{settings.minDiscountPercent}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={35}
              step={5}
              value={settings.minDiscountPercent}
              onChange={(e) =>
                updateNotificationSettings({ minDiscountPercent: Number(e.target.value) })
              }
              className="w-full accent-[#1B7A4E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4A5B52] mb-1.5">
              Fréquence souhaitée
            </label>
            <select
              value={settings.frequency}
              onChange={(e) =>
                updateNotificationSettings({
                  frequency: e.target.value as typeof settings.frequency,
                })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-sm font-semibold"
            >
              <option value="before_shopping_day">
                Veille de mon jour de courses ({prefs.usualShoppingDay}) — Recommandé
              </option>
              <option value="daily_digest">Résumé quotidien (1 fois/jour max)</option>
              <option value="weekly">Résumé hebdomadaire</option>
              <option value="realtime">Temps réel sur mes produits favoris</option>
            </select>
          </div>

          <div className="space-y-2 pt-2">
            {[
              {
                key: 'alertBeforeShoppingDay',
                label: `Rappel intelligent avant mon jour de courses (${prefs.usualShoppingDay})`,
              },
              {
                key: 'alertShoppingListDeals',
                label: 'Promos sur les articles déjà dans ma liste de courses',
              },
              {
                key: 'alertNearbyStoreBetterPrice',
                label: 'Meilleur prix global dans un autre supermarché proche',
              },
              {
                key: 'alertHalalCertifiedDeals',
                label: 'Offres spéciales sur les produits certifiés Halal',
              },
              {
                key: 'alertBudgetThreshold',
                label: 'Alerte préventive si mon panier dépasse mon budget hebdo',
              },
            ].map((opt) => (
              <label
                key={opt.key}
                className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F3] border border-[#EAE4D7] text-xs font-semibold text-[#12372A] cursor-pointer"
              >
                <span>{opt.label}</span>
                <input
                  type="checkbox"
                  checked={settings[opt.key as keyof typeof settings] as boolean}
                  onChange={(e) =>
                    updateNotificationSettings({ [opt.key]: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#1B7A4E]"
                />
              </label>
            ))}
          </div>
        </section>

        <section className="card-premium p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#12372A]">
              Produits surveillés ({settings.watchedProductIds.length})
            </h2>
            <p className="text-xs text-[#5A6B62]">
              Cochez les produits que vous achetez régulièrement pour être prévenu dès qu’ils baissent.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
            {safeProducts.map((p) => {
              const watched = settings.watchedProductIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => toggleWatchedProduct(p.id)}
                  className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    watched
                      ? 'bg-[#E5F5EC] border-[#1B7A4E] text-[#125B38]'
                      : 'bg-[#FAF8F3] border-[#EAE4D7] text-[#35463E]'
                  }`}
                >
                  <span className="text-xs font-bold line-clamp-2">{p.name}</span>
                  {watched && <Check className="w-4 h-4 shrink-0 text-[#1B7A4E]" />}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
