'use client';
import { usePoll } from '@/components/useRonda';

type S = { config: { evento: string }; participantes: { id: number; nombre: string; organizacion: string; activo: boolean }[];
  rondas: { numero: number; mesas: { ubicacion: number; gente: { nombre: string; organizacion: string }[] }[] }[] };

/** Planilla de respaldo (por si alguien no tiene celular o se queda sin batería): persona → ubicación en cada ronda. */
export default function Imprimir() {
  const { data, error } = usePoll<S>('/api/admin/state', 60000);
  if (error === 401) return <p style={{ padding: 20 }}>Entrá primero al <a href="/admin">panel</a>.</p>;
  if (!data) return null;
  const rondas = data.rondas.filter((r) => r.mesas.length);
  const ubic = (nombre: string, org: string, r: S['rondas'][number]) => r.mesas.find((m) => m.gente.some((g) => g.nombre === nombre && g.organizacion === org))?.ubicacion ?? '—';
  const gente = [...data.participantes].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return (
    <div style={{ padding: 24, fontSize: 13 }}>
      <div className="no-print" style={{ marginBottom: 12 }}><button className="btn chico" onClick={() => print()}>🖨 Imprimir</button></div>
      <h2 style={{ marginTop: 0 }}>{data.config.evento} — ¿A qué ubicación voy?</h2>
      <table>
        <thead><tr><th>Nombre</th><th>Organización</th>{rondas.map((r) => <th key={r.numero} style={{ textAlign: 'center' }}>Ronda {r.numero}</th>)}</tr></thead>
        <tbody>{gente.map((p) => <tr key={p.id}><td><b>{p.nombre}</b></td><td>{p.organizacion}</td>
          {rondas.map((r) => <td key={r.numero} style={{ textAlign: 'center', fontSize: 16, fontWeight: 800 }}>{ubic(p.nombre, p.organizacion, r)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
