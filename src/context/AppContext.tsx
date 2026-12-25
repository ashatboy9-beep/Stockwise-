import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  AppView,
  BillingStatus,
  CaptionDraftHandoff,
  HashtagCollection,
  LocalUserAccount,
  MemberRole,
  NotificationItem,
  NotificationPreferences,
  PlatformId,
  PlatformIntegrationStatus,
  PostStatus,
  ServerHealthStatus,
  SocialPost,
  StrategistSavedEntry,
  TeamMember,
  TeamTask,
  Workspace,
  WorkspaceType,
} from '../types';
import {
  FOUNDER_AVATAR_URL,
  INITIAL_HASHTAG_COLLECTIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_POSTS,
  INITIAL_TASKS,
  INITIAL_TEAM_MEMBERS,
  INITIAL_WORKSPACES,
} from '../lib/constants';
import { generateSaltHex, hashPassword, verifyPassword } from '../lib/crypto';
import { triggerDownload } from '../lib/export';

const STORAGE_KEY = 'socialpilot_state_v1';

interface PersistedState {
  users: LocalUserAccount[];
  activeUserId: string | null;
  workspaces: Workspace[];
  activeWorkspaceId: string;
  posts: SocialPost[];
  hashtagCollections: HashtagCollection[];
  favouriteTags: string[];
  teamMembers: TeamMember[];
  tasks: TeamTask[];
  notifications: NotificationItem[];
  notificationPrefs: NotificationPreferences;
  strategistHistory: StrategistSavedEntry[];
}

const DEFAULT_PREFS: NotificationPreferences = {
  upcomingPosts: true,
  publishingIssues: true,
  teamApprovals: true,
  connectionAlerts: true,
  weeklyDigest: false,
};

function defaultState(): PersistedState {
  return {
    users: [],
    activeUserId: null,
    workspaces: INITIAL_WORKSPACES,
    activeWorkspaceId: INITIAL_WORKSPACES[0].id,
    posts: INITIAL_POSTS,
    hashtagCollections: INITIAL_HASHTAG_COLLECTIONS,
    favouriteTags: ['#EditorialDesign', '#ContentStrategy', '#CreativeStudio', '#BrandDirection'],
    teamMembers: INITIAL_TEAM_MEMBERS,
    tasks: INITIAL_TASKS,
    notifications: INITIAL_NOTIFICATIONS,
    notificationPrefs: DEFAULT_PREFS,
    strategistHistory: [],
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const fallback = defaultState();
      return {
        users: Array.isArray(parsed.users) ? parsed.users : fallback.users,
        activeUserId: typeof parsed.activeUserId === 'string' ? parsed.activeUserId : null,
        workspaces:
          Array.isArray(parsed.workspaces) && parsed.workspaces.length > 0
            ? parsed.workspaces
            : fallback.workspaces,
        activeWorkspaceId:
          typeof parsed.activeWorkspaceId === 'string'
            ? parsed.activeWorkspaceId
            : fallback.activeWorkspaceId,
        posts: Array.isArray(parsed.posts) ? parsed.posts : fallback.posts,
        hashtagCollections: Array.isArray(parsed.hashtagCollections)
          ? parsed.hashtagCollections
          : fallback.hashtagCollections,
        favouriteTags: Array.isArray(parsed.favouriteTags)
          ? parsed.favouriteTags
          : fallback.favouriteTags,
        teamMembers: Array.isArray(parsed.teamMembers)
          ? parsed.teamMembers
          : fallback.teamMembers,
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : fallback.tasks,
        notifications: Array.isArray(parsed.notifications)
          ? parsed.notifications
          : fallback.notifications,
        notificationPrefs: parsed.notificationPrefs
          ? { ...DEFAULT_PREFS, ...parsed.notificationPrefs }
          : DEFAULT_PREFS,
        strategistHistory: Array.isArray(parsed.strategistHistory)
          ? parsed.strategistHistory
          : [],
      };
    }
  } catch {
    // Fallback to initial defaults
  }
  return defaultState();
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

interface AppContextValue {
  mode: 'landing' | 'app';
  setMode: (mode: 'landing' | 'app') => void;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  authModalOpen: boolean;
  authModalTab: 'login' | 'signup' | 'recover';
  openAuthModal: (tab?: 'login' | 'signup' | 'recover') => void;
  closeAuthModal: () => void;

