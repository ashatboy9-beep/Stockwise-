import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ALL_PLATFORMS,
  PLATFORM_META,
  SAMPLE_GROWTH_MONTHLY,
  SAMPLE_GROWTH_WEEKLY,
  SAMPLE_PLATFORM_METRICS,
  SAMPLE_TOP_POSTS,
} from '../lib/constants';
import { exportAnalyticsCsv } from '../lib/export';
import type { PlatformId } from '../types';
import { useApp } from '../context/AppContext';

export const AnalyticsView: React.FC = () => {
  const { setActiveView, integrations } = useApp();
  const [cadence, setCadence] = useState<'weekly' | 'monthly'>('monthly');
  const [platformFilter, setPlatformFilter] = useState<PlatformId | 'all'>('all');
  const [rangeLabel, setRangeLabel] = useState<'7d' | '30d' | '90d'>('30d');

  const connectedCount = integrations.filter((i) => i.connected).length;
  const chartData = cadence === 'weekly' ? SAMPLE_GROWTH_WEEKLY : SAMPLE_GROWTH_MONTHLY;

  const filteredPlatforms = useMemo(() => {
    if (platformFilter === 'all') return SAMPLE_PLATFORM_METRICS;
    return SAMPLE_PLATFORM_METRICS.filter((m) => m.platform === platformFilter);
  }, [platformFilter]);

  const totals = useMemo(() => {
    const followers = filteredPlatforms.reduce((acc, m) => acc + m.followers, 0);
    const views = filteredPlatforms.reduce((acc, m) => acc + m.views, 0);
    const likes = filteredPlatforms.reduce((acc, m) => acc + m.likes, 0);
    const comments = filteredPlatforms.reduce((acc, m) => acc + m.comments, 0);
    const shares = filteredPlatforms.reduce((acc, m) => acc + m.shares, 0);
    const avgRate =
      filteredPlatforms.length > 0
        ? filteredPlatforms.reduce((acc, m) => acc + m.engagementRate, 0) / filteredPlatforms.length
        : 0;
    return { followers, views, likes, comments, shares, avgRate };
  }, [filteredPlatforms]);

  return (
    <div className="space-y-6">
      {/* Honest Data Banner */}
      <div className="border border-[#8B6B43]/35 bg-[#F2ECE2] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#1A1918]">
          <span className="font-semibold">Sample Analytics Preview:</span> Connected live integrations:{' '}
          <span className="font-mono tabular-nums">{connectedCount} / 6</span>. All numbers and charts below are illustrative sample data until official social platform insights APIs are connected.
        </p>
        <button
          type="button"
          onClick={() => setActiveView('accounts')}
          className="text-xs font-medium text-[#8B6B43] hover:text-[#1A1918] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          Connect Channels
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#E2DED6] bg-[#FCFBFA] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex border border-[#E2DED6] bg-[#EFECE6] p-0.5">
            <button
              type="button"
              onClick={() => setCadence('weekly')}
              className={`px-3 py-1.5 text-xs font-medium cursor-pointer ${
                cadence === 'weekly' ? 'bg-[#FCFBFA] text-[#1A1918]' : 'text-[#5A5854]'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => setCadence('monthly')}
              className={`px-3 py-1.5 text-xs font-medium cursor-pointer ${
                cadence === 'monthly' ? 'bg-[#FCFBFA] text-[#1A1918]' : 'text-[#5A5854]'
              }`}
            >
              Monthly
            </button>
          </div>

          <div className="inline-flex border border-[#E2DED6] bg-[#EFECE6] p-0.5">
            {(['7d', '30d', '90d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRangeLabel(r)}
                className={`px-3 py-1.5 text-xs font-mono cursor-pointer ${
                  rangeLabel === r ? 'bg-[#FCFBFA] text-[#1A1918]' : 'text-[#5A5854]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <select
          aria-label="Filter analytics by platform"
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value as PlatformId | 'all')}
          className="px-3 py-1.5 text-xs bg-white border border-[#CBC5BA]"
        >
          <option value="all">All Platforms (Sample)</option>
          {ALL_PLATFORMS.map((id) => (
            <option key={id} value={id}>
              {PLATFORM_META[id].name}
            </option>
          ))}
        </select>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Engagement Rate', value: `${totals.avgRate.toFixed(1)}%` },
          { label: 'Followers', value: totals.followers.toLocaleString() },
          { label: 'Views', value: totals.views.toLocaleString() },
          { label: 'Likes', value: totals.likes.toLocaleString() },
          { label: 'Comments', value: totals.comments.toLocaleString() },
          { label: 'Shares', value: totals.shares.toLocaleString() },
        ].map((kpi) => (
          <div key={kpi.label} className="border border-[#E2DED6] bg-[#FCFBFA] p-4">
            <p className="text-[11px] text-[#7B7872]">{kpi.label}</p>
            <p className="mt-1.5 font-mono text-xl font-medium text-[#1A1918] tabular-nums">
              {kpi.value}
            </p>
            <p className="mt-0.5 text-[10px] text-[#8B6B43]">Sample · {rangeLabel}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 border border-[#E2DED6] bg-[#FCFBFA] p-6">
          <h2 className="font-display text-xl text-[#1A1918]">
            Audience Growth &amp; Views ({cadence === 'weekly' ? 'Weekly' : 'Monthly'} · Sample)
          </h2>
          <p className="text-xs text-[#7B7872] mb-5">Illustrative sample trajectory</p>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2DED6" vertical={false} />
                <XAxis dataKey="period" stroke="#7B7872" fontSize={12} tickLine={false} />
                <YAxis stroke="#7B7872" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161615',
                    border: 'none',
                    color: '#F7F5F0',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="followers"
                  name="Followers"
                  stroke="#8B6B43"
                  fill="#8B6B43"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="engagements"
                  name="Engagements"
                  stroke="#1A1918"
                  fill="#1A1918"
                  fillOpacity={0.08}
                  strokeWidth={1.75}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 border border-[#E2DED6] bg-[#FCFBFA] p-6">
          <h2 className="font-display text-xl text-[#1A1918]">Platform Comparison (Sample)</h2>
          <p className="text-xs text-[#7B7872] mb-5">Likes, comments &amp; shares by channel</p>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={filteredPlatforms} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2DED6" vertical={false} />
                <XAxis dataKey="name" stroke="#7B7872" fontSize={11} tickLine={false} />
                <YAxis stroke="#7B7872" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161615',
                    border: 'none',
                    color: '#F7F5F0',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="likes" name="Likes" fill="#232321" />
                <Bar dataKey="shares" name="Shares" fill="#8B6B43" />
                <Bar dataKey="comments" name="Comments" fill="#B6ABA0" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Performing Posts Table */}
      <div className="border border-[#E2DED6] bg-[#FCFBFA] overflow-x-auto">
        <div className="px-6 py-4 border-b border-[#E2DED6] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl text-[#1A1918]">Top-Performing Posts (Sample Data)</h2>
            <p className="text-xs text-[#7B7872]">Illustrative breakdown until live platform insights sync</p>
          </div>
          <button
            type="button"
            onClick={() => exportAnalyticsCsv(SAMPLE_TOP_POSTS)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBC5BA] bg-white hover:border-[#1A1918] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-[#E2DED6] bg-[#EFECE6]/60 text-xs text-[#5A5854]">
              <th className="py-3 px-6 text-left font-medium">Post Title</th>
              <th className="py-3 px-4 text-left font-medium">Platform</th>
              <th className="py-3 px-4 text-right font-medium">Views</th>
              <th className="py-3 px-4 text-right font-medium">Likes</th>
              <th className="py-3 px-4 text-right font-medium">Comments</th>
              <th className="py-3 px-4 text-right font-medium">Shares</th>
              <th className="py-3 px-6 text-right font-medium">Eng. Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DED6]">
            {SAMPLE_TOP_POSTS.filter(
              (row) => platformFilter === 'all' || row.platform.toLowerCase() === platformFilter
            ).map((row) => (
              <tr key={row.id} className="hover:bg-[#F7F5F0]/70 transition-colors">
                <td className="py-3.5 px-6 font-medium text-[#1A1918]">{row.title}</td>
                <td className="py-3.5 px-4 text-[#5A5854]">{row.platform}</td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#1A1918]">
                  {row.views.toLocaleString()}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#1A1918]">
                  {row.likes.toLocaleString()}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#1A1918]">
                  {row.comments.toLocaleString()}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#1A1918]">
                  {row.shares.toLocaleString()}
                </td>
                <td className="py-3.5 px-6 text-right font-mono tabular-nums text-[#8B6B43]">
                  {row.rate}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
