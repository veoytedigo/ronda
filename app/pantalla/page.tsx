'use client';
import { useEffect, useState } from 'react';
import QR from '@/components/QR';
import { fmt, useCountdown, usePoll, type TimerInfo } from '@/components/useRonda';

type S = { config: { etapa: string; evento: string }; inscriptos: number; ronda: TimerInfo | null; lista: { nombre: string; organizacion: string; ubicacion: number }[] };

export default function Pantalla() {
  const { data } = usePoll<S>('/api/pantalla', 3000);
  const cd = useCountdown(data?.ronda);
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(location.origin), []);
  if (!data) return null;
  const r = data.ronda;
  const sinRonda = !r || data.config.etapa === 'inscripcion';
  return (
    <div style={{ minHeight: '100vh', background: 'var(--primario)', color: '#fff', padding: '3vw' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24 }}>
        <div><div style={{ fontSize: '2.2vw', opacity: .85 }}>{data.config.evento}</div>
          <div style={{ fontSize: '4.5vw', fontWeight: 800 }}>
            {data.config.etapa === 'final' ? '¡Gracias por participar!' : sinRonda ? 'Inscribite escaneando el QR' : r!.estado === 'lista' ? `Ronda ${r!.numero}: buscá tu ubicación` : r!.estado === 'terminada' ? `Ronda ${r!.numero} terminada` : `Ronda ${r!.numero}`}
          </div></div>
        {r && !sinRonda && r.estado !== 'lista' && cd && <div className="timer" style={{ fontSize: '9vw', color: 'var(--acento)' }}>{fmt(cd.rem)}</div>}
        {sinRonda && origin && <div style={{ background: '#fff', borderRadius: 16, padding: 12 }}><QR text={origin + '/'} size={260} /></div>}
      </div>
      {sinRonda ? <div style={{ fontSize: '3vw', marginTop: '4vw' }}>{data.inscriptos} personas inscriptas</div> : (
        <div style={{ columns: '4 220px', columnGap: '2vw', marginTop: '3vw', fontSize: '1.5vw' }}>
          {data.lista.map((p, i) => <div key={i} style={{ breakInside: 'avoid', padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,.15)' }}>
            <b style={{ color: 'var(--acento)', display: 'inline-block', minWidth: '2.6em' }}>{p.ubicacion}</b>{p.nombre} <span style={{ opacity: .7 }}>· {p.organizacion}</span></div>)}
        </div>)}
    </div>
  );
}
