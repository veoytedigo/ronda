import { adminCookieValue, checkPassword } from '@/lib/auth';
import { cookies } from 'next/headers';
export async function POST(req: Request) {
  const { password } = await req.json().catch(() => ({}));
  if (!checkPassword(String(password ?? ''))) return Response.json({ error: 'Contraseña incorrecta' }, { status: 401 });
  (await cookies()).set('ronda_admin', adminCookieValue(), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 3, path: '/' });
  return Response.json({ ok: true });
}
