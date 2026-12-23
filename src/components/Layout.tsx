import React, { useState } from 'react';
import {
  Home,
  Wallet,
  ShoppingBasket,
  Tag,
  Scale,
  CalendarDays,
  ChefHat,
  ShieldCheck,
  AlertCircle,
  History,
  BarChart3,
  Bell,
  Settings,
  Menu,
  X,
  MapPin,
  Globe,
  Sparkles,
  ScanBarcode,
  LayoutGrid,
} from 'lucide-react';
import { ScreenId } from '../types';
import { useApp } from '../context/AppContext';
import { NAV_LABELS } from '../i18n/translations';
import { BrandLogo } from './BrandLogo';
import { DemoDataPill } from './DemoDataBanner';
import { IosInstallBanner } from './IosInstallBanner';
import { triggerIosHaptic } from '../utils/iosNative';

interface NavItem {
  id: ScreenId;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    account,
    language,
    setLanguage,
    activeScreen,
    setActiveScreen,
    unreadAlertsCount,
    toast,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const uncheckedListCount = account.shoppingList.filter((i) => !i.checked).length;

  const navGroups: { titleFr: string; titleEn: string; items: NavItem[] }[] = [
    {
      titleFr: 'Courses & Économies',
      titleEn: 'Shopping & Savings',
      items: [
        { id: 'dashboard', icon: Home },
        { id: 'scanner', icon: ScanBarcode },
        { id: 'shopping-list', icon: ShoppingBasket, badge: uncheckedListCount || undefined },
        { id: 'deals', icon: Tag },
        { id: 'price-comparison', icon: Scale },
        { id: 'budget', icon: Wallet },
      ],
    },
    {
      titleFr: 'Repas Anti-Inflation',
      titleEn: 'Budget Meals',
      items: [
        { id: 'meal-planner', icon: CalendarDays },
        { id: 'recipes', icon: ChefHat },
      ],
    },
    {
      titleFr: 'Halal & Préférences',
      titleEn: 'Halal & Safety',
      items: [
        {
          id: 'halal-mode',
          icon: ShieldCheck,
          badge: account.preferences.halal.enabled ? 'ON' : undefined,
        },
        {
          id: 'allergies',
          icon: AlertCircle,
          badge: account.preferences.allergies.length || undefined,
        },
      ],
    },
    {
      titleFr: 'Suivi & Compte',
      titleEn: 'Tracking & Account',
      items: [
        { id: 'analytics', icon: BarChart3 },
        { id: 'history', icon: History },
        { id: 'notifications', icon: Bell, badge: unreadAlertsCount || undefined },
        { id: 'settings', icon: Settings },
      ],
    },
  ];

  const mobileQuickTabs: (NavItem & { shortFr: string; shortEn: string; isCenter?: boolean })[] = [
    { id: 'dashboard', icon: Home, shortFr: 'Accueil', shortEn: 'Home' },
    { id: 'shopping-list', icon: ShoppingBasket, badge: uncheckedListCount || undefined, shortFr: 'Liste', shortEn: 'List' },
    { id: 'scanner', icon: ScanBarcode, shortFr: 'Scanner', shortEn: 'Scan', isCenter: true },
    { id: 'deals', icon: Tag, shortFr: 'Promos', shortEn: 'Deals' },
  ];

