import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  Compass,
  FileEdit,
  Hash,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  PenTool,
  Plus,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type { AppView } from '../types';
import { useApp } from '../context/AppContext';
import { FOUNDER_AVATAR_URL } from '../lib/constants';
import { CommandPalette } from './CommandPalette';

const NAV_GROUPS: {
  label: string;
  items: { id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }[];
}[] = [
  {
    label: 'Command Centre',
    items: [
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
      { id: 'calendar', label: 'Content Calendar', icon: Calendar },
      { id: 'creator', label: 'Post Creator', icon: FileEdit },
      { id: 'accounts', label: 'Social Accounts', icon: Link2 },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { id: 'captions', label: 'AI Caption Studio', icon: PenTool },
      { id: 'strategist', label: 'AI Strategist', icon: Compass },
      { id: 'hashtags', label: 'Hashtag Discovery', icon: Hash },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { id: 'team', label: 'Team & Approvals', icon: Users },
      { id: 'notifications', label: 'Notifications', icon: Bell },
      { id: 'settings', label: 'Settings & Setup', icon: Settings },
    ],
  },
];

const VIEW_TITLES: Record<AppView, string> = {
  dashboard: 'Command Centre',
  calendar: 'Content Calendar',
  creator: 'Post Creation Studio',
  accounts: 'Social Account Management',
  captions: 'AI Caption Generator',
  strategist: 'AI Content Strategist',
  hashtags: 'Hashtag Discovery',
  analytics: 'Performance Analytics',
  team: 'Team Collaboration',
  notifications: 'Notifications',
  settings: 'Settings & Documentation',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeView,
    setActiveView,
    workspaces,
    activeWorkspace,
    switchWorkspace,
    createWorkspace,
    currentUser,
    logOut,
    setMode,
    openAuthModal,
    unreadCount,
    setEditingPostId,
    setDraftHandoff,
    serverSyncEnabled,
  } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [newWsOpen, setNewWsOpen] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [newWsType, setNewWsType] = useState<'personal' | 'agency'>('agency');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNav = (id: AppView) => {
    setActiveView(id);
    setSidebarOpen(false);
  };

  const handleCreatePostShortcut = () => {
    setEditingPostId(null);
    setDraftHandoff(null);
    setActiveView('creator');
    setSidebarOpen(false);
  };

  const handleAddWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    createWorkspace(newWsName, newWsType, activeWorkspace.timezone);
    setNewWsName('');
    setNewWsOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#161615] text-[#F7F5F0]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#2A2926]">
        <button
          type="button"
          onClick={() => setMode('landing')}
          className="font-display text-lg font-medium tracking-tight text-[#F7F5F0] cursor-pointer whitespace-nowrap"
        >
          SOCIALPILOT
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1 text-[#A8A39A] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Workspace switcher */}
      <div className="px-4 py-4 border-b border-[#2A2926]">
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="ws-select" className="text-[11px] text-[#A8A39A]">
            Workspace
          </label>
          <button
            type="button"
            onClick={() => setNewWsOpen((v) => !v)}
            className="text-[11px] text-[#C7A77D] hover:text-[#F7F5F0] inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" /> New
          </button>
        </div>
        <select
          id="ws-select"
          value={activeWorkspace.id}
          onChange={(e) => switchWorkspace(e.target.value)}
          className="w-full px-3 py-2 text-xs font-medium bg-[#232321] border border-[#363430] text-[#F7F5F0] focus:outline-none focus:border-[#C7A77D]"
        >
          {workspaces.map((ws) => (
            <option key={ws.id} value={ws.id}>
              {ws.name} ({ws.type === 'agency' ? 'Agency' : 'Personal'})
            </option>
          ))}
        </select>

        {newWsOpen && (
          <form onSubmit={handleAddWorkspace} className="mt-3 space-y-2 pt-2 border-t border-[#2A2926]">
            <input
              type="text"
              value={newWsName}
              onChange={(e) => setNewWsName(e.target.value)}
              placeholder="Client or brand name"
              className="w-full px-2.5 py-1.5 text-xs bg-[#232321] border border-[#3A3834] text-[#F7F5F0] focus:outline-none focus:border-[#C7A77D]"
            />
            <div className="flex gap-1.5">
              <select
                value={newWsType}
                onChange={(e) => setNewWsType(e.target.value as 'personal' | 'agency')}
                className="flex-1 px-2 py-1.5 text-xs bg-[#232321] border border-[#3A3834] text-[#F7F5F0]"
              >
                <option value="agency">Agency</option>
                <option value="personal">Personal</option>
              </select>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium bg-[#8B6B43] text-white hover:bg-[#9C7A4E] cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-2 text-[11px] font-medium text-[#8C877E]">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-sm transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2A2926] text-[#F7F5F0] font-medium'
                          : 'text-[#BDB7AD] hover:text-[#F7F5F0] hover:bg-[#22211F]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C7A77D]' : 'text-[#8C877E]'}`} />
                        <span className="truncate whitespace-nowrap">{item.label}</span>
                      </span>
                      {item.id === 'notifications' && unreadCount > 0 && (
                        <span className="font-mono text-[11px] text-[#C7A77D] tabular-nums">
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Account footer */}
      <div className="p-4 border-t border-[#2A2926]">
        {currentUser ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={currentUser.avatarUrl || FOUNDER_AVATAR_URL}
                alt={currentUser.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 object-cover shrink-0 bg-[#2A2926]"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#F7F5F0] truncate">{currentUser.name}</p>
                <p className="text-[11px] text-[#8C877E] truncate">{currentUser.roleTitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logOut}
              title="Sign out"
              className="p-1.5 text-[#A8A39A] hover:text-white cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => openAuthModal('signup')}
            className="w-full py-2 text-xs font-medium border border-[#3E3C37] text-[#F7F5F0] hover:border-[#C7A77D] transition-colors cursor-pointer"
          >
            Sign In / Save Account
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F5F0] text-[#1A1918]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile slide-over */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shrink-0 shadow-xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-[#161615]/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#F7F5F0]/95 backdrop-blur-sm border-b border-[#E2DED6] px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 text-[#1A1918] hover:bg-[#EFECE6] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-[#7B7872] truncate">
                {activeWorkspace.name} · {activeWorkspace.timezone} ·{' '}
                {serverSyncEnabled ? 'Server Synced' : 'Local Preview'}
              </p>
              <h1 className="font-display text-lg md:text-xl font-normal text-[#1A1918] truncate leading-tight">
                {VIEW_TITLES[activeView]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 text-xs text-[#5A5854] border border-[#E2DED6] bg-[#FCFBFA] hover:border-[#1A1918] cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Quick Jump</span>
              <span className="font-mono text-[10px] text-[#7B7872] ml-1">⌘K</span>
            </button>
            <button
              type="button"
              onClick={() => handleNav('notifications')}
              aria-label="Notifications"
              className="relative p-2 text-[#5A5854] hover:text-[#1A1918] hover:bg-[#EFECE6] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 font-mono text-[10px] font-medium bg-[#8B6B43] text-white px-1 min-w-[16px] text-center">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={handleCreatePostShortcut}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              New Post
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-[1360px] w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
