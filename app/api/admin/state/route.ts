import { isAdmin } from '@/lib/auth';
import { adminState } from '@/lib/ronda';
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: 'No autorizado' }, { status: 401 });
  return Response.json(await adminState());
}
