'use client';
import { useEffect, useState } from 'react';
import QR from '@/components/QR';
import { Franja, Senal } from '@/components/Marca';
import { fmt, useCountdown, usePoll, type TimerInfo } from '@/components/useRonda';

type S = { config: { etapa: string; evento: string }; inscriptos: number; ronda: TimerInfo | null; lista: { nombre: string; organizacion: string; ubicacion: number }[] };

const PASOS = [
  'Escaneá el QR y completá el formulario (2 minutos).',
  'Tocá “Activar avisos” y dejá la pantalla abierta.',
  'En el salón, tu celular te dice a qué ubicación ir y con quién.',
  'Grupos de hasta 4: cada persona tiene 2 minutos. Suena cuando cambia el turno.',
  'Al terminar, te queda tu recorrido con los contactos de tu grupo.',
];

export default function Pantalla() {
  const { data } = usePoll<S>('/api/pantalla', 3000);
  const cd = useCountdown(data?.ronda);
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(location.origin), []);
  if (!data) return null;
  const r = data.ronda;
  const sinRonda = !r || data.config.etapa === 'inscripcion';
  return (
    <div style={{ minHeight: '100vh', background: 'var(--picym-deep)', color: '#fff', display: 'flex', flexDirection: 'column' }}>
    <div style={{ padding: '3vw 4vw', flex: 1, position: 'relative' }}>
      <div style={{ position: 'absolute', top: '2vw', right: '2vw', opacity: sinRonda ? 1 : 0.35 }}><Senal portada size={110} /></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24 }}>
        <div><div style={{ fontFamily: 'var(--fuente-label)', fontWeight: 700, fontSize: '1.2vw', letterSpacing: '.35em', textTransform: 'uppercase', color: 'var(--picym-sky)' }}>{data.config.evento}</div>
          <div style={{ fontFamily: 'var(--fuente-display)', fontSize: '4.5vw', fontWeight: 700, marginTop: '.6vw' }}>
            {data.config.etapa === 'final' ? '¡Gracias por participar!' : sinRonda ? 'Inscribite escaneando el QR' : r!.estado === 'lista' ? `Ronda ${r!.numero}: buscá tu ubicación` : r!.estado === 'terminada' ? `Ronda ${r!.numero} terminada` : `Ronda ${r!.numero}`}
          </div></div>
        {r && !sinRonda && r.estado !== 'lista' && cd && <div className="timer" style={{ fontSize: '9vw', color: 'var(--picym-gold)', marginRight: '9vw' }}>{fmt(cd.rem)}</div>}
        {sinRonda && origin && <div style={{ background: '#fff', borderRadius: 12, padding: 12, marginTop: '8vw' }}><QR text={origin + '/'} size={260} /></div>}
      </div>
      {sinRonda ? (
        <div style={{ marginTop: '3vw' }}>
          <div style={{ display: 'grid', gap: '1.2vw' }}>
            {PASOS.map((p, i) => <div key={p} style={{ display: 'flex', alignItems: 'center', gap: '1.4vw', fontSize: '2vw', lineHeight: 1.35 }}>
              <span style={{ flexShrink: 0, width: '3.4vw', height: '3.4vw', borderRadius: 999, display: 'grid', placeItems: 'center', fontFamily: 'var(--fuente-display)', fontWeight: 700,
                background: ['var(--picym-sky)', 'var(--picym-gold)', 'var(--picym-red)', 'var(--picym-sky)', 'var(--picym-gold)'][i], color: i % 3 === 1 ? 'var(--picym-gold-ink)' : i === 2 ? '#fff' : 'var(--picym-deep)' }}>{i + 1}</span>{p}</div>)}
          </div>
          <div style={{ fontFamily: 'var(--fuente-display)', fontSize: '2.6vw', marginTop: '2.4vw', color: 'var(--picym-sky)', fontWeight: 700 }}>{data.inscriptos} personas inscriptas</div>
        </div>
      ) : (
        <div style={{ columns: '4 220px', columnGap: '2vw', marginTop: '3vw', fontSize: '1.5vw' }}>
          {data.lista.map((p, i) => <div key={i} style={{ breakInside: 'avoid', padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,.15)' }}>
            <b style={{ color: 'var(--picym-gold)', fontFamily: 'var(--fuente-display)', display: 'inline-block', minWidth: '2.6em' }}>{p.ubicacion}</b>{p.nombre} <span style={{ opacity: .7 }}>· {p.organizacion}</span></div>)}
        </div>)}
    </div>
    <div style={{ marginTop: 0 }}><Franja /></div>
    </div>
  );
}
