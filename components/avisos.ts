'use client';
// Avisos sonoros + vibración + pantalla siempre encendida (para el salón, sin proyector).
let ctx: AudioContext | null = null;
let wake: any = null;

export function activarAvisos() {
  try { ctx = ctx ?? new (window.AudioContext || (window as any).webkitAudioContext)(); ctx.resume(); } catch {}
  pedirPantallaEncendida();
  beep(1);
  localStorage.setItem('ronda_avisos', '1');
}
export const avisosActivos = () => typeof window !== 'undefined' && localStorage.getItem('ronda_avisos') === '1';

export async function pedirPantallaEncendida() {
  try { if ('wakeLock' in navigator && !wake) { wake = await (navigator as any).wakeLock.request('screen'); wake.addEventListener('release', () => (wake = null)); } } catch {}
}

/** veces: 1 = turno, 2 = queda 1 minuto, 3 = arranca/termina ronda */
export function beep(veces = 1) {
  navigator.vibrate?.(Array.from({ length: veces * 2 - 1 }, (_, i) => (i % 2 ? 120 : 250)));
  if (!ctx) return;
  for (let i = 0; i < veces; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    const t = ctx.currentTime + i * 0.35;
    o.frequency.value = veces === 3 ? 660 : 880; o.type = 'sine';
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.3);
  }
}
