import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, RotateCcw, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PRICING_PLANS, TIMEZONES } from '../lib/constants';

type SettingsTab = 'profile' | 'workspace' | 'notifications' | 'subscription' | 'guide';

export const SettingsView: React.FC = () => {
  const {
    currentUser,
    updateProfile,
    activeWorkspace,
    updateWorkspace,
    notificationPrefs,
    updateNotificationPrefs,
    setActiveView,
    openAuthModal,
    clearLocalData,
    pushToast,
    geminiConfigured,
    serverHealth,
    billingStatus,
    startStripeCheckout,
    exportWorkspaceBackup,
    importWorkspaceBackup,
  } = useApp();

  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [billingError, setBillingError] = useState('');
  const [billingInterval, setBillingInterval] = useState<'monthly' | 'annual'>('annual');
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [name, setName] = useState(currentUser?.name || '');
  const [roleTitle, setRoleTitle] = useState(currentUser?.roleTitle || '');
  const [bio, setBio] = useState(currentUser?.bio || '');

  const [wsName, setWsName] = useState(activeWorkspace.name);
  const [wsTimezone, setWsTimezone] = useState(activeWorkspace.timezone);
  const [wsVoice, setWsVoice] = useState(activeWorkspace.brandVoice);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setName(currentUser?.name || '');
    setRoleTitle(currentUser?.roleTitle || '');
    setBio(currentUser?.bio || '');
  }, [currentUser]);

  useEffect(() => {
    setWsName(activeWorkspace.name);
    setWsTimezone(activeWorkspace.timezone);
    setWsVoice(activeWorkspace.brandVoice);
  }, [activeWorkspace]);

  const copySnippet = (text: string, id: string) => {
    navigator.clipboard.writeText(text).catch(() => undefined);
    setCopiedId(id);
    pushToast('Copied snippet to clipboard.', 'success');
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'profile', label: 'Profile & Account' },
    { id: 'workspace', label: 'Workspace & Timezone' },
    { id: 'notifications', label: 'Notification Prefs' },
    { id: 'subscription', label: 'Subscription Plans' },
    { id: 'guide', label: 'Setup & Ownership Guide' },
  ];

  const envSnippet = `GEMINI_API_KEY="YOUR_SERVER_GEMINI_KEY"
APP_URL="https://your-production-domain.com"

INSTAGRAM_CLIENT_ID=""
INSTAGRAM_CLIENT_SECRET=""
FACEBOOK_APP_ID=""
FACEBOOK_APP_SECRET=""
TIKTOK_CLIENT_KEY=""
TIKTOK_CLIENT_SECRET=""
YOUTUBE_CLIENT_ID=""
YOUTUBE_CLIENT_SECRET=""
LINKEDIN_CLIENT_ID=""
LINKEDIN_CLIENT_SECRET=""
X_CLIENT_ID=""
X_CLIENT_SECRET=""`;

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-[#E2DED6]">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'border-[#8B6B43] text-[#1A1918]'
                : 'border-transparent text-[#7B7872] hover:text-[#1A1918]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="max-w-2xl border border-[#E2DED6] bg-[#FCFBFA] p-6 md:p-8 space-y-6">
          <div>
            <h2 className="font-display text-2xl text-[#1A1918]">Profile &amp; Account</h2>
            <p className="mt-1 text-xs text-[#7B7872]">
              {currentUser
                ? `Signed in locally as ${currentUser.email}`
                : 'Viewing workspace preview. Create a local account to persist profile details.'}
            </p>
          </div>

          {!currentUser ? (
            <button
              type="button"
              onClick={() => openAuthModal('signup')}
              className="px-5 py-2.5 text-xs font-medium bg-[#161615] text-[#F7F5F0] cursor-pointer"
            >
              Create Account / Sign In
            </button>
          ) : (
            <div className="space-y-4">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-medium text-[#1A1918] mb-1">
                  Display name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA]"
                />
              </div>
              <div>
                <label htmlFor="prof-role" className="block text-xs font-medium text-[#1A1918] mb-1">
                  Title / role
                </label>
                <input
                  id="prof-role"
                  type="text"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA]"
                />
              </div>
              <div>
                <label htmlFor="prof-bio" className="block text-xs font-medium text-[#1A1918] mb-1">
                  Short bio
                </label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA]"
                />
              </div>
              <button
                type="button"
                onClick={() => updateProfile({ name, roleTitle, bio })}
                className="px-5 py-2.5 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] cursor-pointer"
              >
                Save Profile
              </button>
            </div>
          )}

          <div className="pt-6 border-t border-[#E2DED6] flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#1A1918]">Connected Accounts &amp; Team</p>
              <p className="text-xs text-[#7B7872]">Jump directly to channel OAuth or collaborator management.</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setActiveView('accounts')}
                className="px-3.5 py-2 text-xs border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer"
              >
                Connected Accounts
              </button>
              <button
                type="button"
                onClick={() => setActiveView('team')}
                className="px-3.5 py-2 text-xs border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer"
              >
                Team Management
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-[#E2DED6] flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#1A1918]">Workspace Backup &amp; Portability</p>
              <p className="text-xs text-[#7B7872]">Download or restore all posts, calendars, tasks, and hashtag collections as JSON.</p>
            </div>
            <div className="flex gap-2">
              <input
                ref={backupInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const res = await importWorkspaceBackup(file);
                  if (!res.ok) pushToast(res.error || 'Import failed.', 'warning');
                  if (backupInputRef.current) backupInputRef.current.value = '';
                }}
              />
              <button
                type="button"
                onClick={exportWorkspaceBackup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export JSON
              </button>
              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" /> Import JSON
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-[#E2DED6] flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#9A3B32]">Reset local browser workspace</p>
              <p className="text-xs text-[#7B7872]">Clears saved posts, collections, and local accounts from localStorage.</p>
            </div>
            <button
              type="button"
              onClick={clearLocalData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#9A3B32] border border-[#9A3B32]/30 hover:bg-[#9A3B32]/8 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Data
            </button>
          </div>
        </div>
      )}

      {tab === 'workspace' && (
        <div className="max-w-2xl border border-[#E2DED6] bg-[#FCFBFA] p-6 md:p-8 space-y-5">
          <h2 className="font-display text-2xl text-[#1A1918]">Workspace &amp; Timezone</h2>
          <div>
            <label htmlFor="ws-name-edit" className="block text-xs font-medium text-[#1A1918] mb-1">
              Workspace name
            </label>
            <input
              id="ws-name-edit"
              type="text"
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA]"
            />
          </div>
          <div>
            <label htmlFor="ws-tz-edit" className="block text-xs font-medium text-[#1A1918] mb-1">
              Default scheduling timezone
            </label>
            <select
              id="ws-tz-edit"
              value={wsTimezone}
              onChange={(e) => setWsTimezone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA]"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ws-voice-edit" className="block text-xs font-medium text-[#1A1918] mb-1">
              Brand voice guidelines (passed to Gemini Caption Studio)
            </label>
            <textarea
              id="ws-voice-edit"
              rows={4}
              value={wsVoice}
              onChange={(e) => setWsVoice(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA]"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              updateWorkspace(activeWorkspace.id, {
                name: wsName.trim() || activeWorkspace.name,
                timezone: wsTimezone,
                brandVoice: wsVoice,
              })
            }
            className="px-5 py-2.5 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] cursor-pointer"
          >
            Save Workspace Settings
          </button>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="max-w-2xl border border-[#E2DED6] bg-[#FCFBFA] p-6 md:p-8 space-y-4">
          <h2 className="font-display text-2xl text-[#1A1918]">Notification Preferences</h2>
          <p className="text-xs text-[#7B7872]">
            Control which events populate your in-app inbox. Email/push delivery requires a live backend mail provider.
          </p>
          <div className="divide-y divide-[#E2DED6]">
            {[
              { key: 'upcomingPosts' as const, label: 'Upcoming scheduled posts', desc: 'Reminders 24 hours before queued slots' },
              { key: 'publishingIssues' as const, label: 'Publishing & integration warnings', desc: 'Alerts when a post lacks required API permissions' },
              { key: 'teamApprovals' as const, label: 'Team approvals & revision notes', desc: 'Updates when drafts are submitted, approved, or returned' },
              { key: 'connectionAlerts' as const, label: 'Account connection issues', desc: 'Notices about expired or unconfigured OAuth credentials' },
              { key: 'weeklyDigest' as const, label: 'Weekly editorial summary', desc: 'Optional digest once email transport is connected' },
            ].map((item) => (
              <label
                key={item.key}
                className="py-4 flex items-center justify-between gap-4 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-medium text-[#1A1918]">{item.label}</p>
                  <p className="text-xs text-[#7B7872]">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={notificationPrefs[item.key]}
                  onChange={(e) =>
                    updateNotificationPrefs({ [item.key]: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#8B6B43]"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {tab === 'subscription' && (
        <div className="space-y-5">
          <div className="border border-[#8B6B43]/35 bg-[#F2ECE2] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#1A1918]">
            <div>
              <span className="font-semibold">
                {billingStatus?.stripeConfigured
                  ? 'Live Stripe Checkout Ready:'
                  : 'Stripe Checkout Ready (Awaiting Keys):'}
              </span>{' '}
              {billingStatus?.stripeConfigured
                ? 'Plans connect directly to Stripe Checkout with signed webhook verification.'
                : 'Add STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, and STRIPE_PRICE_* env vars to activate live charges. No fake charges occur.'}
            </div>
            <div className="inline-flex border border-[#CBC5BA] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setBillingInterval('monthly')}
                className={`px-3 py-1 text-xs cursor-pointer ${
                  billingInterval === 'monthly' ? 'bg-[#161615] text-white' : 'text-[#5A5854]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingInterval('annual')}
                className={`px-3 py-1 text-xs cursor-pointer ${
                  billingInterval === 'annual' ? 'bg-[#161615] text-white' : 'text-[#5A5854]'
                }`}
              >
                Annual
              </button>
            </div>
          </div>

          {billingError && (
            <p className="text-xs text-[#9A3B32] bg-[#9A3B32]/8 border border-[#9A3B32]/25 px-4 py-2.5">
              {billingError}
            </p>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {PRICING_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`border p-6 flex flex-col justify-between ${
                  activeWorkspace.plan === plan.id
                    ? 'border-[#161615] bg-[#161615] text-[#F7F5F0]'
                    : 'border-[#E2DED6] bg-[#FCFBFA] text-[#1A1918]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-2xl">{plan.name}</h3>
                    {activeWorkspace.plan === plan.id && (
                      <span className="text-xs text-[#C7A77D]">Workspace Tier</span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-xl tabular-nums">
                    {billingInterval === 'annual' ? plan.annualPrice : plan.monthlyPrice} / mo
                  </p>
                  <p className={`mt-2 text-xs ${activeWorkspace.plan === plan.id ? 'text-[#BDB7AD]' : 'text-[#5A5854]'}`}>
                    {plan.audience}
                  </p>
                  <ul className="mt-4 pt-4 border-t border-current/15 space-y-2 text-xs">
                    {plan.features.map((f) => (
                      <li key={f}>— {f}</li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    setBillingError('');
                    const res = await startStripeCheckout(plan.id, billingInterval);
                    if (!res.ok) setBillingError(res.error || 'Stripe Checkout not configured yet.');
                  }}
                  className={`mt-6 w-full py-2.5 text-xs font-medium cursor-pointer transition-colors ${
                    activeWorkspace.plan === plan.id
                      ? 'bg-[#8B6B43] text-white hover:bg-[#9C7A4E]'
                      : 'bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43]'
                  }`}
                >
                  {billingStatus?.stripeConfigured
                    ? `Subscribe to ${plan.name} via Stripe`
                    : `Start ${plan.name} Checkout (Requires Stripe Env)`}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'guide' && (
        <div className="max-w-3xl border border-[#E2DED6] bg-[#FCFBFA] p-6 md:p-8 space-y-8 text-sm">
          <div>
            <h2 className="font-display text-2xl text-[#1A1918]">
              Setup, Deployment &amp; Ownership Guide
            </h2>
            <p className="mt-1 text-xs text-[#7B7872]">
              Live backend readiness checklist and production handoff documentation.
            </p>
          </div>

          {/* Live Server Readiness Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {[
              { label: 'Server Database', ok: Boolean(serverHealth?.serverDbActive), note: 'Atomic JSON store + scrypt auth' },
              { label: 'Gemini AI Engine', ok: Boolean(geminiConfigured), note: 'Server-side Interactions API' },
              { label: 'Stripe Secret Key', ok: Boolean(serverHealth?.stripeConfigured), note: 'Checkout session creation' },
              { label: 'Stripe Webhook', ok: Boolean(serverHealth?.stripeWebhookConfigured), note: 'HMAC-SHA256 verification' },
              { label: 'Token Encryption Key', ok: Boolean(serverHealth?.tokenEncryptionKeyConfigured), note: 'AES-256-GCM persistent key' },
              { label: 'Registered Accounts', ok: true, note: `${serverHealth?.registeredUsersCount ?? 0} server account(s)` },
            ].map((item) => (
              <div key={item.label} className="border border-[#E2DED6] bg-white p-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#1A1918]">{item.label}</span>
                  <span className={item.ok ? 'text-[#2F5D46] font-medium' : 'text-[#8B6B43]'}>
                    {item.ok ? 'Ready' : 'Env Pending'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#7B7872]">{item.note}</p>
              </div>
            ))}
          </div>

          <section className="space-y-2">
            <h3 className="font-display text-lg text-[#1A1918]">1. Firebase Configuration (Auth, Firestore &amp; Storage)</h3>
            <p className="text-xs leading-relaxed text-[#5A5854]">
              Because Firebase setup was declined for this session, workspace records currently persist in browser <code className="font-mono">localStorage</code>. To enable real multi-device persistence, create a project in the Firebase Console, enable Email/Password or Google Sign-In under Authentication, provision a Cloud Firestore database, enable Firebase Storage for uploaded images/videos, and configure your security rules so users can only read/write documents belonging to their workspace UID or team member list.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-lg text-[#1A1918]">2. Gemini API Configuration</h3>
            <p className="text-xs leading-relaxed text-[#5A5854]">
              Current server status:{' '}
              <span className={geminiConfigured ? 'text-[#2F5D46] font-medium' : 'text-[#9A3B32] font-medium'}>
                {geminiConfigured ? 'GEMINI_API_KEY detected on server' : 'Not configured yet'}
              </span>
              . All Gemini calls execute exclusively on the Express backend (<code className="font-mono">server.ts</code>) using <code className="font-mono">ai.interactions.create</code> with model <code className="font-mono">gemini-helium</code>. Configure <code className="font-mono">GEMINI_API_KEY</code> in AI Studio Settings &gt; Secrets (or your hosting provider environment variables).
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-lg text-[#1A1918]">3. Social Platform OAuth &amp; Publishing APIs</h3>
            <p className="text-xs leading-relaxed text-[#5A5854]">
              Register developer applications with Meta (Instagram &amp; Facebook), TikTok for Developers, Google Cloud (YouTube Data API v3), LinkedIn Developer Portal, and X Developer Portal. Add your redirect URIs (<code className="font-mono">/api/oauth/&lt;platform&gt;/callback</code>), store encrypted refresh/access tokens server-side, and configure these environment variables:
            </p>
            <div className="relative bg-[#161615] text-[#F7F5F0] p-4 font-mono text-[11px] leading-relaxed overflow-x-auto">
              <button
                type="button"
                onClick={() => copySnippet(envSnippet, 'env')}
                className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-1 text-[10px] border border-[#3D3B37] hover:border-[#C7A77D] cursor-pointer"
              >
                {copiedId === 'env' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                Copy
              </button>
              <pre>{envSnippet}</pre>
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-lg text-[#1A1918]">4. Production Deployment</h3>
            <p className="text-xs leading-relaxed text-[#5A5854]">
              Run <code className="font-mono">npm run build</code> to bundle the Vite frontend into <code className="font-mono">dist/</code>, then start the server with <code className="font-mono">NODE_ENV=production node server.ts</code> (or via Cloud Run / Railway / Fly.io with Node 22+ and HTTPS enabled). Never deploy without setting <code className="font-mono">GEMINI_API_KEY</code> and HTTPS-only <code className="font-mono">APP_URL</code>.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-lg text-[#1A1918]">5. Source Code Export &amp; Ownership Transfer</h3>
            <p className="text-xs leading-relaxed text-[#5A5854]">
              Export or sync this repository to GitHub from the workspace toolbar, download the project archive, and commit without any <code className="font-mono">.env</code> files or real secrets. To transfer ownership to a client or team member, transfer the GitHub repository, add them as Owner in your Firebase/Google Cloud IAM console, rotate all OAuth client secrets and API keys, and transfer billing ownership on your hosting provider and payment processor.
            </p>
          </section>
        </div>
      )}
    </div>
  );
};
