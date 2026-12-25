export type PlatformId =
  | 'instagram'
  | 'facebook'
  | 'tiktok'
  | 'youtube'
  | 'linkedin'
  | 'x';

export type PostStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'scheduled'
  | 'needs_integration'
  | 'rejected';

export type WorkspaceType = 'personal' | 'agency';

export type MemberRole = 'Owner' | 'Admin' | 'Editor' | 'Reviewer' | 'Viewer';

export type AppView =
  | 'dashboard'
  | 'accounts'
  | 'captions'
  | 'creator'
  | 'calendar'
  | 'analytics'
  | 'hashtags'
  | 'strategist'
  | 'team'
  | 'notifications'
  | 'settings';

export interface LocalUserAccount {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  bio: string;
  avatarUrl?: string;
  passwordHash: string;
  passwordSalt: string;
  defaultWorkspaceId: string;
  createdAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  type: WorkspaceType;
  timezone: string;
  plan: 'creator' | 'growth' | 'agency';
  brandVoice: string;
}

export interface PostMedia {
  id: string;
  name: string;
  type: 'image' | 'video';
  url: string;
  sizeBytes: number;
}

export interface ApprovalComment {
  id: string;
  authorName: string;
  authorRole: MemberRole;
  message: string;
  action: 'comment' | 'approved' | 'rejected' | 'requested_changes';
  createdAt: string;
}

export interface SocialPost {
  id: string;
  workspaceId: string;
  title: string;
  caption: string;
  hashtags: string[];
  platforms: PlatformId[];
  status: PostStatus;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  timezone: string;
  media: PostMedia[];
  authorName: string;
  assigneeName?: string;
  createdAt: string;
  updatedAt: string;
  approvalComments: ApprovalComment[];
  isSample?: boolean;
}

export interface HashtagCollection {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  tags: string[];
  createdAt: string;
}

export interface TeamMember {
  id: string;
  workspaceId: string;
  name: string;
  email: string;
  role: MemberRole;
  status: 'Active' | 'Pending Invite';
  avatarInitials: string;
  joinedAt: string;
}

export interface TeamTask {
  id: string;
  workspaceId: string;
  title: string;
  assigneeName: string;
  dueDate: string;
  platform: PlatformId;
  status: 'To Do' | 'In Review' | 'Completed';
}

export interface NotificationItem {
  id: string;
  workspaceId: string;
  category: 'upcoming' | 'integration' | 'approval' | 'comment' | 'connection';
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationPreferences {
  upcomingPosts: boolean;
  publishingIssues: boolean;
  teamApprovals: boolean;
  connectionAlerts: boolean;
  weeklyDigest: boolean;
}

export interface PlatformIntegrationStatus {
  id: PlatformId;
  name: string;
  configured: boolean;
  connected?: boolean;
  accountHandle?: string;
  accountName?: string;
  connectedAt?: string;
  requiredEnv: string[];
  scopes: string[];
  callbackUrl: string;
  notes: string;
}

export interface BillingStatus {
  stripeConfigured: boolean;
  webhookConfigured: boolean;
  requiredEnv: string[];
  webhookEndpoint: string;
  pricesConfigured: {
    creator: boolean;
    growth: boolean;
    agency: boolean;
  };
  currentPlan: {
    plan: 'creator' | 'growth' | 'agency';
    status: 'preview' | 'active' | 'past_due' | 'canceled';
  } | null;
}

export interface ServerHealthStatus {
  ok: boolean;
  geminiConfigured: boolean;
  serverDbActive: boolean;
  registeredUsersCount: number;
  stripeConfigured: boolean;
  stripeWebhookConfigured: boolean;
  tokenEncryptionKeyConfigured: boolean;
  appUrl: string;
}

export interface StrategistSavedEntry {
  id: string;
  workspaceId: string;
  mode: string;
  prompt: string;
  summary: string;
  keyInsights: string[];
  items: {
    dayOrPhase: string;
    title: string;
    platform: string;
    format: string;
    hook: string;
    draftCaption: string;
    rationale: string;
  }[];
  createdAt: string;
}

export interface CaptionDraftHandoff {
  caption: string;
  hashtags: string[];
  platforms: PlatformId[];
  title?: string;
}
