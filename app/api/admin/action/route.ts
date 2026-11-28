import { isAdmin } from '@/lib/auth';
import { action } from '@/lib/ronda';
export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'No autorizado' }, { status: 401 });
  const r = await action(await req.json().catch(() => ({})));
  return Response.json(r, { status: 'error' in r ? 400 : 200 });
}
