// Datos de ejemplo tipados como si vinieran de una API REST (GET /api/...). Todo inventado.

export type Id = string;
export type Estado = 'idea' | 'curso' | 'revision' | 'entregado';
export type Periodo = 'semana' | 'mes' | 'trimestre';

/** GET /api/personas */
export interface Persona {
  id: Id;
  nombre: string;
  rol: string;
  iniciales: string;
  /** dos colores del degradado del avatar */
  tono: [string, string];
  horasSemana: number;
  proyectosActivos: number;
  disponible: boolean;
}

/** GET /api/clientes */
export interface Cliente {
  id: Id;
  nombre: string;
  sector: string;
}

export interface Tarea {
  id: Id;
  titulo: string;
  hecha: boolean;
}

/** GET /api/proyectos  y  GET /api/proyectos/:id */
export interface Proyecto {
  id: Id;
  nombre: string;
  clienteId: Id;
  estado: Estado;
  /** 0..1 */
  progreso: number;
  entrega: string; // ISO yyyy-mm-dd
  equipo: Id[];
  horasRegistradas: number;
  horasPresupuesto: number;
  etiqueta: string;
  tono: [string, string];
  tareas: Tarea[];
}

/** GET /api/resumen?periodo=... */
export interface Resumen {
  periodo: Periodo;
  kpis: { activos: number; horas: number; facturacion: number; entregas: number };
  delta: { activos: string; horas: string; facturacion: string; entregas: string };
  serieHoras: { etiqueta: string; horas: number }[];
}

/** GET /api/actividad */
export interface Actividad {
  id: Id;
  personaId: Id;
  accion: string;
  objetivo: string;
  hace: string;
}

export const ESTADOS: { id: Estado; nombre: string }[] = [
  { id: 'idea', nombre: 'Idea' },
  { id: 'curso', nombre: 'En curso' },
  { id: 'revision', nombre: 'Revisión' },
  { id: 'entregado', nombre: 'Entregado' },
];

export const personas: Persona[] = [
  { id: 'u1', nombre: 'Lucía Ferrán', rol: 'Directora creativa', iniciales: 'LF', tono: ['#0FB5BA', '#1B4F8C'], horasSemana: 34, proyectosActivos: 4, disponible: true },
  { id: 'u2', nombre: 'Íñigo Sarasola', rol: 'Diseñador de producto', iniciales: 'IS', tono: ['#5ED6D0', '#0A7EA4'], horasSemana: 38, proyectosActivos: 3, disponible: true },
  { id: 'u3', nombre: 'Marta Oyarzun', rol: 'Desarrolladora front', iniciales: 'MO', tono: ['#0A7EA4', '#0B2540'], horasSemana: 40, proyectosActivos: 3, disponible: false },
  { id: 'u4', nombre: 'Bruno Calvet', rol: 'Motion y vídeo', iniciales: 'BC', tono: ['#BFEFEA', '#0FB5BA'], horasSemana: 29, proyectosActivos: 2, disponible: true },
  { id: 'u5', nombre: 'Noa Estévez', rol: 'Estratega de marca', iniciales: 'NE', tono: ['#1B4F8C', '#5ED6D0'], horasSemana: 31, proyectosActivos: 3, disponible: true },
  { id: 'u6', nombre: 'Dario Velasco', rol: 'Redactor', iniciales: 'DV', tono: ['#0FB5BA', '#0A7EA4'], horasSemana: 22, proyectosActivos: 2, disponible: false },
  { id: 'u7', nombre: 'Aitana Roig', rol: 'Productora de cuentas', iniciales: 'AR', tono: ['#5ED6D0', '#1B4F8C'], horasSemana: 36, proyectosActivos: 5, disponible: true },
  { id: 'u8', nombre: 'Teo Lambea', rol: 'Ilustrador', iniciales: 'TL', tono: ['#0A7EA4', '#5ED6D0'], horasSemana: 26, proyectosActivos: 2, disponible: true },
];

