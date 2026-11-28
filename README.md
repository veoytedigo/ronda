# Ronda de Vinculación PICyM

App web para la ronda de vinculación entre cooperativas, mutuales y otras organizaciones.

- `/` — inscripción desde el celular (QR en el auditorio). Son obligatorios nombre, organización, tipo, qué hace, qué busca y qué ofrece. Teléfono, email y rubro son opcionales.
- `/p/<link-personal>` — la app de cada participante: ubicación, temporizador, quién habla, con quién comparte ubicación y por qué (afinidad). Al final muestra su recorrido.
- `/admin` — panel de organización: inscriptos, generar/regenerar ubicaciones, iniciar/pausar/±1 min/terminar ronda, finalizar, enviar emails y exportar CSV.
- `/pantalla` — vista para proyectar: QR de inscripción, temporizador grande y lista "nombre → ubicación".

## Cómo arma las ubicaciones
Grupos de hasta 4 (si no da justo, algunos de 3). La cantidad de ubicaciones se calcula automáticamente con las personas activas. Puntúa:
lo que uno busca vs. lo que el otro ofrece, distintos tipos de organización (bonus cooperativa+mutual), evita juntar gente de la misma organización y evita repetir encuentros de rondas anteriores.
Cada ronda se genera en el momento, así que los que llegan tarde o se van (marcar "ausente") se contemplan.

Privacidad: el teléfono y el email solo se muestran a quienes comparten ubicación si la persona marcó "acepto compartir mis datos".

## Puesta en marcha (Vercel + Supabase o Neon)
1. Crear una base Postgres gratis (Supabase o Neon) y copiar la cadena de conexión.
2. Importar este repo en Vercel y cargar las variables (ver `.env.example`):
   - `DATABASE_URL` (obligatoria en producción)
   - `ADMIN_PASSWORD` (obligatoria)
   - `RESEND_API_KEY` y `EMAIL_FROM` (opcionales, para enviar los recorridos por email)
3. Las tablas se crean solas al primer uso.

Local: `npm install && npm run dev` (sin `DATABASE_URL` usa una base local en `./.pglite`; contraseña de admin `admin`).

## Marca
Colores y tipografía en las variables del principio de `app/globals.css`.
