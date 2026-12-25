import React from 'react';
import { ArrowRight, Calendar, FileEdit, Link2, PenTool } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import {
  PLATFORM_META,
  SAMPLE_GROWTH_MONTHLY,
  SAMPLE_PLATFORM_METRICS,
} from '../lib/constants';
import { PlatformIcon } from './PlatformIcon';

export const DashboardView: React.FC = () => {
  const {
    posts,
    integrations,
    notifications,
    activeWorkspace,
    geminiConfigured,
    serverSyncEnabled,
    lastSyncedAt,
    setActiveView,
    setEditingPostId,
  } = useApp();

  const connectedCount = integrations.filter((i) => i.connected).length;
  const scheduledCount = posts.filter((p) => p.status === 'scheduled' || p.status === 'approved').length;
  const draftCount = posts.filter((p) => p.status === 'draft').length;
  const pendingApprovalCount = posts.filter((p) => p.status === 'pending_approval').length;
  const needsIntegrationCount = posts.filter((p) => p.status === 'needs_integration').length;

  const upcomingPosts = [...posts]
    .filter((p) => p.status !== 'needs_integration')
    .sort((a, b) => `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(`${b.scheduledDate} ${b.scheduledTime}`))
    .slice(0, 5);

  const openPost = (id: string) => {
    setEditingPostId(id);
    setActiveView('creator');
  };

  return (
    <div className="space-y-8">
      {/* Honest state notice */}
      <div className="border border-[#E2DED6] bg-[#FCFBFA] px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="text-xs leading-relaxed text-[#5A5854]">
          <span className="font-medium text-[#1A1918]">Workspace mode:</span>{' '}
          {serverSyncEnabled ? (
            <>
              <span className="text-[#2F5D46] font-medium">Server-backed account synced</span>
              {lastSyncedAt && <span> (last saved {new Date(lastSyncedAt).toLocaleTimeString()})</span>}.
            </>
          ) : (
            <>
              Preview mode in local browser storage. Sign up to sync <span className="font-medium text-[#1A1918]">{activeWorkspace.name}</span> to the server database.
            </>
          )}{' '}
          Social metrics below are clearly labelled <span className="font-medium text-[#8B6B43]">Sample Preview Data</span> until live OAuth insights connect.
          {geminiConfigured === false && (
            <span> · GEMINI_API_KEY is not configured yet for AI generation.</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setActiveView('settings')}
          className="text-xs font-medium text-[#8B6B43] hover:text-[#1A1918] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
        >
          View Setup Guide
        </button>
      </div>

      {/* KPI Strip — exact honest numbers for connected & workspace state */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="border border-[#E2DED6] bg-[#FCFBFA] p-5">
          <p className="text-xs text-[#7B7872]">Connected Accounts</p>
          <p className="mt-2 font-mono text-2xl font-medium text-[#1A1918] tabular-nums">
            {connectedCount} / 6
          </p>
          <p className="mt-1 text-[11px] text-[#7B7872]">OAuth credentials checked</p>
        </div>

        <div className="border border-[#E2DED6] bg-[#FCFBFA] p-5">
          <p className="text-xs text-[#7B7872]">Scheduled / Approved</p>
          <p className="mt-2 font-mono text-2xl font-medium text-[#1A1918] tabular-nums">
            {scheduledCount}
          </p>
          <p className="mt-1 text-[11px] text-[#7B7872]">Active workspace posts</p>
        </div>

        <div className="border border-[#E2DED6] bg-[#FCFBFA] p-5">
          <p className="text-xs text-[#7B7872]">Published Live</p>
          <p className="mt-2 font-mono text-2xl font-medium text-[#1A1918] tabular-nums">0</p>
          <p className="mt-1 text-[11px] text-[#9A3B32]">Requires platform API</p>
        </div>

        <div className="border border-[#E2DED6] bg-[#FCFBFA] p-5">
          <p className="text-xs text-[#7B7872]">Drafts &amp; In Review</p>
          <p className="mt-2 font-mono text-2xl font-medium text-[#1A1918] tabular-nums">
            {draftCount + pendingApprovalCount}
          </p>
          <p className="mt-1 text-[11px] text-[#7B7872]">
            {draftCount} drafts · {pendingApprovalCount} awaiting review
          </p>
        </div>

        <div className="border border-[#E2DED6] bg-[#FCFBFA] p-5 col-span-2 lg:col-span-1">
          <p className="text-xs text-[#7B7872]">Sample Engagement Rate</p>
          <p className="mt-2 font-mono text-2xl font-medium text-[#8B6B43] tabular-nums">6.3%</p>
          <p className="mt-1 text-[11px] text-[#7B7872]">Sample preview data</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => {
            setEditingPostId(null);
            setActiveView('creator');
          }}
          className="border border-[#E2DED6] bg-[#FCFBFA] hover:border-[#8B6B43] p-5 text-left transition-colors cursor-pointer group"
        >
          <FileEdit className="w-4 h-4 text-[#8B6B43] mb-3" />
          <p className="text-sm font-medium text-[#1A1918] flex items-center justify-between">
            Create New Post <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </p>
          <p className="mt-1 text-xs text-[#7B7872]">Preview across 6 channels</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('captions')}
          className="border border-[#E2DED6] bg-[#FCFBFA] hover:border-[#8B6B43] p-5 text-left transition-colors cursor-pointer group"
        >
          <PenTool className="w-4 h-4 text-[#8B6B43] mb-3" />
          <p className="text-sm font-medium text-[#1A1918] flex items-center justify-between">
            AI Caption Studio <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </p>
          <p className="mt-1 text-xs text-[#7B7872]">Draft hooks &amp; variations with Gemini</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('calendar')}
          className="border border-[#E2DED6] bg-[#FCFBFA] hover:border-[#8B6B43] p-5 text-left transition-colors cursor-pointer group"
        >
          <Calendar className="w-4 h-4 text-[#8B6B43] mb-3" />
          <p className="text-sm font-medium text-[#1A1918] flex items-center justify-between">
            Content Calendar <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </p>
          <p className="mt-1 text-xs text-[#7B7872]">Drag-and-drop monthly planning</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('accounts')}
          className="border border-[#E2DED6] bg-[#FCFBFA] hover:border-[#8B6B43] p-5 text-left transition-colors cursor-pointer group"
        >
          <Link2 className="w-4 h-4 text-[#8B6B43] mb-3" />
          <p className="text-sm font-medium text-[#1A1918] flex items-center justify-between">
            Connect Channels <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </p>
          <p className="mt-1 text-xs text-[#7B7872]">Inspect OAuth requirements</p>
        </button>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 border border-[#E2DED6] bg-[#FCFBFA] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-xl text-[#1A1918]">Audience Growth Trend</h2>
              <p className="text-xs text-[#7B7872]">Sample Data · Illustrative 6-month cumulative followers</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('analytics')}
              className="text-xs font-medium text-[#8B6B43] hover:text-[#1A1918] cursor-pointer"
            >
              Open Full Analytics
            </button>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={SAMPLE_GROWTH_MONTHLY} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashBronzeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B6B43" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#8B6B43" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="period" stroke="#7B7872" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#7B7872" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161615',
                    border: 'none',
                    color: '#F7F5F0',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="followers"
                  name="Followers (Sample)"
                  stroke="#8B6B43"
                  strokeWidth={2}
                  fill="url(#dashBronzeFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 border border-[#E2DED6] bg-[#FCFBFA] p-6">
          <div className="mb-6">
            <h2 className="font-display text-xl text-[#1A1918]">Engagement by Platform</h2>
            <p className="text-xs text-[#7B7872]">Sample Data · Rate (%) comparison</p>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SAMPLE_PLATFORM_METRICS} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#7B7872" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#7B7872" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161615',
                    border: 'none',
                    color: '#F7F5F0',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="engagementRate" name="Engagement % (Sample)" fill="#232321" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Upcoming Content + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 border border-[#E2DED6] bg-[#FCFBFA] p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h2 className="font-display text-xl text-[#1A1918]">Upcoming Content Queue</h2>
            <button
              type="button"
              onClick={() => setActiveView('calendar')}
              className="text-xs font-medium text-[#8B6B43] hover:text-[#1A1918] cursor-pointer"
            >
              Manage Calendar
            </button>
          </div>
          {upcomingPosts.length === 0 ? (
            <p className="text-sm text-[#7B7872] py-8 text-center">
              No scheduled or draft posts yet. Create your first post to populate the queue.
            </p>
          ) : (
            <div className="divide-y divide-[#E2DED6]">
              {upcomingPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => openPost(post.id)}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F7F5F0] px-2 -mx-2 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1A1918] truncate">
                      {post.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#7B7872]">
                      <span className="font-mono tabular-nums">
                        {post.scheduledDate} · {post.scheduledTime}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{post.status.replace('_', ' ')}</span>
                      {post.isSample && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Sample</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#5A5854] shrink-0">
                    {post.platforms.map((p) => (
                      <span key={p} title={PLATFORM_META[p].name}>
                        <PlatformIcon platform={p} className="w-3.5 h-3.5" />
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )}
          {needsIntegrationCount > 0 && (
            <p className="mt-4 pt-4 border-t border-[#E2DED6] text-xs text-[#9A3B32]">
              {needsIntegrationCount} post(s) require live platform API credentials before publishing.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 border border-[#E2DED6] bg-[#FCFBFA] p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h2 className="font-display text-xl text-[#1A1918]">Recent Activity</h2>
            <button
              type="button"
              onClick={() => setActiveView('notifications')}
              className="text-xs font-medium text-[#8B6B43] hover:text-[#1A1918] cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-[#E2DED6]">
            {notifications.slice(0, 5).map((n) => (
              <div key={n.id} className="py-3.5">
                <div className="flex items-center justify-between gap-2 text-xs text-[#7B7872]">
                  <span className="capitalize font-medium text-[#8B6B43]">{n.category}</span>
                  <span className="font-mono tabular-nums">
                    {new Date(n.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium text-[#1A1918]">{n.title}</p>
                <p className="mt-0.5 text-xs text-[#5A5854] line-clamp-2">{n.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
