import React, { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { ResqProvider } from './context/ResqContext';
import type { PageId } from './types';
import { DashboardPage } from './pages/DashboardPage';
import { EmergencyManagementPage } from './pages/EmergencyManagementPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { SupplyInventoryPage } from './pages/SupplyInventoryPage';
import { SupplierNetworkPage } from './pages/SupplierNetworkPage';
import { VehicleTrackingPage } from './pages/VehicleTrackingPage';
import { RoutePlanningPage } from './pages/RoutePlanningPage';
import { ReliefRequestsPage } from './pages/ReliefRequestsPage';
import { AiCommandCentrePage } from './pages/AiCommandCentrePage';
import { ReportsAnalyticsPage } from './pages/ReportsAnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';

function ResqWorkspace() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage onNavigate={setActivePage} />;
      case 'emergencies':
        return <EmergencyManagementPage />;
      case 'monitoring':
        return <LiveMonitoringPage />;
      case 'inventory':
        return <SupplyInventoryPage />;
      case 'suppliers':
        return <SupplierNetworkPage />;
      case 'vehicles':
        return <VehicleTrackingPage />;
      case 'routes':
        return <RoutePlanningPage />;
      case 'requests':
        return <ReliefRequestsPage />;
      case 'command':
        return <AiCommandCentrePage />;
      case 'reports':
        return <ReportsAnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return (
    <AppShell activePage={activePage} onNavigate={setActivePage}>
      {renderPage()}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ResqProvider>
        <ResqWorkspace />
      </ResqProvider>
    </ErrorBoundary>
  );
}
