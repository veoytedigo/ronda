'use client';
import { use, useEffect, useRef, useState } from 'react';
import { activarAvisos, avisosActivos, beep, pedirPantallaEncendida } from '@/components/avisos';
import Marca, { Franja } from '@/components/Marca';
import { fmt, turnoActual, useCountdown, usePoll, type TimerInfo } from '@/components/useRonda';

type Card = { id: number; nombre: string; organizacion: string; tipo: string; rubro: string; que_hace: string; busca: string; ofrece: string; busca_tags: string[]; ofrece_tags: string[]; telefono: string; email: string; comparte: boolean; motivos: string[] };
type Mesa = { ubicacion: number; orden: string[]; companeros: Card[] } | null;
type View = {
  config: { etapa: string; evento: string };
  me: Card & { activo: boolean };
  ronda: (TimerInfo & { mesa: Mesa }) | null;
  proxima: { numero: number; mesa: Mesa } | null;
  recorrido: { numero: number; estado: string; mesa: Mesa }[];
};

function Persona({ c, abierto = true }: { c: Card; abierto?: boolean }) {
  const wa = c.telefono.replace(/[^\d]/g, '');
  return (
    <div className="card persona">
      <b>{c.nombre}</b><div className="org">{c.organizacion} · {c.tipo}{c.rubro ? ` · ${c.rubro}` : ''}</div>
      {c.motivos.map((m) => <div className="motivo" key={m}>✦ {m}</div>)}
      {abierto && <dl><dt>Hace</dt><dd>{c.que_hace}</dd><dt>Busca</dt><dd>{c.busca}</dd><dt>Ofrece</dt><dd>{c.ofrece}</dd></dl>}
      {(c.telefono || c.email) ? (
        <div className="contacto fila">
          {c.telefono && <a className="btn chico sec" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">WhatsApp {c.telefono}</a>}
          {c.email && <a className="btn chico sec" href={`mailto:${c.email}`}>{c.email}</a>}
        </div>
      ) : <div className="contacto muted" style={{ fontSize: 13 }}>{c.comparte ? 'No dejó datos de contacto.' : 'Prefirió no compartir sus datos de contacto.'}</div>}
    </div>
  );
}

function RondaActiva({ r }: { r: NonNullable<View['ronda']> }) {
  const cd = useCountdown(r);
  const turno = cd && r.mesa ? turnoActual(cd.elapsed, r.turno_ms, r.mesa.orden) : null;
  const idx = cd && r.turno_ms ? Math.floor(cd.elapsed / r.turno_ms) : -1;
  const ultMin = !!cd && cd.rem <= 60000 && cd.rem > 0;
  const prev = useRef<{ idx: number; ultMin: boolean } | null>(null);
  useEffect(() => {
    if (r.estado !== 'en_curso') { prev.current = null; return; }
    if (prev.current) {
      if (idx !== prev.current.idx && idx > 0 && r.mesa && idx <= r.mesa.orden.length) beep(1);
      if (ultMin && !prev.current.ultMin) beep(2);
    }
    prev.current = { idx, ultMin };
  }, [idx, ultMin, r.estado]);
  return (
    <>
      <div className="ubicacion">
        <div className="lbl">Ronda {r.numero} · Andá a la ubicación</div>
        <div className="num">{r.mesa ? r.mesa.ubicacion : '—'}</div>
        {cd && <div className="timer" style={{ fontSize: 34, marginTop: 8 }}>{r.estado === 'terminada' ? 'Terminada' : fmt(cd.rem)}{r.estado === 'pausada' && <span style={{ fontSize: 16 }}> (pausa)</span>}</div>}
        {cd && <div className="barra"><div style={{ width: `${Math.min(100, cd.pct)}%` }} /></div>}
        {r.estado !== 'terminada' && turno && (turno.libre
          ? <div className="turno">Tiempo libre para conversar y moverse</div>
          : <div className="turno">Habla: <b>{turno.nombre}</b> · {fmt(turno.restante)}</div>)}
      </div>
      {!r.mesa && <p className="muted">En esta ronda no tenés ubicación asignada (te sumaste después). Acercate a la organización.</p>}
      {r.mesa && <>
        <h2>Compartís ubicación con</h2>
        {r.mesa.orden.length > 1 && <p className="muted" style={{ marginTop: 0 }}>Orden para presentarse (2 min cada uno): {r.mesa.orden.join(' → ')}</p>}
        {r.mesa.companeros.map((c) => <Persona key={c.id} c={c} />)}
      </>}
    </>
  );
}

export default function Participante({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { data, error } = usePoll<View>(`/api/p/${token}`, 4000);
  const ultima = useRef<string>('');
  const [avisos, setAvisos] = useState(true);
  useEffect(() => { localStorage.setItem('ronda_token', token); setAvisos(avisosActivos()); }, [token]);
  useEffect(() => {
    const v = () => document.visibilityState === 'visible' && avisosActivos() && pedirPantallaEncendida();
    v(); document.addEventListener('visibilitychange', v); return () => document.removeEventListener('visibilitychange', v);
  }, []);
  useEffect(() => {
    const k = data ? `${data.ronda ? `${data.ronda.numero}-${data.ronda.mesa?.ubicacion}-${data.ronda.estado}` : ''}|${data.proxima ? `p${data.proxima.numero}-${data.proxima.mesa?.ubicacion}` : ''}` : '';
    if (k && k !== '|' && ultima.current && k !== ultima.current) beep(3);
    ultima.current = k;
  }, [data]);

  if (error === 404) return <><Marca /><div className="wrap"><h1>No encontramos tu inscripción</h1><a className="btn" href="/">Inscribirme</a></div></>;
  if (!data) return <><Marca /><div className="wrap"><p className="muted">Cargando…</p></div></>;

  const { config, me, ronda, proxima, recorrido } = data;
  const final = config.etapa === 'final';
  const enCurso = ronda && ronda.estado !== 'terminada';
  const pasadas = recorrido.filter((r) => final || r.estado === 'terminada');

  return (<><Marca sub={`Hola, ${me.nombre.split(' ')[0]}`} />
    <div className="wrap">
      {!avisos && !final && (
        <button className="btn acento full" style={{ marginTop: 8 }} onClick={() => { activarAvisos(); setAvisos(true); }}>
          🔔 Activar avisos (sonido y vibración)
        </button>
      )}
      {final ? (
        <><p className="eyebrow">Tu recorrido</p><h1>¡Gracias por <span className="destaque">participar</span>!</h1>
          <p>Este es tu recorrido: las ubicaciones donde estuviste y las personas que conociste. {me.email ? 'También te lo mandamos por email.' : 'Guardá este link para volver a verlo.'}</p></>
      ) : enCurso ? (
        <RondaActiva r={ronda!} />
      ) : (
        <>
          <h1>{ronda ? `Ronda ${ronda.numero} terminada` : '¡Ya estás en la ronda!'}</h1>
          {proxima?.mesa ? (
            <div className="ubicacion" style={{ background: 'var(--picym-navy)' }}>
              <div className="lbl">Próxima: ronda {proxima.numero} · Ubicación</div>
              <div className="num">{proxima.mesa.ubicacion}</div>
              <div style={{ marginTop: 6 }}>Podés ir acercándote. Esperá la señal para empezar.</div>
            </div>
          ) : <p className="muted">Esperá la indicación de la organización. Cuando empiece {ronda ? 'la próxima ronda' : 'la ronda'}, acá vas a ver a qué ubicación ir. No hace falta recargar.</p>}
          {proxima?.mesa && proxima.mesa.companeros.length > 0 && <><h2>Te vas a encontrar con</h2>{proxima.mesa.companeros.map((c) => <Persona key={c.id} c={c} abierto={false} />)}</>}
        </>
      )}

      {pasadas.length > 0 && (
        <>
          <h2>{final ? 'Tu recorrido' : 'Tu recorrido hasta ahora'}</h2>
          {pasadas.map((r) => (
            <details key={r.numero} className="card" open={final}>
              <summary><b>Ronda {r.numero}</b> · Ubicación {r.mesa!.ubicacion} · {r.mesa!.companeros.map((c) => c.nombre).join(', ')}</summary>
              {r.mesa!.companeros.map((c) => <Persona key={c.id} c={c} />)}
            </details>
          ))}
        </>
      )}

      <details className="card"><summary>Mis datos</summary>
        <p><b>{me.nombre}</b> — {me.organizacion} ({me.tipo})</p>
        <p><b>Hago:</b> {me.que_hace}<br /><b>Busco:</b> {me.busca}<br /><b>Ofrezco:</b> {me.ofrece}</p>
        <p className="muted">{me.comparte ? 'Compartís tus datos de contacto con tu ubicación.' : 'No compartís tus datos de contacto.'}</p>
      </details>
    </div>{final && <Franja />}</>);
}
