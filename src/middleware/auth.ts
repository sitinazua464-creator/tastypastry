import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { profiles } from '../db/schema.ts';

export const ADMIN_EMAILS = new Set<string>(
  [
    'sitinazua464@gmail.com',
    ...(process.env['ADMIN_EMAILS'] ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  ].map((s) => s.toLowerCase()),
);

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  userRole?: 'admin' | 'customer';
}

export async function syncProfileFromToken(decoded: DecodedIdToken) {
  const email = (decoded.email ?? '').toLowerCase();
  const isDefaultAdmin = ADMIN_EMAILS.has(email);
  const fullName = decoded.name || (email ? email.split('@')[0] : 'Pelanggan Tasty');

  const existing = await db.select().from(profiles).where(eq(profiles.uid, decoded.uid)).limit(1);
  if (existing[0]) {
    const role = isDefaultAdmin ? 'admin' : (existing[0].role as 'admin' | 'customer');
    if (role !== existing[0].role || (email && email !== existing[0].email)) {
      const updated = await db
        .update(profiles)
        .set({ role, email: email || existing[0].email, updatedAt: new Date() })
        .where(eq(profiles.uid, decoded.uid))
        .returning();
      return updated[0];
    }
    return existing[0];
  }

  const inserted = await db
    .insert(profiles)
    .values({
      uid: decoded.uid,
      email,
      fullName,
      role: isDefaultAdmin ? 'admin' : 'customer',
    })
    .onConflictDoUpdate({
      target: profiles.uid,
      set: {
        email: email || 'user@tastypastry.id',
        updatedAt: new Date(),
      },
    })
    .returning();
  return inserted[0];
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    const prof = await syncProfileFromToken(decoded);
    req.userRole = (prof?.role as 'admin' | 'customer') ?? 'customer';
  } catch {
    // Treat invalid token as anonymous for optionalAuth routes
  }
  next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Token autentikasi tidak valid.' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    const prof = await syncProfileFromToken(decoded);
    req.userRole = (prof?.role as 'admin' | 'customer') ?? 'customer';
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Sesi masuk telah berakhir. Silakan login kembali.' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  await requireAuth(req, res, () => {
    if (req.userRole !== 'admin') {
      res.status(403).json({ error: 'Akses ditolak: hanya untuk Admin Tasty Pastry.' });
      return;
    }
    next();
  });
};
