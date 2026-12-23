import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  ImagePlus,
  Loader2,
  ScanBarcode,
  ShieldCheck,
  AlertTriangle,
  Store,
  TrendingDown,
  ShoppingBasket,
} from 'lucide-react';
import { SupermarketId } from '../types';
import { useApp } from '../context/AppContext';
import { SUPERMARKET_LIST, SUPERMARKETS } from '../data/frenchMarket';
import {
  fetchOpenPricesForBarcode,
  LiveOffProduct,
  RealOpenPriceEntry,
  searchOpenFoodFactsFrance,
} from '../services/frenchOpenApis';
import { NutriScorePill } from '../components/ProductBadge';
import { SupermarketLogo } from '../components/SupermarketLogo';
import { triggerIosHaptic } from '../utils/iosNative';

interface StoreOffer {
  storeId: SupermarketId;
  storeName: string;
  priceEur: number;
  isRealOpenPrice: boolean;
  observedInfo?: string;
}

function detectChainFromText(text: string): SupermarketId | null {
  const s = text.toLowerCase();
  if (s.includes('lidl')) return 'lidl';
  if (s.includes('leclerc')) return 'leclerc';
  if (s.includes('aldi')) return 'aldi';
  if (s.includes('carrefour')) return 'carrefour';
  if (s.includes('intermarch')) return 'intermarche';
  if (s.includes('auchan')) return 'auchan';
  if (s.includes('super u') || s.includes('hyper u') || s.includes('u express')) return 'superu';
  return null;
}

