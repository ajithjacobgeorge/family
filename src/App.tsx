import React, { useState } from 'react';
import './index.css';
import { AppProvider, useAppStore } from './store';
import { SetupWizard } from './components/SetupWizard';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import { TreePage } from './pages/TreePage';
import { DirectoryPage } from './pages/DirectoryPage';
import { HistoryPage } from './pages/HistoryPage';
import { BranchesPage } from './pages/BranchesPage';
import { SettingsPage } from './pages/SettingsPage';

type Page = 'tree' | 'directory' | 'history' | 'branches' | 'settings';

const PAGE_TITLES: Record<Page, string> = {
  tree:      'Family Tree',
  directory: 'Directory',
  history:   'Heritage Chronicles',
  branches:  'Branches',
  settings:  'Settings',
};

function Shell() {
  const { state } = useAppStore();
  const [page, setPage] = useState<Page>('tree');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Loading state
  if (state.loading) {
    return (
      <div style={{
        height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 16,
      }}>
        <div style={{
          width: 48, height: 48,
          border: '3px solid var(--clr-border)',
          borderTopColor: 'var(--clr-accent-1)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <p className="text-muted">Loading Family Heritage Portal…</p>
      </div>
    );
  }

  // First launch — setup
  if (!state.settings?.isSetup) {
    return <SetupWizard />;
  }

  // Not authenticated
  if (state.authLevel === 'none') {
    return <LoginScreen />;
  }

  // Main app shell
  const renderPage = () => {
    switch (page) {
      case 'tree':      return <TreePage />;
      case 'directory': return <DirectoryPage />;
      case 'history':   return <HistoryPage />;
      case 'branches':  return <BranchesPage />;
      case 'settings':  return <SettingsPage />;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        currentPage={page}
        onNavigate={setPage}
        mobileOpen={sidebarOpen}
        onToggleMobile={() => setSidebarOpen(o => !o)}
      />
      <div className="main-content">
        {/* Top bar */}
        <div className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h2 style={{ fontSize: '1.05rem', fontFamily: 'var(--font-heading)', margin: 0 }}>
              {PAGE_TITLES[page]}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted">{state.settings?.familyName}</span>
          </div>
        </div>

        {/* Page content */}
        {page === 'tree'
          ? <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>{renderPage()}</div>
          : <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>{renderPage()}</div>
        }
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
