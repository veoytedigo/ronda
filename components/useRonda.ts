'use client';
import { useEffect, useRef, useState } from 'react';

export type TimerInfo = { estado: string; numero: number; duracion_ms: number; turno_ms: number; remaining_ms: number; server_now: number };

/** Hace polling a una URL y devuelve el JSON. */
export function usePoll<T>(url: string | null, ms = 4000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!url) return;
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch(url, { cache: 'no-store' });
        if (!alive) return;
        if (!r.ok) { setError(r.status); return; }
        setError(null); setData(await r.json());
      } catch { /* sin red: reintenta */ }
    };
    load();
    const id = setInterval(load, ms);
    const vis = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', vis);
    return () => { alive = false; clearInterval(id); document.removeEventListener('visibilitychange', vis); };
  }, [url, ms, tick]);
  return { data, error, reload: () => setTick((t) => t + 1) };
}

/** Cuenta regresiva local sincronizada con el servidor. */
export function useCountdown(t: TimerInfo | null | undefined) {
  const base = useRef<{ at: number; rem: number } | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (t) base.current = { at: Date.now(), rem: t.remaining_ms }; }, [t?.remaining_ms, t?.estado, t?.numero, t?.server_now]);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id); }, []);
  if (!t) return null;
  const rem = t.estado === 'en_curso' && base.current ? Math.max(0, base.current.rem - (now - base.current.at)) : t.remaining_ms;
  const elapsed = t.duracion_ms - rem;
  return { rem, elapsed, pct: t.duracion_ms ? (elapsed / t.duracion_ms) * 100 : 0 };
}

export const fmt = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** Quién habla según el tiempo transcurrido (turnos de X minutos por persona). */
export function turnoActual(elapsed: number, turnoMs: number, orden: string[]) {
  if (!turnoMs || !orden.length) return null;
  const i = Math.floor(elapsed / turnoMs);
  if (i < orden.length) return { nombre: orden[i], restante: turnoMs - (elapsed % turnoMs), libre: false };
  return { nombre: '', restante: 0, libre: true };
}