export const ScannerScreen: React.FC = () => {
  const { account, addLiveProductToShoppingList, setActiveScreen, showToast } = useApp();
  const prefs = account.preferences;

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualEan, setManualEan] = useState('');
  const [shelfPriceInput, setShelfPriceInput] = useState('');
  const [currentStoreId, setCurrentStoreId] = useState<SupermarketId>(
    prefs.usualSupermarkets[0] || 'carrefour'
  );

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scannedProduct, setScannedProduct] = useState<LiveOffProduct | null>(null);
  const [realPrices, setRealPrices] = useState<RealOpenPriceEntry[]>([]);
  const [offers, setOffers] = useState<StoreOffer[]>([]);
  const [addedToNextShop, setAddedToNextShop] = useState<SupermarketId | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // ignore stop errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const lookupBarcode = async (ean: string) => {
    const clean = ean.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    setAddedToNextShop(null);
    setManualEan(clean);

    try {
      const [products, openPrices] = await Promise.all([
        searchOpenFoodFactsFrance(clean),
        fetchOpenPricesForBarcode(clean),
      ]);

      if (products.length === 0) {
        setScannedProduct(null);
        setRealPrices([]);
        setOffers([]);
        setErrorMsg(`Aucun produit trouvé pour le code-barres ${clean} sur Open Food Facts France.`);
        return;
      }

      const prod = products[0];
      setScannedProduct(prod);
      setRealPrices(openPrices);
      triggerIosHaptic('success');

      // Build price comparison across all 7 French chains using real Open Prices first, then realistic estimates
      const realByChain = new Map<SupermarketId, RealOpenPriceEntry>();
      for (const rp of openPrices) {
        const cid = detectChainFromText(rp.storeName);
        if (cid && !realByChain.has(cid)) {
          realByChain.set(cid, rp);
        }
      }

      const referenceBase =
        openPrices.length > 0
          ? openPrices.reduce((s, p) => s + p.priceEur, 0) / openPrices.length
          : 2.89;

      const chainFactors: Record<SupermarketId, number> = {
        lidl: 0.91,
        leclerc: 0.93,
        aldi: 0.94,
        intermarche: 0.99,
        carrefour: 1.03,
        auchan: 1.04,
        superu: 1.02,
      };

      const builtOffers: StoreOffer[] = SUPERMARKET_LIST.map((store) => {
        const real = realByChain.get(store.id);
        if (real) {
          return {
            storeId: store.id,
            storeName: store.name,
            priceEur: Number(real.priceEur.toFixed(2)),
            isRealOpenPrice: true,
            observedInfo: `${real.storeCity}${real.date ? ` · ${real.date}` : ''}`,
          };
        }
        return {
          storeId: store.id,
          storeName: store.name,
          priceEur: Number((referenceBase * chainFactors[store.id]).toFixed(2)),
          isRealOpenPrice: false,
        };
      }).sort((a, b) => a.priceEur - b.priceEur);

      setOffers(builtOffers);
    } catch {
      setErrorMsg('Impossible de joindre Open Food Facts / Open Prices. Vérifiez votre connexion.');
    } finally {
      setLoading(false);
    }
  };

  const startLiveCamera = async () => {
    setCameraError(null);
    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
      setCameraError(
        'Sur iPhone, la caméra en direct nécessite HTTPS. Utilisez « Photo du code-barres » juste à côté — ça marche tout de suite en HTTP !'
      );
      return;
    }

    try {
      setCameraActive(true);
      await new Promise((r) => setTimeout(r, 80));
      const html5Qr = new Html5Qrcode('pm-barcode-reader', {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.CODE_128,
        ],
        verbose: false,
      });
      scannerRef.current = html5Qr;
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 130 } },
        async (decodedText) => {
          await stopCamera();
          lookupBarcode(decodedText);
        },
        () => {}
      );
    } catch {
      setCameraActive(false);
      setCameraError(
        'Accès caméra refusé ou indisponible. Utilisez « Photo du code-barres » ou tapez le code EAN.'
      );
    }
  };

  const handlePhotoScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError(null);
    setLoading(true);
    try {
      const tempQr = new Html5Qrcode('pm-file-scanner-hidden');
      const decoded = await tempQr.scanFile(file, false);
      tempQr.clear();
      await lookupBarcode(decoded);
    } catch {
      setLoading(false);
      setCameraError(
        'Code-barres illisible sur la photo. Rapprochez-vous bien à plat ou saisissez les chiffres sous le code-barres.'
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const cheapestOffer = offers[0] || null;
  const parsedShelfPrice = Number(shelfPriceInput.replace(',', '.'));
  const hasShelfPrice = !Number.isNaN(parsedShelfPrice) && parsedShelfPrice > 0;
  const currentStoreOffer = offers.find((o) => o.storeId === currentStoreId);
  const compareAgainst = hasShelfPrice ? parsedShelfPrice : currentStoreOffer?.priceEur;
  const savingsIfSwitch =
    cheapestOffer && compareAgainst
      ? Number((compareAgainst - cheapestOffer.priceEur).toFixed(2))
      : 0;
  const isCheaperElsewhere =
    Boolean(cheapestOffer) &&
    cheapestOffer.storeId !== currentStoreId &&
    savingsIfSwitch >= 0.05;

  const matchedAllergens = scannedProduct
    ? scannedProduct.allergens.filter((a) => prefs.allergies.includes(a))
    : [];

  const handleAddToNextShop = (targetStoreId: SupermarketId, targetPrice: number) => {
    if (!scannedProduct) return;
    const note =
      savingsIfSwitch > 0
        ? `Scanné · -${savingsIfSwitch.toFixed(2)} € chez ${SUPERMARKETS[targetStoreId].name}`
        : `Scanné pour ${SUPERMARKETS[targetStoreId].name} (${targetPrice.toFixed(2)} €)`;
    addLiveProductToShoppingList(scannedProduct, targetPrice, targetStoreId, note);
    setAddedToNextShop(targetStoreId);
    triggerIosHaptic('success');
    showToast(
      `Ajouté pour votre prochain passage chez ${SUPERMARKETS[targetStoreId].name} !`,
      'success'
    );
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Clean Focused Header */}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#12372A]">
          Scanner un code-barres
        </h1>
        <p className="text-xs sm:text-sm text-[#5A6B62] mt-1">
          Vérifiez si un produit est moins cher ailleurs et ajoutez-le à votre prochain magasin.
        </p>
      </div>

      {/* Hidden element required by html5-qrcode file decoder */}
      <div id="pm-file-scanner-hidden" className="hidden" />

      {/* Primary Scan Card */}
      <section className="card-premium p-5 space-y-4">
        {/* Camera viewfinder when active */}
        {cameraActive && (
          <div className="space-y-2">
            <div
              id="pm-barcode-reader"
              className="w-full rounded-2xl overflow-hidden border-2 border-[#1B7A4E] bg-black"
            />
            <button
              type="button"
              onClick={stopCamera}
              className="w-full py-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CameraOff className="w-4 h-4" /> Arrêter la caméra
            </button>
          </div>
        )}

        {/* Two big iPhone-friendly buttons: Live Camera + Photo Barcode */}
        {!cameraActive && (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={startLiveCamera}
              className="py-4 px-3 rounded-2xl bg-[#1B7A4E] hover:bg-[#156540] text-white font-bold text-sm flex flex-col items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-transform cursor-pointer"
            >
              <Camera className="w-6 h-6" />
              <span>Caméra en direct</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="py-4 px-3 rounded-2xl bg-[#E5F5EC] hover:bg-[#D5EEDF] text-[#125B38] font-bold text-sm flex flex-col items-center justify-center gap-1.5 border border-[#BCE5CE] active:scale-95 transition-transform cursor-pointer"
            >
              <ImagePlus className="w-6 h-6" />
              <span>Photo code-barres</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoScan}
              className="hidden"
            />
          </div>
        )}

        {cameraError && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {cameraError}
          </div>
        )}

        {/* Manual EAN Barcode Entry */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupBarcode(manualEan);
          }}
          className="flex gap-2"
        >
          <div className="flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#E2DACB]">
            <ScanBarcode className="w-4 h-4 text-[#6A7B72] shrink-0" />
            <input
              type="text"
              inputMode="numeric"
              value={manualEan}
              onChange={(e) => setManualEan(e.target.value)}
              placeholder="Ou saisissez le code-barres (ex: 3017620422003)"
              className="flex-1 bg-transparent text-sm focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-[#12372A] text-white text-xs font-bold shrink-0 cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Comparer'}
          </button>
        </form>

        {/* Quick Real French Barcodes for instant testing */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-[#6A7B72] font-semibold">Tester un vrai EAN :</span>
          {[
            { label: 'Nutella', ean: '3017620422003' },
            { label: 'Pâtes Barilla', ean: '8076800195057' },
            { label: 'Isla Délice Halal', ean: '3512690000019' },
          ].map((ex) => (
            <button
              key={ex.ean}
              type="button"
              onClick={() => lookupBarcode(ex.ean)}
              className="px-2.5 py-1 rounded-lg bg-[#F3EFE6] hover:bg-[#E5F5EC] text-[#12372A] font-semibold cursor-pointer"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </section>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Scanned Product Result & Cheaper Store Verdict */}
      {scannedProduct && cheapestOffer && (
        <div className="space-y-4 animate-fade-in">
          {/* Product Identity + Safety */}
          <section className="card-premium p-5 space-y-4">
            <div className="flex items-start gap-3.5">
              {scannedProduct.imageUrl ? (
                <img
                  src={scannedProduct.imageUrl}
                  alt={scannedProduct.name}
                  className="w-16 h-16 rounded-2xl object-contain bg-[#FAF8F3] border border-[#EAE4D7] shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[#F3EFE6] flex items-center justify-center text-xs font-bold text-[#5A6B62] shrink-0">
                  EAN
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display font-bold text-lg text-[#12372A] leading-snug">
                    {scannedProduct.name}
                  </h2>
                  <NutriScorePill score={scannedProduct.nutriScore} />
                </div>
                <div className="text-xs text-[#5A6B62]">
                  {scannedProduct.brand} · {scannedProduct.quantity} · EAN {scannedProduct.code}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {prefs.halal.enabled && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        scannedProduct.halalStatus === 'certified_halal'
                          ? 'bg-[#E5F5EC] text-[#125B38]'
                          : scannedProduct.halalStatus === 'halal_compatible'
                          ? 'bg-[#F3F7F4] text-[#355A47]'
                          : scannedProduct.halalStatus === 'needs_verification'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {scannedProduct.halalStatus === 'certified_halal'
                        ? `Certifié Halal (${scannedProduct.halalCertifier})`
                        : scannedProduct.halalStatus === 'halal_compatible'
                        ? 'Compatible Halal'
                        : scannedProduct.halalStatus === 'needs_verification'
                        ? 'À vérifier'
                        : 'Non Halal'}
                    </span>
                  )}
                  {matchedAllergens.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white">
                      <AlertTriangle className="w-3 h-3" />
                      Allergène : {matchedAllergens.join(', ')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Optional: Where am I right now & Shelf Price seen */}
            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#EFEAE0]">
              <div>
                <label className="block text-[11px] font-bold text-[#5A6B62] mb-1">
                  Je suis actuellement chez :
                </label>
                <select
                  value={currentStoreId}
                  onChange={(e) => setCurrentStoreId(e.target.value as SupermarketId)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-xs font-bold"
                >
                  {SUPERMARKET_LIST.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#5A6B62] mb-1">
                  Prix affiché en rayon (€)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={shelfPriceInput}
                  onChange={(e) => setShelfPriceInput(e.target.value)}
                  placeholder={currentStoreOffer ? `${currentStoreOffer.priceEur.toFixed(2)}` : 'Ex: 2.49'}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] text-xs font-bold"
                />
              </div>
            </div>
          </section>

          {/* BIG VERDICT CARD + 1-Tap "Add to Next Shop to Go" */}
          <section
            className={`rounded-[1.25rem] p-5 space-y-4 ${
              isCheaperElsewhere
                ? 'bg-[#173B2C] text-white'
                : 'bg-[#F1F8F3] border border-[#CBE4D4] text-[#12372A]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider ${
                    isCheaperElsewhere ? 'text-[#9BEEC0]' : 'text-[#156540]'
                  }`}
                >
                  <TrendingDown className="w-4 h-4" />
                  {isCheaperElsewhere ? 'Moins cher ailleurs !' : 'Meilleur prix détecté'}
                </div>
                <div className="font-display text-2xl font-bold mt-1">
                  {cheapestOffer.storeName} · {cheapestOffer.priceEur.toFixed(2)} €
                </div>
                <p
                  className={`text-xs mt-1 ${
                    isCheaperElsewhere ? 'text-white/85' : 'text-[#3E5C4D]'
                  }`}
                >
                  {isCheaperElsewhere
                    ? `Économisez ${savingsIfSwitch.toFixed(2)} € en l’achetant lors de votre prochain passage chez ${cheapestOffer.storeName}.`
                    : `C’est déjà le tarif le plus bas observé (${cheapestOffer.isRealOpenPrice ? 'prix réel Open Prices' : 'estimation France'}).`}
                </p>
              </div>
            </div>

            {addedToNextShop ? (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-white/15 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#9BEEC0]" />
                  Ajouté pour votre prochain passage chez {SUPERMARKETS[addedToNextShop].name}
                </span>
                <button
                  onClick={() => setActiveScreen('shopping-list')}
                  className="underline cursor-pointer"
                >
                  Voir ma liste
                </button>
              </div>
            ) : (
              <button
                onClick={() => handleAddToNextShop(cheapestOffer.storeId, cheapestOffer.priceEur)}
                className={`w-full py-3.5 px-4 rounded-xl font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-sm active:scale-98 transition-transform cursor-pointer ${
                  isCheaperElsewhere
                    ? 'bg-[#F6C86E] hover:bg-[#F3BD52] text-[#12372A]'
                    : 'bg-[#12372A] hover:bg-[#1B7A4E] text-white'
                }`}
              >
                <ShoppingBasket className="w-4 h-4" />
                {isCheaperElsewhere
                  ? `Ajouter au prochain magasin : ${cheapestOffer.storeName} (${cheapestOffer.priceEur.toFixed(2)} €)`
                  : `Ajouter à ma liste (${cheapestOffer.storeName})`}
              </button>
            )}
          </section>

          {/* Prices at Other Supermarkets */}
          <section className="card-premium p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#12372A]">
                Prix ailleurs ({realPrices.length > 0 ? `${realPrices.length} prix réels Open Prices` : 'estimations régionales'})
              </h3>
            </div>
            <div className="divide-y divide-[#F0EAE0]">
              {offers.map((offer, idx) => (
                <div
                  key={offer.storeId}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SupermarketLogo storeId={offer.storeId} size="sm" showName={false} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#12372A] flex items-center gap-1.5">
                        <span>{offer.storeName}</span>
                        {idx === 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-[#E5F5EC] text-[#125B38] text-[10px] font-extrabold">
                            Le moins cher
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#6A7B72]">
                        {offer.isRealOpenPrice
                          ? `Prix réel · ${offer.observedInfo}`
                          : 'Estimation France'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-display font-bold text-base text-[#12372A]">
                      {offer.priceEur.toFixed(2)} €
                    </span>
                    <button
                      onClick={() => handleAddToNextShop(offer.storeId, offer.priceEur)}
                      className="px-2.5 py-1 rounded-lg bg-[#F3EFE6] hover:bg-[#E5F5EC] text-[#12372A] text-[11px] font-bold cursor-pointer"
                    >
                      + Choisir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
