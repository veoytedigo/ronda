export default function Marca({ sub }: { sub?: string }) {
  return (
    <div className="marca">
      <div className="logo">PICyM</div>
      <div><b>Ronda de Vinculación PICyM</b><small>{sub ?? 'Cooperativas · Mutuales · Comunidad'}</small></div>
    </div>
  );
}
