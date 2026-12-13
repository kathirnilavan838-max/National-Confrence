import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { getAdminCredential, insertAdminCredential } from './db.ts';

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface SessionPayload {
  role: 'admin';
  email: string;
  exp: number;
}

export interface AuthenticatedAdminRequest extends Request {
  admin?: {
    email: string;
  };
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isEnvAdminConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0
  );
}

export function getAdminAuthStatus(): {
  requiresSetup: boolean;
  configuredViaEnv: boolean;
  adminEmailHint: string | null;
} {
  if (isEnvAdminConfigured()) {
    const envEmail = process.env.ADMIN_EMAIL?.trim() || null;
    return {
      requiresSetup: false,
      configuredViaEnv: true,
      adminEmailHint: envEmail,
    };
  }
  const existing = getAdminCredential();
  return {
    requiresSetup: !existing,
    configuredViaEnv: false,
    adminEmailHint: existing ? existing.email : null,
  };
}

export function claimFirstAdmin(
  email: string,
  password: string
): { ok: true; email: string } | { ok: false; error: string; status: number } {
  if (isEnvAdminConfigured()) {
    return {
      ok: false,
      error: 'Admin credentials are managed via server environment configuration.',
      status: 403,
    };
  }
  if (getAdminCredential()) {
    return {
      ok: false,
      error: 'Admin account has already been set up.',
      status: 403,
    };
  }
  const normalizedEmail = email.trim().toLowerCase();
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPasswordScrypt(password, salt);
  const inserted = insertAdminCredential(
    normalizedEmail,
    salt,
    hash,
    new Date().toISOString()
  );
  if (!inserted) {
    return {
      ok: false,
      error: 'Admin account has already been set up.',
      status: 403,
    };
  }
  return { ok: true, email: normalizedEmail };
}

export function verifyAdminLogin(
  email: string,
  password: string
): { ok: true; email: string } | { ok: false; error: string } {
  const normalizedEmail = email.trim().toLowerCase();

  // Environment password always overrides claimed fallback hash
  if (isEnvAdminConfigured()) {
    const expectedPassword = process.env.ADMIN_PASSWORD!.trim();
    const expectedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    if (expectedEmail && !safeEqualStrings(normalizedEmail, expectedEmail)) {
      return { ok: false, error: 'Invalid admin email or password.' };
    }
    if (!safeEqualStrings(password, expectedPassword)) {
      return { ok: false, error: 'Invalid admin email or password.' };
    }
    return { ok: true, email: expectedEmail || normalizedEmail };
  }

  const stored = getAdminCredential();
  if (!stored) {
    return {
      ok: false,
      error: 'Admin account has not been initialized yet.',
    };
  }

  if (!safeEqualStrings(normalizedEmail, stored.email)) {
    return { ok: false, error: 'Invalid admin email or password.' };
  }

  const candidateHash = hashPasswordScrypt(password, stored.password_salt);
  if (!safeEqualStrings(candidateHash, stored.password_hash)) {
    return { ok: false, error: 'Invalid admin email or password.' };
  }

  return { ok: true, email: stored.email };
}

export function signAdminToken(email: string): string {
  const payload: SessionPayload = {
    role: 'admin',
    email,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyAdminToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSignature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  if (!safeEqualStrings(signature, expectedSignature)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (
      parsed.role !== 'admin' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function requireAdmin(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  req.admin = { email: payload.email };
  next();
}
