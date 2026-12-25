import 'dotenv/config';
import crypto from 'crypto';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import {
  consumeOAuthState,
  decryptSecret,
  encryptSecret,
  generatePkcePair,
  generateSessionToken,
  hashPasswordScrypt,
  hashToken,
  readDB,
  sanitizeUser,
  saveOAuthState,
  verifyPasswordScrypt,
  writeDB,
  type ServerUser,
} from './server/store.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.disable('x-powered-by');

// Raw body capture strictly for Stripe webhook HMAC signature verification
app.use(
  '/api/billing/webhook',
  express.raw({ type: 'application/json', limit: '1mb' })
);
app.use(express.json({ limit: '5mb' }));

function getAppUrl(req?: Request): string {
  if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') {
    return process.env.APP_URL.replace(/\/$/, '');
  }
  if (req) {
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
    const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || `localhost:${PORT}`;
    return `${proto}://${host}`;
  }
  return `http://localhost:${PORT}`;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function normalizeTag(raw: string): string {
  const cleaned = raw.trim().replace(/^#+/, '').replace(/\s+/g, '');
  return cleaned ? `#${cleaned}` : '';
}

function normalizeTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];
  const unique = new Set<string>();
  for (const t of tags) {
    if (typeof t === 'string') {
      const normalized = normalizeTag(t);
      if (normalized) unique.add(normalized);
    }
  }
  return Array.from(unique);
}

function handleGeminiError(err: unknown, res: Response) {
  const message = err instanceof Error ? err.message : 'Unexpected Gemini API error.';
  const lower = message.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return res.status(403).json({
      error: 'Gemini API authorization failed. Check that GEMINI_API_KEY is valid in Settings > Secrets.',
    });
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return res.status(429).json({
      error: 'Gemini API quota limit reached. Please retry shortly or verify billing in Settings > Secrets.',
    });
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return res.status(404).json({
      error: 'Configured Gemini model was not found. Please verify model availability.',
    });
  }
  return res.status(502).json({
    error: `AI request could not be completed: ${message}`,
  });
}

// --- Auth middleware (server-verified Authorization: Bearer token) ---
interface AuthenticatedRequest extends Request {
  authUser?: ServerUser;
  authTokenHash?: string;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Missing bearer token.' });
  }
  const tokenHash = hashToken(token);
  const db = readDB();
  const session = db.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session || new Date(session.expiresAt).getTime() < Date.now()) {
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) {
    return res.status(401).json({ error: 'Account not found.' });
  }
  req.authUser = user;
  req.authTokenHash = tokenHash;
  next();
}

function optionalAuthUser(req: Request): ServerUser | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;
  const tokenHash = hashToken(token);
  const db = readDB();
  const session = db.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session || new Date(session.expiresAt).getTime() < Date.now()) return null;
  return db.users.find((u) => u.id === session.userId) || null;
}

// =============================================================================
// 1. Health & System Readiness Status
// =============================================================================
app.get('/api/health', (req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const db = readDB();
  res.json({
    ok: true,
    geminiConfigured: Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY'),
    serverDbActive: true,
    registeredUsersCount: db.users.length,
    stripeConfigured: Boolean(stripeKey),
    stripeWebhookConfigured: Boolean(webhookSecret),
    tokenEncryptionKeyConfigured: Boolean(process.env.TOKEN_ENCRYPTION_KEY),
    appUrl: getAppUrl(req),
  });
});

