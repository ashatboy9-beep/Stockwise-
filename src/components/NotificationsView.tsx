import React, { useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NotificationItem } from '../types';

type FilterCat = 'all' | NotificationItem['category'];

export const NotificationsView: React.FC = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead, unreadCount } = useApp();
  const [filter, setFilter] = useState<FilterCat>('all');

  const filtered =
    filter === 'all' ? notifications : notifications.filter((n) => n.category === filter);

  const categories: { id: FilterCat; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'integration', label: 'Publishing / API' },
    { id: 'approval', label: 'Approvals' },
    { id: 'comment', label: 'Comments' },
    { id: 'connection', label: 'Connections' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#E2DED6] bg-[#FCFBFA] p-4">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilter(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                filter === cat.id
                  ? 'bg-[#161615] text-[#F7F5F0]'
                  : 'bg-[#EFECE6] text-[#5A5854] hover:text-[#1A1918]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={markAllNotificationsRead}
          disabled={unreadCount === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBC5BA] bg-white hover:border-[#1A1918] disabled:opacity-50 cursor-pointer"
        >
          <CheckCheck className="w-3.5 h-3.5" /> Mark all read
        </button>
      </div>

      <div className="border border-[#E2DED6] bg-[#FCFBFA] divide-y divide-[#E2DED6]">
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#7B7872]">
            No notifications in this category.
          </p>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                !item.read ? 'bg-[#F2ECE2]/45' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#7B7872]">
                  <span className="font-medium capitalize text-[#8B6B43]">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                  {!item.read && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#1A1918]">Unread</span>
                    </>
                  )}
                </div>
                <h2 className="mt-1 text-sm font-semibold text-[#1A1918]">{item.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5A5854] max-w-2xl">{item.body}</p>
              </div>
              <button
                type="button"
                onClick={() => markNotificationRead(item.id, !item.read)}
                className="text-xs font-medium text-[#5A5854] hover:text-[#1A1918] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer self-start"
              >
                {item.read ? 'Mark unread' : 'Mark read'}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
