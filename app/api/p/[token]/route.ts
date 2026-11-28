import { participantView } from '@/lib/ronda';
export const dynamic = 'force-dynamic';
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const v = await participantView((await params).token);
  return v ? Response.json(v) : Response.json({ error: 'No encontrado' }, { status: 404 });
}
