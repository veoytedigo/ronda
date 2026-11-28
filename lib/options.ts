export const TIPOS: { id: string; label: string }[] = [
  { id: 'cooperativa', label: 'Cooperativa' },
  { id: 'mutual', label: 'Mutual' },
  { id: 'federacion', label: 'Federación / Confederación' },
  { id: 'gobierno', label: 'Gobierno / Organismo público' },
  { id: 'empresa', label: 'Empresa / Pyme' },
  { id: 'profesional', label: 'Profesional / Consultor/a' },
  { id: 'academia', label: 'Universidad / Educación' },
  { id: 'osc', label: 'ONG / Organización social' },
  { id: 'particular', label: 'Particular' },
  { id: 'otra', label: 'Otra' },
];

export const RUBROS = [
  'Agro y alimentos', 'Servicios públicos (energía, agua, telecom)', 'Salud', 'Ahorro, crédito y seguros',
  'Vivienda y construcción', 'Trabajo y producción', 'Consumo y comercio', 'Educación y cultura',
  'Turismo', 'Tecnología', 'Ambiente y reciclado', 'Otro',
];

export const TEMAS = [
  'Financiamiento', 'Proveedores', 'Clientes / mercados', 'Comercialización conjunta', 'Capacitación',
  'Tecnología / digitalización', 'Asesoramiento legal o contable', 'Comunicación', 'Logística',
  'Salud y servicios sociales', 'Seguros', 'Vivienda', 'Turismo', 'Empleo / personas',
  'Proyectos conjuntos', 'Políticas públicas', 'Integración cooperativa-mutual',
];

export const tipoLabel = (id: string) => TIPOS.find((t) => t.id === id)?.label ?? id;
