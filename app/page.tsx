'use client';
import { useEffect, useState } from 'react';
import Marca, { Franja } from '@/components/Marca';
import QR from '@/components/QR';
import { RUBROS, TEMAS, TIPOS } from '@/lib/options';

type F = { nombre: string; organizacion: string; tipo: string; rubro: string; que_hace: string; busca: string; busca_tags: string[]; ofrece: string; ofrece_tags: string[]; telefono: string; email: string; comparte: boolean };
const vacio: F = { nombre: '', organizacion: '', tipo: '', rubro: '', que_hace: '', busca: '', busca_tags: [], ofrece: '', ofrece_tags: [], telefono: '', email: '', comparte: false };

function Chips({ opts, value, onChange, max }: { opts: string[]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  return (
    <div className="chips">
      {opts.map((o) => {
        const on = value.includes(o);
        return <button type="button" key={o} className={'chip' + (on ? ' on' : '')} aria-pressed={on}
          onClick={() => onChange(on ? value.filter((x) => x !== o) : max && value.length >= max ? value : [...value, o])}>{o}</button>;
      })}
    </div>
  );
}

export default function Inscripcion() {
  const [f, setF] = useState<F>(vacio);
  const [previo, setPrevio] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  const [err, setErr] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const [enviando, setEnviando] = useState(false);
  const set = <K extends keyof F>(k: K, v: F[K]) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => { setPrevio(localStorage.getItem('ronda_token')); }, []);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const body = { ...f, busca: f.busca.trim() || f.busca_tags.join(', '), ofrece: f.ofrece.trim() || f.ofrece_tags.join(', ') };
    const faltan = (['nombre', 'organizacion', 'que_hace', 'busca', 'ofrece'] as const).filter((k) => !String(body[k]).trim());
    if (!f.tipo) faltan.push('tipo' as any);
    if (faltan.length) { setErr(faltan); setMsg('Completá los campos marcados.'); return; }
    setEnviando(true); setMsg('');
    const r = await fetch('/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json(); setEnviando(false);
    if (!r.ok) { setErr(j.missing ?? []); setMsg(j.error ?? 'Error'); return; }
    localStorage.setItem('ronda_token', j.token);
    setHecho(j.token); setF(vacio); setErr([]);
    window.scrollTo(0, 0);
  }

  const mal = (k: string) => (err.includes(k) ? { borderColor: 'var(--peligro)' } : undefined);

  if (hecho) {
    const link = `${location.origin}/p/${hecho}`;
    return (<><Marca />
      <div className="wrap">
        <p className="eyebrow">Inscripción completa</p>
        <h1>¡Listo! Ya estás en la ronda</h1>
        <p>En esta pantalla vas a ver <b>a qué ubicación ir</b> en cada ronda y con quién te toca. Guardá este link.</p>
        <a className="btn full" href={`/p/${hecho}`}>Ir a mi ronda →</a>
        <div className="card" style={{ textAlign: 'center' }}>
          <p className="muted" style={{ margin: 0 }}>¿Te inscribieron desde otro teléfono? Escaneá este QR con el tuyo:</p>
          <QR text={link} />
          <small className="muted" style={{ wordBreak: 'break-all' }}>{link}</small>
        </div>
        <button className="btn sec full" onClick={() => setHecho(null)}>Inscribir a otra persona</button>
      </div><Franja /></>);
  }

  return (<><Marca />
    <div className="wrap">
      {previo && <div className="card"><b>Ya te inscribiste en este teléfono.</b><div className="fila" style={{ marginTop: 10 }}><a className="btn chico" href={`/p/${previo}`}>Ir a mi ronda</a><span className="muted">o completá abajo para otra persona.</span></div></div>}
      <p className="eyebrow">Inscripción</p>
      <h1>Sumate a la ronda de <span className="destaque">vinculación</span></h1>
      <p className="muted">Unas preguntas cortas para conectarte con las cooperativas, mutuales y organizaciones indicadas. Lleva 2 minutos.</p>
      <form onSubmit={enviar} noValidate>
        <label className="campo">Tu nombre *</label>
        <input type="text" value={f.nombre} onChange={(e) => set('nombre', e.target.value)} style={mal('nombre')} autoComplete="name" />

        <label className="campo">Organización *<br /><small>Si venís a título personal, poné "Particular".</small></label>
        <input type="text" value={f.organizacion} onChange={(e) => set('organizacion', e.target.value)} style={mal('organizacion')} autoComplete="organization" />

        <label className="campo">¿Qué tipo de organización es? *</label>
        <div className="chips" style={err.includes('tipo') ? { outline: '1px solid var(--peligro)', borderRadius: 12, padding: 4 } : undefined}>
          {TIPOS.map((t) => <button type="button" key={t.id} className={'chip' + (f.tipo === t.id ? ' on' : '')} onClick={() => set('tipo', t.id)}>{t.label}</button>)}
        </div>

        <label className="campo">Rubro o sector <small>(opcional)</small></label>
        <select value={f.rubro} onChange={(e) => set('rubro', e.target.value)}>
          <option value="">Elegí uno…</option>{RUBROS.map((r) => <option key={r}>{r}</option>)}
        </select>

        <label className="campo">¿Qué hacen? *<br /><small>En una o dos frases.</small></label>
        <textarea value={f.que_hace} onChange={(e) => set('que_hace', e.target.value)} style={mal('que_hace')} placeholder="Ej: Cooperativa de servicios eléctricos y de internet en zona rural." />

        <label className="campo">¿Qué buscás hoy? *<br /><small>Tocá hasta 4 temas y, si querés, contalo con tus palabras.</small></label>
        <Chips opts={TEMAS} value={f.busca_tags} onChange={(v) => set('busca_tags', v)} max={4} />
        <textarea value={f.busca} onChange={(e) => set('busca', e.target.value)} style={{ marginTop: 8, ...mal('busca') }} placeholder="Ej: proveedores de alimentos para nuestra proveeduría." />

        <label className="campo">¿Qué podés ofrecer? *<br /><small>Tocá hasta 4 temas y, si querés, contalo con tus palabras.</small></label>
        <Chips opts={TEMAS} value={f.ofrece_tags} onChange={(v) => set('ofrece_tags', v)} max={4} />
        <textarea value={f.ofrece} onChange={(e) => set('ofrece', e.target.value)} style={{ marginTop: 8, ...mal('ofrece') }} placeholder="Ej: servicios de salud para asociados de otras entidades." />

        <h2>Contacto <small className="muted" style={{ fontWeight: 400 }}>(opcional)</small></h2>
        <label className="campo">Teléfono / WhatsApp</label>
        <input type="tel" value={f.telefono} onChange={(e) => set('telefono', e.target.value)} autoComplete="tel" />
        <label className="campo">Email <small>— te mandamos tu recorrido al terminar</small></label>
        <input type="email" value={f.email} onChange={(e) => set('email', e.target.value)} style={mal('email')} autoComplete="email" />

        <label className="check">
          <input type="checkbox" checked={f.comparte} onChange={(e) => set('comparte', e.target.checked)} />
          <span>Acepto compartir mis datos de contacto con las personas que compartan mi ubicación en la ronda.<br /><small className="muted">Si no lo marcás, solo verán tu nombre, organización y lo que buscás y ofrecés.</small></span>
        </label>

        {msg && <p className="error">{msg}</p>}
        <button className="btn full" disabled={enviando}>{enviando ? 'Enviando…' : 'Inscribirme'}</button>
        <p className="muted" style={{ fontSize: 13 }}>* Campos obligatorios. Tus datos se usan solo para esta ronda de vinculación.</p>
      </form>
    </div><Franja /></>);
}
