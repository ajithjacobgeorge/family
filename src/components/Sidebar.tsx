// Sidebar navigation component
import React from 'react';
import {
  TreePine, Users, BookOpen, FolderTree, Settings,
  LogOut, ShieldCheck, Eye, Menu, X, GitBranch
} from 'lucide-react';
import { useAppStore } from '../store';

type Page = 'tree' | 'directory' | 'history' | 'branches' | 'settings';

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}

const navItems: { id: Page; label: string; icon: React.ReactNode }[] = [
  { id: 'tree',      label: 'Family Tree',  icon: <TreePine size={18} /> },
  { id: 'directory', label: 'Directory',    icon: <Users size={18} /> },
  { id: 'history',   label: 'History',      icon: <BookOpen size={18} /> },
  { id: 'branches',  label: 'Branches',     icon: <GitBranch size={18} /> },
  { id: 'settings',  label: 'Settings',     icon: <Settings size={18} /> },
];

export function Sidebar({ currentPage, onNavigate, mobileOpen, onToggleMobile }: SidebarProps) {
  const { state, dispatch } = useAppStore();
  const isAdmin = state.authLevel === 'admin';

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: '#00000060', zIndex: 49 }}
          onClick={onToggleMobile}
        />
      )}

      <nav className={`sidebar${mobileOpen ? ' open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="flex items-center gap-3">
            <div style={{
              width: 36, height: 36,
              borderRadius: 'var(--r-md)',
              background: 'var(--clr-accent-grd)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}>
              <TreePine size={20} color="#1a1208" />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '0.95rem', fontWeight: 600, lineHeight: 1.2 }}>
                {state.settings?.familyName}
              </div>
              <div className="text-xs text-muted">Heritage Portal</div>
            </div>
            {/* Mobile close */}
            <button
              className="btn btn-ghost btn-icon"
              style={{ marginLeft: 'auto', display: 'none' }}
              id="sidebar-close"
              onClick={onToggleMobile}
              aria-label="Close sidebar"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Auth badge */}
        <div style={{ padding: '10px 16px 4px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 'var(--r-full)',
            fontSize: '0.72rem',
            fontWeight: 600,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            background: isAdmin ? '#d4a85318' : '#6c8ebf18',
            color: isAdmin ? 'var(--clr-accent-1)' : 'var(--branch-1)',
            border: `1px solid ${isAdmin ? '#d4a85340' : '#6c8ebf40'}`,
          }}>
            {isAdmin ? <ShieldCheck size={12} /> : <Eye size={12} />}
            {isAdmin ? 'Admin' : 'Viewer'}
          </div>
        </div>

        {/* Nav items */}
        <div className="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              className={`nav-item${currentPage === item.id ? ' active' : ''}`}
              onClick={() => { onNavigate(item.id); onToggleMobile(); }}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="sidebar-footer">
          <button
            id="nav-logout"
            className="nav-item"
            style={{ color: 'var(--txt-muted)' }}
            onClick={() => dispatch({ type: 'SET_AUTH', level: 'none' })}
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </nav>

      {/* Mobile top bar toggle */}
      <button
        id="sidebar-open"
        className="btn btn-ghost btn-icon"
        style={{ position: 'fixed', top: 14, left: 14, zIndex: 48, display: 'none' }}
        onClick={onToggleMobile}
        aria-label="Open sidebar"
      >
        <Menu size={20} />
      </button>

      <style>{`
        @media (max-width: 768px) {
          #sidebar-close { display: flex !important; }
          #sidebar-open  { display: flex !important; }
        }
      `}</style>
    </>
  );
}
