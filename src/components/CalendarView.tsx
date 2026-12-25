import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_PLATFORMS, PLATFORM_META } from '../lib/constants';
import { exportCalendarToCsv } from '../lib/export';
import type { PlatformId, PostStatus, SocialPost } from '../types';
import { PlatformIcon } from './PlatformIcon';

type CalendarMode = 'month' | 'week' | 'day';

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const CalendarView: React.FC = () => {
  const {
    posts,
    movePostDate,
    deletePost,
    setEditingPostId,
    setActiveView,
    activeWorkspace,
  } = useApp();

  const [viewMode, setViewMode] = useState<CalendarMode>('month');
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [platformFilter, setPlatformFilter] = useState<PlatformId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<PostStatus | 'all'>('all');
  const [draggedPostId, setDraggedPostId] = useState<string | null>(null);
  const [dropTargetDate, setDropTargetDate] = useState<string | null>(null);

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (platformFilter !== 'all' && !p.platforms.includes(platformFilter)) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      return true;
    });
  }, [posts, platformFilter, statusFilter]);

  const monthCells = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday start
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { date: Date; iso: string; inMonth: boolean }[] = [];

    for (let i = startWeekday; i > 0; i--) {
      const d = new Date(year, month, 1 - i);
      cells.push({ date: d, iso: toIsoDate(d), inMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      cells.push({ date: d, iso: toIsoDate(d), inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const last = cells[cells.length - 1].date;
      const d = new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1);
      cells.push({ date: d, iso: toIsoDate(d), inMonth: false });
    }
    return cells;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const current = new Date(cursorDate);
    const dayOffset = (current.getDay() + 6) % 7;
    current.setDate(current.getDate() - dayOffset);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(current.getFullYear(), current.getMonth(), current.getDate() + i);
      return { date: d, iso: toIsoDate(d) };
    });
  }, [cursorDate]);

  const shiftDate = (direction: -1 | 1) => {
    const next = new Date(cursorDate);
    if (viewMode === 'month') next.setMonth(next.getMonth() + direction);
    else if (viewMode === 'week') next.setDate(next.getDate() + direction * 7);
    else next.setDate(next.getDate() + direction);
    setCursorDate(next);
  };

  const statusTextColor = (status: PostStatus) => {
    switch (status) {
      case 'scheduled':
      case 'approved':
        return 'text-[#2F5D46]';
      case 'pending_approval':
        return 'text-[#8B6B43]';
      case 'needs_integration':
      case 'rejected':
        return 'text-[#9A3B32]';
      default:
        return 'text-[#7B7872]';
    }
  };

  const openEditor = (postId: string) => {
    setEditingPostId(postId);
    setActiveView('creator');
  };

  const renderPostChip = (post: SocialPost) => (
    <div
      key={post.id}
      draggable
      onDragStart={() => setDraggedPostId(post.id)}
      onDragEnd={() => {
        setDraggedPostId(null);
        setDropTargetDate(null);
      }}
      onClick={() => openEditor(post.id)}
      className="group border border-[#E2DED6] bg-white hover:border-[#8B6B43] px-2.5 py-2 cursor-grab active:cursor-grabbing transition-colors"
    >
      <div className="flex items-center justify-between gap-1 text-[10px] text-[#7B7872]">
        <span className="font-mono tabular-nums">{post.scheduledTime}</span>
        <span className="flex items-center gap-1">
          {post.platforms.slice(0, 2).map((p) => (
            <PlatformIcon key={p} platform={p} className="w-2.5 h-2.5" />
          ))}
        </span>
      </div>
      <p className="mt-1 text-xs font-medium text-[#1A1918] line-clamp-1">{post.title}</p>
      <div className="mt-1 flex items-center justify-between gap-1">
        <span className={`text-[10px] capitalize ${statusTextColor(post.status)}`}>
          {post.status.replace('_', ' ')}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            deletePost(post.id);
          }}
          aria-label={`Delete ${post.title}`}
          className="opacity-0 group-hover:opacity-100 text-[#7B7872] hover:text-[#9A3B32] cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );

  const headingLabel =
    viewMode === 'month'
      ? cursorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
      : viewMode === 'week'
      ? `${weekDays[0].date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} — ${weekDays[6].date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
      : cursorDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  const dayIso = toIsoDate(cursorDate);
  const dayPosts = filteredPosts.filter((p) => p.scheduledDate === dayIso);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-[#E2DED6] bg-[#FCFBFA] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex border border-[#E2DED6] bg-[#EFECE6] p-0.5">
            {(['month', 'week', 'day'] as CalendarMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  viewMode === mode ? 'bg-[#FCFBFA] text-[#1A1918]' : 'text-[#5A5854]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              aria-label="Previous period"
              className="p-1.5 border border-[#E2DED6] bg-white hover:border-[#1A1918] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursorDate(new Date())}
              className="px-3 py-1.5 text-xs font-medium border border-[#E2DED6] bg-white hover:border-[#1A1918] cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftDate(1)}
              aria-label="Next period"
              className="p-1.5 border border-[#E2DED6] bg-white hover:border-[#1A1918] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <h2 className="font-display text-lg text-[#1A1918] ml-1">{headingLabel}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by platform"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as PlatformId | 'all')}
            className="px-3 py-1.5 text-xs bg-white border border-[#CBC5BA]"
          >
            <option value="all">All Platforms</option>
            {ALL_PLATFORMS.map((id) => (
              <option key={id} value={id}>
                {PLATFORM_META[id].name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as PostStatus | 'all')}
            className="px-3 py-1.5 text-xs bg-white border border-[#CBC5BA]"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="scheduled">Scheduled</option>
            <option value="needs_integration">Needs Integration</option>
          </select>

          <button
            type="button"
            onClick={() => exportCalendarToCsv(filteredPosts, activeWorkspace.name)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingPostId(null);
              setActiveView('creator');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Create Post
          </button>
        </div>
      </div>

      <p className="text-xs text-[#7B7872]">
        Tip: Drag any post card onto another date cell to reschedule instantly. Times reflect workspace timezone ({activeWorkspace.timezone}).
      </p>

      {viewMode === 'month' && (
        <div className="border border-[#E2DED6] bg-[#FCFBFA] overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-7 border-b border-[#E2DED6] bg-[#EFECE6] text-xs font-medium text-[#5A5854]">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div key={d} className="px-3 py-2.5 border-r last:border-r-0 border-[#E2DED6]">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {monthCells.map((cell) => {
                const cellPosts = filteredPosts.filter((p) => p.scheduledDate === cell.iso);
                const isToday = cell.iso === toIsoDate(new Date());
                const isTarget = dropTargetDate === cell.iso;
                return (
                  <div
                    key={cell.iso}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDropTargetDate(cell.iso);
                    }}
                    onDragLeave={() => setDropTargetDate(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedPostId) movePostDate(draggedPostId, cell.iso);
                      setDraggedPostId(null);
                      setDropTargetDate(null);
                    }}
                    className={`min-h-[124px] p-2 border-b border-r border-[#E2DED6] transition-colors ${
                      !cell.inMonth ? 'bg-[#F7F5F0]/70 opacity-70' : ''
                    } ${isTarget ? 'bg-[#F2ECE2]' : ''}`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          isToday ? 'font-semibold text-[#8B6B43]' : 'text-[#5A5854]'
                        }`}
                      >
                        {cell.date.getDate()}
                      </span>
                      {isToday && <span className="text-[10px] text-[#8B6B43]">Today</span>}
                    </div>
                    <div className="space-y-1.5">{cellPosts.map(renderPostChip)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {viewMode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 border border-[#E2DED6] bg-[#FCFBFA] divide-y md:divide-y-0 md:divide-x divide-[#E2DED6]">
          {weekDays.map((day) => {
            const items = filteredPosts.filter((p) => p.scheduledDate === day.iso);
            const isTarget = dropTargetDate === day.iso;
            return (
              <div
                key={day.iso}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetDate(day.iso);
                }}
                onDragLeave={() => setDropTargetDate(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedPostId) movePostDate(draggedPostId, day.iso);
                  setDraggedPostId(null);
                  setDropTargetDate(null);
                }}
                className={`min-h-[260px] p-3 ${isTarget ? 'bg-[#F2ECE2]' : ''}`}
              >
                <p className="text-xs font-medium text-[#1A1918]">
                  {day.date.toLocaleDateString(undefined, { weekday: 'short' })}
                </p>
                <p className="font-mono text-[11px] text-[#7B7872] tabular-nums mb-3">
                  {day.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </p>
                <div className="space-y-2">{items.map(renderPostChip)}</div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'day' && (
        <div className="border border-[#E2DED6] bg-[#FCFBFA] p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium text-[#1A1918]">
              Schedule for <span className="font-mono tabular-nums">{dayIso}</span>
            </p>
            <span className="text-xs text-[#7B7872] tabular-nums">{dayPosts.length} post(s)</span>
          </div>
          {dayPosts.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-[#CBC5BA]">
              <p className="text-sm text-[#5A5854]">No posts scheduled on this date.</p>
              <button
                type="button"
                onClick={() => {
                  setEditingPostId(null);
                  setActiveView('creator');
                }}
                className="mt-4 px-4 py-2 text-xs font-medium bg-[#161615] text-[#F7F5F0] cursor-pointer"
              >
                Schedule a Post
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E2DED6]">
              {dayPosts.map((post) => (
                <div key={post.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#7B7872]">
                      <span className="font-mono tabular-nums text-[#1A1918]">{post.scheduledTime}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`capitalize ${statusTextColor(post.status)}`}>
                        {post.status.replace('_', ' ')}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-lg text-[#1A1918]">{post.title}</h3>
                    <p className="mt-1 text-xs text-[#5A5854] line-clamp-2 max-w-2xl">{post.caption}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditor(post.id)}
                      className="px-3 py-1.5 text-xs font-medium border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer"
                    >
                      Edit Post
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePost(post.id)}
                      className="px-3 py-1.5 text-xs font-medium text-[#9A3B32] border border-[#9A3B32]/30 hover:bg-[#9A3B32]/8 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
