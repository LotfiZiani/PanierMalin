import React, { useState } from 'react';
import { Share, PlusSquare, X } from 'lucide-react';
import { isIosSafariNotInstalled } from '../utils/iosNative';

export const IosInstallBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pm_ios_banner_dismissed') === '1';
    } catch {
      return false;
    }
  });

  if (dismissed || !isIosSafariNotInstalled()) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem('pm_ios_banner_dismissed', '1');
    } catch {
      // ignore
    }
  };

  return (
    <div className="lg:hidden fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] inset-x-3 z-40 animate-fade-in">
      <div className="bg-[#12372A] text-white rounded-2xl p-3.5 shadow-xl border border-[#1B7A4E]/60 flex items-start justify-between gap-3">
        <div className="space-y-1 text-xs">
          <div className="font-bold text-[#9BEEC0]">Installer PanierMalin sur votre iPhone</div>
          <p className="text-white/90 leading-snug flex flex-wrap items-center gap-1">
            Touchez <Share className="w-3.5 h-3.5 inline text-[#9BEEC0]" /> <strong>Partager</strong> puis{' '}
            <PlusSquare className="w-3.5 h-3.5 inline text-[#9BEEC0]" />{' '}
            <strong>Sur l’écran d’accueil</strong> pour le mode app plein écran.
          </p>
        </div>
        <button
          onClick={handleDismiss}
          className="p-1 rounded-lg hover:bg-white/10 text-white/75 shrink-0 cursor-pointer"
          aria-label="Fermer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
