import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppView } from '../types';

const VIEW_COMMANDS: { id: AppView; label: string; hint: string }[] = [
  { id: 'dashboard', label: 'Overview Dashboard', hint: 'KPIs & upcoming queue' },
  { id: 'calendar', label: 'Content Calendar', hint: 'Month / week / day drag-and-drop' },
  { id: 'creator', label: 'Post Creation Studio', hint: 'Compose & preview posts' },
  { id: 'captions', label: 'AI Caption Generator', hint: 'Gemini drafts & rewrites' },
  { id: 'strategist', label: 'AI Content Strategist', hint: 'Campaigns & CSV analysis' },
  { id: 'hashtags', label: 'Hashtag Discovery', hint: 'Research & collections' },
  { id: 'analytics', label: 'Analytics & Reports', hint: 'Charts & CSV export' },
  { id: 'accounts', label: 'Social Accounts', hint: 'OAuth 2.0 connection status' },
  { id: 'team', label: 'Team & Approvals', hint: 'Roles, reviews & tasks' },
  { id: 'notifications', label: 'Notifications Inbox', hint: 'Alerts & approvals' },
  { id: 'settings', label: 'Settings & Setup Guide', hint: 'Backup, Stripe, OAuth & docs' },
];

export const CommandPalette: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { posts, setActiveView, setEditingPostId } = useApp();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedViews = VIEW_COMMANDS.filter(
      (v) => !q || v.label.toLowerCase().includes(q) || v.hint.toLowerCase().includes(q)
    );
    const matchedPosts = q
      ? posts.filter(
          (p) => p.title.toLowerCase().includes(q) || p.caption.toLowerCase().includes(q)
        ).slice(0, 5)
      : [];
    return { matchedViews, matchedPosts };
  }, [query, posts]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] bg-[#161615]/55 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
    >
      <div
        className="w-full max-w-lg bg-[#FCFBFA] border border-[#E2DED6] shadow-2xl overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E2DED6]">
          <Search className="w-4 h-4 text-[#7B7872] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
            }}
            placeholder="Jump to a view, tool, or post title..."
            className="flex-1 text-sm bg-transparent text-[#1A1918] focus:outline-none"
          />
          <span className="font-mono text-[10px] text-[#7B7872] border border-[#E2DED6] px-1.5 py-0.5">
            Esc
          </span>
        </div>

        <div className="max-h-[360px] overflow-y-auto divide-y divide-[#EFECE6]">
          {results.matchedPosts.length > 0 && (
            <div className="p-2">
              <p className="px-2.5 py-1 text-[11px] font-medium text-[#8B6B43]">Workspace Posts</p>
              {results.matchedPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => {
                    setEditingPostId(post.id);
                    setActiveView('creator');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 text-left text-xs hover:bg-[#EFECE6] cursor-pointer"
                >
                  <span className="truncate font-medium text-[#1A1918]">{post.title}</span>
                  <span className="font-mono text-[11px] text-[#7B7872] shrink-0">
                    {post.scheduledDate}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="p-2">
            <p className="px-2.5 py-1 text-[11px] font-medium text-[#7B7872]">Navigation</p>
            {results.matchedViews.length === 0 ? (
              <p className="px-2.5 py-4 text-xs text-[#7B7872]">No matching views found.</p>
            ) : (
              results.matchedViews.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setActiveView(v.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 text-left hover:bg-[#EFECE6] cursor-pointer group"
                >
                  <div>
                    <p className="text-xs font-medium text-[#1A1918]">{v.label}</p>
                    <p className="text-[11px] text-[#7B7872]">{v.hint}</p>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#7B7872] opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
