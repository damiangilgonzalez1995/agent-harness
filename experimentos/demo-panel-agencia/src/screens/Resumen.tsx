import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Euro, FolderKanban, Play, Timer } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { animate as animar, useMotionValue, useTransform } from 'motion/react';
import { DotNumber } from '../components/DotNumber';
import { Portada } from '../components/Portada';
import { Avatar, AvatarStack } from '../components/ui';
import { actividad, api, diasHasta, fechaCorta, personas, proyectos as todos, resumenes, yo, type Periodo, type Proyecto } from '../data/mock';
import { enter, lift, spring } from '../lib/springs';
import { bruma, formal, nocturna } from '../lib/estilo';
import { useMedia } from '../lib/hooks';

const PERIODOS: { id: Periodo; nombre: string }[] = [
  { id: 'semana', nombre: 'Semana' },
  { id: 'mes', nombre: 'Mes' },
  { id: 'trimestre', nombre: 'Trimestre' },
];

/** "+8 %" → "↑ 8 %", "−2 %" → "↓ 2 %"; lo que no es variación ("7 días") se deja tal cual. */
const flecha = (d: string) => (d.startsWith('+') ? `↑ ${d.slice(1)}` : /^[−-]/.test(d) ? `↓ ${d.slice(1)}` : d);

/** Capacidad del equipo esta semana: horas registradas / (personas × 40 h). */
const capacidad = Math.round((personas.reduce((a, p) => a + p.horasSemana, 0) / (personas.length * 40)) * 100);

type Kpi = { label: string; value: number; d: number; unit: string; delta: string; Icon: typeof Timer; grad: string };

