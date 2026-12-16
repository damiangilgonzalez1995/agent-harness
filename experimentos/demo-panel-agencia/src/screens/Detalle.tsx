import { motion, useDragControls, useReducedMotion, type PanInfo } from 'motion/react';
import { CalendarDays, Check, ChevronDown, ListChecks, Undo2, X } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { Portada } from '../components/Portada';
import { seeded } from '../lib/caps';
import { DotNumber } from '../components/DotNumber';
import { Avatar, AvatarStack, ProgressRing } from '../components/ui';
import { api, diasHasta, ESTADOS, fechaCorta, type Proyecto } from '../data/mock';
import { spring } from '../lib/springs';
import { bruma, formal, nocturna } from '../lib/estilo';

/** Colores de la casilla de tarea por variante (motion anima entre valores concretos, no entre variables CSS). */
const CHK = nocturna
  ? { on: '#17A9B0', off: 'rgba(255,255,255,0.06)', bordeOff: 'rgba(163,178,198,0.55)', txt: '#EEF3F9', txtHecha: '#A3B2C6' }
  : { on: '#0A7EA4', off: 'rgba(255,255,255,0.8)', bordeOff: 'rgba(44,74,102,0.45)', txt: '#0B2540', txtHecha: '#2C4A66' };

type Props = { proyecto: Proyecto; actualizar: (p: Proyecto) => void; cerrar: () => void; movil: boolean };