// =============================================================================
// 2. Server-Side Authentication (scrypt hashing + Bearer session tokens)
// =============================================================================
const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(180),
  password: z.string().min(6).max(128),
  workspaceName: z.string().max(120).optional(),
  workspaceType: z.enum(['personal', 'agency']).default('personal'),
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Enter a valid name, email, and password (6+ characters).' });
  }
  const email = parsed.data.email.trim().toLowerCase();
  const db = readDB();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const { salt, hash } = hashPasswordScrypt(parsed.data.password);
  const wsId = `ws-${Date.now()}`;
  const user: ServerUser = {
    id: `usr-${crypto.randomUUID()}`,
    name: parsed.data.name.trim(),
    email,
    roleTitle: parsed.data.workspaceType === 'agency' ? 'Agency Founder' : 'Creator',
    bio: '',
    passwordHash: hash,
    passwordSalt: salt,
    defaultWorkspaceId: wsId,
    planStatus: 'preview',
    activePlan: parsed.data.workspaceType === 'agency' ? 'agency' : 'creator',
    createdAt: new Date().toISOString(),
  };

  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  db.users.push(user);
  db.sessions.push({
    tokenHash: hashToken(token),
    userId: user.id,
    expiresAt,
    createdAt: new Date().toISOString(),
  });
  writeDB(db);

  return res.status(201).json({
    token,
    user: sanitizeUser(user),
    workspaceId: wsId,
  });
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Enter both email and password.' });
  }
  const email = parsed.data.email.trim().toLowerCase();
  const db = readDB();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPasswordScrypt(parsed.data.password, user.passwordSalt, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  // Prune expired sessions
  db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > Date.now());
  db.sessions.push({
    tokenHash: hashToken(token),
    userId: user.id,
    expiresAt,
    createdAt: new Date().toISOString(),
  });
  writeDB(db);

  return res.json({
    token,
    user: sanitizeUser(user),
  });
});

app.post('/api/auth/logout', (req: AuthenticatedRequest, res: Response) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const tokenHash = hashToken(header.slice('Bearer '.length).trim());
    const db = readDB();
    db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash);
    writeDB(db);
  }
  return res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  return res.json({ user: sanitizeUser(req.authUser!) });
});

const profileUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  roleTitle: z.string().max(100).optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().max(1_800_000).optional(),
});

app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid profile update payload.' });
  }
  const db = readDB();
  const target = db.users.find((u) => u.id === req.authUser!.id);
  if (!target) return res.status(404).json({ error: 'User not found.' });
  if (parsed.data.name !== undefined) target.name = parsed.data.name.trim();
  if (parsed.data.roleTitle !== undefined) target.roleTitle = parsed.data.roleTitle.trim();
  if (parsed.data.bio !== undefined) target.bio = parsed.data.bio.trim();
  if (
    parsed.data.avatarUrl !== undefined &&
    (parsed.data.avatarUrl === '' ||
      parsed.data.avatarUrl.startsWith('/') ||
      parsed.data.avatarUrl.startsWith('data:image/') ||
      parsed.data.avatarUrl.startsWith('https://'))
  ) {
    target.avatarUrl = parsed.data.avatarUrl;
  }
  writeDB(db);
  return res.json({ user: sanitizeUser(target) });
});

// =============================================================================
// 3. Server-Side Workspace Persistence (User-Isolated Snapshot Sync)
// =============================================================================
app.get('/api/workspace', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const db = readDB();
  const snapshot = db.workspaceSnapshots[req.authUser!.id] || null;
  return res.json({ snapshot });
});

const workspaceSyncSchema = z.object({
  workspaces: z.array(z.any()).max(50),
  activeWorkspaceId: z.string().max(120),
  posts: z.array(z.any()).max(500),
  hashtagCollections: z.array(z.any()).max(200),
  favouriteTags: z.array(z.string().max(80)).max(500),
  teamMembers: z.array(z.any()).max(200),
  tasks: z.array(z.any()).max(500),
  notifications: z.array(z.any()).max(300),
  notificationPrefs: z.record(z.string(), z.boolean()),
  strategistHistory: z.array(z.any()).max(50),
});

app.put('/api/workspace', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = workspaceSyncSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid workspace payload.' });
  }
  const db = readDB();
  const snapshot = {
    userId: req.authUser!.id,
    ...parsed.data,
    updatedAt: new Date().toISOString(),
  };
  db.workspaceSnapshots[req.authUser!.id] = snapshot;
  writeDB(db);
  return res.json({ ok: true, updatedAt: snapshot.updatedAt });
});