export function Resumen({ proyectos, abrir, movil }: { proyectos: Proyecto[]; abrir: (id: string) => void; movil: boolean }) {
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const ancho = useMedia('(min-width: 1024px)');
  const r = resumenes[periodo];
  const proximas = proyectos.filter((p) => p.estado !== 'entregado').sort((a, b) => a.entrega.localeCompare(b.entrega)).slice(0, 4);
  const nombreHoras = { semana: 'Horas esta semana', mes: 'Horas este mes', trimestre: 'Horas del trimestre' }[periodo];
  const porUnidad = { semana: 'por día', mes: 'por semana', trimestre: 'por mes' }[periodo];

  const kpis: Kpi[] = [
    { label: 'Proyectos activos', value: r.kpis.activos, d: 0, unit: '', delta: r.delta.activos, Icon: FolderKanban, grad: 'var(--kpi-4)' },
    { label: nombreHoras, value: r.kpis.horas, d: 0, unit: 'h', delta: r.delta.horas, Icon: Timer, grad: 'var(--kpi-1)' },
    { label: 'Facturación', value: r.kpis.facturacion, d: 1, unit: 'k€', delta: r.delta.facturacion, Icon: Euro, grad: 'var(--kpi-2)' },
    { label: 'Entregas próximas', value: r.kpis.entregas, d: 0, unit: '', delta: r.delta.entregas, Icon: CalendarDays, grad: 'var(--kpi-3)' },
  ];

  /* ---------- selector de periodo: segmentado (suave, formal, bruma) o píldoras sueltas (nocturna) ---------- */
  const selector = (
    <div role="radiogroup" aria-label="Periodo" className={nocturna ? 'flex gap-2' : `glass-flat flex w-full md:w-fit ${formal ? 'rounded-[8px] p-[3px]' : 'rounded-[var(--r-ctl)] p-1'}`}>
      {PERIODOS.map((p) => (
        <motion.button
          key={p.id}
          role="radio"
          aria-checked={periodo === p.id}
          onClick={() => setPeriodo(p.id)}
          whileTap={{ scale: 0.96 }}
          className={`btn-seg relative rounded-[var(--r-ctl)] text-sm ${nocturna ? `h-11 px-5 ${periodo === p.id ? '' : 'glass-flat'}` : `flex-1 md:flex-none ${formal ? 'h-9 px-4' : 'h-11 px-5'}`} ${periodo === p.id ? 'font-semibold text-ink' : 'font-medium text-ink-2'}`}
        >
          {periodo === p.id && <motion.span layoutId="periodo-activo" transition={spring.snappy} className={`${bruma ? 'ui-activo' : 'seg-activo'} absolute inset-0 rounded-[var(--r-ctl)]`} />}
          <span className="relative">{p.nombre}</span>
        </motion.button>
      ))}
    </div>
  );

  /* ---------- piezas compartidas ---------- */
  const entregas = (i: number, cls: string) => (
    <motion.section {...enter(i)} className={`glass-flat rounded-[var(--r-card)] pad ${cls}`}>
      <h2 className="titulo-seccion">Próximas entregas</h2>
      <ul className={`mt-3 flex flex-col ${formal ? '-mx-2 divide-y divide-[var(--hairline)]' : nocturna ? '-mx-1 gap-1' : ''}`}>
        {proximas.map((p) => {
          const d = diasHasta(p.entrega);
          return (
            <li key={p.id}>
              <motion.button
                onClick={() => abrir(p.id)}
                whileTap={{ scale: 0.97 }}
                whileHover={formal ? undefined : { x: 3 }}
                transition={spring.snappy}
                aria-label={nocturna ? `${p.nombre}, ${api.cliente(p.clienteId).nombre}, entrega ${fechaCorta(p.entrega)}. Abrir` : undefined}
                className={`flex w-full items-center gap-3 rounded-[var(--r-row)] px-2 text-left ${formal ? 'py-2.5 hover:bg-ink/[.03]' : 'fila-hover py-2.5'}`}
              >
                {nocturna ? (
                  <Portada p={p} className="size-11 shrink-0 rounded-[14px]" />
                ) : (
                  <span className={`shrink-0 rounded-[var(--r-bar)] ${formal ? 'h-8 w-[3px]' : 'h-10 w-1.5'}`} style={{ background: `linear-gradient(${p.tono[0]}, ${p.tono[1]})` }} />
                )}
                <span className="min-w-0 flex-1">
                  <span className={`block truncate font-medium ${formal ? 'text-[14px]' : 'text-[15px]'}`}>{p.nombre}</span>
                  <span className="block truncate text-[13px] text-ink-2">
                    {nocturna ? <>{fechaCorta(p.entrega)} · <span className={d <= 7 ? 'font-semibold text-ink' : ''}>{d <= 0 ? 'hoy' : `en ${d} d`}</span></> : <>{api.cliente(p.clienteId).nombre} · {fechaCorta(p.entrega)}</>}
                  </span>
                </span>
                {!nocturna && <span className={`shrink-0 rounded-[var(--r-chip)] px-2.5 py-1 text-xs font-semibold ${d <= 7 ? 'chip-urgente' : 'glass-soft text-ink-2'}`}>
                  {d <= 0 ? 'hoy' : `${d} d`}
                </span>}
                {nocturna && (
                  <span className="boton-play size-10 shrink-0" aria-hidden>
                    <Play size={15} fill="currentColor" strokeWidth={0} className="translate-x-px" />
                  </span>
                )}
              </motion.button>
            </li>
          );
        })}
      </ul>
    </motion.section>
  );

  const proyectoDe = (objetivo: string) => todos.find((p) => p.nombre === objetivo) ?? todos.find((p) => api.cliente(p.clienteId).nombre === objetivo);

  const actividadSec = (i: number, cls: string) => (
    <motion.section {...enter(i)} className={`glass-flat rounded-[var(--r-card)] pad ${cls}`}>
      <h2 className="titulo-seccion">Actividad reciente</h2>
      {formal && ancho ? (
        /* formal en tablet/escritorio: tabla real con separadores hairline */
        <table className="mt-3 w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-[var(--hairline)]">
              <th scope="col" className="etiqueta pb-2 !text-[11px]">Persona</th>
              <th scope="col" className="etiqueta pb-2 !text-[11px]">Acción</th>
              <th scope="col" className="etiqueta pb-2 text-right !text-[11px]">Cuándo</th>
            </tr>
          </thead>
          <tbody>
            {actividad.map((a, i) => {
              const p = api.persona(a.personaId);
              return (
                <motion.tr key={a.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2, delay: 0.2 + i * 0.03 }} className="border-b border-[var(--hairline)] last:border-0">
                  <td className="py-2 pr-3 align-middle whitespace-nowrap">
                    <span className="flex items-center gap-2"><Avatar persona={p} size={24} ring={false} /><span className="font-medium">{p.nombre.split(' ')[0]}</span></span>
                  </td>
                  <td className="py-2 pr-3 text-ink-2">{a.accion} <span className="font-medium text-ink">{a.objetivo}</span></td>
                  <td className="py-2 text-right whitespace-nowrap text-ink-2 tabular-nums">{a.hace}</td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <ul className={`mt-3 flex flex-col ${formal ? 'divide-y divide-[var(--hairline)]' : 'gap-1'}`}>
          {actividad.map((a, i) => {
            const p = api.persona(a.personaId);
            const destino = nocturna ? proyectoDe(a.objetivo) : undefined;
            const cuerpo = (
              <>
                <Avatar persona={p} size={formal ? 28 : 36} ring={!formal} />
                <p className={`min-w-0 flex-1 leading-snug text-ink-2 ${formal ? 'text-[13px]' : 'text-[14px]'}`}>
                  <span className="font-semibold text-ink">{p.nombre}</span> {a.accion} <span className="font-medium text-ink">{a.objetivo}</span>
                  {nocturna && <span className="mt-0.5 block text-xs">{a.hace}</span>}
                </p>
                {!nocturna && <span className="shrink-0 text-xs text-ink-2">{a.hace}</span>}
                {destino && (
                  <span className="boton-play size-10 shrink-0" aria-hidden>
                    <ArrowUpRight size={17} strokeWidth={2.2} />
                  </span>
                )}
              </>
            );
            return (
              <motion.li key={a.id} initial={{ opacity: 0, x: formal ? 0 : -8 }} animate={{ opacity: 1, x: 0 }} transition={{ ...spring.soft, delay: 0.3 + i * 0.05 }}>
                {destino ? (
                  <motion.button onClick={() => abrir(destino.id)} whileTap={{ scale: 0.98 }} transition={spring.snappy} className="fila-hover -mx-1 flex w-[calc(100%+8px)] items-center gap-3 rounded-[var(--r-row)] px-1 py-2 text-left">
                    {cuerpo}
                  </motion.button>
                ) : (
                  <div className={`flex items-center gap-3 ${formal ? 'py-2.5' : 'py-2'}`}>{cuerpo}</div>
                )}
              </motion.li>
            );
          })}
        </ul>
      )}
    </motion.section>
  );

  const carga = (i: number, cls: string) => (
    <motion.section {...enter(i)} className={`glass-flat rounded-[var(--r-card)] pad ${cls}`}>
      <div className="flex items-center justify-between">
        <h2 className="titulo-seccion">Carga del equipo</h2>
        <AvatarStack ids={personas.map((p) => p.id)} size={formal ? 26 : 34} max={4} />
      </div>
      <ul className={`mt-4 flex flex-col ${formal ? 'gap-3.5' : 'gap-3'}`}>
        {personas.slice(0, 5).map((p, i) => (
          <li key={p.id} className="grid grid-cols-[112px_1fr_44px] items-center gap-3 text-sm">
            <span className="truncate font-medium">{p.nombre.split(' ')[0]}</span>
            <span className={`overflow-hidden rounded-[var(--r-bar)] bg-ink/8 ${formal ? 'h-1.5' : 'h-2.5'}`}>
              <motion.span
                className="block h-full rounded-[var(--r-bar)]"
                style={{ background: nocturna ? 'var(--play-grad)' : 'linear-gradient(90deg, #5ED6D0, #0A7EA4)', originX: 0 }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: p.horasSemana / 40 }}
                transition={{ ...spring.soft, delay: 0.35 + i * 0.05 }}
              />
            </span>
            <span className="text-right text-ink-2 tabular-nums">{p.horasSemana} h</span>
          </li>
        ))}
      </ul>
      <a href="#/equipo" className={`enlace mt-4 inline-flex min-h-11 items-center gap-1 text-sm ${formal ? 'font-medium' : 'font-semibold'}`}>
        Ver todo el equipo <ArrowUpRight size={16} />
      </a>
    </motion.section>
  );

  const filaKpis = (desde: number, rejilla: string) => (
    <div className="-mx-4 md:mx-0">
      <div className={movil ? 'snap-row no-scrollbar flex gap-3 overflow-x-auto px-4 pt-1 pb-3 scroll-px-4' : rejilla}>
        {kpis.map((k, i) => (
          <KpiPildora key={k.label} k={k} i={desde + i} movil={movil} />
        ))}
      </div>
    </div>
  );

  /* =================== BRUMA =================== */
  if (bruma) {
    const cuando = { semana: 'esta semana', mes: 'este mes', trimestre: 'este trimestre' }[periodo];
    return (
      <div className="grid grid-cols-12 gap-4 lg:gap-5">
        <motion.div {...enter(0)} className="col-span-12 flex flex-col gap-5 pt-2 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[820px]">
            <p className="text-sm font-medium text-ink-2">Jueves, 26 de noviembre · Buenas tardes, {yo.nombre.split(' ')[0]}</p>
            <h1 className="titular-bruma mt-3">
              <b>Tienes</b>{' '}
              <motion.span key={`e${periodo}`} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring.soft} className="pildora-texto" style={{ background: 'var(--kpi-3)' }}>
                {r.kpis.entregas} entregas
              </motion.span>{' '}
              {cuando} y el <b>equipo</b> va al{' '}
              <span className="pildora-texto" style={{ background: 'var(--kpi-4)' }}>{capacidad} %</span> de su capacidad.
            </h1>
          </div>
          {selector}
        </motion.div>

        <div className="col-span-12 flex flex-col gap-4 lg:col-span-6 lg:gap-5">
          <motion.section {...enter(1)} className="heroe-bruma rounded-[44px] px-5 pt-5 pb-4 md:px-7 md:pt-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[19px] font-medium tracking-[-0.01em]">Horas del equipo</h2>
                <p className="text-[13px] text-white/80">{porUnidad} · {r.kpis.horas} h en total</p>
              </div>
              <motion.a href="#/equipo" whileTap={{ scale: 0.92 }} whileHover={{ rotate: 45 }} transition={spring.snappy} aria-label="Ver la carga del equipo" className="grid size-12 shrink-0 place-items-center rounded-full border border-white/40 text-white">
                <ArrowUpRight size={20} strokeWidth={1.6} />
              </motion.a>
            </div>
            <CurvaHoras key={periodo} serie={r.serieHoras} movil={movil} />
            <p className="mt-3 flex items-center justify-center gap-2 text-[13px] text-white/85">
              <ChevronLeft size={15} aria-hidden /> {{ semana: '23 – 29 nov 2026', mes: 'Noviembre 2026', trimestre: 'Sep – nov 2026' }[periodo]} <ChevronRight size={15} aria-hidden />
            </p>
          </motion.section>
          {filaKpis(2, 'grid grid-cols-2 gap-4')}
        </div>

        <div className="col-span-12 flex flex-col gap-4 lg:col-span-6 lg:gap-5">
          {entregas(6, '')}
          {carga(7, 'flex-1')}
        </div>

        {actividadSec(8, 'col-span-12')}
      </div>
    );
  }

  /* =================== NOCTURNA =================== */
  if (nocturna) {
    const destacados = proyectos.filter((p) => p.estado === 'curso' || p.estado === 'revision').slice(0, 4);
    return (
      <div className="grid grid-flow-row-dense grid-cols-12 gap-4 lg:gap-5">
        <motion.div {...enter(0)} className="col-span-12 flex flex-col gap-4 pt-1 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-ink-2">Jueves, 26 de noviembre</p>
            <h1 className="titulo-pantalla mt-1">Buenas tardes, {yo.nombre.split(' ')[0]}</h1>
          </div>
          {selector}
        </motion.div>

        <div className="col-span-12">{filaKpis(1, 'grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5')}</div>

        <motion.section {...enter(5)} className="col-span-12 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="titulo-seccion">Proyectos en marcha</h2>
            <a href="#/proyectos" className="enlace inline-flex min-h-11 items-center gap-1 text-sm font-medium">Ver todos <ArrowUpRight size={15} /></a>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-3 md:gap-4">
            {destacados.map((p, i) => (
              <motion.button
                key={p.id}
                onClick={() => abrir(p.id)}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...spring.soft, delay: 0.22 + i * 0.06 }}
                whileHover={movil ? undefined : { y: lift }}
                whileTap={{ scale: 0.97 }}
                aria-label={`${p.nombre}, ${Math.round(p.progreso * 100)} %. Abrir`}
                className="relative h-[148px] overflow-hidden rounded-[var(--r-tile)] text-left md:h-[172px]"
              >
                <Portada p={p} className="absolute inset-0" />
                <span aria-hidden className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgb(4 7 14 / .8), rgb(4 7 14 / 0) 65%)' }} />
                <span className="absolute top-2.5 left-2.5 rounded-full border border-white/25 bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-white">{p.etiqueta}</span>
                <span className="absolute right-3 bottom-3 left-3 text-white">
                  <span className="block text-[15px] leading-tight font-semibold md:text-[17px]">{p.nombre}</span>
                  <span className="mt-0.5 block text-[12.5px] text-white/85">{Math.round(p.progreso * 100)} % · {fechaCorta(p.entrega)}</span>
                </span>
              </motion.button>
            ))}
          </div>
        </motion.section>

        {entregas(6, 'col-span-12 lg:col-span-5')}

        <motion.section {...enter(7)} className="glass-flat col-span-12 rounded-[var(--r-card)] pad lg:col-span-7">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="titulo-seccion">Horas del equipo</h2>
            <span className="text-sm text-ink-2">{porUnidad}</span>
          </div>
          <Grafica serie={r.serieHoras} />
        </motion.section>

        {carga(8, 'col-span-12 lg:col-span-5')}
        {actividadSec(9, 'col-span-12')}
      </div>
    );
  }

  /* =================== SUAVE y FORMAL =================== */
  return (
    <div className={`grid grid-cols-12 ${formal ? 'gap-3 lg:gap-4' : 'gap-4 lg:gap-5'}`}>
      {/* saludo + selector de periodo */}
      <motion.div {...enter(0)} className="col-span-12 flex flex-col gap-4 pt-2 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-ink-2">Jueves, 26 de noviembre</p>
          <h1 className="titulo-pantalla mt-1">
            Buenas tardes, {yo.nombre.split(' ')[0]}
          </h1>
          <p className={`mt-2 text-ink-2 ${formal ? 'text-[14px]' : 'text-[15px]'}`}>Tienes {r.kpis.entregas} entregas en los próximos {r.delta.entregas}. Todo va a buen ritmo.</p>
        </div>
        {selector}
      </motion.div>

      {/* KPIs: carrusel en móvil, rejilla desde tablet */}
      <div className="col-span-12 -mx-4 md:mx-0">
        <div className={movil ? 'snap-row no-scrollbar flex gap-3 overflow-x-auto px-4 pb-2 scroll-px-4' : formal ? 'grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4' : 'grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5'}>
          {kpis.map((k, i) => (
            <motion.div
              key={k.label}
              {...enter(i + 1)}
              whileHover={movil ? undefined : { y: lift, transition: spring.snappy }}
              className={`glass-flat flex flex-col justify-between rounded-[var(--r-card)] ${formal ? 'p-4' : 'p-5'} ${movil ? (formal ? 'h-[112px] w-[66%] shrink-0' : 'h-[150px] w-[72%] shrink-0') : formal ? 'h-[116px]' : 'h-[164px]'}`}
            >
              <div className="flex items-center justify-between">
                {formal ? (
                  <p className="etiqueta flex items-center gap-1.5"><k.Icon size={15} strokeWidth={1.75} className="text-ocean" />{k.label}</p>
                ) : (
                  <span className="grid size-10 place-items-center rounded-[var(--r-ctl)] bg-white text-ocean shadow-[0_2px_8px_rgb(16_64_110/.1)]">
                    <k.Icon size={19} strokeWidth={1.8} />
                  </span>
                )}
                <span className={formal ? 'text-xs text-ink-2' : 'glass-soft rounded-[var(--r-chip)] px-2.5 py-1 text-xs font-medium text-ink-2'}>{k.delta}</span>
              </div>
              <div>
                {!formal && <p className="etiqueta">{k.label}</p>}
                <div className="mt-1 text-ink">
                  <DotNumber value={k.value} decimals={k.d} unit={k.unit} size={44} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* gráfica de horas */}
      <motion.section {...enter(5)} className="glass-flat col-span-12 rounded-[var(--r-card)] pad lg:col-span-8">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="titulo-seccion">Horas del equipo</h2>
          <span className="text-sm text-ink-2">{porUnidad}</span>
        </div>
        <Grafica serie={r.serieHoras} />
      </motion.section>

      {entregas(6, 'col-span-12 md:col-span-6 lg:col-span-4')}
      {actividadSec(7, 'col-span-12 md:col-span-6 lg:col-span-7')}
      {carga(8, 'col-span-12 lg:col-span-5')}
    </div>
  );
}

/** KPI de bruma y nocturna: píldora con degradado vivo, borde interior discontinuo, cifra de puntos y chip "↑ 8 %". */
function KpiPildora({ k, i, movil }: { k: Kpi; i: number; movil: boolean }) {
  return (
    <motion.div
      {...enter(i)}
      whileHover={movil ? undefined : { y: lift, scale: 1.015, transition: spring.snappy }}
      className={`kpi-pildora flex flex-col justify-between ${bruma ? 'px-9 pt-5 pb-6' : 'px-5 pt-4 pb-5'} ${movil ? 'h-[136px] w-[76%] shrink-0' : bruma ? 'h-[150px]' : 'h-[142px]'}`}
      style={{ background: k.grad }}
    >
      <p className={`text-[13px] font-medium text-white ${bruma ? 'text-center' : ''}`}>{k.label}</p>
      <div className={`flex items-end justify-between gap-2 ${bruma ? 'px-1' : ''}`}>
        <DotNumber value={k.value} decimals={k.d} unit={k.unit} size={46} />
        <span className="kpi-delta mb-1 shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap">{flecha(k.delta)}</span>
      </div>
    </motion.div>
  );
}

/** Bruma: curva suave tipo campana con área, punto activo con guía discontinua y selector de días en píldora. */
function CurvaHoras({ serie, movil }: { serie: { etiqueta: string; horas: number }[]; movil: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(520);
  useEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const max = Math.max(...serie.map((s) => s.horas));
  const imax = serie.findIndex((s) => s.horas === max);
  const [sel, setSel] = useState(imax);
  const H = movil ? 160 : 190, top = 44, bottom = 14;
  const n = serie.length;
  const x = (i: number) => (w * (i + 0.5)) / n;
  const y = (v: number) => top + (H - top - bottom) * (1 - v / (max * 1.02));
  const pts = serie.map((s, i) => [x(i), y(s.horas)] as const);
  // extremos planos hasta los bordes: forma de campana
  const all = [[0, pts[0][1]] as const, ...pts, [w, pts[n - 1][1]] as const];
  let d = `M${all[0][0]},${all[0][1]}`;
  for (let i = 0; i < all.length - 1; i++) {
    const p0 = all[i - 1] ?? all[i], p1 = all[i], p2 = all[i + 1], p3 = all[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  const area = `${d} L${w},${H} L0,${H} Z`;
  const v = serie[sel].horas;
  const etiqueta = `${v} h`;
  const ew = etiqueta.length * 7.4 + 18;

  return (
    <div ref={ref} className="mt-2 w-full">
      <svg width={w} height={H} role="img" aria-label={`Horas registradas: máximo ${max} h en ${serie[imax].etiqueta}; seleccionado ${serie[sel].etiqueta}, ${v} h`} className="block overflow-visible">
        <defs>
          <linearGradient id="area-bruma" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".26" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1={0} x2={w} y1={y(max * 0.5)} y2={y(max * 0.5)} stroke="#fff" strokeOpacity=".28" strokeDasharray="2 5" />
        <motion.path d={area} fill="url(#area-bruma)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.2 }} />
        <motion.path d={d} fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
        <motion.line y2={H - bottom + 6} stroke="#fff" strokeOpacity=".7" strokeDasharray="2 4" initial={false} animate={{ x1: pts[sel][0], x2: pts[sel][0], y1: pts[sel][1] + 14 }} transition={spring.soft} />
        <motion.g initial={false} animate={{ x: pts[sel][0], y: pts[sel][1] }} transition={spring.soft}>
          <circle r={15} fill="#fff" fillOpacity=".14" stroke="#fff" strokeOpacity=".6" />
          <circle r={3.5} fill="#fff" />
          <g transform={`translate(${-ew / 2}, -42)`}>
            <rect width={ew} height={22} rx={11} fill="#fff" fillOpacity=".92" />
            <text x={ew / 2} y={15} textAnchor="middle" fontSize="12" fontWeight="600" fill="#0B2540">{etiqueta}</text>
          </g>
        </motion.g>
      </svg>
      <div role="radiogroup" aria-label="Día de la serie" className="mt-2 grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {serie.map((s, i) => (
          <div key={s.etiqueta} className="grid place-items-center">
            <motion.button
              data-serie-item
              role="radio"
              aria-checked={sel === i}
              aria-label={`${s.etiqueta}: ${s.horas} h`}
              onClick={() => setSel(i)}
              whileTap={{ scale: 0.9 }}
              transition={spring.snappy}
              className={`relative grid place-items-center rounded-full border text-[11.5px] font-medium ${movil ? 'size-10' : 'size-11'} ${sel === i ? 'border-transparent text-ink' : 'border-white/35 text-white/90'}`}
            >
              {sel === i && <motion.span layoutId="dia-activo" transition={spring.snappy} className="absolute inset-0 rounded-full bg-white shadow-[0_6px_16px_rgb(0_0_0/.25)]" />}
              <span className="relative">{s.etiqueta}</span>
            </motion.button>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Barras en SVG: cambian de número, posición y altura con muelle al cambiar el periodo. */
function Grafica({ serie }: { serie: { etiqueta: string; horas: number }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 230, top = 22, bottom = 28, left = 36;
  const max = Math.max(...serie.map((s) => s.horas));
  const nice = Math.ceil(max / 4 / 10) * 10 * 4 || 4;
  const plotW = w - left;
  const slot = plotW / serie.length;
  const bw = Math.min(56, slot * 0.56);
  const y = (v: number) => top + (H - top - bottom) * (1 - v / nice);
  const imax = serie.findIndex((s) => s.horas === max);
  const pico = serie[imax];

  return (
    <div ref={ref} className="mt-4 w-full">
      <svg width={w} height={H} role="img" aria-label={`Horas registradas: máximo ${pico.horas} h en ${pico.etiqueta}`}>
        <defs>
          <linearGradient id="bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={nocturna ? '#17A9B0' : '#0FB5BA'} />
            <stop offset="1" stopColor={nocturna ? '#0A7EA4' : '#5ED6D0'} stopOpacity={nocturna ? 0.35 : 0.55} />
          </linearGradient>
          <linearGradient id="bar-max" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={nocturna ? '#E9CF86' : '#1B4F8C'} />
            <stop offset="1" stopColor={nocturna ? '#C9A24A' : '#0A7EA4'} stopOpacity={nocturna ? 0.45 : 0.7} />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line x1={left} x2={w} y1={y(nice * f)} y2={y(nice * f)} className="stroke-ink" strokeOpacity={f === 0 ? 0.18 : nocturna ? 0.1 : 0.07} strokeDasharray={f === 0 ? undefined : '3 5'} />
            <motion.text x={0} animate={{ y: y(nice * f) + 4 }} transition={spring.soft} fontSize="11" className="fill-ink-2">
              {Math.round(nice * f)}
            </motion.text>
          </g>
        ))}
        <AnimatePresence initial={true}>
          {serie.map((s, i) => {
            const x = left + slot * i + (slot - bw) / 2;
            return (
              <motion.g key={i} data-serie-item initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Barra x={x} bw={bw} base={H - bottom} top={y(s.horas)} fill={i === imax ? 'url(#bar-max)' : 'url(#bar)'} delay={i * 0.03} />
                <motion.text textAnchor="middle" fontSize="11" fontWeight="600" className="fill-ink" initial={{ x: x + bw / 2, y: H - bottom - 6 }} animate={{ x: x + bw / 2, y: y(s.horas) - 7 }} transition={{ ...spring.soft, delay: i * 0.03 }}>
                  {s.horas}
                </motion.text>
                <motion.text textAnchor="middle" fontSize="12" className="fill-ink-2" initial={{ x: x + bw / 2 }} animate={{ x: x + bw / 2 }} y={H - 8} transition={spring.soft}>
                  {s.etiqueta}
                </motion.text>
              </motion.g>
            );
          })}
        </AnimatePresence>
      </svg>
    </div>
  );
}

/** Barra cuya altura sigue un muelle; la altura se recorta a >= 0 para que el rebote no produzca valores negativos. */
function Barra({ x, bw, base, top, fill, delay }: { x: number; bw: number; base: number; top: number; fill: string; delay: number }) {
  const h = useMotionValue(0);
  useEffect(() => {
    const c = animar(h, base - top, { ...spring.soft, delay });
    return () => c.stop();
  }, [base, top, delay, h]);
  const alto = useTransform(h, (v) => Math.max(0, v));
  const yy = useTransform(h, (v) => base - Math.max(0, v));
  return <motion.rect rx={formal ? 2 : Math.min(12, bw / 2)} fill={fill} style={{ height: alto, y: yy }} animate={{ x, width: bw }} initial={{ x, width: bw }} transition={spring.soft} />;
}
