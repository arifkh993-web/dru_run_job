import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import { getDb } from './db';

const COOKIE_NAME = 'jrp_user_id';
const ONE_YEAR = 60 * 60 * 24 * 365;

// Anonymous, cookie-based identity. Good enough to track one person's
// progress across visits without building a full auth system. Swap this
// out for real auth (NextAuth, Clerk, etc.) when you add accounts/login.
export function getOrCreateUserId() {
  const cookieStore = cookies();
  let userId = cookieStore.get(COOKIE_NAME)?.value;

  const db = getDb();

  if (!userId) {
    userId = randomUUID();
    cookieStore.set(COOKIE_NAME, userId, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: ONE_YEAR,
      path: '/',
    });
  }

  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
  if (!existing) {
    db.prepare('INSERT INTO users (id) VALUES (?)').run(userId);
  }

  return userId;
}
