import React, { useState } from 'react';
import { ArrowRight, Check, Copy, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_PLATFORMS, PLATFORM_META } from '../lib/constants';
import type { PlatformId } from '../types';

type CaptionMode = 'generate' | 'rewrite' | 'hooks' | 'hashtags' | 'cta' | 'platform';

interface CaptionResult {
  title: string;
  platform: string;
  hook: string;
  caption: string;
  cta: string;
  hashtags: string[];
}

const MODE_LABELS: { id: CaptionMode; label: string }[] = [
  { id: 'generate', label: 'Generate Captions' },
  { id: 'rewrite', label: 'Rewrite Draft' },
  { id: 'hooks', label: 'Content Hooks' },
  { id: 'hashtags', label: 'Hashtag Groups' },
  { id: 'cta', label: 'Calls to Action' },
  { id: 'platform', label: 'Platform-Specific' },
];

const TONES = [
  'Editorial & Confident',
  'Warm & Conversational',
  'Concise & Direct',
  'Thoughtful B2B Authority',
  'Witty & Observant',
  'Minimalist Luxury',
];

export const CaptionStudioView: React.FC = () => {
  const { activeWorkspace, setDraftHandoff, setEditingPostId, setActiveView, pushToast, geminiConfigured } =
    useApp();

  const [mode, setMode] = useState<CaptionMode>('generate');
  const [prompt, setPrompt] = useState('');
  const [tone, setTone] = useState(TONES[0]);
  const [platform, setPlatform] = useState<PlatformId | 'all'>('instagram');
  const [variations, setVariations] = useState(3);
  const [audience, setAudience] = useState('');
  const [includeHashtags, setIncludeHashtags] = useState(true);
  const [includeCta, setIncludeCta] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<CaptionResult[]>([]);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      setError('Enter a topic, brief, or existing caption draft first.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/gemini/captions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          prompt: prompt.trim(),
          tone,
          platform,
          variations,
          audience: audience.trim() || undefined,
          brandVoice: activeWorkspace.brandVoice,
          includeHashtags,
          includeCta,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not generate captions from Gemini.');
        setResults([]);
        return;
      }
      setResults(Array.isArray(data.results) ? data.results : []);
    } catch {
      setError('Network error while contacting the server AI endpoint.');
    } finally {
      setLoading(false);
    }
  };

  const assembleCaptionText = (item: CaptionResult) => {
    const body = (item.caption || '').trim();
    const parts: string[] = [];
    if (item.hook?.trim() && !body.includes(item.hook.trim())) parts.push(item.hook.trim());
    if (body) parts.push(body);
    if (item.cta?.trim() && !body.includes(item.cta.trim())) parts.push(item.cta.trim());
    return parts.join('\n\n');
  };

  const copyResult = (item: CaptionResult, idx: number) => {
    const composed = [assembleCaptionText(item), item.hashtags.join(' ')].filter(Boolean).join('\n\n');
    navigator.clipboard.writeText(composed).catch(() => undefined);
    setCopiedIdx(idx);
    pushToast('Copied caption to clipboard.', 'success');
    window.setTimeout(() => setCopiedIdx(null), 1800);
  };

  const sendToComposer = (item: CaptionResult) => {
    const normalized = item.platform.toLowerCase();
    const matched = ALL_PLATFORMS.find((p) => normalized.includes(p)) || (platform === 'all' ? 'instagram' : platform);
    setEditingPostId(null);
    setDraftHandoff({
      title: item.title,
      caption: assembleCaptionText(item),
      hashtags: item.hashtags,
      platforms: [matched],
    });
    setActiveView('creator');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Controls */}
      <form
        onSubmit={handleGenerate}
        className="xl:col-span-5 border border-[#E2DED6] bg-[#FCFBFA] p-6 space-y-5"
      >
        <div>
          <p className="text-xs text-[#8B6B43] font-medium">Powered by Google Gemini (Server-Side)</p>
          <p className="mt-1 text-xs text-[#7B7872]">
            {geminiConfigured === false
              ? 'GEMINI_API_KEY is not configured yet on the server. Add it in Settings > Secrets.'
              : 'Draft captions, rewrites, hooks, hashtag clusters, and platform adaptations.'}
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#1A1918] mb-2">Task mode</label>
          <div className="grid grid-cols-2 gap-1.5">
            {MODE_LABELS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-3 py-2 text-xs font-medium border text-left transition-colors cursor-pointer ${
                  mode === m.id
                    ? 'bg-[#161615] text-[#F7F5F0] border-[#161615]'
                    : 'bg-white text-[#5A5854] border-[#E2DED6] hover:border-[#1A1918]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="ai-prompt" className="block text-xs font-medium text-[#1A1918] mb-1.5">
            {mode === 'rewrite' ? 'Draft caption to rewrite' : 'Topic, product, or campaign brief'}
          </label>
          <textarea
            id="ai-prompt"
            rows={5}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              mode === 'rewrite'
                ? 'Paste your draft caption here...'
                : 'Describe what you are announcing, key facts, and the feeling you want to convey...'
            }
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA] focus:outline-none focus:border-[#8B6B43]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ai-tone" className="block text-xs font-medium text-[#1A1918] mb-1.5">
              Writing tone
            </label>
            <select
              id="ai-tone"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-[#CBC5BA]"
            >
              {TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ai-platform" className="block text-xs font-medium text-[#1A1918] mb-1.5">
              Target platform
            </label>
            <select
              id="ai-platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value as PlatformId | 'all')}
              className="w-full px-3 py-2 text-xs bg-white border border-[#CBC5BA]"
            >
              <option value="all">Cross-platform</option>
              {ALL_PLATFORMS.map((id) => (
                <option key={id} value={id}>
                  {PLATFORM_META[id].name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="ai-var" className="block text-xs font-medium text-[#1A1918] mb-1.5">
              Variations
            </label>
            <select
              id="ai-var"
              value={variations}
              onChange={(e) => setVariations(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs bg-white border border-[#CBC5BA]"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} variation{n > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ai-audience" className="block text-xs font-medium text-[#1A1918] mb-1.5">
              Audience (optional)
            </label>
            <input
              id="ai-audience"
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="e.g. indie architects"
              className="w-full px-3 py-2 text-xs bg-white border border-[#CBC5BA]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-5 text-xs text-[#5A5854]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeHashtags}
              onChange={(e) => setIncludeHashtags(e.target.checked)}
              className="accent-[#8B6B43]"
            />
            Include hashtags
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeCta}
              onChange={(e) => setIncludeCta(e.target.checked)}
              className="accent-[#8B6B43]"
            />
            Include call to action
          </label>
        </div>

        {error && (
          <p className="text-xs text-[#9A3B32] bg-[#9A3B32]/8 border border-[#9A3B32]/25 px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] transition-colors disabled:opacity-60 cursor-pointer"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? 'Generating with Gemini...' : 'Generate Copy'}
        </button>
      </form>

      {/* Output */}
      <div className="xl:col-span-7 space-y-4">
        {results.length === 0 && !loading && (
          <div className="border border-dashed border-[#CBC5BA] bg-[#FCFBFA] p-12 text-center">
            <h2 className="font-display text-2xl text-[#1A1918]">Ready to draft</h2>
            <p className="mt-2 text-sm text-[#5A5854] max-w-md mx-auto">
              Choose a mode, add your brief or draft caption, and run generation. Every result can be copied or transferred straight into the Post Creator.
            </p>
          </div>
        )}

        {loading && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="border border-[#E2DED6] bg-[#FCFBFA] p-6 animate-pulse space-y-3">
                <div className="h-4 w-1/3 bg-[#EFECE6]" />
                <div className="h-3 w-full bg-[#EFECE6]" />
                <div className="h-3 w-5/6 bg-[#EFECE6]" />
              </div>
            ))}
          </div>
        )}

        {!loading &&
          results.map((item, idx) => (
            <div key={`${item.title}-${idx}`} className="border border-[#E2DED6] bg-[#FCFBFA] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE6] pb-3">
                <div>
                  <h3 className="font-display text-xl text-[#1A1918]">{item.title}</h3>
                  <p className="text-xs text-[#8B6B43]">{item.platform}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyResult(item, idx)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer"
                  >
                    {copiedIdx === idx ? <Check className="w-3.5 h-3.5 text-[#2F5D46]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedIdx === idx ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => sendToComposer(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] cursor-pointer"
                  >
                    Use in Composer <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {item.hook && (
                <div>
                  <p className="text-[11px] text-[#7B7872] mb-1">Opening hook</p>
                  <p className="text-sm font-medium text-[#1A1918]">{item.hook}</p>
                </div>
              )}

              <div>
                <p className="text-[11px] text-[#7B7872] mb-1">Caption</p>
                <p className="text-sm leading-relaxed text-[#1A1918] whitespace-pre-wrap">{item.caption}</p>
              </div>

              {item.cta && (
                <div>
                  <p className="text-[11px] text-[#7B7872] mb-1">Call to action</p>
                  <p className="text-sm text-[#5A5854]">{item.cta}</p>
                </div>
              )}

              {item.hashtags && item.hashtags.length > 0 && (
                <p className="text-xs font-mono text-[#8B6B43] pt-2 border-t border-[#EFECE6]">
                  {item.hashtags.join(' ')}
                </p>
              )}
            </div>
          ))}
      </div>
    </div>
  );
};