  const handleNav = (id: ScreenId) => {
    triggerIosHaptic('light');
    setActiveScreen(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#17261F] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#FDFCF9] border-r border-[#EAE4D7] sticky top-0 h-screen">
        <div className="p-5 border-b border-[#EFEAE0]">
          <button onClick={() => handleNav('dashboard')} className="text-left cursor-pointer">
            <BrandLogo />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group) => (
            <div key={group.titleFr}>
              <div className="px-3 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7A8A81]">
                {language === 'fr' ? group.titleFr : group.titleEn}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    activeScreen === item.id ||
                    (item.id === 'recipes' && activeScreen === 'recipe-detail');
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#E5F5EC] text-[#125B38] shadow-2xs'
                          : 'text-[#3F5148] hover:bg-[#F3EFE6] hover:text-[#12372A]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={`w-[18px] h-[18px] ${
                            isActive ? 'text-[#1B7A4E]' : 'text-[#6A7B72]'
                          }`}
                        />
                        {NAV_LABELS[item.id][language]}
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            item.badge === 'ON'
                              ? 'bg-[#1B7A4E] text-white'
                              : isActive
                              ? 'bg-white text-[#125B38]'
                              : 'bg-[#EDE7DA] text-[#3F5148]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom user & quick onboarding link */}
        <div className="p-3.5 border-t border-[#EFEAE0] bg-[#FAF8F3]">
          <button
            onClick={() => handleNav('settings')}
            className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#EFEAE0] transition-colors text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-[#12372A] text-[#FAF8F3] font-bold text-xs flex items-center justify-center shrink-0">
              {account.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-[#12372A] truncate">{account.name}</div>
              <div className="text-xs text-[#5A6B62] flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-[#1B7A4E]" />
                {account.preferences.city} ({account.preferences.postalCode})
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-0">
        {/* Top Bar (iPhone Dynamic Island & Notch Safe Area) */}
        <header className="sticky top-0 z-30 bg-[#FAF8F3]/90 backdrop-blur-xl border-b border-[#EAE4D7] px-4 lg:px-8 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white border border-[#E7E0D2] text-[#12372A] cursor-pointer"
                aria-label="Menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="lg:hidden">
                <BrandLogo compact />
              </div>
              <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-[#4A5B52] bg-white px-3 py-1.5 rounded-full border border-[#E7E0D2]">
                <MapPin className="w-3.5 h-3.5 text-[#1B7A4E]" />
                <span>
                  {account.preferences.city} · {account.preferences.postalCode}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden md:block">
                <DemoDataPill />
              </div>

              {/* Halal Mode quick pill */}
              <button
                onClick={() => handleNav('halal-mode')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  account.preferences.halal.enabled
                    ? 'bg-[#E5F5EC] text-[#125B38] border border-[#B5E2C8]'
                    : 'bg-white text-[#5A6B62] border border-[#E7E0D2] hover:bg-[#F3EFE6]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{account.preferences.halal.enabled ? 'Halal' : 'Halal OFF'}</span>
              </button>

              {/* Allergy guard indicator */}
              {account.preferences.allergies.length > 0 && (
                <button
                  onClick={() => handleNav('allergies')}
                  className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold bg-[#FEF1E6] text-[#A84A0F] border border-[#F8D3B3] cursor-pointer"
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                  {account.preferences.allergies.length} allergie(s)
                </button>
              )}

              {/* Notifications bell */}
              <button
                onClick={() => handleNav('notifications')}
                className="relative p-2 rounded-xl bg-white border border-[#E7E0D2] hover:bg-[#F3EFE6] text-[#12372A] transition-colors cursor-pointer"
                aria-label="Alertes"
              >
                <Bell className="w-4 h-4" />
                {unreadAlertsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#D97706] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadAlertsCount}
                  </span>
                )}
              </button>

              {/* Language toggle FR / EN (desktop; mobile in Settings) */}
              <button
                onClick={() => setLanguage(language === 'fr' ? 'en' : 'fr')}
                className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#E7E0D2] hover:bg-[#F3EFE6] text-xs font-bold text-[#12372A] cursor-pointer"
                title="Changer de langue / Switch language"
              >
                <Globe className="w-3.5 h-3.5 text-[#1B7A4E]" />
                {language.toUpperCase()}
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 lg:px-8 py-6">
          <div className="max-w-6xl mx-auto animate-fade-in">{children}</div>
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F291E]/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#FDFCF9] h-full shadow-2xl flex flex-col z-10">
            <div className="p-4 border-b border-[#EFEAE0] flex items-center justify-between">
              <BrandLogo />
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl hover:bg-[#F3EFE6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {navGroups.map((group) => (
                <div key={group.titleFr}>
                  <div className="px-3 mb-1 text-[11px] font-bold uppercase tracking-wider text-[#7A8A81]">
                    {language === 'fr' ? group.titleFr : group.titleEn}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeScreen === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleNav(item.id)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                          isActive ? 'bg-[#E5F5EC] text-[#125B38]' : 'text-[#3F5148]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4" />
                          {NAV_LABELS[item.id][language]}
                        </span>
                        {item.badge !== undefined && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#EDE7DA]">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* iPhone Native-Style Frosted Bottom Tab Bar (5 focused tabs with center Scanner) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/92 backdrop-blur-xl border-t border-[#E5DEC9] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-[0_-4px_20px_rgba(18,55,42,0.06)]">
        {mobileQuickTabs.map((item) => {
          const Icon = item.icon;
          const isActive = activeScreen === item.id;
          if (item.isCenter) {
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`-mt-4 flex flex-col items-center justify-center gap-0.5 px-3.5 py-2 rounded-2xl text-[11px] font-extrabold shadow-md active:scale-95 transition-transform cursor-pointer ${
                  isActive
                    ? 'bg-[#12372A] text-white ring-4 ring-[#FAF8F3]'
                    : 'bg-[#1B7A4E] text-white ring-4 ring-[#FAF8F3]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{language === 'fr' ? item.shortFr : item.shortEn}</span>
              </button>
            );
          }
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-w-[54px] min-h-[44px] px-2 py-1 rounded-2xl text-[11px] font-semibold active:scale-95 transition-transform cursor-pointer ${
                isActive ? 'text-[#1B7A4E]' : 'text-[#6A7B72]'
              }`}
            >
              <Icon className="w-[21px] h-[21px]" />
              <span>{language === 'fr' ? item.shortFr : item.shortEn}</span>
              {item.badge !== undefined && (
                <span className="absolute top-0.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#1B7A4E] text-white text-[10px] font-bold flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* 5th Tab: Plus (opens clean drawer with secondary screens) */}
        <button
          onClick={() => {
            triggerIosHaptic('light');
            setMobileMenuOpen(true);
          }}
          className="relative flex flex-col items-center justify-center gap-0.5 min-w-[54px] min-h-[44px] px-2 py-1 rounded-2xl text-[11px] font-semibold text-[#6A7B72] active:scale-95 transition-transform cursor-pointer"
        >
          <LayoutGrid className="w-[21px] h-[21px]" />
          <span>{language === 'fr' ? 'Plus' : 'More'}</span>
        </button>
      </nav>

      {/* iPhone Safari Add-to-Home-Screen Guide */}
      <IosInstallBanner />

      {/* Global Toast */}
      {toast && (
        <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-6 right-4 lg:right-6 z-50 animate-fade-in">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-lg border text-sm font-semibold ${
              toast.tone === 'warning'
                ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                : toast.tone === 'info'
                ? 'bg-[#12372A] text-white border-[#1B7A4E]'
                : 'bg-[#1B7A4E] text-white border-[#156540]'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
};
