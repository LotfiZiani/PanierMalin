# PanierMalin — iPhone (iOS) Deployment Guide

PanierMalin is now ported for iPhone in **two ways**:

---

## Option A — Install on Your iPhone Right Now (No Mac Required)

PanierMalin includes a full **iOS Standalone PWA** configuration (`apple-mobile-web-app-capable`, Dynamic Island/notch safe-area insets, frosted iOS bottom tab bar, 16px no-zoom inputs, and 180×180 Apple Touch Icon).

1. Start the LAN dev server on your Windows PC:
   ```bash
   npm run dev:iphone
   ```
2. Make sure your **iPhone is on the same Wi-Fi** as your PC.
3. Open **Safari** on your iPhone and visit `http://<YOUR-PC-IP>:5173` (for example `http://192.168.1.25:5173`).
4. Tap the **Share** button (`↑`) → **Sur l’écran d’accueil** (*Add to Home Screen*) → **Ajouter**.
5. Launch **PanierMalin** from your iPhone Home Screen — it opens full-screen like a native iOS app!

---

## Option B — Native iOS App Store / TestFlight Build (Capacitor Xcode Project)

A real native iOS project has been generated in `ios/App/` with native Capacitor plugins:
- `@capacitor/haptics` (tactile iPhone haptic feedback on navigation)
- `@capacitor/status-bar` (native iOS status bar integration)
- `@capacitor/geolocation` (native iOS GPS for finding real French supermarkets)

### After making any web changes:
```bash
npm run ios:sync
```

### To build & run on a real iPhone or submit to TestFlight / App Store:
Because Apple requires **Xcode on macOS** to sign and compile `.ipa` binaries:
1. Copy/push this repository to a Mac (or use a free macOS cloud runner like **GitHub Actions `macos-latest`** or **Codemagic**).
2. Run:
   ```bash
   npm install
   npm run ios:sync
   npx cap open ios
   ```
3. In **Xcode**:
   - Select your Apple Developer Team under **Signing & Capabilities**.
   - Ensure `NSLocationWhenInUseUsageDescription` is set in `ios/App/App/Info.plist` (e.g., *"PanierMalin utilise votre position pour trouver les supermarchés et promotions les plus proches en France."*).
   - Connect your iPhone via USB and click **Run (▶)**, or choose **Product → Archive** to upload to **TestFlight / App Store Connect**.