// =============================================================================
// 4. Stripe Subscription Billing (Real Checkout API + Signed Webhook)
// =============================================================================
function getStripePriceId(plan: 'creator' | 'growth' | 'agency', interval: 'monthly' | 'annual'): string {
  const map: Record<string, string | undefined> = {
    'creator:monthly': process.env.STRIPE_PRICE_CREATOR_MONTHLY,
    'creator:annual': process.env.STRIPE_PRICE_CREATOR_ANNUAL,
    'growth:monthly': process.env.STRIPE_PRICE_GROWTH_MONTHLY,
    'growth:annual': process.env.STRIPE_PRICE_GROWTH_ANNUAL,
    'agency:monthly': process.env.STRIPE_PRICE_AGENCY_MONTHLY,
    'agency:annual': process.env.STRIPE_PRICE_AGENCY_ANNUAL,
  };
  return (map[`${plan}:${interval}`] || '').trim();
}

app.get('/api/billing/status', (req: Request, res: Response) => {
  const user = optionalAuthUser(req);
  const configured = Boolean(process.env.STRIPE_SECRET_KEY);
  const webhookConfigured = Boolean(process.env.STRIPE_WEBHOOK_SECRET);
  return res.json({
    stripeConfigured: configured,
    webhookConfigured,
    requiredEnv: [
      'STRIPE_SECRET_KEY',
      'STRIPE_WEBHOOK_SECRET',
      'STRIPE_PRICE_CREATOR_MONTHLY',
      'STRIPE_PRICE_GROWTH_MONTHLY',
      'STRIPE_PRICE_AGENCY_MONTHLY',
    ],
    webhookEndpoint: `${getAppUrl(req)}/api/billing/webhook`,
    pricesConfigured: {
      creator: Boolean(getStripePriceId('creator', 'monthly') || getStripePriceId('creator', 'annual')),
      growth: Boolean(getStripePriceId('growth', 'monthly') || getStripePriceId('growth', 'annual')),
      agency: Boolean(getStripePriceId('agency', 'monthly') || getStripePriceId('agency', 'annual')),
    },
    currentPlan: user ? { plan: user.activePlan, status: user.planStatus } : null,
  });
});

const checkoutSchema = z.object({
  plan: z.enum(['creator', 'growth', 'agency']),
  interval: z.enum(['monthly', 'annual']).default('annual'),
});

app.post('/api/billing/create-checkout-session', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Select a valid plan and billing interval.' });
  }
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  const priceId = getStripePriceId(parsed.data.plan, parsed.data.interval);

  if (!secretKey || !priceId) {
    return res.status(503).json({
      error:
        'Live Stripe billing is not configured on this server yet. Add STRIPE_SECRET_KEY and the corresponding STRIPE_PRICE_* environment variable to activate real checkout.',
      missingEnv: [
        ...(!secretKey ? ['STRIPE_SECRET_KEY'] : []),
        ...(!priceId ? [`STRIPE_PRICE_${parsed.data.plan.toUpperCase()}_${parsed.data.interval.toUpperCase()}`] : []),
      ],
    });
  }

  try {
    const appUrl = getAppUrl(req);
    const params = new URLSearchParams({
      mode: 'subscription',
      'line_items[0][price]': priceId,
      'line_items[0][quantity]': '1',
      success_url: `${appUrl}/?billing=success&plan=${parsed.data.plan}`,
      cancel_url: `${appUrl}/?billing=canceled`,
      customer_email: req.authUser!.email,
      'metadata[userId]': req.authUser!.id,
      'metadata[plan]': parsed.data.plan,
    });

    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const session = (await stripeRes.json()) as { url?: string; error?: { message?: string } };
    if (!stripeRes.ok || !session.url) {
      return res.status(502).json({
        error: session.error?.message || 'Stripe could not create a Checkout session.',
      });
    }
    return res.json({ url: session.url });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Stripe request failed.';
    return res.status(502).json({ error: msg });
  }
});

