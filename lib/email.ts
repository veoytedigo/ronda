import 'server-only';
import { allParticipants, markEmailed, participantView } from './ronda';

const esc = (s: string) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export async function sendRecorridos(baseUrl: string, soloPendientes = true) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { error: 'Falta configurar RESEND_API_KEY para enviar emails.' };
  const from = process.env.EMAIL_FROM || 'Ronda de Vinculación PICyM <onboarding@resend.dev>';
  const ps = (await allParticipants()).filter((p) => p.email && (!soloPendientes || !p.email_enviado));
  let enviados = 0; const errores: string[] = [];
  for (const p of ps) {
    const v = await participantView(p.token);
    if (!v) continue;
    const link = `${baseUrl}/p/${p.token}`;
    const bloques = v.recorrido.map((r) => `
      <h3 style="margin:24px 0 8px;color:#00417e">Ronda ${r.numero} · Ubicación ${r.mesa!.ubicacion}</h3>
      ${r.mesa!.companeros.map((c) => `
        <div style="border:1px solid #e3e1da;border-radius:10px;padding:12px;margin:8px 0">
          <b>${esc(c.nombre)}</b> — ${esc(c.organizacion)} <span style="color:#666">(${esc(c.tipo)})</span><br>
          <small><b>Hace:</b> ${esc(c.que_hace)}<br><b>Busca:</b> ${esc(c.busca)}<br><b>Ofrece:</b> ${esc(c.ofrece)}</small>
          ${c.email || c.telefono ? `<br><small>📇 ${esc([c.telefono, c.email].filter(Boolean).join(' · '))}</small>` : ''}
        </div>`).join('')}`).join('');
    const html = `<div style="font-family:system-ui,Arial,sans-serif;max-width:600px;margin:auto;color:#1b1b1b">
      <h2 style="color:#00417e">${esc(v.config.evento)}</h2>
      <p>Hola ${esc(p.nombre)}, gracias por participar. Este es tu recorrido y las personas con las que compartiste ubicación.</p>
      ${bloques || '<p>No llegaste a participar de ninguna ronda.</p>'}
      <p style="margin-top:24px"><a href="${link}" style="background:#00417e;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Ver mi recorrido online</a></p>
      <p style="color:#888;font-size:12px">Solo se muestran los datos de contacto de quienes aceptaron compartirlos.</p></div>`;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: p.email, subject: `Tu recorrido en la ${v.config.evento}`, html }),
    });
    if (res.ok) { enviados++; await markEmailed(p.id); } else errores.push(`${p.nombre}: ${res.status}`);
  }
  return { ok: true, enviados, errores };
}
