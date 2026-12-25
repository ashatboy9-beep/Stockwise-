/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { AccountsView } from './components/AccountsView';
import { CaptionStudioView } from './components/CaptionStudioView';
import { PostCreatorView } from './components/PostCreatorView';
import { CalendarView } from './components/CalendarView';
import { AnalyticsView } from './components/AnalyticsView';
import { HashtagView } from './components/HashtagView';
import { StrategistView } from './components/StrategistView';
import { TeamView } from './components/TeamView';
import { NotificationsView } from './components/NotificationsView';
import { SettingsView } from './components/SettingsView';

const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 text-xs border shadow-md animate-fade-in ${
            t.tone === 'warning'
              ? 'bg-[#9A3B32] text-white border-[#9A3B32]'
              : t.tone === 'success'
              ? 'bg-[#161615] text-[#F7F5F0] border-[#8B6B43]'
              : 'bg-[#FCFBFA] text-[#1A1918] border-[#CBC5BA]'
          }`}
        >
          <span>{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

const MainRouter: React.FC = () => {
  const { mode, activeView } = useApp();

  if (mode === 'landing') {
    return (
      <>
        <LandingPage />
        <AuthModal />
        <ToastStack />
      </>
    );
  }

  let viewNode: React.ReactNode;
  switch (activeView) {
    case 'dashboard':
      viewNode = <DashboardView />;
      break;
    case 'accounts':
      viewNode = <AccountsView />;
      break;
    case 'captions':
      viewNode = <CaptionStudioView />;
      break;
    case 'creator':
      viewNode = <PostCreatorView />;
      break;
    case 'calendar':
      viewNode = <CalendarView />;
      break;
    case 'analytics':
      viewNode = <AnalyticsView />;
      break;
    case 'hashtags':
      viewNode = <HashtagView />;
      break;
    case 'strategist':
      viewNode = <StrategistView />;
      break;
    case 'team':
      viewNode = <TeamView />;
      break;
    case 'notifications':
      viewNode = <NotificationsView />;
      break;
    case 'settings':
      viewNode = <SettingsView />;
      break;
    default:
      viewNode = <DashboardView />;
  }

  return (
    <>
      <AppShell>{viewNode}</AppShell>
      <AuthModal />
      <ToastStack />
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
