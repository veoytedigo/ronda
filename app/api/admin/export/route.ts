import { isAdmin } from '@/lib/auth';
import { adminState } from '@/lib/ronda';
import { tipoLabel } from '@/lib/options';
export const dynamic = 'force-dynamic';
const cell = (v: unknown) => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export async function GET(req: Request) {
  if (!(await isAdmin())) return new Response('No autorizado', { status: 401 });
  const tipo = new URL(req.url).searchParams.get('tipo') ?? 'inscriptos';
  const st = await adminState();
  let rows: unknown[][];
  if (tipo === 'rondas') {
    rows = [['Ronda', 'Ubicación', 'Nombre', 'Organización', 'Tipo']];
    st.rondas.forEach((r) => r.mesas.forEach((m) => m.gente.forEach((g) => rows.push([r.numero, m.ubicacion, g.nombre, g.organizacion, g.tipo]))));
  } else {
    rows = [['ID', 'Fecha', 'Nombre', 'Organización', 'Tipo', 'Rubro', 'Qué hace', 'Qué busca', 'Temas que busca', 'Qué ofrece', 'Temas que ofrece', 'Teléfono', 'Email', 'Comparte datos', 'Activo', 'Link recorrido']];
    const origin = new URL(req.url).origin;
    st.participantes.forEach((p) => rows.push([p.id, p.created_at, p.nombre, p.organizacion, tipoLabel(p.tipo), p.rubro, p.que_hace, p.busca, p.busca_tags.join(' | '), p.ofrece, p.ofrece_tags.join(' | '), p.telefono, p.email, p.comparte ? 'Sí' : 'No', p.activo ? 'Sí' : 'No', `${origin}/p/${p.token}`]));
  }
  const csv = '﻿' + rows.map((r) => r.map(cell).join(',')).join('\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="ronda-picym-${tipo}.csv"` } });
}
