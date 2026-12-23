#!/usr/bin/env bash
set -e

echo "=== PanierMalin: Preparing iOS build for Xcode ==="
npm install
npm run build
npx cap sync ios

echo "=== Opening PanierMalin in Xcode ==="
npx cap open ios