export const clientes: Cliente[] = [
  { id: 'c1', nombre: 'Bodegas Salitre', sector: 'Vino' },
  { id: 'c2', nombre: 'Cooperativa Brisa', sector: 'Energía' },
  { id: 'c3', nombre: 'Kayaks Ondarra', sector: 'Deporte' },
  { id: 'c4', nombre: 'Museo del Faro', sector: 'Cultura' },
  { id: 'c5', nombre: 'Clínica Alba', sector: 'Salud' },
  { id: 'c6', nombre: 'Panadería Trigal', sector: 'Alimentación' },
];

const t = (pid: string, items: [string, boolean][]): Tarea[] => items.map(([titulo, hecha], i) => ({ id: `${pid}-t${i}`, titulo, hecha }));

export const proyectos: Proyecto[] = [
  { id: 'p1', nombre: 'Identidad de vendimia', clienteId: 'c1', estado: 'curso', progreso: 0.62, entrega: '2026-12-04', equipo: ['u1', 'u5', 'u8'], horasRegistradas: 86, horasPresupuesto: 140, etiqueta: 'Marca', tono: ['#0FB5BA', '#1B4F8C'],
    tareas: t('p1', [['Moodboard aprobado', true], ['Tres rutas de logotipo', true], ['Paleta y tipografías', false], ['Etiqueta de botella', false], ['Manual básico', false]]) },
  { id: 'p2', nombre: 'Web de autoconsumo', clienteId: 'c2', estado: 'curso', progreso: 0.4, entrega: '2026-12-12', equipo: ['u2', 'u3', 'u6'], horasRegistradas: 112, horasPresupuesto: 260, etiqueta: 'Web', tono: ['#5ED6D0', '#0A7EA4'],
    tareas: t('p2', [['Arquitectura de contenidos', true], ['Prototipo en Figma', true], ['Calculadora de ahorro', false], ['Maquetación', false]]) },
  { id: 'p3', nombre: 'Campaña de primavera', clienteId: 'c3', estado: 'revision', progreso: 0.88, entrega: '2026-11-30', equipo: ['u4', 'u5', 'u7'], horasRegistradas: 74, horasPresupuesto: 80, etiqueta: 'Campaña', tono: ['#0A7EA4', '#0B2540'],
    tareas: t('p3', [['Guion de la pieza', true], ['Rodaje en el río', true], ['Montaje de 30 s', true], ['Cortes para redes', false]]) },
  { id: 'p4', nombre: 'Señalética de sala', clienteId: 'c4', estado: 'idea', progreso: 0.08, entrega: '2027-01-20', equipo: ['u1', 'u8'], horasRegistradas: 6, horasPresupuesto: 90, etiqueta: 'Espacio', tono: ['#BFEFEA', '#0FB5BA'],
    tareas: t('p4', [['Visita a la sala', true], ['Inventario de piezas', false], ['Propuesta de recorrido', false]]) },
  { id: 'p5', nombre: 'App de citas médicas', clienteId: 'c5', estado: 'curso', progreso: 0.27, entrega: '2027-01-15', equipo: ['u2', 'u3', 'u7'], horasRegistradas: 64, horasPresupuesto: 300, etiqueta: 'Producto', tono: ['#1B4F8C', '#5ED6D0'],
    tareas: t('p5', [['Entrevistas a pacientes', true], ['Mapa de flujo', false], ['Diseño de la agenda', false], ['Prueba con usuarios', false]]) },
  { id: 'p6', nombre: 'Packaging de masa madre', clienteId: 'c6', estado: 'entregado', progreso: 1, entrega: '2026-11-14', equipo: ['u8', 'u6'], horasRegistradas: 48, horasPresupuesto: 50, etiqueta: 'Packaging', tono: ['#0FB5BA', '#0A7EA4'],
    tareas: t('p6', [['Bocetos', true], ['Artes finales', true], ['Prueba de imprenta', true]]) },
  { id: 'p7', nombre: 'Podcast del faro', clienteId: 'c4', estado: 'idea', progreso: 0.04, entrega: '2027-02-02', equipo: ['u4', 'u6'], horasRegistradas: 3, horasPresupuesto: 60, etiqueta: 'Audio', tono: ['#5ED6D0', '#1B4F8C'],
    tareas: t('p7', [['Escaleta del piloto', false], ['Sintonía', false]]) },
  { id: 'p8', nombre: 'Informe anual 2026', clienteId: 'c2', estado: 'revision', progreso: 0.79, entrega: '2026-12-01', equipo: ['u5', 'u6', 'u1'], horasRegistradas: 58, horasPresupuesto: 70, etiqueta: 'Editorial', tono: ['#0A7EA4', '#5ED6D0'],
    tareas: t('p8', [['Textos revisados', true], ['Gráficos', true], ['Maqueta final', false]]) },
  { id: 'p9', nombre: 'Rediseño de carta', clienteId: 'c6', estado: 'entregado', progreso: 1, entrega: '2026-11-07', equipo: ['u2', 'u8'], horasRegistradas: 22, horasPresupuesto: 24, etiqueta: 'Impresión', tono: ['#1B4F8C', '#0FB5BA'],
    tareas: t('p9', [['Carta de invierno', true], ['Versión QR', true]]) },
];

