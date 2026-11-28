import 'server-only';
import { createHash } from 'crypto';
import { cookies } from 'next/headers';

const pass = () => process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'admin');
export const adminCookieValue = () => createHash('sha256').update('ronda-picym:' + pass()).digest('hex');
export function checkPassword(p: string) { return !!pass() && p === pass(); }
export async function isAdmin() {
  if (!pass()) return false;
  const c = (await cookies()).get('ronda_admin')?.value;
  return c === adminCookieValue();
}
