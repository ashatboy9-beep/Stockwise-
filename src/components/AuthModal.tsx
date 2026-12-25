import React, { useState, useEffect } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { WorkspaceType } from '../types';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    authModalTab,
    openAuthModal,
    closeAuthModal,
    signUp,
    logIn,
    resetPasswordLocal,
    enterDemoWorkspace,
  } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaceType, setWorkspaceType] = useState<WorkspaceType>('personal');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setError('');
    setSuccess('');
    setPassword('');
  }, [authModalTab, authModalOpen]);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      if (authModalTab === 'signup') {
        const res = await signUp({ name, email, password, workspaceName, workspaceType });
        if (!res.ok) setError(res.error || 'Could not create account.');
      } else if (authModalTab === 'login') {
        const res = await logIn(email, password);
        if (!res.ok) setError(res.error || 'Could not sign in.');
      } else {
        const res = await resetPasswordLocal(email, password);
        if (!res.ok) {
          setError(res.error || 'Could not reset password.');
        } else {
          setSuccess('Password updated locally. Switch to Sign In to access your workspace.');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161615]/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account authentication"
    >
      <div className="w-full max-w-md bg-[#FCFBFA] border border-[#E2DED6] p-7 md:p-8 animate-fade-in">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-display text-2xl font-normal text-[#1A1918]">
              {authModalTab === 'signup'
                ? 'Create your workspace'
                : authModalTab === 'login'
                ? 'Sign in to SOCIALPILOT'
                : 'Recover local password'}
            </p>
            <p className="mt-1.5 text-xs text-[#7B7872]">
              Server-backed authentication with scrypt password hashing and isolated workspace persistence. Session tokens stay in memory only.
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close modal"
            className="p-1.5 text-[#5A5854] hover:text-[#1A1918] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-3 border border-[#E2DED6] bg-[#EFECE6] p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => openAuthModal('signup')}
            className={`py-2 transition-colors cursor-pointer ${
              authModalTab === 'signup' ? 'bg-[#FCFBFA] text-[#1A1918]' : 'text-[#5A5854]'
            }`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className={`py-2 transition-colors cursor-pointer ${
              authModalTab === 'login' ? 'bg-[#FCFBFA] text-[#1A1918]' : 'text-[#5A5854]'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('recover')}
            className={`py-2 transition-colors cursor-pointer ${
              authModalTab === 'recover' ? 'bg-[#FCFBFA] text-[#1A1918]' : 'text-[#5A5854]'
            }`}
          >
            Recover
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {authModalTab === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-[#1A1918] mb-1.5">
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Claire Bennett"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA] text-[#1A1918] focus:outline-none focus:border-[#8B6B43]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#1A1918] mb-1.5">
              Work email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@studio.com"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA] text-[#1A1918] focus:outline-none focus:border-[#8B6B43]"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#1A1918] mb-1.5">
              {authModalTab === 'recover' ? 'New password (min 6 chars)' : 'Password'}
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA] text-[#1A1918] focus:outline-none focus:border-[#8B6B43]"
            />
          </div>

          {authModalTab === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#1A1918] mb-1.5">
                  Workspace type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWorkspaceType('personal')}
                    className={`py-2 px-3 text-xs font-medium border text-left transition-colors cursor-pointer ${
                      workspaceType === 'personal'
                        ? 'border-[#161615] bg-[#161615] text-[#F7F5F0]'
                        : 'border-[#CBC5BA] bg-white text-[#5A5854] hover:text-[#1A1918]'
                    }`}
                  >
                    Personal Creator
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspaceType('agency')}
                    className={`py-2 px-3 text-xs font-medium border text-left transition-colors cursor-pointer ${
                      workspaceType === 'agency'
                        ? 'border-[#161615] bg-[#161615] text-[#F7F5F0]'
                        : 'border-[#CBC5BA] bg-white text-[#5A5854] hover:text-[#1A1918]'
                    }`}
                  >
                    Agency Workspace
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="auth-ws" className="block text-xs font-medium text-[#1A1918] mb-1.5">
                  Workspace name
                </label>
                <input
                  id="auth-ws"
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder={workspaceType === 'agency' ? 'Northgate Creative' : 'My Studio'}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA] text-[#1A1918] focus:outline-none focus:border-[#8B6B43]"
                />
              </div>
            </>
          )}

          {error && (
            <p className="text-xs text-[#9A3B32] bg-[#9A3B32]/8 border border-[#9A3B32]/25 px-3 py-2">
              {error}
            </p>
          )}
          {success && (
            <p className="text-xs text-[#2F5D46] bg-[#2F5D46]/8 border border-[#2F5D46]/25 px-3 py-2">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading
              ? 'Processing...'
              : authModalTab === 'signup'
              ? 'Create Local Account'
              : authModalTab === 'login'
              ? 'Sign In'
              : 'Reset Local Password'}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#E2DED6] flex items-center justify-between text-xs text-[#5A5854]">
          <span>Want to inspect first?</span>
          <button
            type="button"
            onClick={enterDemoWorkspace}
            className="font-medium text-[#8B6B43] hover:text-[#1A1918] underline underline-offset-4 cursor-pointer"
          >
            Open Preview Workspace
          </button>
        </div>
      </div>
    </div>
  );
};
