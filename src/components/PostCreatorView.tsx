import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Hash,
  ImagePlus,
  Send,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ALL_PLATFORMS,
  FOUNDER_AVATAR_URL,
  PLATFORM_META,
  TIMEZONES,
} from '../lib/constants';
import type { PlatformId, PostMedia, PostStatus } from '../types';
import { PlatformIcon } from './PlatformIcon';

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const PostCreatorView: React.FC = () => {
  const {
    posts,
    editingPostId,
    setEditingPostId,
    draftHandoff,
    setDraftHandoff,
    createPost,
    updatePost,
    deletePost,
    activeWorkspace,
    currentUser,
    hashtagCollections,
    pushToast,
    setActiveView,
    addNotification,
    authToken,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const existingPost = editingPostId ? posts.find((p) => p.id === editingPostId) : undefined;

  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [hashtagInput, setHashtagInput] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<PlatformId[]>(['instagram', 'linkedin']);
  const [scheduledDate, setScheduledDate] = useState(todayIso());
  const [scheduledTime, setScheduledTime] = useState('10:00');
  const [timezone, setTimezone] = useState(activeWorkspace.timezone);
  const [media, setMedia] = useState<PostMedia[]>([]);
  const [previewPlatform, setPreviewPlatform] = useState<PlatformId>('instagram');
  const [error, setError] = useState('');
  const [publishNoticeOpen, setPublishNoticeOpen] = useState(false);
  const [publishServerMsg, setPublishServerMsg] = useState('');

  useEffect(() => {
    if (existingPost) {
      setTitle(existingPost.title);
      setCaption(existingPost.caption);
      setHashtags(existingPost.hashtags);
      setPlatforms(existingPost.platforms);
      setScheduledDate(existingPost.scheduledDate);
      setScheduledTime(existingPost.scheduledTime);
      setTimezone(existingPost.timezone);
      setMedia(existingPost.media);
      if (existingPost.platforms[0]) setPreviewPlatform(existingPost.platforms[0]);
    } else if (draftHandoff) {
      setTitle(draftHandoff.title || 'Draft from AI Caption Studio');
      setCaption(draftHandoff.caption);
      setHashtags(draftHandoff.hashtags);
      if (draftHandoff.platforms.length > 0) {
        setPlatforms(draftHandoff.platforms);
        setPreviewPlatform(draftHandoff.platforms[0]);
      }
      setMedia([]);
      setDraftHandoff(null);
    } else {
      setTitle('');
      setCaption('');
      setHashtags([]);
      setPlatforms(['instagram', 'linkedin']);
      setScheduledDate(todayIso());
      setScheduledTime('10:00');
      setTimezone(activeWorkspace.timezone);
      setMedia([]);
      setPreviewPlatform('instagram');
    }
  }, [existingPost, draftHandoff, activeWorkspace.timezone, setDraftHandoff]);

  const togglePlatform = (id: PlatformId) => {
    setPlatforms((prev) => {
      const exists = prev.includes(id);
      if (exists && prev.length === 1) return prev;
      const next = exists ? prev.filter((p) => p !== id) : [...prev, id];
      if (!next.includes(previewPlatform)) setPreviewPlatform(next[0]);
      return next;
    });
  };

  const addHashtagFromInput = () => {
    const tokens = hashtagInput
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
    if (tokens.length === 0) return;
    setHashtags((prev) => Array.from(new Set([...prev, ...tokens])));
    setHashtagInput('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setError('');
    for (const file of files) {
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      if (!isImage && !isVideo) {
        setError('Only image and video files are supported.');
        continue;
      }
      if (file.size > 15 * 1024 * 1024) {
        setError('File exceeds 15 MB preview limit. Use cloud storage for larger videos.');
        continue;
      }
      if (isImage && file.size <= 1.2 * 1024 * 1024) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setMedia((prev) => [
              ...prev,
              {
                id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                name: file.name,
                type: 'image',
                url: reader.result as string,
                sizeBytes: file.size,
              },
            ]);
          }
        };
        reader.readAsDataURL(file);
      } else {
        const url = URL.createObjectURL(file);
        setMedia((prev) => [
          ...prev,
          {
            id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            name: file.name,
            type: isVideo ? 'video' : 'image',
            url,
            sizeBytes: file.size,
          },
        ]);
        if (isVideo) {
          pushToast('Video attached for session preview. Persistent video storage requires Firebase Storage.', 'info');
        }
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const saveWithStatus = (status: PostStatus) => {
    setError('');
    if (!title.trim()) {
      setError('Enter a post title so your team can identify it in the calendar.');
      return;
    }
    if (!caption.trim()) {
      setError('Write a caption before saving or scheduling.');
      return;
    }
    if (existingPost) {
      updatePost(existingPost.id, {
        title: title.trim(),
        caption: caption.trim(),
        hashtags,
        platforms,
        status,
        scheduledDate,
        scheduledTime,
        timezone,
        media,
      });
      pushToast(`Post updated (${status.replace('_', ' ')}).`, 'success');
    } else {
      const created = createPost({
        title: title.trim(),
        caption: caption.trim(),
        hashtags,
        platforms,
        status,
        scheduledDate,
        scheduledTime,
        timezone,
        media,
        authorName: currentUser?.name || 'Claire Bennett',
      });
      setEditingPostId(created.id);
      pushToast(
        status === 'scheduled'
          ? `Scheduled in local calendar for ${scheduledDate} ${scheduledTime} (${timezone}).`
          : `Saved as ${status.replace('_', ' ')}.`,
        'success'
      );
    }
  };

  const handlePublishAttempt = async () => {
    if (!title.trim() || !caption.trim()) {
      setError('Add a title and caption first.');
      return;
    }
    setError('');
    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          caption: caption.trim(),
          platforms,
        }),
      });
      const data = await res.json();
      setPublishServerMsg(
        data.error ||
          'Direct publishing requires connected OAuth tokens and platform API approval.'
      );
    } catch {
      setPublishServerMsg('Could not reach the server publishing endpoint.');
    }
    setPublishNoticeOpen(true);
    addNotification(
      'integration',
      `Publishing blocked: ${title.trim()}`,
      `Official OAuth API tokens are not connected for ${platforms.map((p) => PLATFORM_META[p].name).join(', ')}. Flag post as Needs Integration until configured.`
    );
  };

  const activeMeta = PLATFORM_META[previewPlatform];
  const fullPreviewText = [caption.trim(), hashtags.join(' ')].filter(Boolean).join('\n\n');
  const charOverLimit = fullPreviewText.length > activeMeta.maxChars;
  const authorName = currentUser?.name || 'Your Brand Studio';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#8B6B43] font-medium">
            {existingPost ? 'Editing Existing Post' : 'New Post Composition'}
          </p>
          <p className="text-sm text-[#5A5854]">
            Compose, attach media, preview per network, and queue on your workspace calendar.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {existingPost && (
            <button
              type="button"
              onClick={() => {
                deletePost(existingPost.id);
                setEditingPostId(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#9A3B32] border border-[#9A3B32]/30 hover:bg-[#9A3B32]/8 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveView('captions')}
            className="px-3.5 py-2 text-xs font-medium border border-[#CBC5BA] bg-[#FCFBFA] hover:border-[#1A1918] cursor-pointer"
          >
            Draft with AI Caption Studio
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Composer */}
        <div className="xl:col-span-7 border border-[#E2DED6] bg-[#FCFBFA] p-6 space-y-6">
          <div>
            <label htmlFor="post-title" className="block text-xs font-medium text-[#1A1918] mb-1.5">
              Internal post title
            </label>
            <input
              id="post-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Autumn studio lookbook carousel"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBC5BA] focus:outline-none focus:border-[#8B6B43]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1A1918] mb-2">
              Target social platforms
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ALL_PLATFORMS.map((id) => {
                const active = platforms.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => togglePlatform(id)}
                    className={`flex items-center gap-2 px-3 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#161615] text-[#F7F5F0] border-[#161615]'
                        : 'bg-white text-[#5A5854] border-[#E2DED6] hover:border-[#1A1918]'
                    }`}
                  >
                    <PlatformIcon platform={id} className="w-3.5 h-3.5 shrink-0" />
                    <span>{PLATFORM_META[id].name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="post-caption" className="text-xs font-medium text-[#1A1918]">
                Caption copy
              </label>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  charOverLimit ? 'text-[#9A3B32] font-medium' : 'text-[#7B7872]'
                }`}
              >
                {fullPreviewText.length} / {activeMeta.maxChars} ({activeMeta.name})
              </span>
            </div>
            <textarea
              id="post-caption"
              rows={7}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write your opening hook, core message, and natural call to action..."
              className="w-full px-3.5 py-3 text-sm leading-relaxed bg-white border border-[#CBC5BA] focus:outline-none focus:border-[#8B6B43]"
            />
          </div>

          {/* Hashtags */}
          <div>
            <label htmlFor="post-hashtags" className="block text-xs font-medium text-[#1A1918] mb-1.5">
              Hashtags
            </label>
            <div className="flex gap-2">
              <input
                id="post-hashtags"
                type="text"
                value={hashtagInput}
                onChange={(e) => setHashtagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addHashtagFromInput();
                  }
                }}
                placeholder="Type #tags separated by spaces or commas"
                className="flex-1 px-3.5 py-2 text-sm bg-white border border-[#CBC5BA] focus:outline-none focus:border-[#8B6B43]"
              />
              <button
                type="button"
                onClick={addHashtagFromInput}
                className="px-4 py-2 text-xs font-medium border border-[#161615] text-[#1A1918] hover:bg-[#161615] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Add Tags
              </button>
            </div>
            {hashtagCollections.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#7B7872]">
                <Hash className="w-3 h-3" />
                <span>Insert collection:</span>
                {hashtagCollections.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setHashtags((prev) => Array.from(new Set([...prev, ...col.tags])))}
                    className="text-[#8B6B43] hover:text-[#1A1918] underline underline-offset-4 cursor-pointer"
                  >
                    {col.name}
                  </button>
                ))}
              </div>
            )}
            {hashtags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-[#5A5854]">
                {hashtags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1">
                    <span className="font-mono text-[#1A1918]">{tag}</span>
                    <button
                      type="button"
                      onClick={() => setHashtags((prev) => prev.filter((t) => t !== tag))}
                      aria-label={`Remove ${tag}`}
                      className="text-[#7B7872] hover:text-[#9A3B32] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Media Upload */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#1A1918]">Media attachments</span>
              <div className="flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Upload Image / Video
                </button>
              </div>
            </div>
            {media.length === 0 ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-7 border border-dashed border-[#CBC5BA] bg-[#F7F5F0] text-center text-xs text-[#7B7872] hover:border-[#8B6B43] transition-colors cursor-pointer"
              >
                Click to upload images or videos (max 15 MB preview). Large videos persist in session memory until cloud storage is connected.
              </button>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {media.map((m) => (
                  <div key={m.id} className="relative border border-[#E2DED6] bg-[#EFECE6] aspect-square overflow-hidden group">
                    {m.type === 'image' ? (
                      <img src={m.url} alt={m.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-[#161615] text-[#F7F5F0]">
                        <Video className="w-5 h-5 mb-1 text-[#C7A77D]" />
                        <span className="text-[11px] truncate w-full">{m.name}</span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setMedia((prev) => prev.filter((item) => item.id !== m.id))}
                      aria-label={`Remove ${m.name}`}
                      className="absolute top-1.5 right-1.5 p-1 bg-[#161615]/80 text-white hover:bg-[#9A3B32] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Schedule Settings */}
          <div className="border-t border-[#E2DED6] pt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="sched-date" className="block text-xs font-medium text-[#1A1918] mb-1.5">
                Date
              </label>
              <input
                id="sched-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBC5BA]"
              />
            </div>
            <div>
              <label htmlFor="sched-time" className="block text-xs font-medium text-[#1A1918] mb-1.5">
                Time
              </label>
              <input
                id="sched-time"
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBC5BA]"
              />
            </div>
            <div>
              <label htmlFor="sched-tz" className="block text-xs font-medium text-[#1A1918] mb-1.5">
                Timezone
              </label>
              <select
                id="sched-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#CBC5BA]"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p className="text-xs text-[#9A3B32] bg-[#9A3B32]/8 border border-[#9A3B32]/25 px-3 py-2">
              {error}
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => saveWithStatus('scheduled')}
              className="px-5 py-2.5 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] transition-colors cursor-pointer"
            >
              Schedule in Calendar
            </button>
            <button
              type="button"
              onClick={() => saveWithStatus('draft')}
              className="px-4 py-2.5 text-xs font-medium border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => saveWithStatus('pending_approval')}
              className="px-4 py-2.5 text-xs font-medium border border-[#8B6B43]/50 text-[#8B6B43] hover:bg-[#F2ECE2] cursor-pointer"
            >
              Submit for Approval
            </button>
            <button
              type="button"
              onClick={handlePublishAttempt}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-[#5A5854] hover:text-[#1A1918] cursor-pointer ml-auto"
            >
              <Send className="w-3.5 h-3.5" /> Publish Now
            </button>
          </div>
        </div>

        {/* Right Platform-Specific Preview */}
        <div className="xl:col-span-5 space-y-4">
          <div className="border border-[#E2DED6] bg-[#FCFBFA] p-5">
            <p className="text-xs font-medium text-[#1A1918] mb-3">Platform preview</p>
            <div className="flex flex-wrap gap-1 border-b border-[#E2DED6] pb-3 mb-5">
              {platforms.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPreviewPlatform(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    previewPlatform === id
                      ? 'bg-[#EFECE6] text-[#1A1918]'
                      : 'text-[#7B7872] hover:text-[#1A1918]'
                  }`}
                >
                  <PlatformIcon platform={id} className="w-3.5 h-3.5" />
                  {PLATFORM_META[id].name}
                </button>
              ))}
            </div>

            {/* Simulated feed card framed cleanly */}
            <div className="border border-[#E2DED6] bg-white">
              <div className="px-4 py-3 flex items-center justify-between border-b border-[#EFECE6]">
                <div className="flex items-center gap-2.5">
                  <img
                    src={currentUser?.avatarUrl || FOUNDER_AVATAR_URL}
                    alt={authorName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 object-cover rounded-full bg-[#EFECE6]"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#1A1918]">{authorName}</p>
                    <p className="text-[11px] text-[#7B7872]">
                      {PLATFORM_META[previewPlatform].handleHint} · {PLATFORM_META[previewPlatform].name}
                    </p>
                  </div>
                </div>
                <PlatformIcon platform={previewPlatform} className="w-4 h-4 text-[#7B7872]" />
              </div>

              {media.length > 0 && (previewPlatform === 'instagram' || previewPlatform === 'tiktok' || previewPlatform === 'youtube') && (
                <div className={`${previewPlatform === 'tiktok' ? 'aspect-[9/12] max-h-[340px]' : 'aspect-square max-h-[320px]'} w-full bg-[#EFECE6] overflow-hidden`}>
                  {media[0].type === 'image' ? (
                    <img src={media[0].url} alt={media[0].name} className="w-full h-full object-cover" />
                  ) : (
                    <video src={media[0].url} controls className="w-full h-full object-cover" />
                  )}
                </div>
              )}

              <div className="p-4 space-y-2.5">
                {previewPlatform === 'youtube' && (
                  <p className="text-sm font-semibold text-[#1A1918]">
                    {title || 'Untitled YouTube Upload'}
                  </p>
                )}
                <p className="text-[13px] leading-relaxed text-[#1A1918] whitespace-pre-wrap">
                  {caption.trim() || 'Your caption preview will appear here as you compose.'}
                </p>
                {hashtags.length > 0 && (
                  <p className="text-xs text-[#8B6B43] leading-relaxed">{hashtags.join(' ')}</p>
                )}
              </div>

              {media.length > 0 && (previewPlatform === 'linkedin' || previewPlatform === 'x' || previewPlatform === 'facebook') && (
                <div className="px-4 pb-4">
                  <div className="border border-[#E2DED6] aspect-[16/10] bg-[#EFECE6] overflow-hidden">
                    {media[0].type === 'image' ? (
                      <img src={media[0].url} alt={media[0].name} className="w-full h-full object-cover" />
                    ) : (
                      <video src={media[0].url} controls className="w-full h-full object-cover" />
                    )}
                  </div>
                </div>
              )}

              <div className="px-4 py-2.5 border-t border-[#EFECE6] flex items-center justify-between text-[11px] text-[#7B7872]">
                <span className="font-mono tabular-nums">
                  {scheduledDate} · {scheduledTime} ({timezone})
                </span>
                <span>Preview only</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {publishNoticeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161615]/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-md w-full bg-[#FCFBFA] border border-[#E2DED6] p-7">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#9A3B32] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-xl text-[#1A1918]">
                  Direct publishing requires platform API integration
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5A5854]">
                  {publishServerMsg ||
                    `SOCIALPILOT cannot publish directly to ${platforms.map((p) => PLATFORM_META[p].name).join(', ')} because official OAuth credentials and publishing permissions are not configured. Your post has NOT been published.`}
                </p>
                <p className="mt-2 text-xs text-[#7B7872]">
                  You can save it with status <span className="font-medium text-[#1A1918]">Needs Integration</span> so your team retains the exact schedule until API credentials are wired.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPublishNoticeOpen(false)}
                className="px-4 py-2 text-xs font-medium border border-[#CBC5BA] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  saveWithStatus('needs_integration');
                  setPublishNoticeOpen(false);
                }}
                className="px-4 py-2 text-xs font-medium bg-[#161615] text-[#F7F5F0] cursor-pointer"
              >
                Flag as Needs Integration
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