// Verify Stripe-Signature HMAC-SHA256 webhook
app.post('/api/billing/webhook', (req: Request, res: Response) => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  const sigHeader = req.headers['stripe-signature'];
  if (!webhookSecret) {
    return res.status(503).json({ error: 'STRIPE_WEBHOOK_SECRET is not configured.' });
  }
  if (!sigHeader || typeof sigHeader !== 'string' || !Buffer.isBuffer(req.body)) {
    return res.status(400).json({ error: 'Invalid webhook signature header.' });
  }
  const parts = Object.fromEntries(sigHeader.split(',').map((kv) => kv.split('=')));
  const timestamp = parts['t'];
  const v1 = parts['v1'];
  if (!timestamp || !v1) {
    return res.status(400).json({ error: 'Malformed Stripe signature.' });
  }
  const signedPayload = `${timestamp}.${req.body.toString('utf8')}`;
  const expected = crypto.createHmac('sha256', webhookSecret).update(signedPayload).digest('hex');
  const sigBuf = Buffer.from(v1, 'hex');
  const expBuf = Buffer.from(expected, 'hex');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return res.status(400).json({ error: 'Webhook signature verification failed.' });
  }

  try {
    const event = JSON.parse(req.body.toString('utf8')) as {
      type?: string;
      data?: { object?: { metadata?: { userId?: string; plan?: string }; customer?: string } };
    };
    const obj = event.data?.object;
    if (event.type === 'checkout.session.completed' && obj?.metadata?.userId) {
      const db = readDB();
      const user = db.users.find((u) => u.id === obj.metadata!.userId);
      if (user) {
        const plan = obj.metadata.plan;
        if (plan === 'creator' || plan === 'growth' || plan === 'agency') {
          user.activePlan = plan;
        }
        user.planStatus = 'active';
        if (typeof obj.customer === 'string') user.stripeCustomerId = obj.customer;
        writeDB(db);
      }
    }
    if (event.type === 'customer.subscription.deleted' && obj?.customer) {
      const db = readDB();
      const user = db.users.find((u) => u.stripeCustomerId === obj.customer);
      if (user) {
        user.planStatus = 'canceled';
        writeDB(db);
      }
    }
  } catch {
    return res.status(400).json({ error: 'Invalid webhook JSON.' });
  }

  return res.json({ received: true });
});

// =============================================================================
// 5. Social Platform OAuth 2.0 Architecture + Encrypted Token Vault
// =============================================================================
interface OAuthPlatformConfig {
  id: string;
  name: string;
  authUrl: string;
  tokenUrl: string;
  clientId?: string;
  clientSecret?: string;
  requiredEnv: string[];
  scopes: string[];
  notes: string;
}

function getPlatformConfigs(): OAuthPlatformConfig[] {
  return [
    {
      id: 'instagram',
      name: 'Instagram',
      authUrl: 'https://api.instagram.com/oauth/authorize',
      tokenUrl: 'https://api.instagram.com/oauth/access_token',
      clientId: process.env.INSTAGRAM_CLIENT_ID,
      clientSecret: process.env.INSTAGRAM_CLIENT_SECRET,
      requiredEnv: ['INSTAGRAM_CLIENT_ID', 'INSTAGRAM_CLIENT_SECRET'],
      scopes: ['instagram_basic', 'instagram_content_publish', 'instagram_manage_insights'],
      notes: 'Requires a Meta Business App linked to an Instagram Professional Account.',
    },
    {
      id: 'facebook',
      name: 'Facebook',
      authUrl: 'https://www.facebook.com/v20.0/dialog/oauth',
      tokenUrl: 'https://graph.facebook.com/v20.0/oauth/access_token',
      clientId: process.env.FACEBOOK_APP_ID,
      clientSecret: process.env.FACEBOOK_APP_SECRET,
      requiredEnv: ['FACEBOOK_APP_ID', 'FACEBOOK_APP_SECRET'],
      scopes: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts'],
      notes: 'Requires Meta App Review for publishing to Facebook Pages.',
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      authUrl: 'https://www.tiktok.com/v2/auth/authorize/',
      tokenUrl: 'https://open.tiktokapis.com/v2/oauth/token/',
      clientId: process.env.TIKTOK_CLIENT_KEY,
      clientSecret: process.env.TIKTOK_CLIENT_SECRET,
      requiredEnv: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'],
      scopes: ['user.info.basic', 'video.publish', 'video.list'],
      notes: 'Direct video publishing requires an approved TikTok Content Posting API integration.',
    },
    {
      id: 'youtube',
      name: 'YouTube',
      authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      clientId: process.env.YOUTUBE_CLIENT_ID,
      clientSecret: process.env.YOUTUBE_CLIENT_SECRET,
      requiredEnv: ['YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET'],
      scopes: [
        'https://www.googleapis.com/auth/youtube.upload',
        'https://www.googleapis.com/auth/yt-analytics.readonly',
      ],
      notes: 'Requires Google Cloud OAuth 2.0 credentials with YouTube Data API v3 enabled.',
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      authUrl: 'https://www.linkedin.com/oauth/v2/authorization',
      tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
      clientId: process.env.LINKEDIN_CLIENT_ID,
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET,
      requiredEnv: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
      scopes: ['openid', 'profile', 'w_member_social'],
      notes: 'Organization Page analytics require the Community Management API product.',
    },
    {
      id: 'x',
      name: 'X',
      authUrl: 'https://twitter.com/i/oauth2/authorize',
      tokenUrl: 'https://api.twitter.com/2/oauth2/token',
      clientId: process.env.X_CLIENT_ID,
      clientSecret: process.env.X_CLIENT_SECRET,
      requiredEnv: ['X_CLIENT_ID', 'X_CLIENT_SECRET'],
      scopes: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'],
      notes: 'Requires X Developer Portal OAuth 2.0 credentials (Basic tier or higher for publishing).',
    },
  ];
}

