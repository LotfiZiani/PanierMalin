# How to Build & Install `PanierMalin.ipa` on Your iPhone (From Windows)

Because Apple's iOS compiler (`xcodebuild`) only runs on **macOS**, a Windows PC cannot compile `.ipa` binaries locally.
Instead, this project includes an automated **GitHub Actions macOS workflow** that builds `PanierMalin.ipa` in the cloud for free.

---

## Step 1 — Push this folder to GitHub
1. Create a new repository on [github.com](https://github.com/new) (e.g., `paniermalin`).
2. Inside `C:\Users\Admin\Downloads\NeatEatfree version`, open PowerShell and run:
   ```powershell
   git init
   git add .
   git commit -m "PanierMalin iOS ready"
   git branch -M main
   git remote add origin https://github.com/<YOUR-USERNAME>/paniermalin.git
   git push -u origin main
   ```

## Step 2 — Download `PanierMalin.ipa`
1. Open your GitHub repository → click the **Actions** tab.
2. Open the **`Build iPhone IPA (PanierMalin)`** run (it starts automatically on push, or click **Run workflow**).
3. Wait ~3–4 minutes for macOS Xcode to finish building.
4. Scroll to **Artifacts** at the bottom of the run and download **`PanierMalin-iOS-IPA`** → unzip to get **`PanierMalin.ipa`**.

## Step 3 — Install `PanierMalin.ipa` on Your iPhone from Windows (Free, No Apple Developer Account Needed)
1. Download **Sideloadly** (`sideloadly.io`) or **AltStore** (`altstore.io`) on your Windows PC.
2. Connect your iPhone via USB cable (and tap **Trust** on your iPhone).
3. Drag and drop **`PanierMalin.ipa`** into Sideloadly, enter your Apple ID, and click **Start**.
4. On your iPhone, go to **Réglages → Général → VPN et gestion de l’appareil** → trust your developer profile.
5. Open **PanierMalin** directly from your iPhone Home Screen — with native camera barcode scanning, GPS, and haptic feedback!

*(Note: For public App Store or TestFlight distribution without the 7-day free sideload refresh, open `ios/App/App.xcodeproj` in Xcode on a Mac with a paid Apple Developer account and click **Product → Archive**.)*
