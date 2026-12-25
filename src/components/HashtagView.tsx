import React, { useState } from 'react';
import { Copy, Loader2, Plus, Search, Star, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_PLATFORMS, PLATFORM_META } from '../lib/constants';
import type { PlatformId } from '../types';

interface DiscoveredGroup {
  category: string;
  description: string;
  tags: string[];
}

export const HashtagView: React.FC = () => {
  const {
    hashtagCollections,
    favouriteTags,
    toggleFavouriteTag,
    createHashtagCollection,
    deleteHashtagCollection,
    pushToast,
  } = useApp();

  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState<PlatformId | 'all'>('instagram');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [groups, setGroups] = useState<DiscoveredGroup[]>([]);

  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [newColTags, setNewColTags] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/gemini/hashtags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: query.trim(), platform }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not explore hashtags.');
        setGroups([]);
        return;
      }
      setGroups(Array.isArray(data.groups) ? data.groups : []);
    } catch {
      setError('Network error contacting hashtag discovery endpoint.');
    } finally {
      setLoading(false);
    }
  };

  const copyTags = (tags: string[], label: string) => {
    navigator.clipboard.writeText(tags.join(' ')).catch(() => undefined);
    pushToast(`Copied ${tags.length} tags (${label}).`, 'success');
  };

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    const parsed = newColTags
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    createHashtagCollection(newColName, newColDesc, parsed);
    setNewColName('');
    setNewColDesc('');
    setNewColTags('');
  };

  return (
    <div className="space-y-8">
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="border border-[#E2DED6] bg-[#FCFBFA] p-6 space-y-4">
        <div>
          <p className="text-xs text-[#8B6B43] font-medium">Editorial Hashtag Research</p>
          <p className="mt-1 text-xs text-[#7B7872]">
            Explore thematically grouped hashtags via Gemini. SOCIALPILOT does not fabricate live popularity scores or post volume metrics.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7B7872] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topic (e.g. minimalist interiors, indie coffee roaster, B2B SaaS)..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#CBC5BA] focus:outline-none focus:border-[#8B6B43]"
            />
          </div>
          <select
            aria-label="Target platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value as PlatformId | 'all')}
            className="px-3 py-2.5 text-xs bg-white border border-[#CBC5BA]"
          >
            <option value="all">All Platforms</option>
            {ALL_PLATFORMS.map((id) => (
              <option key={id} value={id}>
                {PLATFORM_META[id].name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Explore Tags
          </button>
        </div>

        {error && (
          <p className="text-xs text-[#9A3B32] bg-[#9A3B32]/8 border border-[#9A3B32]/25 px-3 py-2">
            {error}
          </p>
        )}
      </form>

      {/* Discovered Groups */}
      {groups.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {groups.map((group) => (
            <div key={group.category} className="border border-[#E2DED6] bg-[#FCFBFA] p-5 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-lg text-[#1A1918]">{group.category}</h2>
                <p className="mt-1 text-xs text-[#7B7872]">{group.description}</p>
                <div className="mt-4 flex flex-wrap gap-x-3 gap-y-2">
                  {group.tags.map((rawTag) => {
                    const tag = rawTag.startsWith('#') ? rawTag : `#${rawTag}`;
                    const fav = favouriteTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleFavouriteTag(tag)}
                        title={fav ? 'Remove from favourites' : 'Save to favourites'}
                        className="inline-flex items-center gap-1 font-mono text-xs text-[#1A1918] hover:text-[#8B6B43] cursor-pointer"
                      >
                        <Star
                          className={`w-3 h-3 ${fav ? 'fill-[#8B6B43] text-[#8B6B43]' : 'text-[#CBC5BA]'}`}
                        />
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-5 pt-3 border-t border-[#EFECE6] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => copyTags(group.tags, group.category)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1A1918] hover:text-[#8B6B43] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Group
                </button>
                <button
                  type="button"
                  onClick={() =>
                    createHashtagCollection(group.category, group.description, group.tags)
                  }
                  className="text-xs font-medium text-[#8B6B43] hover:text-[#1A1918] cursor-pointer"
                >
                  + Save Collection
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Favourites */}
      <div className="border border-[#E2DED6] bg-[#FCFBFA] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl text-[#1A1918]">Favourite Hashtags</h2>
            <p className="text-xs text-[#7B7872]">Click any tag to remove, or copy your entire set</p>
          </div>
          {favouriteTags.length > 0 && (
            <button
              type="button"
              onClick={() => copyTags(favouriteTags, 'Favourites')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Copy All Favourites
            </button>
          )}
        </div>
        {favouriteTags.length === 0 ? (
          <p className="text-xs text-[#7B7872]">No favourite hashtags saved yet.</p>
        ) : (
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {favouriteTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleFavouriteTag(tag)}
                className="inline-flex items-center gap-1 font-mono text-xs text-[#1A1918] hover:text-[#9A3B32] cursor-pointer"
              >
                <Star className="w-3 h-3 fill-[#8B6B43] text-[#8B6B43]" />
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Collections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-xl text-[#1A1918]">Saved Collections</h2>
          {hashtagCollections.length === 0 ? (
            <p className="text-sm text-[#7B7872]">No collections created yet in this workspace.</p>
          ) : (
            hashtagCollections.map((col) => (
              <div key={col.id} className="border border-[#E2DED6] bg-[#FCFBFA] p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg text-[#1A1918]">{col.name}</h3>
                    {col.description && (
                      <p className="mt-0.5 text-xs text-[#7B7872]">{col.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyTags(col.tags, col.name)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHashtagCollection(col.id)}
                      aria-label={`Delete ${col.name}`}
                      className="p-1 text-[#7B7872] hover:text-[#9A3B32] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-3 font-mono text-xs text-[#5A5854] leading-relaxed">
                  {col.tags.join(' ')}
                </p>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleCreateCollection}
          className="lg:col-span-5 border border-[#E2DED6] bg-[#FCFBFA] p-6 space-y-4"
        >
          <h2 className="font-display text-xl text-[#1A1918]">Create New Collection</h2>
          <div>
            <label htmlFor="col-name" className="block text-xs font-medium text-[#1A1918] mb-1">
              Collection name
            </label>
            <input
              id="col-name"
              type="text"
              required
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="e.g. Product Launch Tags"
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBC5BA]"
            />
          </div>
          <div>
            <label htmlFor="col-desc" className="block text-xs font-medium text-[#1A1918] mb-1">
              Description (optional)
            </label>
            <input
              id="col-desc"
              type="text"
              value={newColDesc}
              onChange={(e) => setNewColDesc(e.target.value)}
              placeholder="When to reuse this group"
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBC5BA]"
            />
          </div>
          <div>
            <label htmlFor="col-tags" className="block text-xs font-medium text-[#1A1918] mb-1">
              Hashtags (space or comma separated)
            </label>
            <textarea
              id="col-tags"
              rows={3}
              required
              value={newColTags}
              onChange={(e) => setNewColTags(e.target.value)}
              placeholder="#DesignStudio #BrandLaunch #CreativeOps"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBC5BA]"
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Save Collection
          </button>
        </form>
      </div>
    </div>
  );
};
