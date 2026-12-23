import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { initIosNativeShell } from './utils/iosNative';
import { Layout } from './components/Layout';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { ScannerScreen } from './screens/ScannerScreen';
import { BudgetScreen } from './screens/BudgetScreen';
import { ShoppingListScreen } from './screens/ShoppingListScreen';
import { DealsScreen } from './screens/DealsScreen';
import { PriceComparisonScreen } from './screens/PriceComparisonScreen';
import { MealPlannerScreen } from './screens/MealPlannerScreen';
import { RecipesScreen } from './screens/RecipesScreen';
import { RecipeDetailScreen } from './screens/RecipeDetailScreen';
import { HalalModeScreen } from './screens/HalalModeScreen';
import { AllergiesScreen } from './screens/AllergiesScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { AnalyticsScreen } from './screens/AnalyticsScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { ProfileSettingsScreen } from './screens/ProfileSettingsScreen';

const AppRouter: React.FC = () => {
  const { activeScreen } = useApp();

  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeScreen]);

  if (activeScreen === 'onboarding') {
    return <OnboardingScreen />;
  }

  return (
    <Layout>
      {activeScreen === 'dashboard' && <DashboardScreen />}
      {activeScreen === 'scanner' && <ScannerScreen />}
      {activeScreen === 'budget' && <BudgetScreen />}
      {activeScreen === 'shopping-list' && <ShoppingListScreen />}
      {activeScreen === 'deals' && <DealsScreen />}
      {activeScreen === 'price-comparison' && <PriceComparisonScreen />}
      {activeScreen === 'meal-planner' && <MealPlannerScreen />}
      {activeScreen === 'recipes' && <RecipesScreen />}
      {activeScreen === 'recipe-detail' && <RecipeDetailScreen />}
      {activeScreen === 'halal-mode' && <HalalModeScreen />}
      {activeScreen === 'allergies' && <AllergiesScreen />}
      {activeScreen === 'history' && <HistoryScreen />}
      {activeScreen === 'analytics' && <AnalyticsScreen />}
      {activeScreen === 'notifications' && <NotificationsScreen />}
      {activeScreen === 'settings' && <ProfileSettingsScreen />}
    </Layout>
  );
};

export const App: React.FC = () => {
  React.useEffect(() => {
    initIosNativeShell();
  }, []);

  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
};

export default App;