  // Auth (server-backed scrypt + in-memory Bearer token)
  currentUser: LocalUserAccount | null;
  authToken: string | null;
  serverSyncEnabled: boolean;
  lastSyncedAt: string | null;
  signUp: (params: {
    name: string;
    email: string;
    password: string;
    workspaceName: string;
    workspaceType: WorkspaceType;
  }) => Promise<{ ok: boolean; error?: string }>;
  logIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logOut: () => void;
  resetPasswordLocal: (email: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  enterDemoWorkspace: () => void;
  updateProfile: (updates: Partial<Pick<LocalUserAccount, 'name' | 'roleTitle' | 'bio' | 'avatarUrl'>>) => void;

  // Workspaces
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  switchWorkspace: (workspaceId: string) => void;
  createWorkspace: (name: string, type: WorkspaceType, timezone: string) => void;
  updateWorkspace: (workspaceId: string, updates: Partial<Workspace>) => void;

  // Posts & Calendar
  posts: SocialPost[];
  allPosts: SocialPost[];
  createPost: (input: Omit<SocialPost, 'id' | 'workspaceId' | 'createdAt' | 'updatedAt' | 'approvalComments'>) => SocialPost;
  updatePost: (postId: string, updates: Partial<SocialPost>) => void;
  deletePost: (postId: string) => void;
  movePostDate: (postId: string, newDate: string) => void;
  addApprovalAction: (
    postId: string,
    action: 'comment' | 'approved' | 'rejected' | 'requested_changes',
    message: string
  ) => void;
  editingPostId: string | null;
  setEditingPostId: (id: string | null) => void;
  draftHandoff: CaptionDraftHandoff | null;
  setDraftHandoff: (handoff: CaptionDraftHandoff | null) => void;

  // Hashtags
  hashtagCollections: HashtagCollection[];
  favouriteTags: string[];
  toggleFavouriteTag: (tag: string) => void;
  createHashtagCollection: (name: string, description: string, tags: string[]) => void;
  updateHashtagCollection: (id: string, updates: Partial<HashtagCollection>) => void;
  deleteHashtagCollection: (id: string) => void;

  // Team & Tasks
  teamMembers: TeamMember[];
  inviteMember: (name: string, email: string, role: MemberRole) => void;
  updateMemberRole: (id: string, role: MemberRole) => void;
  removeMember: (id: string) => void;
  tasks: TeamTask[];
  createTask: (title: string, assigneeName: string, dueDate: string, platform: PlatformId) => void;
  updateTaskStatus: (id: string, status: TeamTask['status']) => void;
  deleteTask: (id: string) => void;

  // Notifications
  notifications: NotificationItem[];
  unreadCount: number;
  markNotificationRead: (id: string, read?: boolean) => void;
  markAllNotificationsRead: () => void;
  addNotification: (category: NotificationItem['category'], title: string, body: string) => void;
  notificationPrefs: NotificationPreferences;
  updateNotificationPrefs: (updates: Partial<NotificationPreferences>) => void;

  // Strategist History
  strategistHistory: StrategistSavedEntry[];
  saveStrategistEntry: (entry: Omit<StrategistSavedEntry, 'id' | 'workspaceId' | 'createdAt'>) => void;
  deleteStrategistEntry: (id: string) => void;

  // Server Integration, Health & Billing
  geminiConfigured: boolean | null;
  serverHealth: ServerHealthStatus | null;
  billingStatus: BillingStatus | null;
  integrations: PlatformIntegrationStatus[];
  refreshServerStatus: () => Promise<void>;
  startStripeCheckout: (
    plan: 'creator' | 'growth' | 'agency',
    interval: 'monthly' | 'annual'
  ) => Promise<{ ok: boolean; error?: string; missingEnv?: string[] }>;
  startOAuthConnect: (platform: PlatformId) => Promise<{ ok: boolean; error?: string }>;
  disconnectOAuth: (platform: PlatformId) => Promise<void>;

  // Backup / Restore
  exportWorkspaceBackup: () => void;
  importWorkspaceBackup: (file: File) => Promise<{ ok: boolean; error?: string }>;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  clearLocalData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [mode, setMode] = useState<'landing' | 'app'>('landing');
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'signup' | 'recover'>('signup');
  const [authToken, setAuthToken] = useState<string | null>(null); // In-memory only (never localStorage)
  const [serverUser, setServerUser] = useState<LocalUserAccount | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [draftHandoff, setDraftHandoff] = useState<CaptionDraftHandoff | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [serverHealth, setServerHealth] = useState<ServerHealthStatus | null>(null);
  const [billingStatus, setBillingStatus] = useState<BillingStatus | null>(null);
  const [integrations, setIntegrations] = useState<PlatformIntegrationStatus[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const syncTimerRef = useRef<number | null>(null);

  // Local browser persistence for preview & instant UX
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota exceeded
    }
  }, [state]);

  // Debounced server-side database sync when authenticated via Bearer token
  useEffect(() => {
    if (!authToken) return;
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/workspace', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            workspaces: state.workspaces,
            activeWorkspaceId: state.activeWorkspaceId,
            posts: state.posts,
            hashtagCollections: state.hashtagCollections,
            favouriteTags: state.favouriteTags,
            teamMembers: state.teamMembers,
            tasks: state.tasks,
            notifications: state.notifications,
            notificationPrefs: state.notificationPrefs,
            strategistHistory: state.strategistHistory,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { updatedAt?: string };
          if (data.updatedAt) setLastSyncedAt(data.updatedAt);
        }
      } catch {
        // Silent retry on next state change
      }
    }, 800);
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [
    authToken,
    state.workspaces,
    state.activeWorkspaceId,
    state.posts,
    state.hashtagCollections,
    state.favouriteTags,
    state.teamMembers,
    state.tasks,
    state.notifications,
    state.notificationPrefs,
    state.strategistHistory,
  ]);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshServerStatus = useCallback(async () => {
    const headers: HeadersInit = authToken ? { Authorization: `Bearer ${authToken}` } : {};
    try {
      const [healthRes, intRes, billRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/integrations/status', { headers }),
        fetch('/api/billing/status', { headers }),
      ]);
      if (healthRes.ok) {
        const health = (await healthRes.json()) as ServerHealthStatus;
        setServerHealth(health);
        setGeminiConfigured(Boolean(health.geminiConfigured));
      }
      if (intRes.ok) {
        const data = await intRes.json();
        if (Array.isArray(data.platforms)) setIntegrations(data.platforms);
      }
      if (billRes.ok) {
        setBillingStatus((await billRes.json()) as BillingStatus);
      }
    } catch {
      setGeminiConfigured(false);
    }
  }, [authToken]);

  useEffect(() => {
    void refreshServerStatus();
  }, [refreshServerStatus]);

  const currentUser =
    serverUser || state.users.find((u) => u.id === state.activeUserId) || null;

  const activeWorkspace =
    state.workspaces.find((w) => w.id === state.activeWorkspaceId) || state.workspaces[0];

  const openAuthModal = useCallback((tab: 'login' | 'signup' | 'recover' = 'signup') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const signUp = useCallback(
    async ({
      name,
      email,
      password,
      workspaceName,
      workspaceType,
    }: {
      name: string;
      email: string;
      password: string;
      workspaceName: string;
      workspaceType: WorkspaceType;
    }) => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!name.trim() || !normalizedEmail.includes('@') || password.length < 6) {
        return { ok: false, error: 'Enter your name, a valid email, and a password of at least 6 characters.' };
      }

      // Register directly on the real Express backend with scrypt hashing
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), email: normalizedEmail, password, workspaceName, workspaceType }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Could not register account.' };
        }
        const wsId = (data.workspaceId as string) || `ws-${Date.now()}`;
        const newWorkspace: Workspace = {
          id: wsId,
          name: workspaceName.trim() || (workspaceType === 'agency' ? 'My Agency' : 'My Workspace'),
          type: workspaceType,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          plan: workspaceType === 'agency' ? 'agency' : 'creator',
          brandVoice: 'Clear, observant, human-first editorial voice.',
        };
        const apiUser: LocalUserAccount = {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          roleTitle: data.user.roleTitle,
          bio: data.user.bio || '',
          avatarUrl: data.user.avatarUrl || FOUNDER_AVATAR_URL,
          passwordHash: '',
          passwordSalt: '',
          defaultWorkspaceId: wsId,
          createdAt: data.user.createdAt,
        };
        const ownerMember: TeamMember = {
          id: `tm-${Date.now()}`,
          workspaceId: wsId,
          name: apiUser.name,
          email: apiUser.email,
          role: 'Owner',
          status: 'Active',
          avatarInitials: apiUser.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase(),
          joinedAt: new Date().toISOString().slice(0, 10),
        };
        setAuthToken(data.token as string);
        setServerUser(apiUser);
        setState((prev) => ({
          ...prev,
          activeUserId: apiUser.id,
          workspaces: [newWorkspace, ...prev.workspaces],
          activeWorkspaceId: wsId,
          teamMembers: [ownerMember, ...prev.teamMembers],
          notifications: [
            {
              id: `n-${Date.now()}`,
              workspaceId: wsId,
              category: 'connection',
              title: 'Server-backed account created',
              body: 'Your account uses scrypt hashing and syncs workspace data directly to the SOCIALPILOT server database.',
              createdAt: new Date().toISOString(),
              read: false,
            },
            ...prev.notifications,
          ],
        }));
        setAuthModalOpen(false);
        setMode('app');
        setActiveView('dashboard');
        pushToast(`Welcome, ${apiUser.name}. Server-backed workspace ready.`, 'success');
        return { ok: true };
      } catch {
        // Fallback offline local registration only if server unreachable
        const salt = generateSaltHex();
        const hash = await hashPassword(password, salt);
        const wsId = `ws-${Date.now()}`;
        const userId = `usr-${Date.now()}`;
        const localUser: LocalUserAccount = {
          id: userId,
          name: name.trim(),
          email: normalizedEmail,
          roleTitle: workspaceType === 'agency' ? 'Agency Founder' : 'Creator',
          bio: '',
          avatarUrl: FOUNDER_AVATAR_URL,
          passwordHash: hash,
          passwordSalt: salt,
          defaultWorkspaceId: wsId,
          createdAt: new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          users: [...prev.users, localUser],
          activeUserId: userId,
          activeWorkspaceId: wsId,
        }));
        setAuthModalOpen(false);
        setMode('app');
        return { ok: true };
      }
    },
    [pushToast]
  );

  const logIn = useCallback(
    async (email: string, password: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: normalizedEmail, password }),
        });
        const data = await res.json();
        if (res.ok && data.token && data.user) {
          const token = data.token as string;
          const apiUser: LocalUserAccount = {
            id: data.user.id,
            name: data.user.name,
            email: data.user.email,
            roleTitle: data.user.roleTitle,
            bio: data.user.bio || '',
            avatarUrl: data.user.avatarUrl || FOUNDER_AVATAR_URL,
            passwordHash: '',
            passwordSalt: '',
            defaultWorkspaceId: data.user.defaultWorkspaceId,
            createdAt: data.user.createdAt,
          };
          setAuthToken(token);
          setServerUser(apiUser);

          // Pull saved workspace snapshot from server DB
          const wsRes = await fetch('/api/workspace', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (wsRes.ok) {
            const wsData = await wsRes.json();
            if (wsData.snapshot) {
              const s = wsData.snapshot;
              setState((prev) => ({
                ...prev,
                activeUserId: apiUser.id,
                workspaces: Array.isArray(s.workspaces) && s.workspaces.length > 0 ? s.workspaces : prev.workspaces,
                activeWorkspaceId: s.activeWorkspaceId || prev.activeWorkspaceId,
                posts: Array.isArray(s.posts) ? s.posts : prev.posts,
                hashtagCollections: Array.isArray(s.hashtagCollections) ? s.hashtagCollections : prev.hashtagCollections,
                favouriteTags: Array.isArray(s.favouriteTags) ? s.favouriteTags : prev.favouriteTags,
                teamMembers: Array.isArray(s.teamMembers) ? s.teamMembers : prev.teamMembers,
                tasks: Array.isArray(s.tasks) ? s.tasks : prev.tasks,
                notifications: Array.isArray(s.notifications) ? s.notifications : prev.notifications,
                notificationPrefs: s.notificationPrefs ? { ...DEFAULT_PREFS, ...s.notificationPrefs } : prev.notificationPrefs,
                strategistHistory: Array.isArray(s.strategistHistory) ? s.strategistHistory : prev.strategistHistory,
              }));
              setLastSyncedAt(s.updatedAt || null);
            }
          }

          setAuthModalOpen(false);
          setMode('app');
          setActiveView('dashboard');
          pushToast(`Signed in as ${apiUser.name} (server synced).`, 'success');
          return { ok: true };
        }
        if (res.status === 401) {
          // Check legacy local browser user as convenience
          const localUser = state.users.find((u) => u.email.toLowerCase() === normalizedEmail);
          if (localUser && (await verifyPassword(password, localUser.passwordSalt, localUser.passwordHash))) {
            setState((prev) => ({ ...prev, activeUserId: localUser.id }));
            setAuthModalOpen(false);
            setMode('app');
            setActiveView('dashboard');
            pushToast(`Signed in locally as ${localUser.name}.`, 'info');
            return { ok: true };
          }
          return { ok: false, error: data.error || 'Invalid email or password.' };
        }
        return { ok: false, error: data.error || 'Could not sign in.' };
      } catch {
        return { ok: false, error: 'Unable to reach authentication server.' };
      }
    },
    [state.users, pushToast]
  );

  const resetPasswordLocal = useCallback(
    async (email: string, newPassword: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      const user = state.users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (!user) {
        return {
          ok: false,
          error:
            'Password recovery for server accounts requires email transport (SMTP / Resend) configured in production. No matching local-only account found.',
        };
      }
      if (newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }
      const salt = generateSaltHex();
      const hash = await hashPassword(newPassword, salt);
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === user.id ? { ...u, passwordSalt: salt, passwordHash: hash } : u
        ),
      }));
      pushToast('Local password updated.', 'success');
      return { ok: true };
    },
    [state.users, pushToast]
  );

  const logOut = useCallback(() => {
    if (authToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => undefined);
    }
    setAuthToken(null);
    setServerUser(null);
    setLastSyncedAt(null);
    setState((prev) => ({ ...prev, activeUserId: null }));
    setMode('landing');
    pushToast('Signed out.', 'info');
  }, [authToken, pushToast]);

  const enterDemoWorkspace = useCallback(() => {
    setAuthModalOpen(false);
    setMode('app');
    setActiveView('dashboard');
    pushToast('Opened workspace preview with clearly labelled sample data.', 'info');
  }, [pushToast]);

  const updateProfile = useCallback(
    async (updates: Partial<Pick<LocalUserAccount, 'name' | 'roleTitle' | 'bio' | 'avatarUrl'>>) => {
      if (authToken && serverUser) {
        try {
          const res = await fetch('/api/auth/profile', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify(updates),
          });
          if (res.ok) {
            const data = await res.json();
            setServerUser((prev) => (prev ? { ...prev, ...data.user } : prev));
            pushToast('Profile saved to server.', 'success');
            return;
          }
        } catch {
          pushToast('Could not save profile to server.', 'warning');
          return;
        }
      }
      if (!state.activeUserId) {
        pushToast('Sign in or create an account to save profile changes.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === prev.activeUserId ? { ...u, ...updates } : u)),
      }));
      pushToast('Profile settings saved.', 'success');
    },
    [authToken, serverUser, state.activeUserId, pushToast]
  );

  const startStripeCheckout = useCallback(
    async (plan: 'creator' | 'growth' | 'agency', interval: 'monthly' | 'annual') => {
      if (!authToken) {
        openAuthModal('signup');
        return { ok: false, error: 'Create or sign into an account before starting checkout.' };
      }
      try {
        const res = await fetch('/api/billing/create-checkout-session', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ plan, interval }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error, missingEnv: data.missingEnv };
        }
        if (data.url && typeof data.url === 'string' && data.url.startsWith('https://checkout.stripe.com')) {
          window.location.assign(data.url);
          return { ok: true };
        }
        return { ok: false, error: 'Unexpected checkout response.' };
      } catch {
        return { ok: false, error: 'Network error while initiating Stripe checkout.' };
      }
    },
    [authToken, openAuthModal]
  );

  const startOAuthConnect = useCallback(
    async (platform: PlatformId) => {
      if (!authToken) {
        openAuthModal('signup');
        return { ok: false, error: 'Sign into a server-backed account first to connect OAuth channels.' };
      }
      try {
        const res = await fetch(`/api/oauth/${platform}/start`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'OAuth credentials not configured on server.' };
        }
        if (data.authorizationUrl && typeof data.authorizationUrl === 'string') {
          window.location.assign(data.authorizationUrl);
          return { ok: true };
        }
        return { ok: false, error: 'No authorization URL returned.' };
      } catch {
        return { ok: false, error: 'Network error contacting OAuth endpoint.' };
      }
    },
    [authToken, openAuthModal]
  );

  const disconnectOAuth = useCallback(
    async (platform: PlatformId) => {
      if (!authToken) return;
      await fetch(`/api/oauth/${platform}/disconnect`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      await refreshServerStatus();
      pushToast(`Disconnected ${platform}.`, 'info');
    },
    [authToken, refreshServerStatus, pushToast]
  );

  const exportWorkspaceBackup = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'SOCIALPILOT',
      version: 1,
      workspaces: state.workspaces,
      activeWorkspaceId: state.activeWorkspaceId,
      posts: state.posts,
      hashtagCollections: state.hashtagCollections,
      favouriteTags: state.favouriteTags,
      teamMembers: state.teamMembers,
      tasks: state.tasks,
      notifications: state.notifications,
      notificationPrefs: state.notificationPrefs,
      strategistHistory: state.strategistHistory,
    };
    triggerDownload(
      `socialpilot-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
    pushToast('Workspace JSON backup downloaded.', 'success');
  }, [state, pushToast]);

  const importWorkspaceBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as Partial<PersistedState>;
        if (!Array.isArray(parsed.workspaces) || !Array.isArray(parsed.posts)) {
          return { ok: false, error: 'Backup file does not match SOCIALPILOT schema.' };
        }
        setState((prev) => ({
          ...prev,
          workspaces: parsed.workspaces!.length > 0 ? parsed.workspaces! : prev.workspaces,
          activeWorkspaceId:
            typeof parsed.activeWorkspaceId === 'string'
              ? parsed.activeWorkspaceId
              : parsed.workspaces![0]?.id || prev.activeWorkspaceId,
          posts: parsed.posts!,
          hashtagCollections: Array.isArray(parsed.hashtagCollections)
            ? parsed.hashtagCollections
            : prev.hashtagCollections,
          favouriteTags: Array.isArray(parsed.favouriteTags)
            ? parsed.favouriteTags
            : prev.favouriteTags,
          teamMembers: Array.isArray(parsed.teamMembers) ? parsed.teamMembers : prev.teamMembers,
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : prev.tasks,
          notifications: Array.isArray(parsed.notifications)
            ? parsed.notifications
            : prev.notifications,
          notificationPrefs: parsed.notificationPrefs
            ? { ...DEFAULT_PREFS, ...parsed.notificationPrefs }
            : prev.notificationPrefs,
          strategistHistory: Array.isArray(parsed.strategistHistory)
            ? parsed.strategistHistory
            : prev.strategistHistory,
        }));
        pushToast('Workspace backup restored successfully.', 'success');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON backup file.' };
      }
    },
    [pushToast]
  );

  // CRUD actions
  const switchWorkspace = useCallback((workspaceId: string) => {
    setState((prev) => ({ ...prev, activeWorkspaceId: workspaceId }));
  }, []);

  const createWorkspace = useCallback(
    (name: string, type: WorkspaceType, timezone: string) => {
      if (!name.trim()) return;
      const id = `ws-${Date.now()}`;
      const newWs: Workspace = {
        id,
        name: name.trim(),
        type,
        timezone: timezone || 'UTC',
        plan: type === 'agency' ? 'agency' : 'creator',
        brandVoice: 'Measured, clear, audience-first tone.',
      };
      setState((prev) => ({
        ...prev,
        workspaces: [...prev.workspaces, newWs],
        activeWorkspaceId: id,
      }));
      pushToast(`Created workspace "${newWs.name}".`, 'success');
    },
    [pushToast]
  );

  const updateWorkspace = useCallback(
    (workspaceId: string, updates: Partial<Workspace>) => {
      setState((prev) => ({
        ...prev,
        workspaces: prev.workspaces.map((w) => (w.id === workspaceId ? { ...w, ...updates } : w)),
      }));
      pushToast('Workspace settings updated.', 'success');
    },
    [pushToast]
  );

  const addNotification = useCallback(
    (category: NotificationItem['category'], title: string, body: string) => {
      setState((prev) => ({
        ...prev,
        notifications: [
          {
            id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            workspaceId: prev.activeWorkspaceId,
            category,
            title,
            body,
            createdAt: new Date().toISOString(),
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    },
    []
  );

  const createPost = useCallback(
    (
      input: Omit<SocialPost, 'id' | 'workspaceId' | 'createdAt' | 'updatedAt' | 'approvalComments'>
    ) => {
      const now = new Date().toISOString();
      const post: SocialPost = {
        ...input,
        id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        workspaceId: state.activeWorkspaceId,
        createdAt: now,
        updatedAt: now,
        approvalComments: [],
      };
      setState((prev) => ({
        ...prev,
        posts: [post, ...prev.posts],
        notifications:
          post.status === 'pending_approval'
            ? [
                {
                  id: `n-${Date.now()}`,
                  workspaceId: prev.activeWorkspaceId,
                  category: 'approval',
                  title: 'Post submitted for approval',
                  body: `"${post.title}" was submitted by ${post.authorName} and awaits reviewer approval.`,
                  createdAt: now,
                  read: false,
                },
                ...prev.notifications,
              ]
            : prev.notifications,
      }));
      return post;
    },
    [state.activeWorkspaceId]
  );

  const updatePost = useCallback((postId: string, updates: Partial<SocialPost>) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
      ),
    }));
  }, []);

  const deletePost = useCallback(
    (postId: string) => {
      setState((prev) => ({ ...prev, posts: prev.posts.filter((p) => p.id !== postId) }));
      pushToast('Post deleted.', 'info');
    },
    [pushToast]
  );

  const movePostDate = useCallback(
    (postId: string, newDate: string) => {
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === postId ? { ...p, scheduledDate: newDate, updatedAt: new Date().toISOString() } : p
        ),
      }));
      pushToast(`Rescheduled post to ${newDate}.`, 'success');
    },
    [pushToast]
  );

  const addApprovalAction = useCallback(
    (
      postId: string,
      action: 'comment' | 'approved' | 'rejected' | 'requested_changes',
      message: string
    ) => {
      const actor = currentUser?.name || 'Claire Bennett';
      const statusMap: Partial<Record<typeof action, PostStatus>> = {
        approved: 'approved',
        rejected: 'rejected',
        requested_changes: 'draft',
      };
      setState((prev) => {
        const target = prev.posts.find((p) => p.id === postId);
        return {
          ...prev,
          posts: prev.posts.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  status: statusMap[action] || p.status,
                  updatedAt: new Date().toISOString(),
                  approvalComments: [
                    ...p.approvalComments,
                    {
                      id: `ac-${Date.now()}`,
                      authorName: actor,
                      authorRole: 'Reviewer',
                      message: message.trim() || action.replace('_', ' '),
                      action,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }
              : p
          ),
          notifications: target
            ? [
                {
                  id: `n-${Date.now()}`,
                  workspaceId: prev.activeWorkspaceId,
                  category: action === 'comment' ? 'comment' : 'approval',
                  title:
                    action === 'approved'
                      ? `Approved: ${target.title}`
                      : action === 'rejected'
                      ? `Rejected: ${target.title}`
                      : `Review update: ${target.title}`,
                  body: `${actor}: ${message.trim() || action.replace('_', ' ')}`,
                  createdAt: new Date().toISOString(),
                  read: false,
                },
                ...prev.notifications,
              ]
            : prev.notifications,
        };
      });
      pushToast('Approval workflow updated.', 'success');
    },
    [currentUser, pushToast]
  );

  const toggleFavouriteTag = useCallback((rawTag: string) => {
    const tag = rawTag.startsWith('#') ? rawTag : `#${rawTag}`;
    setState((prev) => ({
      ...prev,
      favouriteTags: prev.favouriteTags.includes(tag)
        ? prev.favouriteTags.filter((t) => t !== tag)
        : [tag, ...prev.favouriteTags],
    }));
  }, []);

  const createHashtagCollection = useCallback(
    (name: string, description: string, tags: string[]) => {
      if (!name.trim()) return;
      const cleanTags = Array.from(
        new Set(tags.map((t) => (t.trim().startsWith('#') ? t.trim() : `#${t.trim()}`)).filter((t) => t.length > 1))
      );
      setState((prev) => ({
        ...prev,
        hashtagCollections: [
          {
            id: `hc-${Date.now()}`,
            workspaceId: prev.activeWorkspaceId,
            name: name.trim(),
            description: description.trim(),
            tags: cleanTags,
            createdAt: new Date().toISOString(),
          },
          ...prev.hashtagCollections,
        ],
      }));
      pushToast(`Saved collection "${name.trim()}".`, 'success');
    },
    [pushToast]
  );

  const updateHashtagCollection = useCallback(
    (id: string, updates: Partial<HashtagCollection>) => {
      setState((prev) => ({
        ...prev,
        hashtagCollections: prev.hashtagCollections.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      }));
    },
    []
  );

  const deleteHashtagCollection = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        hashtagCollections: prev.hashtagCollections.filter((c) => c.id !== id),
      }));
      pushToast('Hashtag collection removed.', 'info');
    },
    [pushToast]
  );

  const inviteMember = useCallback(
    (name: string, email: string, role: MemberRole) => {
      if (!name.trim() || !email.trim()) return;
      const initials = name.trim().split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
      setState((prev) => ({
        ...prev,
        teamMembers: [
          ...prev.teamMembers,
          {
            id: `tm-${Date.now()}`,
            workspaceId: prev.activeWorkspaceId,
            name: name.trim(),
            email: email.trim().toLowerCase(),
            role,
            status: 'Pending Invite',
            avatarInitials: initials,
            joinedAt: new Date().toISOString().slice(0, 10),
          },
        ],
      }));
      addNotification(
        'approval',
        `Team invitation logged for ${name.trim()}`,
        `Role assigned: ${role}. Email dispatch requires backend mail integration.`
      );
      pushToast(`Invite record created for ${name.trim()} (${role}).`, 'success');
    },
    [addNotification, pushToast]
  );

  const updateMemberRole = useCallback(
    (id: string, role: MemberRole) => {
      setState((prev) => ({
        ...prev,
        teamMembers: prev.teamMembers.map((m) => (m.id === id ? { ...m, role } : m)),
      }));
      pushToast(`Updated role to ${role}.`, 'success');
    },
    [pushToast]
  );

  const removeMember = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, teamMembers: prev.teamMembers.filter((m) => m.id !== id) }));
      pushToast('Team member removed.', 'info');
    },
    [pushToast]
  );

  const createTask = useCallback(
    (title: string, assigneeName: string, dueDate: string, platform: PlatformId) => {
      if (!title.trim()) return;
      setState((prev) => ({
        ...prev,
        tasks: [
          {
            id: `task-${Date.now()}`,
            workspaceId: prev.activeWorkspaceId,
            title: title.trim(),
            assigneeName: assigneeName || 'Unassigned',
            dueDate,
            platform,
            status: 'To Do',
          },
          ...prev.tasks,
        ],
      }));
      pushToast('Task added.', 'success');
    },
    [pushToast]
  );

  const updateTaskStatus = useCallback((id: string, status: TeamTask['status']) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
  }, []);

  const markNotificationRead = useCallback((id: string, read = true) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.workspaceId === prev.activeWorkspaceId ? { ...n, read: true } : n
      ),
    }));
    pushToast('All notifications marked as read.', 'info');
  }, [pushToast]);

  const updateNotificationPrefs = useCallback(
    (updates: Partial<NotificationPreferences>) => {
      setState((prev) => ({
        ...prev,
        notificationPrefs: { ...prev.notificationPrefs, ...updates },
      }));
      pushToast('Notification preferences saved.', 'success');
    },
    [pushToast]
  );

  const saveStrategistEntry = useCallback(
    (entry: Omit<StrategistSavedEntry, 'id' | 'workspaceId' | 'createdAt'>) => {
      setState((prev) => ({
        ...prev,
        strategistHistory: [
          {
            ...entry,
            id: `st-${Date.now()}`,
            workspaceId: prev.activeWorkspaceId,
            createdAt: new Date().toISOString(),
          },
          ...prev.strategistHistory.slice(0, 19),
        ],
      }));
    },
    []
  );

  const deleteStrategistEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      strategistHistory: prev.strategistHistory.filter((e) => e.id !== id),
    }));
  }, []);

  const clearLocalData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAuthToken(null);
    setServerUser(null);
    setState(defaultState());
    setMode('landing');
    pushToast('Workspace reset to starter defaults.', 'info');
  }, [pushToast]);

  const wsId = activeWorkspace.id;
  const workspacePosts = state.posts.filter((p) => p.workspaceId === wsId);
  const workspaceCollections = state.hashtagCollections.filter((c) => c.workspaceId === wsId);
  const workspaceMembers = state.teamMembers.filter((m) => m.workspaceId === wsId);
  const workspaceTasks = state.tasks.filter((t) => t.workspaceId === wsId);
  const workspaceNotifications = state.notifications.filter((n) => n.workspaceId === wsId);
  const workspaceStrategistHistory = state.strategistHistory.filter((e) => e.workspaceId === wsId);
  const unreadCount = workspaceNotifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        mode,
        setMode,
        activeView,
        setActiveView,
        authModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        currentUser,
        authToken,
        serverSyncEnabled: Boolean(authToken),
        lastSyncedAt,
        signUp,
        logIn,
        logOut,
        resetPasswordLocal,
        enterDemoWorkspace,
        updateProfile,
        workspaces: state.workspaces,
        activeWorkspace,
        switchWorkspace,
        createWorkspace,
        updateWorkspace,
        posts: workspacePosts,
        allPosts: state.posts,
        createPost,
        updatePost,
        deletePost,
        movePostDate,
        addApprovalAction,
        editingPostId,
        setEditingPostId,
        draftHandoff,
        setDraftHandoff,
        hashtagCollections: workspaceCollections,
        favouriteTags: state.favouriteTags,
        toggleFavouriteTag,
        createHashtagCollection,
        updateHashtagCollection,
        deleteHashtagCollection,
        teamMembers: workspaceMembers,
        inviteMember,
        updateMemberRole,
        removeMember,
        tasks: workspaceTasks,
        createTask,
        updateTaskStatus,
        deleteTask,
        notifications: workspaceNotifications,
        unreadCount,
        markNotificationRead,
        markAllNotificationsRead,
        addNotification,
        notificationPrefs: state.notificationPrefs,
        updateNotificationPrefs,
        strategistHistory: workspaceStrategistHistory,
        saveStrategistEntry,
        deleteStrategistEntry,
        geminiConfigured,
        serverHealth,
        billingStatus,
        integrations,
        refreshServerStatus,
        startStripeCheckout,
        startOAuthConnect,
        disconnectOAuth,
        exportWorkspaceBackup,
        importWorkspaceBackup,
        toasts,
        pushToast,
        dismissToast,
        clearLocalData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