export const resumenes: Record<Periodo, Resumen> = {
  semana: {
    periodo: 'semana',
    kpis: { activos: 7, horas: 236, facturacion: 18.4, entregas: 3 },
    delta: { activos: '+1', horas: '+8 %', facturacion: '+4 %', entregas: '7 días' },
    serieHoras: [
      { etiqueta: 'L', horas: 42 }, { etiqueta: 'M', horas: 51 }, { etiqueta: 'X', horas: 47 },
      { etiqueta: 'J', horas: 55 }, { etiqueta: 'V', horas: 33 }, { etiqueta: 'S', horas: 6 }, { etiqueta: 'D', horas: 2 },
    ],
  },
  mes: {
    periodo: 'mes',
    kpis: { activos: 9, horas: 958, facturacion: 64.2, entregas: 6 },
    delta: { activos: '+2', horas: '+3 %', facturacion: '+11 %', entregas: '30 días' },
    serieHoras: [
      { etiqueta: 'S1', horas: 228 }, { etiqueta: 'S2', horas: 251 }, { etiqueta: 'S3', horas: 243 }, { etiqueta: 'S4', horas: 236 },
    ],
  },
  trimestre: {
    periodo: 'trimestre',
    kpis: { activos: 14, horas: 2874, facturacion: 187.9, entregas: 15 },
    delta: { activos: '+5', horas: '−2 %', facturacion: '+9 %', entregas: '90 días' },
    serieHoras: [
      { etiqueta: 'Sep', horas: 902 }, { etiqueta: 'Oct', horas: 1014 }, { etiqueta: 'Nov', horas: 958 },
    ],
  },
};

export const actividad: Actividad[] = [
  { id: 'a1', personaId: 'u4', accion: 'subió el montaje de', objetivo: 'Campaña de primavera', hace: 'hace 12 min' },
  { id: 'a2', personaId: 'u1', accion: 'aprobó tres rutas en', objetivo: 'Identidad de vendimia', hace: 'hace 1 h' },
  { id: 'a3', personaId: 'u3', accion: 'publicó una prueba de', objetivo: 'Web de autoconsumo', hace: 'hace 2 h' },
  { id: 'a4', personaId: 'u7', accion: 'cerró la reunión con', objetivo: 'Clínica Alba', hace: 'hace 3 h' },
  { id: 'a5', personaId: 'u6', accion: 'entregó los textos de', objetivo: 'Informe anual 2026', hace: 'ayer' },
];

export const yo = personas[6]; // Aitana Roig, quien abre el panel

// Pequeños "endpoints" síncronos para que las pantallas lean como si llamasen a la API.
export const api = {
  persona: (id: Id) => personas.find((p) => p.id === id)!,
  cliente: (id: Id) => clientes.find((c) => c.id === id)!,
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export function fechaCorta(iso: string) {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MESES[m - 1]}`;
}
/** días desde "hoy" (fijado en la demo a 26 nov 2026) */
export function diasHasta(iso: string) {
  const hoy = Date.UTC(2026, 10, 26);
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - hoy) / 86400000);
}
