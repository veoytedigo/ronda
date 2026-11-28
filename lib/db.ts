import 'server-only';

type Row = Record<string, any>;
type Q = (sql: string, params?: any[]) => Promise<Row[]>;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS participants (
  id SERIAL PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  nombre TEXT NOT NULL,
  organizacion TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'otra',
  rubro TEXT DEFAULT '',
  que_hace TEXT NOT NULL,
  busca TEXT NOT NULL,
  busca_tags TEXT NOT NULL DEFAULT '[]',
  ofrece TEXT NOT NULL,
  ofrece_tags TEXT NOT NULL DEFAULT '[]',
  telefono TEXT DEFAULT '',
  email TEXT DEFAULT '',
  comparte BOOLEAN NOT NULL DEFAULT false,
  activo BOOLEAN NOT NULL DEFAULT true,
  email_enviado BOOLEAN NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS rounds (
  id SERIAL PRIMARY KEY,
  numero INT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'lista',
  duracion_seg INT NOT NULL DEFAULT 600,
  turno_seg INT NOT NULL DEFAULT 120,
  ends_at BIGINT,
  remaining_ms BIGINT
);
CREATE TABLE IF NOT EXISTS assignments (
  round_id INT NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  ubicacion INT NOT NULL,
  participant_id INT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  PRIMARY KEY (round_id, participant_id)
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

let ready: Promise<Q> | null = null;

async function init(): Promise<Q> {
  let q: Q;
  if (process.env.DATABASE_URL) {
    const { Pool } = await import('pg');
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? undefined : { rejectUnauthorized: false },
      max: 5,
    });
    q = async (sql, params) => (await pool.query(sql, params)).rows;
    await pool.query(SCHEMA);
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const db = new PGlite(process.env.PGLITE_DIR || './.pglite');
    await db.exec(SCHEMA);
    q = async (sql, params) => (await db.query<Row>(sql, params)).rows;
  }
  return q;
}

const g = globalThis as any;
export async function db(): Promise<Q> {
  if (!g.__rondaDb) g.__rondaDb = init();
  ready = g.__rondaDb;
  return ready!;
}

export async function getSetting(key: string, def = ''): Promise<string> {
  const q = await db();
  const r = await q('SELECT value FROM settings WHERE key=$1', [key]);
  return r[0]?.value ?? def;
}
export async function setSetting(key: string, value: string) {
  const q = await db();
  await q('INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value', [key, value]);
}
