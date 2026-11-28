import 'server-only';
import { randomBytes } from 'crypto';
import { db, getSetting, setSetting } from './db';
import { buildGroups, reasons, type MP } from './matching';
import { tipoLabel } from './options';

export type Participant = {
  id: number; token: string; nombre: string; organizacion: string; tipo: string; rubro: string;
  que_hace: string; busca: string; busca_tags: string[]; ofrece: string; ofrece_tags: string[];
  telefono: string; email: string; comparte: boolean; activo: boolean; email_enviado: boolean; created_at: string;
};

const parse = (r: any): Participant => ({
  ...r,
  busca_tags: safeArr(r.busca_tags), ofrece_tags: safeArr(r.ofrece_tags),
  created_at: r.created_at ? new Date(r.created_at).toISOString() : '',
});
function safeArr(s: string): string[] { try { const a = JSON.parse(s); return Array.isArray(a) ? a : []; } catch { return []; } }
const clip = (v: unknown, n = 600) => String(v ?? '').trim().slice(0, n);

export async function register(body: any) {
  const data = {
    nombre: clip(body.nombre, 120), organizacion: clip(body.organizacion, 160), tipo: clip(body.tipo, 40) || 'otra',
    rubro: clip(body.rubro, 80), que_hace: clip(body.que_hace), busca: clip(body.busca), ofrece: clip(body.ofrece),
    busca_tags: JSON.stringify((Array.isArray(body.busca_tags) ? body.busca_tags : []).slice(0, 8).map((t: any) => clip(t, 60))),
    ofrece_tags: JSON.stringify((Array.isArray(body.ofrece_tags) ? body.ofrece_tags : []).slice(0, 8).map((t: any) => clip(t, 60))),
    telefono: clip(body.telefono, 40), email: clip(body.email, 160), comparte: !!body.comparte,
  };
  const missing = (['nombre', 'organizacion', 'que_hace', 'busca', 'ofrece'] as const).filter((k) => !data[k]);
  if (missing.length) return { error: 'Faltan campos obligatorios', missing };
  if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) return { error: 'El email no parece válido', missing: ['email'] };
  const token = randomBytes(12).toString('base64url');
  const q = await db();
  await q(
    `INSERT INTO participants (token,nombre,organizacion,tipo,rubro,que_hace,busca,busca_tags,ofrece,ofrece_tags,telefono,email,comparte)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [token, data.nombre, data.organizacion, data.tipo, data.rubro, data.que_hace, data.busca, data.busca_tags, data.ofrece, data.ofrece_tags, data.telefono, data.email, data.comparte],
  );
  return { token };
}

export async function allParticipants(): Promise<Participant[]> {
  const q = await db();
  return (await q('SELECT * FROM participants ORDER BY id')).map(parse);
}

type Round = { id: number; numero: number; estado: string; duracion_seg: number; turno_seg: number; ends_at: string | null; remaining_ms: string | null };
async function rounds(): Promise<Round[]> { const q = await db(); return (await q('SELECT * FROM rounds ORDER BY numero')) as Round[]; }
async function assignments(): Promise<{ round_id: number; ubicacion: number; participant_id: number }[]> {
  const q = await db(); return (await q('SELECT * FROM assignments')) as any;
}

export function timer(r: Round | undefined) {
  if (!r) return null;
  const now = Date.now();
  let remaining = r.duracion_seg * 1000;
  if (r.estado === 'en_curso' && r.ends_at) remaining = Number(r.ends_at) - now;
  else if (r.estado === 'pausada' && r.remaining_ms != null) remaining = Number(r.remaining_ms);
  else if (r.estado === 'terminada') remaining = 0;
  return { estado: r.estado, numero: r.numero, duracion_ms: r.duracion_seg * 1000, turno_ms: r.turno_seg * 1000, remaining_ms: Math.max(0, remaining), server_now: now };
}

/** Ronda "actual": la última que no terminó, o la última terminada. */
function currentRound(rs: Round[]) { return rs.find((r) => r.estado !== 'terminada') ?? rs[rs.length - 1]; }

export async function config() {
  return {
    etapa: await getSetting('etapa', 'inscripcion'),
    duracion_min: Number(await getSetting('duracion_min', '10')),
    turno_min: Number(await getSetting('turno_min', '2')),
    evento: await getSetting('evento', 'Ronda de Vinculación PICyM'),
  };
}

const publicCard = (p: Participant, viewer?: Participant) => ({
  id: p.id, nombre: p.nombre, organizacion: p.organizacion, tipo: tipoLabel(p.tipo), rubro: p.rubro,
  que_hace: p.que_hace, busca: p.busca, ofrece: p.ofrece, busca_tags: p.busca_tags, ofrece_tags: p.ofrece_tags,
  telefono: p.comparte ? p.telefono : '', email: p.comparte ? p.email : '', comparte: p.comparte,
  motivos: viewer ? reasons(toMP(viewer), toMP(p)) : [],
});
const toMP = (p: Participant): MP => ({ id: p.id, organizacion: p.organizacion, tipo: p.tipo, busca_tags: p.busca_tags, ofrece_tags: p.ofrece_tags });

export async function participantView(token: string) {
  const ps = await allParticipants();
  const me = ps.find((p) => p.token === token);
  if (!me) return null;
  const byId = new Map(ps.map((p) => [p.id, p]));
  const rs = await rounds(), as = await assignments();
  const cur = currentRound(rs);
  const tableOf = (roundId: number) => {
    const mine = as.find((a) => a.round_id === roundId && a.participant_id === me.id);
    if (!mine) return null;
    const grupo = as.filter((a) => a.round_id === roundId && a.ubicacion === mine.ubicacion).map((a) => byId.get(a.participant_id)!).filter(Boolean);
    return { ubicacion: mine.ubicacion, orden: grupo.map((g) => g.nombre), companeros: grupo.filter((g) => g.id !== me.id).map((g) => publicCard(g, me)) };
  };
  const recorrido = rs.filter((r) => r.estado !== 'lista').map((r) => ({ numero: r.numero, estado: r.estado, mesa: tableOf(r.id) })).filter((x) => x.mesa);
  return {
    config: await config(),
    me: { ...publicCard(me), telefono: me.telefono, email: me.email, activo: me.activo },
    ronda: cur && cur.estado !== 'lista' ? { ...timer(cur)!, mesa: tableOf(cur.id) } : null,
    proxima: cur && cur.estado === 'lista' ? { numero: cur.numero, mesa: tableOf(cur.id) } : null,
    recorrido,
  };
}

export async function adminState() {
  const ps = await allParticipants();
  const rs = await rounds(), as = await assignments();
  const byId = new Map(ps.map((p) => [p.id, p]));
  return {
    config: await config(),
    participantes: ps.map(({ token, ...p }) => ({ ...p, token })),
    rondas: rs.map((r) => {
      const mesas = new Map<number, { nombre: string; organizacion: string; tipo: string }[]>();
      as.filter((a) => a.round_id === r.id).forEach((a) => {
        const p = byId.get(a.participant_id); if (!p) return;
        if (!mesas.has(a.ubicacion)) mesas.set(a.ubicacion, []);
        mesas.get(a.ubicacion)!.push({ nombre: p.nombre, organizacion: p.organizacion, tipo: tipoLabel(p.tipo) });
      });
      return { ...timer(r)!, id: r.id, mesas: [...mesas.entries()].sort((a, b) => a[0] - b[0]).map(([ubicacion, gente]) => ({ ubicacion, gente })) };
    }),
  };
}

export async function pantallaState() {
  const ps = await allParticipants();
  const rs = await rounds(), as = await assignments();
  const cur = currentRound(rs);
  const byId = new Map(ps.map((p) => [p.id, p]));
  return {
    config: await config(),
    inscriptos: ps.filter((p) => p.activo).length,
    ronda: cur ? timer(cur) : null,
    lista: cur ? as.filter((a) => a.round_id === cur.id).map((a) => ({ nombre: byId.get(a.participant_id)?.nombre ?? '', organizacion: byId.get(a.participant_id)?.organizacion ?? '', ubicacion: a.ubicacion }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')) : [],
  };
}

export async function action(body: any) {
  const q = await db();
  const rs = await rounds();
  const cur = currentRound(rs);
  const cfg = await config();
  switch (body.action) {
    case 'generar': {
      // Si hay una ronda generada sin empezar, se regenera; si no, se crea la siguiente.
      let target = rs.find((r) => r.estado === 'lista');
      if (rs.some((r) => r.estado === 'en_curso' || r.estado === 'pausada')) return { error: 'Terminá la ronda en curso antes de generar la próxima.' };
      const ps = (await allParticipants()).filter((p) => p.activo);
      if (ps.length < 2) return { error: 'Se necesitan al menos 2 personas activas.' };
      if (!target) {
        const numero = (rs[rs.length - 1]?.numero ?? 0) + 1;
        target = (await q('INSERT INTO rounds (numero,duracion_seg,turno_seg) VALUES ($1,$2,$3) RETURNING *', [numero, cfg.duracion_min * 60, cfg.turno_min * 60]))[0] as Round;
      } else {
        await q('UPDATE rounds SET duracion_seg=$1, turno_seg=$2 WHERE id=$3', [cfg.duracion_min * 60, cfg.turno_min * 60, target.id]);
        await q('DELETE FROM assignments WHERE round_id=$1', [target.id]);
      }
      const hist = new Map<string, number>();
      const as = (await assignments()).filter((a) => a.round_id !== target!.id);
      const groups = new Map<string, number[]>();
      as.forEach((a) => { const k = `${a.round_id}:${a.ubicacion}`; groups.set(k, [...(groups.get(k) ?? []), a.participant_id]); });
      groups.forEach((g) => { for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const k = g[i] < g[j] ? `${g[i]}-${g[j]}` : `${g[j]}-${g[i]}`; hist.set(k, (hist.get(k) ?? 0) + 1); } });
      const result = buildGroups(ps.map(toMP), hist, 4);
      for (let i = 0; i < result.length; i++) for (const pid of result[i]) await q('INSERT INTO assignments (round_id,ubicacion,participant_id) VALUES ($1,$2,$3)', [target.id, i + 1, pid]);
      if (cfg.etapa === 'inscripcion') await setSetting('etapa', 'rondas');
      return { ok: true };
    }
    case 'iniciar': {
      const r = rs.find((x) => x.estado === 'lista'); if (!r) return { error: 'No hay ronda generada para iniciar.' };
      if (rs.some((x) => x.estado === 'en_curso' || x.estado === 'pausada')) return { error: 'Ya hay una ronda en curso.' };
      await q("UPDATE rounds SET estado='en_curso', ends_at=$1, remaining_ms=NULL WHERE id=$2", [Date.now() + r.duracion_seg * 1000, r.id]);
      await setSetting('etapa', 'rondas');
      return { ok: true };
    }
    case 'pausar': {
      if (cur?.estado !== 'en_curso') return { error: 'No hay ronda corriendo.' };
      await q("UPDATE rounds SET estado='pausada', remaining_ms=$1 WHERE id=$2", [Math.max(0, Number(cur.ends_at) - Date.now()), cur.id]);
      return { ok: true };
    }
    case 'reanudar': {
      if (cur?.estado !== 'pausada') return { error: 'La ronda no está pausada.' };
      await q("UPDATE rounds SET estado='en_curso', ends_at=$1 WHERE id=$2", [Date.now() + Number(cur.remaining_ms), cur.id]);
      return { ok: true };
    }
    case 'sumar': {
      const ms = Number(body.segundos ?? 60) * 1000;
      if (cur?.estado === 'en_curso') await q('UPDATE rounds SET ends_at=ends_at+$1, duracion_seg=duracion_seg+$2 WHERE id=$3', [ms, ms / 1000, cur.id]);
      else if (cur?.estado === 'pausada') await q('UPDATE rounds SET remaining_ms=remaining_ms+$1, duracion_seg=duracion_seg+$2 WHERE id=$3', [ms, ms / 1000, cur.id]);
      else return { error: 'No hay ronda en curso.' };
      return { ok: true };
    }
    case 'terminar': {
      if (!cur || (cur.estado !== 'en_curso' && cur.estado !== 'pausada')) return { error: 'No hay ronda en curso.' };
      await q("UPDATE rounds SET estado='terminada', remaining_ms=0 WHERE id=$1", [cur.id]);
      return { ok: true };
    }
    case 'descartar': {
      const r = rs.find((x) => x.estado === 'lista'); if (!r) return { error: 'No hay ronda generada sin empezar.' };
      await q('DELETE FROM rounds WHERE id=$1', [r.id]);
      return { ok: true };
    }
    case 'etapa': {
      if (!['inscripcion', 'rondas', 'final'].includes(body.etapa)) return { error: 'Etapa inválida' };
      await setSetting('etapa', body.etapa); return { ok: true };
    }
    case 'config': {
      const d = Math.min(60, Math.max(1, Number(body.duracion_min) || 10));
      const t = Math.min(30, Math.max(0, Number(body.turno_min) || 0));
      await setSetting('duracion_min', String(d)); await setSetting('turno_min', String(t));
      if (body.evento) await setSetting('evento', clip(body.evento, 120));
      return { ok: true };
    }
    case 'activo': { await q('UPDATE participants SET activo=NOT activo WHERE id=$1', [Number(body.id)]); return { ok: true }; }
    case 'borrar': { await q('DELETE FROM participants WHERE id=$1', [Number(body.id)]); return { ok: true }; }
    case 'reiniciar': {
      if (body.confirmar !== 'BORRAR') return { error: 'Escribí BORRAR para confirmar.' };
      await q('DELETE FROM assignments'); await q('DELETE FROM rounds');
      if (body.todo) await q('DELETE FROM participants');
      await setSetting('etapa', 'inscripcion'); return { ok: true };
    }
  }
  return { error: 'Acción desconocida' };
}

export async function recorridoTexto(token: string) { return participantView(token); }
export async function markEmailed(id: number) { const q = await db(); await q('UPDATE participants SET email_enviado=true WHERE id=$1', [id]); }
