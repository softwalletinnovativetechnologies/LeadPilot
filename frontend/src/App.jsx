import React, { useState } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { store, logout } from './redux/store';
import { DashboardLayout } from './components/CommonComponents';
import { Login, Register, ForgotPassword, ResetPassword } from './pages/AuthPages';
import { TeamManagementPage } from './pages/TeamManagementPage';
import { UserProfilePage, SettingsPage } from './pages/ProfileSettingsPages';
import { SalesPipeline } from './pages/SalesPipelinePage';
import { 
  DashboardMain, LeadsPage, 
  ProposalsPage, CustomersPage, AnalyticsPage 
} from './pages/CrmPages';
import { AiSalesAssistantPage } from './pages/AiSalesAssistantPage';
import { TaskDashboardPage } from './pages/TaskDashboardPage';
import { WorkflowAutomationPage } from './pages/WorkflowAutomationPage';
import { RevenueForecastPage } from './pages/RevenueForecast/RevenueForecastPage';
import { Homepage, AiChatbotWidget } from './components/HomepageAndChatbot';

import { 
  SuperAdminLayout, SuperAdminOverview, SuperAdminOrganizations, 
  SuperAdminUsers, SuperAdminSubscriptions, SuperAdminAnalytics, SuperAdminAuditLogs 
} from './components/SuperAdminLayout';

export function AppContent() {
  const [authView, setAuthView] = useState('homepage'); // 'homepage' | 'login' | 'register' | 'forgot' | 'reset'
  const [activePage, setActivePage] = useState('dashboard');
  const [superAdminTab, setSuperAdminTab] = useState('overview');
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const user = useSelector((state) => state.auth.user);
  const organization = useSelector((state) => state.auth.organization);
  const dispatch = useDispatch();

  if (!isAuthenticated) {
    if (authView === 'register') {
      return <Register onSwitchToLogin={() => setAuthView('login')} />;
    }
    if (authView === 'login') {
      return (
        <Login 
          onSwitchToRegister={() => setAuthView('register')} 
          onSwitchToForgot={() => setAuthView('forgot')} 
        />
      );
    }
    if (authView === 'forgot') {
      return <ForgotPassword onSwitchToLogin={() => setAuthView('login')} onSwitchToReset={() => setAuthView('reset')} />;
    }
    if (authView === 'reset') {
      return <ResetPassword onSwitchToLogin={() => setAuthView('login')} />;
    }
    return (
      <Homepage 
        onNavigateLogin={() => setAuthView('login')}
        onNavigateRegister={() => setAuthView('register')}
      />
    );
  }

  const handleLogout = () => {
    dispatch(logout());
    setAuthView('homepage');
  };

  // If authenticated user is SUPER_ADMIN, render Super Admin Dashboard Layout + Chatbot
  if (user?.role === 'SUPER_ADMIN') {
    const renderSuperAdminTab = () => {
      switch (superAdminTab) {
        case 'overview': return <SuperAdminOverview />;
        case 'organizations': return <SuperAdminOrganizations />;
        case 'users': return <SuperAdminUsers />;
        case 'subscriptions': return <SuperAdminSubscriptions />;
        case 'analytics': return <SuperAdminAnalytics />;
        case 'audit': return <SuperAdminAuditLogs />;
        default: return <SuperAdminOverview />;
      }
    };

    return (
      <SuperAdminLayout 
        user={user} 
        onLogout={handleLogout}
        activeTab={superAdminTab}
        setActiveTab={setSuperAdminTab}
      >
        {renderSuperAdminTab()}
        <AiChatbotWidget />
      </SuperAdminLayout>
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard': return <DashboardMain />;
      case 'leads': return <LeadsPage />;
      case 'pipeline': return <SalesPipeline />;
      case 'revenue-forecast': return <RevenueForecastPage />;
      case 'workflows': return <WorkflowAutomationPage />;
      case 'tasks': return <TaskDashboardPage />;
      case 'proposals': return <ProposalsPage />;
      case 'ai-assistant': return <AiSalesAssistantPage />;
      case 'customers': return <CustomersPage />;
      case 'analytics': return <AnalyticsPage />;
      case 'team': return <TeamManagementPage />;
      case 'profile': return <UserProfilePage />;
      case 'settings': return <SettingsPage />;
      default: return <DashboardMain />;
    }
  };

  return (
    <DashboardLayout 
      activePage={activePage} 
      setActivePage={setActivePage} 
      user={user} 
      orgName={organization?.name || 'Softwallet Enterprise'}
      onLogout={handleLogout}
    >
      {renderPage()}
      <AiChatbotWidget />
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}


