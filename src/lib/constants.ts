import type {
  HashtagCollection,
  NotificationItem,
  PlatformId,
  SocialPost,
  TeamMember,
  TeamTask,
  Workspace,
} from '../types';

export const HERO_IMAGE_URL = '/src/assets/images/hero_command_studio_1798213154751.jpg';
export const DESK_IMAGE_URL = '/src/assets/images/creator_editorial_desk_1798213154565.jpg';
export const TEAM_IMAGE_URL = '/src/assets/images/team_strategy_session_1798213155249.jpg';
export const FOUNDER_AVATAR_URL = '/src/assets/images/avatar_sample_founder_1798213156100.jpg';

export const PLATFORM_META: Record<
  PlatformId,
  { name: string; handleHint: string; maxChars: number; formatLabel: string }
> = {
  instagram: {
    name: 'Instagram',
    handleHint: '@yourstudio',
    maxChars: 2200,
    formatLabel: 'Carousel · Reel · Single Post',
  },
  facebook: {
    name: 'Facebook',
    handleHint: 'Your Brand Page',
    maxChars: 63206,
    formatLabel: 'Page Post · Video · Link',
  },
  tiktok: {
    name: 'TikTok',
    handleHint: '@yourbrand',
    maxChars: 2200,
    formatLabel: 'Vertical Video · Photo Mode',
  },
  youtube: {
    name: 'YouTube',
    handleHint: 'Your Channel',
    maxChars: 5000,
    formatLabel: 'Short · Long-Form · Community',
  },
  linkedin: {
    name: 'LinkedIn',
    handleHint: 'Your Company',
    maxChars: 3000,
    formatLabel: 'Article · Document · Post',
  },
  x: {
    name: 'X',
    handleHint: '@yourhandle',
    maxChars: 280,
    formatLabel: 'Single Post · Thread',
  },
};

export const ALL_PLATFORMS: PlatformId[] = [
  'instagram',
  'facebook',
  'tiktok',
  'youtube',
  'linkedin',
  'x',
];

