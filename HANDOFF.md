# Traspaso — Ronda de Vinculación PICyM

Contexto para retomar el proyecto en otra sesión de Claude.

## Qué es
App web para una **ronda de vinculación** (no "de negocios") entre cooperativas, mutuales y otras organizaciones (gobierno, empresas, profesionales, particulares), dentro de PICyM (Programa de Impulso Cooperativo y Mutual, Ministerio de Cooperativas y Mutuales de Córdoba, con Fundación Gen E y UCC).

## Cómo es el evento
1. **Auditorio (hay pantalla/proyector):** el organizador explica e inscribe a todos con un QR. `/pantalla` muestra el QR, los 5 pasos y cuántos se inscribieron.
2. **Espacio común (NO hay pantalla):** todo pasa en los celulares. Cada persona ve en su teléfono a qué **ubicación** ir (no son "mesas"), con quién está, el temporizador y quién habla. Suena y vibra cuando cambia el turno, cuando queda 1 minuto y cuando arranca o cambia la ronda (hay que tocar "Activar avisos"). La pantalla queda encendida (Wake Lock).
3. El organizador maneja todo desde su celular en `/admin`, con una barra fija arriba: iniciar, pausar, +1 min y terminar.
4. **Cierre:** "Finalizar evento" → cada persona ve su recorrido completo, y se le puede mandar por email con Resend.

## Reglas definidas por el organizador
- Grupos de **máximo 4** (si no da justo, algunos de 3). La cantidad de ubicaciones sale sola de las personas activas.
- **Ronda de 10 min:** 2 min por persona (4 × 2 = 8) + 2 min libres para moverse. Se puede configurar en el panel.
- El armado junta a quien busca algo con quien lo ofrece, mezcla tipos de organización (bonus cooperativa+mutual), evita juntar a dos personas de la misma organización y no repite encuentros. Cada ronda se genera en el momento, así que se tienen en cuenta los que llegan tarde o se van ("marcar ausente").
- **Obligatorios:** nombre, organización, tipo, qué hace, qué busca, qué ofrece. **Opcionales:** teléfono, email, rubro.
- Casilla "acepto compartir mis datos con quienes compartan mi ubicación": sin ella no se muestran ni el teléfono ni el email.

## Stack
Next.js 15 (App Router) + Postgres (`pg`). Sin `DATABASE_URL` usa PGlite local en `./.pglite`. Las tablas se crean solas al primer uso. Polling cada 3–4 s (sin websockets). TypeScript 5 (con TS 7 fallan los alias `@/`).

## Archivos
- `lib/matching.ts`: algoritmo de grupos (búsqueda local con reinicios).
- `lib/ronda.ts`: inscripción, vistas, acciones del panel y temporizador (`ends_at` / `remaining_ms`).
- `lib/db.ts`: esquema y driver. `lib/email.ts`: Resend. `lib/auth.ts`: cookie del admin (`ADMIN_PASSWORD`).
- `app/page.tsx`: inscripción. `app/p/[token]/page.tsx`: app del participante. `app/admin/page.tsx`: panel. `app/pantalla/page.tsx`: proyector. `app/imprimir/page.tsx`: planilla de respaldo en papel.
- `components/avisos.ts`: sonido, vibración y Wake Lock. `components/Marca.tsx`: señal de tres arcos y franja institucional.
- `app/globals.css`: tokens de marca PICyM 2026 (navy #00417e, deep #002b59, sky #6baee4, gold #cfa55b, red #bc1733; Trebuchet MS / Tahoma / Lucida Sans).
- `public/logos/`: logos de la franja institucional (orden fijo: Ministerio · Córdoba · Hacer para crecer | Gen E navy | UCC).

## Estado
- Funciona y compila. Se probó de punta a punta por API con 23 personas y 3 rondas, sin encuentros repetidos.
- El ajuste final de marca PICyM y los avisos sonoros compilan, pero **falta revisarlos visualmente** (capturas en celular y en el proyector).

## Pendiente / próximos pasos
1. Publicar: base Postgres (Supabase o Neon) + Vercel con `DATABASE_URL` y `ADMIN_PASSWORD`, y opcionalmente `RESEND_API_KEY` y `EMAIL_FROM` (con un dominio verificado en Resend).
2. Revisar visualmente con la marca aplicada y probar con 4 o 5 celulares reales, sobre todo el sonido en iPhone (hay que tocar el botón para habilitarlo).
3. Opcional: revisar con el organizador las opciones de "temas" (`lib/options.ts`) para que reflejen lo que se ofrece y se busca en el sector.