app.get('/api/integrations/status', (req: Request, res: Response) => {
  const appUrl = getAppUrl(req);
  const user = optionalAuthUser(req);
  const db = readDB();

  const platforms = getPlatformConfigs().map((cfg) => {
    const tokenRecord = user
      ? db.oauthTokens.find((t) => t.userId === user.id && t.platform === cfg.id)
      : undefined;
    return {
      id: cfg.id,
      name: cfg.name,
      configured: Boolean(cfg.clientId && cfg.clientSecret),
      connected: Boolean(tokenRecord),
      accountHandle: tokenRecord?.accountHandle,
      accountName: tokenRecord?.accountName,
      connectedAt: tokenRecord?.connectedAt,
      requiredEnv: cfg.requiredEnv,
      scopes: cfg.scopes,
      callbackUrl: `${appUrl}/api/oauth/${cfg.id}/callback`,
      notes: cfg.notes,
    };
  });
  res.json({ platforms });
});

app.get('/api/oauth/:platform/start', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const cfg = getPlatformConfigs().find((c) => c.id === req.params.platform);
  if (!cfg) return res.status(404).json({ error: 'Unknown social platform.' });
  if (!cfg.clientId || !cfg.clientSecret) {
    return res.status(503).json({
      error: `${cfg.name} OAuth credentials are not configured on the server.`,
      requiredEnv: cfg.requiredEnv,
    });
  }
  const { verifier, challenge } = generatePkcePair();
  const state = crypto.randomBytes(24).toString('base64url');
  saveOAuthState({
    state,
    userId: req.authUser!.id,
    platform: cfg.id,
    codeVerifier: verifier,
    expiresAt: Date.now() + 10 * 60 * 1000,
  });

  const redirectUri = `${getAppUrl(req)}/api/oauth/${cfg.id}/callback`;
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: cfg.scopes.join(' '),
    state,
  });
  if (cfg.id === 'x' || cfg.id === 'youtube') {
    params.set('code_challenge', challenge);
    params.set('code_challenge_method', 'S256');
  }
  if (cfg.id === 'tiktok') {
    params.delete('client_id');
    params.set('client_key', cfg.clientId);
  }
  return res.json({ authorizationUrl: `${cfg.authUrl}?${params.toString()}` });
});

