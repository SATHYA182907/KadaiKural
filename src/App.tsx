import React from 'react';
import { MotionConfig } from 'framer-motion';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/Primitives';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { InsightsPage } from './pages/InsightsPage';
import { InventoryPage } from './pages/InventoryPage';
import { LandingPage } from './pages/LandingPage';
import { RemindersPage } from './pages/RemindersPage';
import { SalesPage } from './pages/SalesPage';
import { SettingsPage } from './pages/SettingsPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { UdhaarPage } from './pages/UdhaarPage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';
import { ShopProvider, useShop } from './store/ShopContext';

const AppRouter: React.FC = () => {
  const { activeView, toasts, dismissToast } = useShop();

  const renderPage = () => {
    switch (activeView) {
      case 'landing':
        return <LandingPage />;
      case 'auth':
        return <AuthPage />;
      case 'overview':
        return (
          <AppShell>
            <DashboardPage />
          </AppShell>
        );
      case 'voice':
        return (
          <AppShell>
            <VoiceAssistantPage />
          </AppShell>
        );
      case 'sales':
        return (
          <AppShell>
            <SalesPage />
          </AppShell>
        );
      case 'expenses':
        return (
          <AppShell>
            <ExpensesPage />
          </AppShell>
        );
      case 'udhaar':
        return (
          <AppShell>
            <UdhaarPage />
          </AppShell>
        );
      case 'inventory':
        return (
          <AppShell>
            <InventoryPage />
          </AppShell>
        );
      case 'suppliers':
        return (
          <AppShell>
            <SuppliersPage />
          </AppShell>
        );
      case 'reminders':
        return (
          <AppShell>
            <RemindersPage />
          </AppShell>
        );
      case 'insights':
        return (
          <AppShell>
            <InsightsPage />
          </AppShell>
        );
      case 'settings':
        return (
          <AppShell>
            <SettingsPage />
          </AppShell>
        );
      default:
        return <LandingPage />;
    }
  };

  return (
    <>
      {renderPage()}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ShopProvider>
        <AppRouter />
      </ShopProvider>
    </MotionConfig>
  );
}

export default App;
