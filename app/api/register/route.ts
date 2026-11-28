import { register } from '@/lib/ronda';
export async function POST(req: Request) {
  const r = await register(await req.json().catch(() => ({})));
  return Response.json(r, { status: 'error' in r ? 400 : 200 });
}