export function Detalle({ proyecto: p, actualizar, cerrar, movil }: Props) {
  const controls = useDragControls();
  const hechas = p.tareas.filter((t) => t.hecha).length;
  const progreso = p.tareas.length ? hechas / p.tareas.length : p.progreso;
  const cliente = api.cliente(p.clienteId);
  const dias = diasHasta(p.entrega);
  const tareasRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const marcar = (id: string, hecha: boolean) => actualizar({ ...p, tareas: p.tareas.map((x) => (x.id === id ? { ...x, hecha } : x)) });
  const siguiente = p.tareas.find((t) => !t.hecha);
  const ultima = [...p.tareas].reverse().find((t) => t.hecha);

  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === 'Escape' && cerrar();
    addEventListener('keydown', on);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      removeEventListener('keydown', on);
      document.body.style.overflow = prev;
    };
  }, [cerrar]);

  const soltar = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 140 || info.velocity.y > 600) cerrar();
  };

  // reparto de horas por persona (determinista)
  const reparto = p.equipo.map((id, i) => ({ persona: api.persona(id), horas: Math.round((p.horasRegistradas * [0.46, 0.32, 0.22, 0.1][i])) }));

  const bloque = (i: number) => ({
    initial: { opacity: 0, y: formal ? 6 : 12 },
    animate: { opacity: 1, y: 0, transition: { ...spring.soft, delay: 0.12 + i * (formal ? 0.03 : 0.05) } },
    exit: { opacity: 0, transition: { duration: 0.12 } },
  });

  const asa = (
    <div onPointerDown={(e) => { e.preventDefault(); controls.start(e); }} className="relative flex touch-none justify-center pt-1 pb-3 select-none" aria-hidden data-asa-hoja>
      <span className={`rounded-full bg-ink/25 ${formal ? 'h-1 w-9' : 'h-1.5 w-11'}`} />
    </div>
  );

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Detalle de ${p.nombre}`}>
      <motion.div
        className="absolute inset-0"
        style={{ background: nocturna ? 'rgb(0 0 0 / .62)' : formal ? 'rgb(11 37 64 / .28)' : 'rgb(11 37 64 / .22)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={cerrar}
      />
      <motion.div
        data-hoja
        className={movil ? 'absolute inset-x-0 top-2 bottom-0' : formal ? 'absolute top-2 right-2 bottom-2 w-[min(560px,calc(100vw-100px))]' : 'absolute top-4 right-4 bottom-4 w-[min(580px,calc(100vw-140px))]'}
        drag={movil ? 'y' : false}
        dragControls={controls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.9 }}
        onDragEnd={soltar}
        exit={movil ? { y: '100%', transition: spring.heavy } : { x: 40, opacity: 0, transition: { duration: 0.2 } }}
      >
        {/* el cristal es una capa propia que se funde; el contenedor no anima opacity (el blur no se pierde) */}
        <motion.div
          className={`glass hoja-material absolute inset-0 ${movil ? (formal ? 'rounded-t-[12px]' : 'rounded-t-[var(--r-shell)]') : 'rounded-[var(--r-shell)]'}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        />
        <div className="no-scrollbar relative h-full overflow-y-auto overscroll-contain p-3 md:p-4">
          {/* preventDefault: sin selección de texto, que haría que el siguiente arrastre fuera un drag nativo (pointercancel) */}
          {movil && !nocturna && asa}
          {nocturna ? (
            <Reproductor
              p={p}
              movil={movil}
              asa={movil ? asa : null}
              arrastrar={(e) => { e.preventDefault(); controls.start(e); }}
              cerrar={cerrar}
              progreso={progreso}
              hechas={hechas}
              dias={dias}
              bloque={bloque}
              completar={siguiente ? () => marcar(siguiente.id, true) : undefined}
              deshacer={ultima ? () => marcar(ultima.id, false) : undefined}
              irATareas={() => tareasRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })}
            />
          ) : (
          /* portada compartida con la tarjeta del tablero */
          <motion.div
            layoutId={`portada-${p.id}`}
            transition={spring.soft}
            style={{ borderRadius: formal ? 6 : 22 }}
            onPointerDown={movil ? (e) => { e.preventDefault(); controls.start(e); } : undefined}
            className={movil ? 'touch-none select-none' : ''}
          >
            <div className={`relative overflow-hidden rounded-[var(--r-tile)] ${formal ? 'h-[148px]' : 'h-[184px]'}`} style={{ background: `linear-gradient(120deg, ${p.tono[0]}, ${p.tono[1]})` }}>
              <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgb(11 37 64 / .62), rgb(11 37 64 / 0) 70%)' }} />
              <span className={`absolute top-3 left-3 rounded-[var(--r-chip)] bg-white/90 text-xs text-ink ${formal ? 'px-2 py-1 font-medium' : 'px-3 py-1.5 font-semibold'}`}>{p.etiqueta}</span>
              <motion.button
                onClick={cerrar}
                onPointerDown={(e) => e.stopPropagation()}
                whileTap={{ scale: 0.92 }}
                aria-label="Cerrar detalle"
                className={`absolute top-2 right-2 grid size-11 place-items-center rounded-[var(--r-ctl)] text-ink ${formal ? 'bg-white/90' : 'bg-white/90 shadow-[0_4px_12px_rgb(11_37_64/.18)]'}`}
              >
                <X size={formal ? 18 : 20} />
              </motion.button>
              <motion.div {...bloque(0)} className="absolute right-4 bottom-4 left-4 text-white">
                <p className="text-[13px] font-medium text-white/90">{cliente.nombre} · {cliente.sector}</p>
                <h2 className={`leading-tight ${formal ? 'text-[22px] font-semibold tracking-[-0.01em]' : 'text-[28px] font-semibold tracking-[-0.02em]'}`}>{p.nombre}</h2>
              </motion.div>
            </div>
          </motion.div>
          )}

          <div className={`flex flex-col pb-6 ${formal ? 'mt-3 gap-2' : 'mt-4 gap-3'}`}>
            {!nocturna && <motion.section {...bloque(1)} className={`flex items-center gap-5 rounded-[var(--r-sub)] p-4 ${formal ? 'glass-flat' : 'glass-soft'}`}>
              <ProgressRing value={progreso} size={formal ? 104 : 124} />
              <div className="min-w-0 flex-1">
                <p className="etiqueta">Estado</p>
                <p className="text-lg font-semibold">{ESTADOS.find((e) => e.id === p.estado)!.nombre}</p>
                <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-sm text-ink-2">
                  <CalendarDays size={16} /> Entrega el {fechaCorta(p.entrega)}
                  {dias > 0 && <span className="font-semibold whitespace-nowrap text-ink">· en {dias} d</span>}
                </p>
                <p className="mt-1 text-sm text-ink-2">{hechas} de {p.tareas.length} tareas hechas</p>
              </div>
            </motion.section>}

            {bruma && (
              /* bruma: las dos cifras clave como píldoras de color, igual que los KPIs del resumen */
              <motion.div {...bloque(2)} className="grid grid-cols-2 gap-3">
                <div className="kpi-pildora flex h-[112px] flex-col justify-between px-7 pt-3.5 pb-4" style={{ background: 'var(--kpi-1)' }}>
                  <p className="text-center text-[12.5px] font-medium">Horas</p>
                  <div className="flex items-end justify-between gap-1">
                    <DotNumber value={p.horasRegistradas} unit="h" size={34} />
                    <span className="kpi-delta mb-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap">{Math.round((p.horasRegistradas / p.horasPresupuesto) * 100)} %</span>
                  </div>
                </div>
                <div className="kpi-pildora flex h-[112px] flex-col justify-between px-7 pt-3.5 pb-4" style={{ background: 'var(--kpi-3)' }}>
                  <p className="text-center text-[12.5px] font-medium">Entrega</p>
                  <div className="flex items-end justify-between gap-1">
                    <DotNumber value={Math.max(0, dias)} unit="d" unitLabel="días" size={34} />
                    <span className="kpi-delta mb-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap">{fechaCorta(p.entrega)}</span>
                  </div>
                </div>
              </motion.div>
            )}

            <motion.section {...bloque(2)} className={`rounded-[var(--r-sub)] p-4 ${formal ? 'glass-flat' : 'glass-soft'}`}>
              <div className="flex items-center justify-between">
                <h3 className={formal ? 'titulo-seccion' : 'text-[15px] font-semibold'}>Equipo</h3>
                <AvatarStack ids={p.equipo} size={formal ? 26 : 36} />
              </div>
              <ul className="mt-3 flex flex-wrap gap-2">
                {p.equipo.map((id) => {
                  const per = api.persona(id);
                  return (
                    <li key={id} className={`flex items-center gap-2 rounded-[var(--r-chip)] py-1 pr-3 pl-1 text-[13px] ${formal ? 'border border-[var(--hairline)] bg-white' : 'chip-suave'}`}>
                      <Avatar persona={per} size={formal ? 22 : 26} ring={false} />
                      <span className="font-medium">{per.nombre.split(' ')[0]}</span>
                      <span className="text-ink-2">{per.rol}</span>
                    </li>
                  );
                })}
              </ul>
            </motion.section>

            <motion.section ref={tareasRef} {...bloque(3)} className={`scroll-mt-3 rounded-[var(--r-sub)] p-4 ${formal ? 'glass-flat' : 'glass-soft'}`}>
              <h3 className={formal ? 'titulo-seccion' : 'text-[15px] font-semibold'}>Tareas</h3>
              <ul className={`mt-2 flex flex-col ${formal ? 'divide-y divide-[var(--hairline)]' : ''}`}>
                {p.tareas.map((t) => (
                  <li key={t.id}>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      role="checkbox"
                      aria-checked={t.hecha}
                      onClick={() => marcar(t.id, !t.hecha)}
                      className="flex min-h-11 w-full items-center gap-3 rounded-[var(--r-row)] px-1 text-left"
                    >
                      <motion.span
                        className={`grid shrink-0 place-items-center rounded-[var(--r-check)] ${formal ? 'size-[18px] border-[1.5px]' : 'size-6 border-2'}`}
                        animate={{ backgroundColor: t.hecha ? CHK.on : CHK.off, borderColor: t.hecha ? CHK.on : CHK.bordeOff }}
                        transition={spring.snappy}
                      >
                        <svg width={formal ? 12 : 14} height={formal ? 12 : 14} viewBox="0 0 14 14" aria-hidden>
                          <motion.path d="M3 7.5l2.6 2.6L11 4.4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" initial={false} animate={{ pathLength: t.hecha ? 1 : 0, opacity: t.hecha ? 1 : 0 }} transition={{ duration: 0.22 }} />
                        </svg>
                      </motion.span>
                      <span className={`relative ${formal ? 'text-[14px]' : 'text-[15px]'}`}>
                        <motion.span animate={{ color: t.hecha ? CHK.txtHecha : CHK.txt }}>{t.titulo}</motion.span>
                        <motion.span
                          aria-hidden
                          className="absolute top-1/2 left-0 h-[1.5px] w-full bg-ink-2"
                          style={{ originX: 0 }}
                          initial={false}
                          animate={{ scaleX: t.hecha ? 1 : 0 }}
                          transition={{ ...spring.snappy }}
                        />
                      </span>
                    </motion.button>
                  </li>
                ))}
              </ul>
            </motion.section>

            <motion.section {...bloque(4)} className={`rounded-[var(--r-sub)] p-4 ${formal ? 'glass-flat' : 'glass-soft'}`}>
              <div className="flex items-baseline justify-between">
                <h3 className={formal ? 'titulo-seccion' : 'text-[15px] font-semibold'}>Horas registradas</h3>
                <span className="text-ink">
                  <DotNumber value={p.horasRegistradas} unit={`de ${p.horasPresupuesto} h`} unitLabel={`horas de ${p.horasPresupuesto} presupuestadas`} size={formal ? 30 : 32} />
                </span>
              </div>
              <div className={`mt-3 overflow-hidden rounded-[var(--r-bar)] bg-ink/8 ${formal ? 'h-1.5' : 'h-2.5'}`}>
                <motion.div className="h-full rounded-[var(--r-bar)]" style={{ background: nocturna ? 'var(--play-grad)' : 'linear-gradient(90deg, #5ED6D0, #0A7EA4)', originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, p.horasRegistradas / p.horasPresupuesto) }} transition={{ ...spring.soft, delay: 0.3 }} />
              </div>
              <ul className={`mt-3 flex flex-col ${formal ? 'divide-y divide-[var(--hairline)]' : 'gap-2'}`}>
                {reparto.map(({ persona, horas }) => (
                  <li key={persona.id} className={`flex items-center gap-2.5 text-sm ${formal ? 'py-2' : ''}`}>
                    <Avatar persona={persona} size={formal ? 22 : 26} ring={false} />
                    <span className="flex-1 font-medium">{persona.nombre}</span>
                    <span className="text-ink-2 tabular-nums">{horas} h</span>
                  </li>
                ))}
              </ul>
            </motion.section>
          </div>
        </div>
      </motion.div>
    </div>
  );
}



