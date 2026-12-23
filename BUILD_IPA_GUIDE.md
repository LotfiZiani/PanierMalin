# Building PanierMalin on Your MacBook with Xcode

Your native iOS Xcode project (`ios/App/App.xcodeproj`) uses **Swift Package Manager (SPM)** — no CocoaPods needed!

## 1. Clone & Open in Xcode (MacBook Terminal)
```bash
git clone https://github.com/LotfiZiani/PanierMalin.git
cd PanierMalin
npm install
npm run ios:sync
npx cap open ios
```
*(Or simply run `bash scripts/mac-open-xcode.sh` after cloning.)*

## 2. Sign & Run Directly on Your iPhone (2 clicks in Xcode)
1. Plug your iPhone into your MacBook via USB (and tap **Trust** on your iPhone).
2. In Xcode, click **`App`** in the left sidebar → **`Signing & Capabilities`** tab.
3. Check **Automatically manage signing** and pick your **Team** (even a free personal Apple ID works!).
   - If Xcode says the bundle identifier `fr.paniermalin.app` is taken, change **Bundle Identifier** to something unique like `fr.lotfiziani.paniermalin`.
4. Select your iPhone in the top device picker and click the **Play (▶)** button!
5. First time on your iPhone: **Réglages → Général → VPN et gestion de l’appareil** → trust your Apple ID, then open **PanierMalin**.

## 3. Export a `.ipa` File in Xcode (Optional)
1. Select **Any iOS Device (arm64)** in Xcode's top device picker.
2. Menu bar: **Product → Archive**.
3. When the Organizer window opens, click **Distribute App** → **Debugging / Release Testing** (or **App Store Connect / TestFlight**) → **Export** to save `PanierMalin.ipa`.