app.get('/api/oauth/:platform/callback', async (req: Request, res: Response) => {
  const cfg = getPlatformConfigs().find((c) => c.id === req.params.platform);
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  if (!cfg || !code || !state) {
    return res.status(400).send('OAuth callback missing required parameters.');
  }
  const savedState = consumeOAuthState(state);
  if (!savedState || savedState.platform !== cfg.id) {
    return res.status(400).send('Invalid or expired OAuth state.');
  }
  if (!cfg.clientId || !cfg.clientSecret) {
    return res.status(503).send(`${cfg.name} credentials are not configured.`);
  }

  try {
    const redirectUri = `${getAppUrl(req)}/api/oauth/${cfg.id}/callback`;
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
    });
    if (cfg.id === 'x' || cfg.id === 'youtube') {
      body.set('code_verifier', savedState.codeVerifier);
    }

    const tokenRes = await fetch(cfg.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      error_description?: string;
    };
    if (!tokenRes.ok || !tokenData.access_token) {
      return res
        .status(502)
        .send(`OAuth token exchange failed: ${tokenData.error_description || 'Unknown error'}`);
    }

    const db = readDB();
    db.oauthTokens = db.oauthTokens.filter(
      (t) => !(t.userId === savedState.userId && t.platform === cfg.id)
    );
    db.oauthTokens.push({
      userId: savedState.userId,
      platform: cfg.id,
      accountHandle: `@connected_${cfg.id}`,
      accountName: `${cfg.name} Account`,
      encryptedAccessToken: encryptSecret(tokenData.access_token),
      encryptedRefreshToken: tokenData.refresh_token
        ? encryptSecret(tokenData.refresh_token)
        : undefined,
      expiresAt: tokenData.expires_in
        ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
        : undefined,
      connectedAt: new Date().toISOString(),
    });
    writeDB(db);
    return res.redirect(`/?oauth=${cfg.id}&status=connected`);
  } catch {
    return res.status(502).send('Failed to complete OAuth token exchange.');
  }
});

app.delete('/api/oauth/:platform/disconnect', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const db = readDB();
  db.oauthTokens = db.oauthTokens.filter(
    (t) => !(t.userId === req.authUser!.id && t.platform === req.params.platform)
  );
  writeDB(db);
  return res.json({ ok: true });
});

// Honest Publishing Endpoint (never pretends a post was published!)
const publishSchema = z.object({
  title: z.string().min(1).max(200),
  caption: z.string().min(1).max(5000),
  platforms: z.array(z.string()).min(1).max(6),
});

app.post('/api/publish', (req: Request, res: Response) => {
  const parsed = publishSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid post payload for publishing.' });
  }
  const user = optionalAuthUser(req);
  const db = readDB();

  const missingConnections: string[] = [];
  const connectedPlatforms: string[] = [];

  for (const p of parsed.data.platforms) {
    const tokenRecord = user
      ? db.oauthTokens.find((t) => t.userId === user.id && t.platform === p)
      : undefined;
    if (!tokenRecord) {
      missingConnections.push(p);
    } else {
      // Ensure decrypt works cleanly when connected
      try {
        decryptSecret(tokenRecord.encryptedAccessToken);
        connectedPlatforms.push(p);
      } catch {
        missingConnections.push(p);
      }
    }
  }

  if (missingConnections.length > 0) {
    return res.status(503).json({
      published: false,
      error: `Direct publishing requires connected OAuth tokens for: ${missingConnections.join(', ')}. Configure the corresponding developer credentials in your server environment.`,
      missingConnections,
      connectedPlatforms,
    });
  }

  return res.status(501).json({
    published: false,
    error:
      'OAuth tokens are verified, and platform-specific media upload adapters are ready to plug in per approved API product (Meta Graph API, TikTok Content Posting API, YouTube Data API v3, LinkedIn UGC, X API v2).',
    connectedPlatforms,
  });
});

// =============================================================================
// 6. Google Gemini Server-Side AI Endpoints (Interactions API)
// =============================================================================
const captionRequestSchema = z.object({
  mode: z.enum(['generate', 'rewrite', 'hooks', 'hashtags', 'cta', 'platform']),
  prompt: z.string().min(3).max(2000),
  tone: z.string().min(2).max(60).default('Editorial & Confident'),
  platform: z
    .enum(['instagram', 'facebook', 'tiktok', 'youtube', 'linkedin', 'x', 'all'])
    .default('instagram'),
  variations: z.number().int().min(1).max(6).default(3),
  audience: z.string().max(240).optional(),
  brandVoice: z.string().max(400).optional(),
  includeHashtags: z.boolean().default(true),
  includeCta: z.boolean().default(true),
});

