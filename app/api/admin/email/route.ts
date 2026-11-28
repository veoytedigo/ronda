import { isAdmin } from '@/lib/auth';
import { sendRecorridos } from '@/lib/email';
export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'No autorizado' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const r = await sendRecorridos(new URL(req.url).origin, body.todos !== true);
  return Response.json(r, { status: 'error' in r ? 400 : 200 });
}
