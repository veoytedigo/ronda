import { pantallaState } from '@/lib/ronda';
export const dynamic = 'force-dynamic';
export async function GET() { return Response.json(await pantallaState()); }
