'use client';
import { useEffect, useMemo, useState } from 'react';
import Marca from '@/components/Marca';
import QR from '@/components/QR';
import { fmt, useCountdown, usePoll, type TimerInfo } from '@/components/useRonda';
import { tipoLabel } from '@/lib/options';

type P = { id: number; token: string; nombre: string; organizacion: string; tipo: string; que_hace: string; busca: string; ofrece: string; telefono: string; email: string; comparte: boolean; activo: boolean; email_enviado: boolean };
type R = TimerInfo & { id: number; mesas: { ubicacion: number; gente: { nombre: string; organizacion: string; tipo: string }[] }[] };
type S = { config: { etapa: string; duracion_min: number; turno_min: number; evento: string }; participantes: P[]; rondas: R[] };

function Login({ ok }: { ok: () => void }) {
  const [p, setP] = useState(''); const [e, setE] = useState('');
  return (<div className="wrap"><h1>Panel de organización</h1>
    <form onSubmit={async (ev) => { ev.preventDefault(); const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: p }) }); r.ok ? ok() : setE('Contraseña incorrecta'); }}>
      <label className="campo">Contraseña</label><input type="password" value={p} onChange={(x) => setP(x.target.value)} autoFocus />
      {e && <p className="error">{e}</p>}<button className="btn" style={{ marginTop: 12 }}>Entrar</button>
    </form></div>);
}

function Reloj({ r, chico }: { r: R; chico?: boolean }) {
  const cd = useCountdown(r);
  return <span className="timer" style={{ fontSize: chico ? 22 : 48 }}>{cd ? fmt(cd.rem) : '--:--'}</span>;
}

