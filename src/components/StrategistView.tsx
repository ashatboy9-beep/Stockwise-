import React, { useRef, useState } from 'react';
import { CalendarPlus, Loader2, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_PLATFORMS, PLATFORM_META } from '../lib/constants';
import type { PlatformId } from '../types';

type StrategistMode =
  | 'ideas'
  | 'weekly_plan'
  | 'formats'
  | 'posting_strategy'
  | 'campaign'
  | 'calendar'
  | 'analyze_report';

const STRATEGIST_MODES: { id: StrategistMode; label: string }[] = [
  { id: 'ideas', label: 'Content Ideas' },
  { id: 'weekly_plan', label: 'Weekly Plan' },
  { id: 'formats', label: 'Recommended Formats' },
  { id: 'posting_strategy', label: 'Posting Strategy' },
  { id: 'campaign', label: 'Campaign Concept' },
  { id: 'calendar', label: 'Generate Calendar' },
  { id: 'analyze_report', label: 'Analyze Report' },
];

export const StrategistView: React.FC = () => {
  const {
    strategistHistory,
    saveStrategistEntry,
    deleteStrategistEntry,
    createPost,
    activeWorkspace,
    currentUser,
    pushToast,
    setActiveView,
  } = useApp();

  const fileRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<StrategistMode>('weekly_plan');
  const [prompt, setPrompt] = useState('');
  const [niche, setNiche] = useState('');
  const [goals, setGoals] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlatformId[]>(['instagram', 'linkedin', 'x']);
  const [reportContent, setReportContent] = useState('');
  const [reportFileName, setReportFileName] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeEntryId, setActiveEntryId] = useState<string | null>(
    strategistHistory[0]?.id || null
  );

  const togglePlatform = (id: PlatformId) => {
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((p) => p !== id) : prev) : [...prev, id]
    );
  };

  const handleReportUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setError('Report file must be smaller than 1 MB (.csv, .txt, .json).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReportContent(reader.result.slice(0, 15000));
        setReportFileName(file.name);
        setMode('analyze_report');
        pushToast(`Loaded report: ${file.name}`, 'success');
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      setError('Describe your goal, brand, or analysis question first.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/gemini/strategist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          prompt: prompt.trim(),
          niche: niche.trim() || undefined,
          goals: goals.trim() || undefined,
          platforms: selectedPlatforms,
          reportContent: mode === 'analyze_report' ? reportContent : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'AI strategist request failed.');
        return;
      }
      saveStrategistEntry({
        mode: STRATEGIST_MODES.find((m) => m.id === mode)?.label || mode,
        prompt: prompt.trim(),
        summary: data.summary || '',
        keyInsights: Array.isArray(data.keyInsights) ? data.keyInsights : [],
        items: Array.isArray(data.items) ? data.items : [],
      });
      setActiveEntryId(null);
      pushToast('Strategy brief generated and saved to workspace history.', 'success');
    } catch {
      setError('Network error while contacting the strategist endpoint.');
    } finally {
      setLoading(false);
    }
  };

  const displayedEntry =
    (activeEntryId && strategistHistory.find((e) => e.id === activeEntryId)) ||
    strategistHistory[0] ||
    null;

  const sendItemToCalendar = (item: {
    title: string;
    platform: string;
    hook: string;
    draftCaption: string;
  }) => {
    const matched =
      ALL_PLATFORMS.find((p) => item.platform.toLowerCase().includes(p)) || 'instagram';
    const d = new Date();
    d.setDate(d.getDate() + 2);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    createPost({
      title: item.title,
      caption: [item.hook, item.draftCaption].filter(Boolean).join('\n\n'),
      hashtags: [],
      platforms: [matched],
      status: 'draft',
      scheduledDate: iso,
      scheduledTime: '10:00',
      timezone: activeWorkspace.timezone,
      media: [],
      authorName: currentUser?.name || 'Claire Bennett',
    });
    pushToast(`Added "${item.title}" to Content Calendar as a draft.`, 'success');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Brief Builder */}
      <div className="xl:col-span-5 space-y-5">
        <form onSubmit={handleSubmit} className="border border-[#E2DED6] bg-[#FCFBFA] p-6 space-y-5">
          <div>
            <p className="text-xs text-[#8B6B43] font-medium">AI Content Strategist (Gemini)</p>
            <p className="mt-1 text-xs text-[#7B7872]">
              Generate grounded plans, campaigns, calendars, or analyze uploaded CSV/text reports.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {STRATEGIST_MODES.map((m) => (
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

          <div>
            <label htmlFor="strat-prompt" className="block text-xs font-medium text-[#1A1918] mb-1.5">
              Strategic brief / question
            </label>
            <textarea
              id="strat-prompt"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Build a 7-day launch plan for our new architectural lighting collection targeting interior designers..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA] focus:outline-none focus:border-[#8B6B43]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="strat-niche" className="block text-xs font-medium text-[#1A1918] mb-1">
                Niche / industry
              </label>
              <input
                id="strat-niche"
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="e.g. Boutique hospitality"
                className="w-full px-3 py-2 text-xs bg-white border border-[#CBC5BA]"
              />
            </div>
            <div>
              <label htmlFor="strat-goals" className="block text-xs font-medium text-[#1A1918] mb-1">
                Primary goal
              </label>
              <input
                id="strat-goals"
                type="text"
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
                placeholder="e.g. Inbound inquiries"
                className="w-full px-3 py-2 text-xs bg-white border border-[#CBC5BA]"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#1A1918] mb-1.5">Channels in scope</span>
            <div className="flex flex-wrap gap-1.5">
              {ALL_PLATFORMS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => togglePlatform(id)}
                  className={`px-2.5 py-1 text-xs border cursor-pointer ${
                    selectedPlatforms.includes(id)
                      ? 'bg-[#161615] text-white border-[#161615]'
                      : 'bg-white text-[#5A5854] border-[#E2DED6]'
                  }`}
                >
                  {PLATFORM_META[id].name}
                </button>
              ))}
            </div>
          </div>

          {mode === 'analyze_report' && (
            <div className="border-t border-[#E2DED6] pt-4 space-y-2">
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.txt,.json"
                onChange={handleReportUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {reportFileName ? `Loaded: ${reportFileName}` : 'Upload CSV / TXT Report'}
              </button>
              <textarea
                rows={4}
                value={reportContent}
                onChange={(e) => setReportContent(e.target.value)}
                placeholder="Or paste raw CSV/metrics export text directly here..."
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#CBC5BA]"
              />
            </div>
          )}

          {error && (
            <p className="text-xs text-[#9A3B32] bg-[#9A3B32]/8 border border-[#9A3B32]/25 px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Building Strategy...' : 'Generate Strategy'}
          </button>
        </form>

        {/* History */}
        {strategistHistory.length > 0 && (
          <div className="border border-[#E2DED6] bg-[#FCFBFA] p-5">
            <h2 className="font-display text-lg text-[#1A1918] mb-3">Saved Strategy History</h2>
            <div className="divide-y divide-[#E2DED6]">
              {strategistHistory.map((entry) => (
                <div key={entry.id} className="py-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveEntryId(entry.id)}
                    className="text-left min-w-0 cursor-pointer"
                  >
                    <p className="text-xs font-medium text-[#1A1918] truncate">{entry.prompt}</p>
                    <p className="text-[11px] text-[#7B7872]">
                      {entry.mode} · {new Date(entry.createdAt).toLocaleDateString()}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteStrategistEntry(entry.id)}
                    aria-label="Delete entry"
                    className="text-[#7B7872] hover:text-[#9A3B32] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right Strategy Output */}
      <div className="xl:col-span-7">
        {!displayedEntry ? (
          <div className="border border-dashed border-[#CBC5BA] bg-[#FCFBFA] p-12 text-center">
            <h2 className="font-display text-2xl text-[#1A1918]">Your strategist desk is ready</h2>
            <p className="mt-2 text-sm text-[#5A5854] max-w-md mx-auto">
              Generate weekly plans, campaign arcs, or calendar drafts. Each recommended post can be saved straight to your Content Calendar in one click.
            </p>
          </div>
        ) : (
          <div className="border border-[#E2DED6] bg-[#FCFBFA] p-6 md:p-7 space-y-6">
            <div className="border-b border-[#E2DED6] pb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#8B6B43] font-medium">{displayedEntry.mode}</p>
                <h2 className="mt-1 font-display text-2xl text-[#1A1918]">Strategic Plan</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('calendar')}
                className="text-xs font-medium text-[#8B6B43] hover:text-[#1A1918] underline underline-offset-4 cursor-pointer"
              >
                View Calendar
              </button>
            </div>

            <p className="text-sm leading-relaxed text-[#1A1918]">{displayedEntry.summary}</p>

            {displayedEntry.keyInsights.length > 0 && (
              <div className="bg-[#EFECE6]/70 p-4 border border-[#E2DED6]">
                <p className="text-xs font-medium text-[#1A1918] mb-2">Key takeaways</p>
                <ul className="space-y-1.5 text-xs text-[#5A5854] list-disc pl-4">
                  {displayedEntry.keyInsights.map((ins, i) => (
                    <li key={i}>{ins}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-4">
              {displayedEntry.items.map((item, idx) => (
                <div key={`${item.title}-${idx}`} className="border border-[#E2DED6] bg-white p-5 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] text-[#8B6B43]">
                        {item.dayOrPhase} · {item.platform} · {item.format}
                      </p>
                      <h3 className="mt-0.5 font-display text-lg text-[#1A1918]">{item.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => sendItemToCalendar(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBC5BA] hover:border-[#1A1918] cursor-pointer whitespace-nowrap"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" /> Add Draft
                    </button>
                  </div>
                  <p className="text-xs font-medium text-[#1A1918]">Hook: {item.hook}</p>
                  <p className="text-xs leading-relaxed text-[#5A5854] whitespace-pre-wrap">
                    {item.draftCaption}
                  </p>
                  <p className="text-[11px] text-[#7B7872] pt-2 border-t border-[#EFECE6]">
                    Why it works: {item.rationale}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