type Bloque = (i: number) => object;

/** Nocturna: cabecera "reproductor" — portada grande difuminada de fondo, carátula compartida, título centrado,
 *  baldosas de cristal, progreso como onda y controles redondos (deshacer · completar la siguiente · ir a tareas). */
function Reproductor(props: {
  p: Proyecto; movil: boolean; asa: React.ReactNode; arrastrar: (e: React.PointerEvent) => void; cerrar: () => void;
  progreso: number; hechas: number; dias: number; bloque: Bloque; completar?: () => void; deshacer?: () => void; irATareas: () => void;
}) {
  const { p, movil, asa, arrastrar, cerrar, progreso, hechas, dias, bloque, completar, deshacer, irATareas } = props;
  const cliente = api.cliente(p.clienteId);
  const estado = ESTADOS.find((e) => e.id === p.estado)!.nombre;
  return (
    <div className="relative -mx-3 -mt-3 px-4 pt-3 pb-6 text-center text-white md:-mx-4 md:-mt-4 md:px-6 md:pt-5">
      {/* fondo: la misma portada, grande y muy desenfocada (blur fijo, no se anima) */}
      {/* la máscara funde la portada con el fondo de la hoja: sin corte al final de la cabecera */}
      <div aria-hidden className="absolute inset-0 overflow-hidden rounded-t-[var(--r-shell)]" style={{ maskImage: 'linear-gradient(180deg, #000 55%, transparent 100%)', WebkitMaskImage: 'linear-gradient(180deg, #000 55%, transparent 100%)' }}>
        <Portada p={p} className="absolute -inset-16" style={{ filter: 'blur(38px)' }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgb(7 10 18 / .4) 0%, rgb(7 10 18 / .64) 42%, rgb(11 15 27 / .86) 80%)' }} />
      </div>
      {asa}
      <div className="relative flex items-center justify-between">
        <motion.button onClick={cerrar} onPointerDown={(e) => e.stopPropagation()} whileTap={{ scale: 0.9 }} aria-label="Cerrar detalle" className="boton-cristal size-11">
          {movil ? <ChevronDown size={22} /> : <X size={20} />}
        </motion.button>
        <span className="text-[13px] font-medium tracking-[.02em] text-white/90">{p.etiqueta} · {estado}</span>
        <span className="boton-cristal size-11 text-[12px] font-semibold tabular-nums" aria-label={`Progreso ${Math.round(progreso * 100)} %`} role="img">{Math.round(progreso * 100)}%</span>
      </div>

      {/* carátula compartida con la tarjeta del tablero */}
      <motion.div
        layoutId={`portada-${p.id}`}
        transition={spring.soft}
        style={{ borderRadius: 28 }}
        onPointerDown={movil ? arrastrar : undefined}
        className={`relative mx-auto mt-5 overflow-hidden shadow-[0_24px_50px_rgb(0_0_0/.55)] ${movil ? 'size-[136px] touch-none select-none' : 'size-[156px]'}`}
      >
        <Portada p={p} className="h-full w-full" />
      </motion.div>

      <motion.div {...bloque(0)} className="relative mt-5">
        <h2 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] md:text-[28px]">{p.nombre}</h2>
        <p className="mt-1 text-[14px] text-white/85">{cliente.nombre} · {cliente.sector}</p>
      </motion.div>

      <motion.div {...bloque(1)} className="relative mt-5 grid grid-cols-2 gap-2.5">
        <div className="rounded-[20px] border border-white/20 bg-white/[.1] px-2 py-3">
          <p className="text-[15px] font-semibold">Entrega</p>
          <p className="text-[12.5px] text-white/85">{fechaCorta(p.entrega)}{dias > 0 ? ` · en ${dias} d` : ''}</p>
        </div>
        <div className="rounded-[20px] border border-white/20 bg-white/[.1] px-2 py-3">
          <p className="text-[15px] font-semibold">Tareas</p>
          <p className="text-[12.5px] text-white/85">{hechas} de {p.tareas.length} hechas</p>
        </div>
      </motion.div>

      <motion.div {...bloque(2)} className="relative mt-5">
        <Onda id={p.id} progreso={progreso} />
        <div className="mt-2 flex justify-between text-[12px] text-white/85 tabular-nums">
          <span>{p.horasRegistradas} h</span>
          <span>{p.horasPresupuesto} h</span>
        </div>
      </motion.div>

      <motion.div {...bloque(3)} className="relative mt-3 flex items-center justify-center gap-6">
        <motion.button onClick={deshacer} disabled={!deshacer} whileTap={{ scale: 0.9 }} aria-label="Desmarcar la última tarea hecha" className="boton-cristal size-12 disabled:opacity-40">
          <Undo2 size={19} />
        </motion.button>
        <motion.button onClick={completar} disabled={!completar} whileTap={{ scale: 0.9 }} transition={spring.snappy} aria-label={completar ? 'Completar la siguiente tarea' : 'Todas las tareas hechas'} className="boton-play size-[68px] disabled:opacity-50">
          <Check size={30} strokeWidth={2.4} />
        </motion.button>
        <motion.button onClick={irATareas} whileTap={{ scale: 0.9 }} aria-label="Ir a la lista de tareas" className="boton-cristal size-12">
          <ListChecks size={19} />
        </motion.button>
      </motion.div>
    </div>
  );
}

/** Progreso como forma de onda: barras de alturas fijas (semilla del proyecto); las ya recorridas se iluminan. */
function Onda({ id, progreso }: { id: string; progreso: number }) {
  const N = 56;
  const alturas = useMemo(() => {
    const r = seeded([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    return Array.from({ length: N }, (_, i) => 0.22 + 0.78 * Math.abs(Math.sin(i * 0.45 + r() * 1.4)) * (0.55 + r() * 0.45));
  }, [id]);
  return (
    <div role="progressbar" aria-label="Progreso de tareas" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progreso * 100)} className="flex h-12 items-center gap-[2px]">
      {alturas.map((h, i) => {
        const on = (i + 0.5) / N <= progreso;
        return (
          <motion.span
            key={i}
            className="flex-1 rounded-full"
            style={{ height: `${h * 100}%`, originY: 0.5, backgroundColor: on ? '#fff' : 'rgb(255 255 255 / .28)', transition: 'background-color .25s' }}
            initial={{ scaleY: 0.15 }}
            animate={{ scaleY: 1 }}
            transition={{ ...spring.soft, delay: 0.2 + i * 0.008 }}
          />
        );
      })}
    </div>
  );
}
