import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.resolve(DATA_DIR, 'socialpilot-db.json');

export interface ServerUser {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  bio: string;
  avatarUrl?: string;
  passwordHash: string;
  passwordSalt: string;
  defaultWorkspaceId: string;
  stripeCustomerId?: string;
  planStatus: 'preview' | 'active' | 'past_due' | 'canceled';
  activePlan: 'creator' | 'growth' | 'agency';
  createdAt: string;
}

export interface ServerSession {
  tokenHash: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

export interface EncryptedTokenRecord {
  userId: string;
  platform: string;
  accountHandle: string;
  accountName: string;
  encryptedAccessToken: string;
  encryptedRefreshToken?: string;
  expiresAt?: string;
  connectedAt: string;
}

export interface OAuthStateRecord {
  state: string;
  userId: string;
  platform: string;
  codeVerifier: string;
  expiresAt: number;
}

export interface WorkspaceSnapshot {
  userId: string;
  workspaces: unknown[];
  activeWorkspaceId: string;
  posts: unknown[];
  hashtagCollections: unknown[];
  favouriteTags: string[];
  teamMembers: unknown[];
  tasks: unknown[];
  notifications: unknown[];
  notificationPrefs: Record<string, boolean>;
  strategistHistory: unknown[];
  updatedAt: string;
}

export interface ServerDB {
  version: number;
  users: ServerUser[];
  sessions: ServerSession[];
  oauthTokens: EncryptedTokenRecord[];
  workspaceSnapshots: Record<string, WorkspaceSnapshot>;
}

const DEFAULT_DB: ServerDB = {
  version: 1,
  users: [],
  sessions: [],
  oauthTokens: [],
  workspaceSnapshots: {},
};

// Encryption key for stored OAuth tokens (uses env var when provided, ephemeral CSPRNG fallback otherwise)
const EPHEMERAL_ENC_KEY = crypto.randomBytes(32);

function getEncryptionKey(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY?.trim();
  if (raw) {
    if (/^[0-9a-fA-F]{64}$/.test(raw)) {
      return Buffer.from(raw, 'hex');
    }
    return crypto.createHash('sha256').update(raw).digest();
  }
  return EPHEMERAL_ENC_KEY;
}

export function encryptSecret(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(payload: string): string {
  const [ivHex, tagHex, dataHex] = payload.split(':');
  if (!ivHex || !tagHex || !dataHex) throw new Error('Invalid encrypted secret format.');
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function hashPasswordScrypt(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPasswordScrypt(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readDB(): ServerDB {
  ensureDataDir();
  if (!fs.existsSync(DB_PATH)) {
    return structuredClone(DEFAULT_DB);
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ServerDB>;
    return {
      version: 1,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      oauthTokens: Array.isArray(parsed.oauthTokens) ? parsed.oauthTokens : [],
      workspaceSnapshots:
        parsed.workspaceSnapshots && typeof parsed.workspaceSnapshots === 'object'
          ? parsed.workspaceSnapshots
          : {},
    };
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

export function writeDB(db: ServerDB): void {
  ensureDataDir();
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, DB_PATH);
}

export function sanitizeUser(user: ServerUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    roleTitle: user.roleTitle,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    defaultWorkspaceId: user.defaultWorkspaceId,
    planStatus: user.planStatus,
    activePlan: user.activePlan,
    createdAt: user.createdAt,
  };
}

// In-memory short-lived OAuth PKCE state store
const oauthStates = new Map<string, OAuthStateRecord>();

export function saveOAuthState(record: OAuthStateRecord): void {
  // Prune expired records
  const now = Date.now();
  for (const [key, val] of oauthStates.entries()) {
    if (val.expiresAt < now) oauthStates.delete(key);
  }
  oauthStates.set(record.state, record);
}

export function consumeOAuthState(state: string): OAuthStateRecord | null {
  const record = oauthStates.get(state);
  if (!record) return null;
  oauthStates.delete(state);
  if (record.expiresAt < Date.now()) return null;
  return record;
}

export function generatePkcePair(): { verifier: string; challenge: string } {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}
