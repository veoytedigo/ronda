export type MP = { id: number; organizacion: string; tipo: string; busca_tags: string[]; ofrece_tags: string[] };

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

export function groupSizes(n: number, max = 4): number[] {
  if (n <= 0) return [];
  const g = Math.ceil(n / max);
  const base = Math.floor(n / g), extra = n % g;
  return Array.from({ length: g }, (_, i) => base + (i < extra ? 1 : 0));
}

export function pairScore(a: MP, b: MP, met: number): number {
  let s = 0;
  const inter = (x: string[], y: string[]) => x.filter((t) => y.includes(t)).length;
  s += 3 * inter(a.busca_tags, b.ofrece_tags) + 3 * inter(b.busca_tags, a.ofrece_tags);
  s += inter(a.busca_tags, b.busca_tags) * 0.5; // intereses comunes
  if (a.tipo !== b.tipo) s += 2;
  if ((a.tipo === 'cooperativa' && b.tipo === 'mutual') || (a.tipo === 'mutual' && b.tipo === 'cooperativa')) s += 1.5;
  if (norm(a.organizacion) && norm(a.organizacion) === norm(b.organizacion)) s -= 30;
  s -= 25 * met;
  return s;
}

/** Arma grupos de hasta 4 maximizando afinidad y diversidad, evitando repetir encuentros. */
export function buildGroups(people: MP[], history: Map<string, number>, max = 4): number[][] {
  const n = people.length;
  if (n === 0) return [];
  const sizes = groupSizes(n, max);
  const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const S: number[][] = people.map((a) => people.map((b) => (a === b ? 0 : pairScore(a, b, history.get(key(a.id, b.id)) ?? 0))));
  const groupScore = (g: number[]) => { let t = 0; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) t += S[g[i]][g[j]]; return t; };

  let best: number[][] = [], bestScore = -Infinity;
  const restarts = n > 150 ? 4 : 10;
  for (let r = 0; r < restarts; r++) {
    const idx = people.map((_, i) => i).sort(() => Math.random() - 0.5);
    const groups: number[][] = []; let p = 0;
    for (const sz of sizes) { groups.push(idx.slice(p, p + sz)); p += sz; }
    let improved = true, iter = 0;
    while (improved && iter++ < 60) {
      improved = false;
      for (let gi = 0; gi < groups.length; gi++) for (let gj = gi + 1; gj < groups.length; gj++) {
        const A = groups[gi], B = groups[gj];
        for (let x = 0; x < A.length; x++) for (let y = 0; y < B.length; y++) {
          const before = groupScore(A) + groupScore(B);
          [A[x], B[y]] = [B[y], A[x]];
          if (groupScore(A) + groupScore(B) > before + 1e-9) improved = true;
          else [A[x], B[y]] = [B[y], A[x]];
        }
      }
    }
    const total = groups.reduce((t, g) => t + groupScore(g), 0);
    if (total > bestScore) { bestScore = total; best = groups.map((g) => [...g]); }
  }
  return best.map((g) => g.map((i) => people[i].id));
}

/** Razones legibles de por qué dos personas comparten ubicación. */
export function reasons(me: MP, other: MP): string[] {
  const out: string[] = [];
  const a = other.ofrece_tags.filter((t) => me.busca_tags.includes(t));
  const b = me.ofrece_tags.filter((t) => other.busca_tags.includes(t));
  if (a.length) out.push(`Ofrece lo que buscás: ${a.join(', ')}`);
  if (b.length) out.push(`Busca lo que ofrecés: ${b.join(', ')}`);
  return out;
}
