# PanierMalin — Smart Grocery Shopping & Budget Saving App for France (with Halal Mode)

**PanierMalin** (*« Vos courses moins chères, vos repas meilleurs »*) is an original, grocery-first, budget-saving web application designed specifically for the French market. Recipes and meal planning exist to lower grocery bills, reuse ingredients, and reduce waste—never the other way around.

## Tech Stack & Architectural Choices

- **React 19 + TypeScript (Strict)**: Modular, strongly-typed domain models (`Product`, `StorePrice`, `Deal`, `UserAccount`, `HalalStatus`, `ShoppingTrip`) so dietary exclusions, Halal verification, and pricing math remain deterministic and bug-free.
- **Vite 6 + Tailwind CSS v4**: Fast builds and a custom editorial cream/forest-green design system (`#FAF8F3`, `#12372A`, `#1B7A4E`, `#D97706`) paired with `Fraunces` + `Plus Jakarta Sans` typography.
- **Recharts**: Interactive weekly budget vs. spend charts, cumulative savings curves, category donut charts, and supermarket savings comparisons.
- **Zero-Backend Local Persistence (`localStorage`)**: Multi-account switching, custom account creation, persistent preferences, shopping lists, meal plans, pantry stock, and shopping history work out-of-the-box without external credentials.
- **Bilingual FR / EN Support**: Built natively in French (€, French chains, French cities/postal codes, seasonal produce, French Halal certifiers AVS/Achahada/ARGML) with an instant FR/EN UI toggle.

## All 15 Implemented Screens

1. **Welcome & 7-Step Onboarding Questionnaire** (`OnboardingScreen.tsx`): Location (France postal code & regional price index), Shopping Habits, Budget & Household, Strict Allergies & Diets, Dedicated Halal Mode, Food Preferences.
2. **Personalized Home Dashboard** (`DashboardScreen.tsx`): Weekly budget progress, upcoming basket cost, proactive Shopping Day Assistant timeline, local deals, and affordable promo meals.
3. **Grocery Budget Overview & AI Optimizer** (`BudgetScreen.tsx`): Editable weekly/monthly budgets, interactive AI Budget Advisor Q&A, 1-click cheaper ingredient swaps, and anti-waste bulk-buy analyzer.
4. **Smart Shopping List** (`ShoppingListScreen.tsx`): Grouped by aisle, live budget meter, Single-Store vs. Smart 2-Store Split toggle, inline cheaper swap buttons, pantry drawer, and trip completion logging.
5. **Nearby Supermarkets & Deals** (`DealsScreen.tsx`): Carrefour, E.Leclerc, Lidl, Aldi, Intermarché, Auchan, Super U with distance, loyalty perks, watch alerts, and French seasonal produce.
6. **Grocery Price Comparison** (`PriceComparisonScreen.tsx`): Full basket ranking across all 7 French chains, optimal 2-store split savings, and product-by-product unit price (€/kg, €/L) comparator.
7. **Weekly Meal Planner** (`MealPlannerScreen.tsx`): 7-day planner with 1-click "Cheapest Promo Week" auto-fill, ingredient reuse anti-waste counter, and 1-click shopping list sync.
8. **Recipe Discovery** (`RecipesScreen.tsx`): Strictly filtered by allergies & Halal mode, with "Avec promos", "Avec mon placard", and "Petit prix" filters.
9. **Recipe Details** (`RecipeDetailScreen.tsx`): Cost per serving, toggleable cheaper ingredient swaps, Halal adaptation breakdown, pantry checkmarks, and 1-click add missing items.
10. **Halal Mode & Ingredient Verification** (`HalalModeScreen.tsx`): Dedicated Halal hub, interactive E-number & ingredient checker (E120, E441, E471, E422, alcohol, pork, rennet), and strict honest distinction between **Certifié Halal** (AVS, Achahada, ARGML) vs. **Compatible Halal**.
11. **Allergy & Dietary Preferences** (`AllergiesScreen.tsx`): Zero-compromise strict allergy exclusions, intolerances, diets, avoided/disliked foods, and live safety impact counts.
12. **Shopping History** (`HistoryScreen.tsx`): Chronological trip receipts, budget compliance badges, savings totals, and manual receipt logging.
13. **Spending & Savings Analytics** (`AnalyticsScreen.tsx`): Weekly spend vs. savings bars, cumulative savings area chart, category breakdown donut, and savings by supermarket chain.
14. **Notification Preferences & Deal Inbox** (`NotificationsScreen.tsx`): Watched products manager, minimum discount % slider, frequency controls, pre-shopping-day reminders, and non-spammy alert inbox.
15. **User Profile & Settings** (`ProfileSettingsScreen.tsx`): Multi-account switcher, create new account, edit city/supermarkets/shopping day, FR/EN toggle, JSON export, and demo reset.

## Transparency & Real French Supermarket Integration Roadmap

All prices and promotions in this build are clearly labeled as **realistic France demonstration data** (`Données démo France` badge in the top bar). The data layer (`src/data/products.ts` and `src/engines/pricingEngine.ts`) is structured to plug directly into live data sources without refactoring the UI:

1. **Open Food Facts API (France)**: Live barcode EAN scanning, Nutri-Score, allergens, and EU additive codes (`E120`, `E441`, `E471`, etc.).
2. **Open Prices API (Open Food Facts)**: Real crowdsourced French supermarket prices tied to OpenStreetMap store IDs and postal codes.
3. **Retail Drive / Affiliate Feeds**: Adapter layer on `StorePrice` for Carrefour, E.Leclerc, Intermarché, Auchan, and Super U Drive catalogs & weekly PDF flyers.
4. **Receipt OCR Pipeline**: Photo-to-`ShoppingTrip` ingestion to update local prices and actual monthly spending automatically.

## Running Locally

Double-click `start-app.bat` on Windows, or run:

```bash
npm install
npm run dev
```
