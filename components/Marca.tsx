/** Señal PICyM: tres arcos concéntricos (versión encabezado: celeste, dorado, rojo). No modificar. */
export function Senal({ size = 36, portada = false }: { size?: number; portada?: boolean }) {
  if (portada) return (
    <svg className="senal" viewBox="-15 -15 186 186" width={size} height={size} aria-hidden="true">
      <g fill="none" strokeWidth={29} strokeLinecap="butt">
        <path stroke="var(--picym-sky)" d="M156 156 A156 156 0 0 0 0 0" />
        <path stroke="var(--picym-gold)" d="M115 156 A115 115 0 0 0 0 41" />
        <path stroke="var(--picym-navy)" d="M75 156 A75 75 0 0 0 0 81" />
      </g>
    </svg>);
  return (
    <svg className="senal" viewBox="-9 -9 115 115" width={size} height={size} aria-hidden="true">
      <g fill="none" strokeWidth={18} strokeLinecap="butt">
        <path stroke="var(--picym-sky)" d="M97 97 A97 97 0 0 0 0 0" />
        <path stroke="var(--picym-gold)" d="M70 97 A70 70 0 0 0 0 27" />
        <path stroke="var(--picym-red)" d="M43 97 A43 43 0 0 0 0 54" />
      </g>
    </svg>);
}

export default function Marca({ sub }: { sub?: string }) {
  return (
    <div className="marca">
      <Senal />
      <div><b>Ronda de Vinculación</b><small>PICyM · Impulso Cooperativo y Mutual</small></div>
      {sub && <div className="hola">{sub}</div>}
    </div>
  );
}

/** Franja institucional: orden fijo, sobre blanco, al pie de toda pieza pública. */
export function Franja() {
  return (
    <div className="franja">
      <img className="tall" src="/logos/ministerio-coop-mutuales.png" alt="Ministerio de Cooperativas y Mutuales" />
      <img src="/logos/cordoba-escudo-lockup.png" alt="Córdoba, Gobierno de la Provincia" />
      <img src="/logos/hacer-para-crecer.png" alt="Hacer para crecer" />
      <span className="regla" />
      <img src="/logos/fundacion-gen-e-navy.png" alt="Fundación Gen E" />
      <span className="regla" />
      <img src="/logos/ucc.png" alt="Universidad Católica de Córdoba" />
    </div>
  );
}
