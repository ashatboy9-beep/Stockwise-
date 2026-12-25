import React, { useState } from 'react';
import { Copy, Check, ExternalLink, RefreshCw, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_PLATFORMS, PLATFORM_META } from '../lib/constants';
import { PlatformIcon } from './PlatformIcon';
import type { PlatformId, PlatformIntegrationStatus } from '../types';

export const AccountsView: React.FC = () => {
  const { integrations, refreshServerStatus, startOAuthConnect, disconnectOAuth, pushToast } = useApp();
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformIntegrationStatus | null>(null);
  const [checking, setChecking] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [oauthError, setOauthError] = useState('');

  const handleStartOAuth = async (platform: PlatformIntegrationStatus) => {
    setOauthError('');
    const res = await startOAuthConnect(platform.id);
    if (!res.ok) {
      setOauthError(res.error || 'OAuth setup required.');
      setSelectedPlatform(platform);
    }
  };

  const handleRefresh = async () => {
    setChecking(true);
    await refreshServerStatus();
    setChecking(false);
    pushToast('Server OAuth configuration re-checked.', 'info');
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text).catch(() => undefined);
    setCopiedKey(id);
    pushToast('Copied to clipboard.', 'success');
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const mergedPlatforms = ALL_PLATFORMS.map((id) => {
    const serverStatus = integrations.find((i) => i.id === id);
    return (
      serverStatus || {
        id,
        name: PLATFORM_META[id].name,
        configured: false,
        requiredEnv: [`${id.toUpperCase()}_CLIENT_ID`, `${id.toUpperCase()}_CLIENT_SECRET`],
        scopes: [],
        callbackUrl: `${window.location.origin}/api/oauth/${id}/callback`,
        notes: 'Configure official developer app credentials in the server environment.',
      }
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#8B6B43] font-medium mb-1">Official OAuth Readiness</p>
          <p className="text-sm text-[#5A5854] max-w-2xl">
            SOCIALPILOT never simulates a connected account or live publishing token. Status below reflects whether official OAuth client credentials are present on the server.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={checking}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#CBC5BA] bg-[#FCFBFA] hover:border-[#1A1918] transition-colors cursor-pointer whitespace-nowrap self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
          Re-check Server Env
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {mergedPlatforms.map((platform) => {
          const meta = PLATFORM_META[platform.id as PlatformId];
          return (
            <div
              key={platform.id}
              className="border border-[#E2DED6] bg-[#FCFBFA] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-[#EFECE6] text-[#1A1918] flex items-center justify-center shrink-0">
                      <PlatformIcon platform={platform.id as PlatformId} className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-xl text-[#1A1918]">{platform.name}</h2>
                      <p className="text-xs text-[#7B7872]">{meta.handleHint}</p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-medium whitespace-nowrap ${
                      platform.connected
                        ? 'text-[#2F5D46]'
                        : platform.configured
                        ? 'text-[#8B6B43]'
                        : 'text-[#9A3B32]'
                    }`}
                  >
                    {platform.connected
                      ? 'Connected'
                      : platform.configured
                      ? 'OAuth Env Ready'
                      : 'Not Connected'}
                  </span>
                </div>

                <div className="mt-5 pt-4 border-t border-[#E2DED6] space-y-2 text-xs text-[#5A5854]">
                  <p>{meta.formatLabel}</p>
                  <p className="text-[#7B7872]">{platform.notes}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#EFECE6] text-[11px] text-[#7B7872] space-y-1">
                  <p>
                    Character limit:{' '}
                    <span className="font-mono text-[#1A1918] tabular-nums">
                      {meta.maxChars.toLocaleString()}
                    </span>
                  </p>
                  <p>
                    Account handle:{' '}
                    <span className="text-[#5A5854]">
                      {platform.connected && platform.accountHandle
                        ? platform.accountHandle
                        : 'Synced after OAuth handshake'}
                    </span>
                  </p>
                </div>
              </div>

              {platform.connected ? (
                <button
                  type="button"
                  onClick={() => void disconnectOAuth(platform.id as PlatformId)}
                  className="mt-6 w-full py-2.5 px-4 text-xs font-medium text-[#9A3B32] border border-[#9A3B32]/30 hover:bg-[#9A3B32]/8 transition-colors cursor-pointer"
                >
                  Disconnect Account
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    platform.configured
                      ? void handleStartOAuth(platform)
                      : setSelectedPlatform(platform)
                  }
                  className="mt-6 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] transition-colors cursor-pointer"
                >
                  {platform.configured ? 'Connect via OAuth 2.0' : 'Configure OAuth Integration'}
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {oauthError && !selectedPlatform && (
        <p className="text-xs text-[#9A3B32] bg-[#9A3B32]/8 border border-[#9A3B32]/25 px-4 py-2.5">
          {oauthError}
        </p>
      )}

      {selectedPlatform && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161615]/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-[#FCFBFA] border border-[#E2DED6] p-7 animate-fade-in">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl text-[#1A1918]">
                  Connect {selectedPlatform.name}
                </h3>
                <p className="mt-1 text-xs text-[#9A3B32]">
                  {selectedPlatform.configured
                    ? 'Environment keys detected, but live OAuth callback & token vault require backend persistence (Firebase or secure DB).'
                    : 'Not connected — official OAuth credentials are not configured in this server environment.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlatform(null)}
                className="p-1 text-[#5A5854] hover:text-[#1A1918] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-xs">
              <div>
                <p className="font-medium text-[#1A1918] mb-1.5">Required server environment variables</p>
                <div className="space-y-1.5">
                  {selectedPlatform.requiredEnv.map((envKey) => (
                    <div
                      key={envKey}
                      className="flex items-center justify-between bg-[#EFECE6] px-3 py-2 font-mono text-[#1A1918]"
                    >
                      <span>{envKey}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(envKey, envKey)}
                        className="text-[#5A5854] hover:text-[#1A1918] cursor-pointer"
                      >
                        {copiedKey === envKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-medium text-[#1A1918] mb-1.5">OAuth redirect / callback URL</p>
                <div className="flex items-center justify-between gap-2 bg-[#EFECE6] px-3 py-2 font-mono text-[#1A1918] break-all">
                  <span>{selectedPlatform.callbackUrl}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedPlatform.callbackUrl, 'cb')}
                    className="text-[#5A5854] hover:text-[#1A1918] shrink-0 cursor-pointer"
                  >
                    {copiedKey === 'cb' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {selectedPlatform.scopes.length > 0 && (
                <div>
                  <p className="font-medium text-[#1A1918] mb-1.5">Required OAuth scopes</p>
                  <p className="text-[#5A5854] font-mono leading-relaxed">
                    {selectedPlatform.scopes.join(', ')}
                  </p>
                </div>
              )}

              <p className="text-[#5A5854] leading-relaxed border-t border-[#E2DED6] pt-3">
                {selectedPlatform.notes} Never paste client secrets or access tokens into frontend browser code; configure them via server-side environment secrets and store rotated OAuth tokens encrypted in your backend database.
              </p>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedPlatform(null)}
                className="px-5 py-2 text-xs font-medium bg-[#161615] text-[#F7F5F0] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