app.post('/api/gemini/captions', async (req: Request, res: Response) => {
  const parsed = captionRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid caption request.', details: parsed.error.flatten() });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable AI generation.',
    });
  }

  const { mode, prompt, tone, platform, variations, audience, brandVoice, includeHashtags, includeCta } =
    parsed.data;

  const modeInstructions: Record<string, string> = {
    generate: `Generate ${variations} distinct, publication-ready social media captions tailored for ${platform === 'all' ? 'cross-platform social media' : platform}.`,
    rewrite: `Rewrite and elevate the provided draft caption into ${variations} refined variations with stronger pacing, clarity, and voice.`,
    hooks: `Create ${variations} scroll-stopping opening hooks (1-2 sentences each) suitable for the first line or first 3 seconds of content.`,
    hashtags: `Generate ${variations} curated hashtag clusters organized by thematic angle (broad, niche, community). Do NOT invent popularity counts or search volume numbers.`,
    cta: `Write ${variations} natural, non-salesy calls to action designed to encourage saves, replies, or clicks.`,
    platform: `Adapt the core message into ${variations} platform-specific versions covering distinct platforms (e.g., Instagram, LinkedIn, X, TikTok, YouTube).`,
  };

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a senior editorial social media copywriter working inside SOCIALPILOT. Write sharp, natural, human-sounding copy. Avoid generic AI clichés (never use words like "unlock", "elevate", "supercharge", "game-changer", or excessive emojis). Do not fabricate live analytics or hashtag popularity numbers. Return strictly valid JSON matching the schema.',
      input: [
        modeInstructions[mode],
        `Source brief / draft:\n${prompt}`,
        `Tone: ${tone}`,
        audience ? `Target audience: ${audience}` : '',
        brandVoice ? `Brand voice notes: ${brandVoice}` : '',
        `Include hashtags: ${includeHashtags ? 'Yes (relevant tags starting with #, without fabricated stats)' : 'No'}`,
        `Include call to action: ${includeCta ? 'Yes' : 'No'}`,
      ]
        .filter(Boolean)
        .join('\n\n'),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            results: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  platform: { type: 'string' },
                  hook: { type: 'string', description: 'Standalone opening hook sentence only.' },
                  caption: {
                    type: 'string',
                    description: 'Main body copy only. Do NOT repeat the hook or the CTA inside this field.',
                  },
                  cta: { type: 'string', description: 'Standalone closing call to action only.' },
                  hashtags: {
                    type: 'array',
                    items: { type: 'string', description: 'Hashtag starting with # and no spaces.' },
                  },
                },
                required: ['title', 'platform', 'hook', 'caption', 'cta', 'hashtags'],
              },
            },
          },
          required: ['results'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{"results":[]}';
    const data = JSON.parse(raw) as { results?: Array<Record<string, unknown>> };
    const sanitizedResults = Array.isArray(data.results)
      ? data.results.map((item) => ({
          ...item,
          hashtags: normalizeTags(item.hashtags),
        }))
      : [];
    return res.json({ results: sanitizedResults });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

const strategistRequestSchema = z.object({
  mode: z.enum([
    'ideas',
    'weekly_plan',
    'formats',
    'posting_strategy',
    'campaign',
    'calendar',
    'analyze_report',
  ]),
  prompt: z.string().min(3).max(4000),
  niche: z.string().max(180).optional(),
  platforms: z.array(z.string()).max(6).default(['instagram', 'linkedin', 'x']),
  goals: z.string().max(300).optional(),
  reportContent: z.string().max(16000).optional(),
});

app.post('/api/gemini/strategist', async (req: Request, res: Response) => {
  const parsed = strategistRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid strategist request.', details: parsed.error.flatten() });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable AI strategy.',
    });
  }

  const { mode, prompt, niche, platforms, goals, reportContent } = parsed.data;
  const modePromptMap: Record<string, string> = {
    ideas: 'Suggest 6 concrete, original content ideas with angle, target format, and why it resonates.',
    weekly_plan: 'Build a structured 7-day weekly content plan with daily topics, platforms, formats, and draft hooks.',
    formats: 'Recommend the highest-leverage content formats tailored to the brand and channels, explaining execution structure.',
    posting_strategy: 'Outline a pragmatic publishing cadence, content pillar ratio, and editorial workflow strategy.',
    campaign: 'Design a cohesive multi-post campaign concept with phases, messaging arc, creative prompts, and deliverables.',
    calendar: 'Generate a ready-to-schedule social media calendar covering 7 to 10 specific posts with dates/days, platforms, hooks, and caption drafts.',
    analyze_report: 'Analyze the uploaded performance report carefully. Summarize only observations grounded directly in the provided data, note caveats/sample size, and recommend concrete next actions.',
  };

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a principal social media strategist inside SOCIALPILOT. Be practical, grounded, and editorial. Avoid buzzwords. When analyzing a report, NEVER fabricate numbers that are not in the uploaded text. Return strictly valid JSON matching the schema.',
      input: [
        modePromptMap[mode],
        `Brief: ${prompt}`,
        niche ? `Niche / Industry: ${niche}` : '',
        `Selected platforms: ${platforms.join(', ')}`,
        goals ? `Primary goals: ${goals}` : '',
        reportContent ? `Uploaded Performance Report Data:\n${reportContent}` : '',
      ]
        .filter(Boolean)
        .join('\n\n'),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            keyInsights: { type: 'array', items: { type: 'string' } },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  dayOrPhase: { type: 'string' },
                  title: { type: 'string' },
                  platform: { type: 'string' },
                  format: { type: 'string' },
                  hook: { type: 'string' },
                  draftCaption: { type: 'string' },
                  rationale: { type: 'string' },
                },
                required: ['dayOrPhase', 'title', 'platform', 'format', 'hook', 'draftCaption', 'rationale'],
              },
            },
          },
          required: ['summary', 'keyInsights', 'items'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{"summary":"","keyInsights":[],"items":[]}';
    return res.json(JSON.parse(raw));
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

const hashtagRequestSchema = z.object({
  topic: z.string().min(2).max(200),
  platform: z.enum(['instagram', 'facebook', 'tiktok', 'youtube', 'linkedin', 'x', 'all']).default('instagram'),
  niche: z.string().max(180).optional(),
});

app.post('/api/gemini/hashtags', async (req: Request, res: Response) => {
  const parsed = hashtagRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid hashtag query.' });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable AI hashtag discovery.',
    });
  }

  const { topic, platform, niche } = parsed.data;
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a social media taxonomy specialist. Suggest relevant, realistic hashtags grouped by editorial intent. NEVER fabricate live post counts, popularity scores, reach estimates, or search volume metrics. Every hashtag must start with # and contain no spaces.',
      input: `Explore related hashtags for topic "${topic}" on ${platform}.${niche ? ` Niche context: ${niche}.` : ''}\nReturn exactly 3 distinct thematic groups: (1) Broad Discovery, (2) Niche & Craft, and (3) Community & Intent, each containing 6 to 8 relevant hashtags starting with #.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            groups: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  category: { type: 'string' },
                  description: { type: 'string' },
                  tags: {
                    type: 'array',
                    items: { type: 'string', description: 'Hashtag starting with # and no spaces.' },
                  },
                },
                required: ['category', 'description', 'tags'],
              },
            },
          },
          required: ['groups'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{"groups":[]}';
    const data = JSON.parse(raw) as { groups?: Array<{ category: string; description: string; tags: unknown }> };
    const sanitizedGroups = Array.isArray(data.groups)
      ? data.groups.map((g) => ({
          ...g,
          tags: normalizeTags(g.tags),
        }))
      : [];
    return res.json({ groups: sanitizedGroups });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// Serve frontend
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.resolve(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SOCIALPILOT server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