export const TIMEZONES = [
  'UTC',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

function formatOffsetDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const INITIAL_WORKSPACES: Workspace[] = [
  {
    id: 'ws-personal',
    name: 'Editorial Studio',
    type: 'personal',
    timezone: 'Europe/London',
    plan: 'growth',
    brandVoice: 'Composed, observant, plain-spoken, grounded in concrete examples rather than hype.',
  },
  {
    id: 'ws-agency',
    name: 'Northgate Creative Agency',
    type: 'agency',
    timezone: 'America/New_York',
    plan: 'agency',
    brandVoice: 'Strategic B2B clarity for design, architecture, and consumer founders.',
  },
];

export const INITIAL_POSTS: SocialPost[] = [
  {
    id: 'post-sample-1',
    workspaceId: 'ws-personal',
    title: 'Autumn studio lookbook launch',
    caption:
      'Six weeks of material studies distilled into one quiet morning shoot. We shot everything in natural window light before 10 AM so the travertine and walnut stayed true to tone.\n\nSwipe through frames 1 to 6 for the lighting notes behind each setup.',
    hashtags: ['#EditorialPhotography', '#CreativeStudio', '#BrandDirection', '#ContentCraft'],
    platforms: ['instagram', 'linkedin'],
    status: 'scheduled',
    scheduledDate: formatOffsetDate(1),
    scheduledTime: '09:30',
    timezone: 'Europe/London',
    media: [
      {
        id: 'm-1',
        name: 'studio-desk.jpg',
        type: 'image',
        url: DESK_IMAGE_URL,
        sizeBytes: 420000,
      },
    ],
    authorName: 'Claire Bennett',
    assigneeName: 'Claire Bennett',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
    approvalComments: [
      {
        id: 'c-1',
        authorName: 'Hannah Reid',
        authorRole: 'Reviewer',
        message: 'Pacing feels crisp. Ready for scheduling once Instagram OAuth is connected.',
        action: 'approved',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
    isSample: true,
  },
  {
    id: 'post-sample-2',
    workspaceId: 'ws-personal',
    title: 'How our editorial calendar avoids burnout',
    caption:
      'Most content calendars fail because they schedule output without scheduling thinking time.\n\nHere is the four-part weekly cadence we run:\n— Monday: brief & hook review\n— Tuesday: batch writing & Gemini draft iterations\n— Thursday: visual assembly & team approval\n— Friday: calendar lock for the week ahead',
    hashtags: ['#ContentStrategy', '#SocialMediaWorkflow', '#MarketingOps'],
    platforms: ['linkedin', 'x'],
    status: 'pending_approval',
    scheduledDate: formatOffsetDate(3),
    scheduledTime: '14:00',
    timezone: 'Europe/London',
    media: [
      {
        id: 'm-2',
        name: 'team-review.jpg',
        type: 'image',
        url: TEAM_IMAGE_URL,
        sizeBytes: 380000,
      },
    ],
    authorName: 'Marcus Lowe',
    assigneeName: 'Hannah Reid',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    approvalComments: [],
    isSample: true,
  },
  {
    id: 'post-sample-3',
    workspaceId: 'ws-personal',
    title: 'Behind the desk: tools that earn their space',
    caption:
      'A short studio walk-through of the camera, notebook, and single desk workflow behind our quarterly shoots. What is the one analog tool still on your desk?',
    hashtags: ['#CreatorSetup', '#MinimalDesk', '#StudioLife'],
    platforms: ['tiktok', 'youtube'],
    status: 'draft',
    scheduledDate: formatOffsetDate(5),
    scheduledTime: '17:15',
    timezone: 'Europe/London',
    media: [],
    authorName: 'Claire Bennett',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
    approvalComments: [],
    isSample: true,
  },
  {
    id: 'post-sample-4',
    workspaceId: 'ws-personal',
    title: 'Quarterly client report summary thread',
    caption:
      'Five lessons from auditing 120 organic posts across B2B and lifestyle brands this quarter: clarity in the first line consistently outperformed hashtag volume.',
    hashtags: ['#SocialAnalytics', '#ContentAudit'],
    platforms: ['x', 'facebook'],
    status: 'needs_integration',
    scheduledDate: formatOffsetDate(-1),
    scheduledTime: '11:00',
    timezone: 'Europe/London',
    media: [],
    authorName: 'Claire Bennett',
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
    approvalComments: [],
    isSample: true,
  },
  {
    id: 'post-agency-1',
    workspaceId: 'ws-agency',
    title: 'Kestrel Architects — Site Visit Reel',
    caption:
      'Walking through the limestone courtyard before final glazing. Acoustic calm starts at the material specification stage.',
    hashtags: ['#ArchitectureFilm', '#Materiality', '#DesignAgency'],
    platforms: ['instagram', 'youtube'],
    status: 'pending_approval',
    scheduledDate: formatOffsetDate(2),
    scheduledTime: '10:00',
    timezone: 'America/New_York',
    media: [],
    authorName: 'David Okafor',
    assigneeName: 'Claire Bennett',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 8).toISOString(),
    approvalComments: [],
    isSample: true,
  },
];

export const INITIAL_HASHTAG_COLLECTIONS: HashtagCollection[] = [
  {
    id: 'hc-1',
    workspaceId: 'ws-personal',
    name: 'Editorial Brand Voice',
    description: 'Clean category tags for design-forward brand storytelling.',
    tags: ['#BrandDirection', '#EditorialDesign', '#VisualIdentity', '#CreativeStudio', '#ContentCraft'],
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
  },
  {
    id: 'hc-2',
    workspaceId: 'ws-personal',
    name: 'B2B Strategy & LinkedIn',
    description: 'Focused group for leadership essays and marketing operations.',
    tags: ['#ContentStrategy', '#MarketingOperations', '#CreativeLeadership', '#EditorialCalendar'],
    createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
  },
  {
    id: 'hc-3',
    workspaceId: 'ws-agency',
    name: 'Architecture Clients',
    description: 'Reusable tag bundle for residential & studio architecture retainers.',
    tags: ['#ArchitectureStudio', '#InteriorMateriality', '#QuietMinimalism', '#SpatialDesign'],
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
];

export const INITIAL_TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'tm-1',
    workspaceId: 'ws-personal',
    name: 'Claire Bennett',
    email: 'claire@socialpilot-demo.local',
    role: 'Owner',
    status: 'Active',
    avatarInitials: 'CB',
    joinedAt: '2026-09-12',
  },
  {
    id: 'tm-2',
    workspaceId: 'ws-personal',
    name: 'Marcus Lowe',
    email: 'marcus@socialpilot-demo.local',
    role: 'Editor',
    status: 'Active',
    avatarInitials: 'ML',
    joinedAt: '2026-10-03',
  },
  {
    id: 'tm-3',
    workspaceId: 'ws-personal',
    name: 'Hannah Reid',
    email: 'hannah@socialpilot-demo.local',
    role: 'Reviewer',
    status: 'Active',
    avatarInitials: 'HR',
    joinedAt: '2026-11-18',
  },
  {
    id: 'tm-4',
    workspaceId: 'ws-agency',
    name: 'David Okafor',
    email: 'david@northgate-demo.local',
    role: 'Admin',
    status: 'Active',
    avatarInitials: 'DO',
    joinedAt: '2026-10-01',
  },
];

export const INITIAL_TASKS: TeamTask[] = [
  {
    id: 'task-1',
    workspaceId: 'ws-personal',
    title: 'Finalize carousel slide crops for lookbook launch',
    assigneeName: 'Marcus Lowe',
    dueDate: formatOffsetDate(1),
    platform: 'instagram',
    status: 'Completed',
  },
  {
    id: 'task-2',
    workspaceId: 'ws-personal',
    title: 'Approve editorial calendar workflow post',
    assigneeName: 'Hannah Reid',
    dueDate: formatOffsetDate(2),
    platform: 'linkedin',
    status: 'In Review',
  },
  {
    id: 'task-3',
    workspaceId: 'ws-personal',
    title: 'Record 45-second desk walk-through audio',
    assigneeName: 'Claire Bennett',
    dueDate: formatOffsetDate(4),
    platform: 'tiktok',
    status: 'To Do',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-1',
    workspaceId: 'ws-personal',
    category: 'integration',
    title: 'Social publishing requires OAuth setup',
    body: 'Scheduled post "Quarterly client report summary thread" could not be published because X and Facebook API credentials are not configured yet.',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    read: false,
  },
  {
    id: 'n-2',
    workspaceId: 'ws-personal',
    category: 'approval',
    title: 'Approval requested by Marcus Lowe',
    body: '"How our editorial calendar avoids burnout" is waiting for reviewer sign-off.',
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    read: false,
  },
  {
    id: 'n-3',
    workspaceId: 'ws-personal',
    category: 'upcoming',
    title: 'Upcoming draft slot tomorrow at 09:30',
    body: '"Autumn studio lookbook launch" is scheduled for Instagram and LinkedIn (Europe/London).',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    read: true,
  },
  {
    id: 'n-4',
    workspaceId: 'ws-personal',
    category: 'connection',
    title: 'Local browser persistence active',
    body: 'Because Firebase setup was skipped, workspaces, posts, and settings persist locally in this browser.',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    read: true,
  },
];

// Clearly labelled SAMPLE analytics datasets (never presented as live platform telemetry)
export const SAMPLE_GROWTH_WEEKLY = [
  { period: 'Mon', followers: 18420, views: 14200, engagements: 810 },
  { period: 'Tue', followers: 18590, views: 18900, engagements: 1120 },
  { period: 'Wed', followers: 18740, views: 16400, engagements: 940 },
  { period: 'Thu', followers: 19010, views: 24300, engagements: 1480 },
  { period: 'Fri', followers: 19230, views: 21800, engagements: 1290 },
  { period: 'Sat', followers: 19380, views: 17100, engagements: 1030 },
  { period: 'Sun', followers: 19540, views: 19600, engagements: 1180 },
];

export const SAMPLE_GROWTH_MONTHLY = [
  { period: 'Jul', followers: 13200, views: 182000, engagements: 9800 },
  { period: 'Aug', followers: 14650, views: 214000, engagements: 12100 },
  { period: 'Sep', followers: 15800, views: 248000, engagements: 14300 },
  { period: 'Oct', followers: 17120, views: 279000, engagements: 16800 },
  { period: 'Nov', followers: 18240, views: 312000, engagements: 19400 },
  { period: 'Dec', followers: 19540, views: 356000, engagements: 22600 },
];

export const SAMPLE_PLATFORM_METRICS: {
  platform: PlatformId;
  name: string;
  followers: number;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  engagementRate: number;
}[] = [
  { platform: 'instagram', name: 'Instagram', followers: 8420, views: 142000, likes: 8920, comments: 614, shares: 1190, engagementRate: 7.5 },
  { platform: 'linkedin', name: 'LinkedIn', followers: 4860, views: 88400, likes: 3840, comments: 412, shares: 540, engagementRate: 5.4 },
  { platform: 'tiktok', name: 'TikTok', followers: 3290, views: 79200, likes: 4610, comments: 328, shares: 870, engagementRate: 7.3 },
  { platform: 'youtube', name: 'YouTube', followers: 1640, views: 28900, likes: 1380, comments: 164, shares: 220, engagementRate: 6.1 },
  { platform: 'x', name: 'X', followers: 920, views: 11200, likes: 540, comments: 78, shares: 115, engagementRate: 6.5 },
  { platform: 'facebook', name: 'Facebook', followers: 410, views: 6300, likes: 245, comments: 29, shares: 48, engagementRate: 5.1 },
];

export const SAMPLE_TOP_POSTS = [
  {
    id: 'tp-1',
    title: 'Six lighting notes from our autumn shoot',
    platform: 'Instagram',
    views: 42800,
    likes: 3120,
    comments: 184,
    shares: 492,
    rate: '8.9%',
  },
  {
    id: 'tp-2',
    title: 'How our editorial calendar protects focus',
    platform: 'LinkedIn',
    views: 28400,
    likes: 1420,
    comments: 138,
    shares: 264,
    rate: '6.4%',
  },
  {
    id: 'tp-3',
    title: '45-second desk setup & workflow tour',
    platform: 'TikTok',
    views: 31900,
    likes: 2140,
    comments: 112,
    shares: 385,
    rate: '8.3%',
  },
  {
    id: 'tp-4',
    title: 'Q3 organic channel audit breakdown',
    platform: 'YouTube',
    views: 11200,
    likes: 618,
    comments: 74,
    shares: 96,
    rate: '7.0%',
  },
];

export const SAMPLE_TESTIMONIALS = [
  {
    quote:
      'We moved six client calendars out of fragile spreadsheets and cut our weekly approval round-trips from three days to an afternoon.',
    name: 'Nadia Kowalski',
    role: 'Managing Partner',
    organization: 'Alder & Frame Creative',
    outcome: 'Sample metric: 6 client workspaces consolidated',
  },
  {
    quote:
      'Having the Gemini caption studio sit directly beside our platform previews keeps the copy grounded in how each feed actually reads.',
    name: 'Tomasz Nowak',
    role: 'Independent Creator & Director',
    organization: 'Studio Nowak',
    outcome: 'Sample metric: 4.5 hours saved weekly on drafting',
  },
  {
    quote:
      'Nothing pretends a channel is connected before OAuth is approved. Our compliance team appreciated that clarity immediately.',
    name: 'Rachel Osei',
    role: 'Head of Brand Communications',
    organization: 'Mercer Industrial Group',
    outcome: 'Sample metric: 100% documented sign-off trail',
  },
];

export const PRICING_PLANS = [
  {
    id: 'creator' as const,
    name: 'Creator',
    audience: 'For individual creators',
    monthlyPrice: '$24',
    annualPrice: '$19',
    summary: 'Structured planning, Gemini caption drafting, and platform previews for one personal workspace.',
    features: [
      '1 personal workspace',
      'Up to 4 social channel slots',
      'Interactive monthly, weekly & daily calendar',
      'AI Caption Studio & Hashtag Discovery',
      'Draft & approval history',
    ],
  },
  {
    id: 'growth' as const,
    name: 'Growth',
    audience: 'For growing businesses and social media managers',
    monthlyPrice: '$69',
    annualPrice: '$55',
    featured: true,
    summary: 'Multi-channel planning, AI strategy calendars, team review flows, and comparative reporting.',
    features: [
      'Up to 3 workspaces',
      'All 6 social platforms (Instagram, Facebook, TikTok, YouTube, LinkedIn, X)',
      'AI Content Strategist & CSV report analysis',
      'Up to 5 team members with role permissions',
      'Saved hashtag collections & task board',
    ],
  },
  {
    id: 'agency' as const,
    name: 'Agency',
    audience: 'For agencies managing multiple clients',
    monthlyPrice: '$149',
    annualPrice: '$119',
    summary: 'Dedicated client workspaces, approval trails, role-based governance, and OAuth-ready deployment.',
    features: [
      'Unlimited client workspaces',
      'Unlimited team seats & client reviewers',
      'Custom approval workflows & revision comments',
      'Client-separated calendars & assets',
      'Self-hosted OAuth & Firebase deployment documentation',
    ],
  },
];

export const FAQ_ITEMS = [
  {
    question: 'Does SOCIALPILOT pretend to publish posts before platform APIs are connected?',
    answer:
      'No. If official OAuth credentials for Instagram, Facebook, TikTok, YouTube, LinkedIn, or X are not configured in the server environment, accounts display as Not Connected and posts scheduled past publish time are clearly flagged as requiring platform API integration.',
  },
  {
    question: 'How does the AI Caption Generator and Content Strategist work?',
    answer:
      'All AI drafting runs server-side through the Google Gemini API using your GEMINI_API_KEY secret. API keys are never exposed in browser code. If the key is missing or rate-limited, the interface reports the exact error rather than generating fake responses.',
  },
  {
    question: 'Where is my workspace data stored right now?',
    answer:
      'Because Firebase setup was declined for this session, workspaces, posts, drafts, hashtag collections, team roles, and preferences are persisted locally in your browser via localStorage. The Settings > Setup & Ownership Guide documents exact steps to wire Firebase Auth, Firestore, and Storage when ready.',
  },
  {
    question: 'Are the dashboard analytics and testimonials live customer data?',
    answer:
      'No. Until live OAuth integrations return official insights from social platforms, every sample metric, growth chart, and testimonial is explicitly labelled as Sample Data so you can evaluate layouts honestly.',
  },
  {
    question: 'Are paid subscriptions charged in this preview?',
    answer:
      'No. Plan tiers (Creator, Growth, Agency) are presented for comparison only. Live paid billing requires connecting a payment processor such as Stripe with server-side webhooks.',
  },
];
