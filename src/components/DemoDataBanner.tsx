import React, { useState } from 'react';
import { X, Database, ShieldCheck, Radio } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const DemoDataPill: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { language } = useApp();

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#E5F5EC] hover:bg-[#D5EEDF] text-[#125B38] border border-[#BFE6D0] transition-colors cursor-pointer"
        title="Sources de données en direct (France)"
      >
        <span className="w-2 h-2 rounded-full bg-[#1B7A4E] animate-pulse" />
        <span className="hidden sm:inline">
          {language === 'fr' ? 'Open Data France · Live' : 'France Open Data · Live'}
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-[#0F291E]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#EAE4D7] animate-fade-in">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#E5F5EC] text-[#1B7A4E] flex items-center justify-center">
                  <Radio className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-[#12372A]">
                    Sources de données réelles (France)
                  </h3>
                  <p className="text-xs text-[#5A6B62]">
                    Transparence totale : APIs ouvertes en direct + estimations de secours
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-xl hover:bg-[#F3EFE6] text-[#5A6B62] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-[#35463E]">
              <div className="p-3.5 rounded-2xl bg-[#F1FAF5] border border-[#C6E8D4] space-y-2">
                <div className="flex items-center gap-2 font-semibold text-[#125B38] text-xs uppercase tracking-wider">
                  <Database className="w-4 h-4 text-[#1B7A4E]" />
                  4 APIs publiques françaises connectées en direct
                </div>
                <ul className="text-xs space-y-1.5 text-[#2C4E3C] list-disc pl-4">
                  <li>
                    <strong>Open Food Facts France</strong> : recherche temps réel de produits &
                    codes-barres EAN, Nutri-Score, allergènes officiels, additifs E-xxx et labels Halal.
                  </li>
                  <li>
                    <strong>Open Prices (prix réels)</strong> : prix collaboratifs réels relevés en
                    supermarchés français (€, enseigne, ville, date).
                  </li>
                  <li>
                    <strong>API Adresse (data.gouv.fr)</strong> : recherche officielle des 35 000
                    communes et codes postaux de France + géolocalisation.
                  </li>
                  <li>
                    <strong>OpenStreetMap Overpass</strong> : vrais supermarchés Carrefour, E.Leclerc,
                    Lidl, Aldi, Intermarché, Auchan et Super U autour de vous (adresses & km réels).
                  </li>
                </ul>
              </div>

              <p className="text-xs text-[#5A6B62] leading-relaxed">
                <strong>Note d’honnêteté :</strong> les chaînes françaises ne publiant pas toutes
                d’API publique de tarifs en direct, PanierMalin utilise des{' '}
                <em>estimations régionales réalistes</em> uniquement lorsque Open Prices ne dispose
                pas encore d’un relevé récent sur un article de votre panier.
              </p>

              <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#FAF8F3] border border-[#EAE4D7] text-xs text-[#124B30]">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#1B7A4E]" />
                <span>
                  <strong>Honnêteté Halal :</strong> un produit n’est marqué « Certifié Halal » que
                  si une certification est explicitement présente (AVS, Achahada, ARGML, label
                  déclaré). Les viandes non labellisées ne sont jamais marquées compatibles.
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-[#1B7A4E] hover:bg-[#156540] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Compris
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
