import type { SocialPost } from '../types';

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCalendarToCsv(posts: SocialPost[], workspaceName: string): void {
  const headers = [
    'Title',
    'Status',
    'Date',
    'Time',
    'Timezone',
    'Platforms',
    'Hashtags',
    'Author',
    'Caption',
  ];
  const rows = posts.map((p) =>
    [
      p.title,
      p.status,
      p.scheduledDate,
      p.scheduledTime,
      p.timezone,
      p.platforms.join(' | '),
      p.hashtags.join(' '),
      p.authorName,
      p.caption,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\r\n');
  const slug = workspaceName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'socialpilot';
  triggerDownload(`${slug}-calendar.csv`, csv, 'text/csv;charset=utf-8');
}

export function exportAnalyticsCsv(
  rows: Array<{
    title: string;
    platform: string;
    views: number;
    likes: number;
    comments: number;
    shares: number;
    rate: string;
  }>
): void {
  const headers = ['Title', 'Platform', 'Views', 'Likes', 'Comments', 'Shares', 'Engagement Rate', 'Data Type'];
  const body = rows.map((r) =>
    [r.title, r.platform, r.views, r.likes, r.comments, r.shares, r.rate, 'Sample Preview']
      .map(escapeCsvCell)
      .join(',')
  );
  triggerDownload('socialpilot-analytics-sample.csv', [headers.join(','), ...body].join('\r\n'), 'text/csv;charset=utf-8');
}