export default function Admin() {
  const { data, error, reload } = usePoll<S>('/api/admin/state', 3000);
  const [msg, setMsg] = useState('');
  const [busca, setBusca] = useState('');
  const [cfg, setCfg] = useState({ duracion_min: 10, turno_min: 2 });
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(location.origin), []);
  useEffect(() => { if (data) setCfg({ duracion_min: data.config.duracion_min, turno_min: data.config.turno_min }); }, [data?.config.duracion_min, data?.config.turno_min]);

  const act = async (body: any, confirmar?: string) => {
    if (confirmar && !confirm(confirmar)) return;
    setMsg('');
    const r = await fetch('/api/admin/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json(); if (!r.ok) setMsg(j.error ?? 'Error'); reload();
  };

  const filtrados = useMemo(() => (data?.participantes ?? []).filter((p) => (p.nombre + ' ' + p.organizacion).toLowerCase().includes(busca.toLowerCase())), [data, busca]);

  if (error === 401) return <><Marca sub="Organización" /><Login ok={reload} /></>;
  if (!data) return <><Marca sub="Organización" /><div className="wrap"><p>Cargando…</p></div></>;

  const activos = data.participantes.filter((p) => p.activo).length;
  const ubic = Math.ceil(activos / 4);
  const enCurso = data.rondas.find((r) => r.estado === 'en_curso' || r.estado === 'pausada');
  const lista = data.rondas.find((r) => r.estado === 'lista');
  const ultima = enCurso ?? lista ?? data.rondas[data.rondas.length - 1];
  const conEmail = data.participantes.filter((p) => p.email);

  return (<><Marca sub="Panel de organización" />
    <div className="wrap ancho">
      <div className="fila" style={{ justifyContent: 'space-between' }}>
        <h1>{activos} personas activas · {ubic} ubicaciones</h1>
        <div className="fila">
          <a className="btn chico sec" href="/pantalla" target="_blank">Abrir pantalla para proyectar</a>
          <a className="btn chico sec" href="/" target="_blank">Inscribir persona</a>
        </div>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>Etapa: <b>{{ inscripcion: 'Inscripción', rondas: 'Rondas', final: 'Finalizado' }[data.config.etapa]}</b> · Rondas jugadas: {data.rondas.filter((r) => r.estado === 'terminada').length}</p>
      {msg && <p className="error">{msg}</p>}
      {/* Barra fija para manejar desde el celular en el salón */}
      <div className="barra-admin">
        {enCurso ? (<>
          <b>R{enCurso.numero}</b><Reloj r={enCurso} chico />
          {enCurso.estado === 'en_curso' ? <button className="btn chico" onClick={() => act({ action: 'pausar' })}>⏸</button> : <button className="btn chico" onClick={() => act({ action: 'reanudar' })}>▶</button>}
          <button className="btn chico sec" onClick={() => act({ action: 'sumar', segundos: 60 })}>+1′</button>
          <button className="btn chico acento" onClick={() => act({ action: 'terminar' }, `¿Terminar la ronda ${enCurso.numero}?`)}>⏹</button>
        </>) : lista ? (<>
          <b>R{lista.numero} lista</b>
          <button className="btn chico" onClick={() => act({ action: 'iniciar' })}>▶ Iniciar</button>
        </>) : (<>
          <b>{activos} activos</b>
          <button className="btn chico" disabled={activos < 2} onClick={() => act({ action: 'generar' })}>Generar ronda {(data.rondas[data.rondas.length - 1]?.numero ?? 0) + 1}</button>
        </>)}
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }}>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Control de ronda</h2>
          {enCurso ? (<>
            <div className="fila" style={{ justifyContent: 'space-between' }}><b>Ronda {enCurso.numero} {enCurso.estado === 'pausada' ? '(pausada)' : 'en curso'}</b><Reloj r={enCurso} /></div>
            <div className="fila" style={{ marginTop: 10 }}>
              {enCurso.estado === 'en_curso' ? <button className="btn" onClick={() => act({ action: 'pausar' })}>⏸ Pausar</button> : <button className="btn" onClick={() => act({ action: 'reanudar' })}>▶ Reanudar</button>}
              <button className="btn sec" onClick={() => act({ action: 'sumar', segundos: 60 })}>+1 min</button>
              <button className="btn sec" onClick={() => act({ action: 'sumar', segundos: -60 })}>−1 min</button>
              <button className="btn acento" onClick={() => act({ action: 'terminar' }, `¿Terminar la ronda ${enCurso.numero}?`)}>⏹ Terminar ronda</button>
            </div>
          </>) : lista ? (<>
            <p><b>Ronda {lista.numero} generada</b> ({lista.mesas.length} ubicaciones). Las personas ya ven a dónde ir.</p>
            <div className="fila">
              <button className="btn" onClick={() => act({ action: 'iniciar' })}>▶ Iniciar ronda {lista.numero} ({fmt(lista.duracion_ms)})</button>
              <button className="btn sec" onClick={() => act({ action: 'generar' }, 'Se van a rearmar las ubicaciones de esta ronda. ¿Seguir?')}>↻ Regenerar</button>
              <button className="btn peligro chico" onClick={() => act({ action: 'descartar' })}>Descartar</button>
            </div>
          </>) : (<>
            <p>{data.rondas.length ? 'No hay ronda en curso.' : 'Cuando estén todos inscriptos, generá la primera ronda.'} Se arman grupos de hasta 4 según afinidad y diversidad, sin repetir encuentros.</p>
            <button className="btn" disabled={activos < 2} onClick={() => act({ action: 'generar' })}>Generar ronda {(data.rondas[data.rondas.length - 1]?.numero ?? 0) + 1}</button>
          </>)}
          <hr style={{ border: 0, borderTop: '1px solid var(--borde)', margin: '16px 0' }} />
          <div className="fila">
            <label>Duración <input type="number" style={{ width: 70 }} value={cfg.duracion_min} onChange={(e) => setCfg({ ...cfg, duracion_min: +e.target.value })} /> min</label>
            <label>Turno por persona <input type="number" style={{ width: 70 }} value={cfg.turno_min} onChange={(e) => setCfg({ ...cfg, turno_min: +e.target.value })} /> min</label>
            <button className="btn chico sec" onClick={() => act({ action: 'config', ...cfg })}>Guardar</button>
          </div>
          <small className="muted">Aplica a la próxima ronda que generes. Con 4 personas × 2 min quedan 2 min libres para moverse.</small>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Cierre</h2>
          <div className="fila">
            {data.config.etapa !== 'final'
              ? <button className="btn acento" onClick={() => act({ action: 'etapa', etapa: 'final' }, 'Se muestra a cada persona su recorrido final. ¿Finalizar?')}>Finalizar evento y mostrar recorridos</button>
              : <button className="btn sec" onClick={() => act({ action: 'etapa', etapa: 'rondas' })}>Volver a modo rondas</button>}
          </div>
          <p className="muted">{conEmail.length} personas dejaron email · {conEmail.filter((p) => p.email_enviado).length} ya recibieron su recorrido.</p>
          <button className="btn sec" onClick={async () => {
            if (!confirm(`¿Enviar el recorrido por email a ${conEmail.filter((p) => !p.email_enviado).length} personas?`)) return;
            setMsg('Enviando…');
            const r = await fetch('/api/admin/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
            const j = await r.json(); setMsg(r.ok ? `Enviados: ${j.enviados}${j.errores.length ? ` · Errores: ${j.errores.join('; ')}` : ''}` : j.error); reload();
          }}>✉ Enviar recorridos por email</button>
          <h2>Exportar</h2>
          <div className="fila">
            <a className="btn chico sec" href="/api/admin/export?tipo=inscriptos">Inscriptos (CSV)</a>
            <a className="btn chico sec" href="/api/admin/export?tipo=rondas">Ubicaciones por ronda (CSV)</a>
            <a className="btn chico sec" href="/imprimir" target="_blank">Planilla para imprimir</a>
          </div>
          <h2>QR de inscripción</h2>
          {origin && <QR text={origin + '/'} size={160} />}
        </div>
      </div>

      {ultima && ultima.mesas.length > 0 && (<>
        <h2>Ronda {ultima.numero} · ubicaciones</h2>
        <div className="grid">
          {ultima.mesas.map((m) => (
            <div className="card" key={m.ubicacion} style={{ margin: 0 }}>
              <b>Ubicación {m.ubicacion}</b>
              {m.gente.map((g) => <div key={g.nombre + g.organizacion} style={{ fontSize: 14, marginTop: 4 }}>{g.nombre} <span className="muted">· {g.organizacion} ({g.tipo})</span></div>)}
            </div>
          ))}
        </div>
      </>)}

      <h2>Inscriptos ({data.participantes.length})</h2>
      <input type="text" placeholder="Buscar por nombre u organización…" value={busca} onChange={(e) => setBusca(e.target.value)} />
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead><tr><th>#</th><th>Nombre</th><th>Organización</th><th>Busca / Ofrece</th><th>Contacto</th><th>Estado</th><th></th></tr></thead>
          <tbody>{filtrados.map((p) => (
            <tr key={p.id} style={{ opacity: p.activo ? 1 : 0.5 }}>
              <td>{p.id}</td>
              <td><b>{p.nombre}</b></td>
              <td>{p.organizacion}<br /><small className="muted">{tipoLabel(p.tipo)}</small></td>
              <td><small><b>B:</b> {p.busca}<br /><b>O:</b> {p.ofrece}</small></td>
              <td><small>{p.telefono}<br />{p.email}</small><br />{p.comparte ? <span className="pill ok">comparte</span> : <span className="pill">no comparte</span>}</td>
              <td>{p.activo ? <span className="pill ok">activo</span> : <span className="pill warn">se fue</span>}</td>
              <td><div className="fila">
                <a className="btn chico sec" href={`/p/${p.token}`} target="_blank">Ver</a>
                <button className="btn chico sec" onClick={() => act({ action: 'activo', id: p.id })}>{p.activo ? 'Marcar ausente' : 'Reactivar'}</button>
                <button className="btn chico peligro" onClick={() => act({ action: 'borrar', id: p.id }, `¿Borrar a ${p.nombre}?`)}>Borrar</button>
              </div></td>
            </tr>))}</tbody>
        </table>
      </div>

      <details className="card" style={{ marginTop: 24 }}><summary>Zona peligrosa</summary>
        <div className="fila" style={{ marginTop: 10 }}>
          <button className="btn peligro chico" onClick={() => { const c = prompt('Borra todas las rondas (mantiene inscriptos). Escribí BORRAR:'); if (c) act({ action: 'reiniciar', confirmar: c }); }}>Reiniciar rondas</button>
          <button className="btn peligro chico" onClick={() => { const c = prompt('Borra TODO, incluidos inscriptos. Escribí BORRAR:'); if (c) act({ action: 'reiniciar', confirmar: c, todo: true }); }}>Borrar todo</button>
        </div>
      </details>
    </div></>);
}
