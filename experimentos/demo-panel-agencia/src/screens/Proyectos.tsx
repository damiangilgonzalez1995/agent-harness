import { animate, AnimatePresence, motion, useMotionValue } from 'motion/react';
import { GripVertical, Plus } from 'lucide-react';
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { AvatarStack } from '../components/ui';
import { api, ESTADOS, fechaCorta, type Estado, type Proyecto } from '../data/mock';
import { enter, lift, spring } from '../lib/springs';
import { bruma, formal, nocturna } from '../lib/estilo';
import { Portada } from '../components/Portada';

type Drag = { id: string; col: Estado; index: number; w: number; h: number };
type Props = {
  proyectos: Proyecto[];
  setProyectos: Dispatch<SetStateAction<Proyecto[]>>;
  seleccionado?: string;
  abrir: (id: string) => void;
  movil: boolean;
  escritorio: boolean;
};

let nuevos = 0;

/** Proyecto vacío en "Idea" (lo usan el botón de la pantalla y el "+" de la barra inferior nocturna). */
export function crearProyecto(): Proyecto {
  nuevos++;
  return {
    id: `n${nuevos}`, nombre: nuevos === 1 ? 'Proyecto sin título' : `Proyecto sin título ${nuevos}`, clienteId: 'c3', estado: 'idea', progreso: 0, entrega: '2027-02-20',
    equipo: ['u7'], horasRegistradas: 0, horasPresupuesto: 40, etiqueta: 'Nuevo', tono: ['#5ED6D0', '#0A7EA4'], tareas: [{ id: `n${nuevos}-t0`, titulo: 'Definir el alcance', hecha: false }],
  };
}

export function Proyectos({ proyectos, setProyectos, seleccionado, abrir, movil, escritorio }: Props) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  dragRef.current = drag;
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);
  const [soltando, setSoltando] = useState(false);
  const carrusel = useRef<HTMLDivElement>(null);
  const [colVisible, setColVisible] = useState<Estado>('idea');
  const suprimirClick = useRef(false);

  // columna visible en el carrusel (móvil/tablet) para el selector de arriba
  useEffect(() => {
    const el = carrusel.current;
    if (!el || escritorio) return;
    const on = () => {
      const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth;
      const i = Math.round(el.scrollLeft / (w + 12));
      setColVisible(ESTADOS[Math.min(ESTADOS.length - 1, Math.max(0, i))].id);
    };
    el.addEventListener('scroll', on, { passive: true });
    return () => el.removeEventListener('scroll', on);
  }, [escritorio]);

  const irAColumna = (c: Estado) => {
    const el = carrusel.current;
    if (!el) return;
    const i = ESTADOS.findIndex((e) => e.id === c);
    const col = el.children[i] as HTMLElement;
    el.scrollTo({ left: col.offsetLeft - el.offsetLeft - 16, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    setColVisible(c);
  };

  const nuevo = () => {
    setProyectos((ps) => [crearProyecto(), ...ps]);
    if (!escritorio) irAColumna('idea');
  };

  /** Arrastre entre columnas con pointer events: una copia "levantada" sigue al puntero y un hueco se mueve entre las tarjetas. */
  const empezar = (e: React.PointerEvent, p: Proyecto, desdeAsa: boolean) => {
    if (e.button !== 0 || soltando) return;
    if (e.pointerType !== 'mouse' && !desdeAsa) return; // en táctil, solo desde el asa: el resto hace scroll
    const card = (e.currentTarget as HTMLElement).closest('[data-card]') as HTMLElement;
    const rect = card.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY;
    const offX = sx - rect.left, offY = sy - rect.top;
    let empezado = false;

    const destino = (x: number, y: number): { col: Estado; index: number } | null => {
      const els = document.elementsFromPoint(x, y);
      const pill = els.find((el) => (el as HTMLElement).dataset?.colPill) as HTMLElement | undefined;
      if (pill) {
        const col = pill.dataset.colPill as Estado;
        return { col, index: proyectos.filter((q) => q.estado === col && q.id !== p.id).length };
      }
      const colEl = els.find((el) => (el as HTMLElement).dataset?.col) as HTMLElement | undefined;
      if (!colEl) return null;
      const col = colEl.dataset.col as Estado;
      const cards = [...colEl.querySelectorAll<HTMLElement>('[data-card-id]')].filter((c) => c.dataset.cardId !== p.id);
      const index = cards.filter((c) => {
        const r = c.getBoundingClientRect();
        return r.top + r.height / 2 < y;
      }).length;
      return { col, index };
    };

    const move = (ev: PointerEvent) => {
      if (!empezado) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        empezado = true;
        const index = proyectos.filter((q) => q.estado === p.estado).findIndex((q) => q.id === p.id);
        gx.set(rect.left);
        gy.set(rect.top);
        setDrag({ id: p.id, col: p.estado, index, w: rect.width, h: rect.height });
        document.body.style.userSelect = 'none';
      }
      ev.preventDefault();
      gx.set(ev.clientX - offX);
      gy.set(ev.clientY - offY);
      // autodesplazamiento del carrusel cerca de los bordes
      const el = carrusel.current;
      if (el && !escritorio) {
        if (ev.clientX > innerWidth - 36) el.scrollBy({ left: 14 });
        else if (ev.clientX < 36) el.scrollBy({ left: -14 });
      }
      const d = destino(ev.clientX, ev.clientY);
      const cur = dragRef.current;
      if (d && cur && (d.col !== cur.col || d.index !== cur.index)) setDrag({ ...cur, ...d });
    };

    const up = async () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      document.body.style.userSelect = '';
      if (!empezado) return;
      suprimirClick.current = true;
      setTimeout(() => (suprimirClick.current = false), 50);
      const cur = dragRef.current!;
      // la copia vuela con muelle hasta el hueco y luego se confirma el cambio
      const hueco = document.querySelector('[data-hueco]')?.getBoundingClientRect();
      setSoltando(true);
      if (hueco) await Promise.all([animate(gx, hueco.left, spring.snappy), animate(gy, hueco.top, spring.snappy)]);
      setProyectos((ps) => {
        const sin = ps.filter((q) => q.id !== cur.id);
        const movido = { ...ps.find((q) => q.id === cur.id)!, estado: cur.col };
        const enCol = sin.filter((q) => q.estado === cur.col);
        const antes = enCol[cur.index];
        const pos = antes ? sin.indexOf(antes) : enCol.length ? sin.indexOf(enCol[enCol.length - 1]) + 1 : sin.length;
        sin.splice(pos, 0, movido);
        return sin;
      });
      setDrag(null);
      setSoltando(false);
    };

    addEventListener('pointermove', move, { passive: false });
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  };

  const arrastrado = drag ? proyectos.find((q) => q.id === drag.id) : undefined;
  const total = proyectos.length;

  return (
    <div className="flex flex-col gap-5">
      <motion.div {...enter(0)} className="flex items-end justify-between gap-4 pt-2">
        <div>
          <p className="text-sm font-medium text-ink-2">{total} proyectos · arrastra para cambiar de estado</p>
          <h1 className="titulo-pantalla mt-1">Proyectos</h1>
        </div>
        {!movil && bruma && (
          <motion.button onClick={nuevo} whileTap={{ scale: 1.1 }} whileHover={{ y: -2 }} transition={spring.soft} className="inline-flex shrink-0 items-center gap-3 rounded-full py-1 pr-5 pl-1 text-[15px] font-semibold text-ink glass-flat">
            <span className="lens grid size-12 place-items-center"><Plus size={22} strokeWidth={2} /></span>
            Nuevo proyecto
          </motion.button>
        )}
        {!movil && !bruma && (
          <motion.button onClick={nuevo} whileTap={{ scale: 0.96 }} whileHover={formal ? undefined : { y: -2 }} transition={spring.snappy} className={`gold-fill inline-flex shrink-0 items-center gap-2 rounded-[var(--r-ctl)] ${formal ? 'h-9 px-3.5 text-[13px] font-medium' : 'h-12 px-5 text-[15px] font-semibold'}`}>
            <Plus size={formal ? 16 : 18} strokeWidth={2.2} /> Nuevo proyecto
          </motion.button>
        )}
      </motion.div>

      {/* selector de columna (carrusel) — también sirve como destino al arrastrar */}
      {!escritorio && (
        <motion.div {...enter(1)} role="tablist" aria-label="Columnas" className={`no-scrollbar flex overflow-x-auto ${nocturna ? 'gap-1.5' : 'glass-flat gap-1'} ${formal ? 'rounded-[8px] p-[3px]' : 'rounded-[var(--r-ctl)] p-1'}`}>
          {ESTADOS.map((c) => {
            const n = proyectos.filter((p) => p.estado === c.id).length;
            const activo = drag ? drag.col === c.id : colVisible === c.id;
            return (
              <motion.button
                key={c.id}
                data-col-pill={c.id}
                role="tab"
                aria-selected={activo}
                onClick={() => irAColumna(c.id)}
                whileTap={{ scale: 0.96 }}
                className={`btn-seg relative flex flex-1 ${formal ? 'h-10' : 'h-11'} shrink-0 ${nocturna && !activo ? 'glass-flat' : ''} items-center justify-center gap-1.5 rounded-[var(--r-ctl)] ${nocturna ? 'px-2.5' : 'px-3'} text-[13px] whitespace-nowrap ${activo ? 'font-semibold text-ink' : 'font-medium text-ink-2'}`}
              >
                {activo && <motion.span layoutId="col-activa" transition={spring.snappy} className={`absolute inset-0 rounded-[var(--r-ctl)] ${formal || nocturna ? 'seg-activo' : 'ui-activo'}`} />}
                <span className="relative">{c.nombre}</span>
                <span className="relative text-xs text-ink-2 tabular-nums">{n}</span>
              </motion.button>
            );
          })}
        </motion.div>
      )}

      <div
        ref={carrusel}
        className={escritorio ? formal ? 'grid grid-cols-4 items-start gap-3' : 'grid grid-cols-4 items-start gap-4' : 'snap-row no-scrollbar -mx-4 flex scroll-px-4 items-start gap-3 overflow-x-auto px-4 pb-4 md:-mx-8 md:scroll-px-8 md:px-8'}
      >
        {ESTADOS.map((c, ci) => {
          const items = proyectos.filter((p) => p.estado === c.id && p.id !== drag?.id);
          const lista: (Proyecto | 'hueco')[] = [...items];
          if (drag && drag.col === c.id) lista.splice(Math.min(drag.index, lista.length), 0, 'hueco');
          const sobre = drag?.col === c.id;
          return (
            <motion.section
              key={c.id}
              {...enter(ci + 2)}
              data-col={c.id}
              aria-label={c.nombre}
              className={`relative flex min-h-[220px] flex-col rounded-[var(--r-card)] border ${formal ? 'gap-2 p-2' : 'gap-3 p-3'} transition-colors duration-200 ${escritorio ? '' : 'w-[calc(100vw-48px)] shrink-0 md:w-[330px]'} ${formal ? (sobre ? 'border-ocean/30 bg-white/70' : 'border-[var(--hairline)] bg-[rgb(244_247_249/.72)]') : nocturna ? (sobre ? 'border-[#7FDDE4]/40 bg-white/[.07]' : 'border-white/[.06] bg-white/[.025]') : bruma ? (sobre ? 'border-white bg-white/55' : 'border-white/70 bg-white/30') : sobre ? 'border-white bg-white/45' : 'border-white/60 bg-white/25'}`}
            >
              <header className={`flex items-center justify-between px-2 ${formal ? 'h-8' : 'pt-1'}`}>
                <h2 className={formal ? 'etiqueta !text-ink' : 'text-[15px] font-semibold'}>{c.nombre}</h2>
                <span className={`grid min-w-6 place-items-center rounded-[var(--r-chip)] px-2 text-xs text-ink-2 tabular-nums ${formal ? 'h-5 bg-ink/[.05] font-medium' : 'badge-claro h-6 font-semibold'}`}>
                  {proyectos.filter((p) => p.estado === c.id).length}
                </span>
              </header>
              <AnimatePresence initial={false} mode="popLayout">
                {lista.map((p) =>
                  p === 'hueco' ? (
                    <motion.div
                      key="hueco"
                      data-hueco
                      layout
                      layoutId="kanban-hueco"
                      transition={spring.soft}
                      className={`rounded-[var(--r-tile)] border-dashed ${formal ? 'border border-ocean/45 bg-ocean/[.04]' : nocturna ? 'border-2 border-[#7FDDE4]/45 bg-white/[.04]' : 'border-2 border-ocean/40 bg-white/30'}`}
                      style={{ height: drag!.h }}
                    />
                  ) : (
                    <Tarjeta
                      key={p.id}
                      p={p}
                      oculto={p.id === seleccionado}
                      onPointerDown={empezar}
                      onOpen={() => !suprimirClick.current && abrir(p.id)}
                      hover={!movil}
                    />
                  ),
                )}
              </AnimatePresence>
              {lista.length === 0 && <p className="px-2 pb-3 text-[13px] text-ink-2">Suelta aquí un proyecto</p>}
            </motion.section>
          );
        })}
      </div>

      {/* copia levantada que sigue al puntero */}
      {drag && arrastrado && (
        <motion.div
          className="pointer-events-none fixed top-0 left-0 z-50"
          style={{ x: gx, y: gy, width: drag.w }}
          initial={{ scale: 1, rotate: 0 }}
          animate={{ scale: soltando ? 1 : formal ? 1.02 : 1.05, rotate: soltando || formal ? 0 : -1.5 }}
          transition={spring.snappy}
          data-ghost
        >
          <CardBody p={arrastrado} levantada />
        </motion.div>
      )}

      {movil && !nocturna && (
        <motion.button
          onClick={nuevo}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileTap={{ scale: formal ? 0.96 : 1.12 }}
          transition={spring.soft}
          aria-label="Nuevo proyecto"
          className={
            formal
              ? 'gold-fill fixed right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 grid size-[52px] place-items-center rounded-[10px]'
              : 'lens fixed right-4 bottom-[104px] z-30 grid size-[60px] place-items-center text-ink'
          }
        >
          <Plus size={formal ? 22 : 26} strokeWidth={2} />
        </motion.button>
      )}
    </div>
  );
}

function Tarjeta({ p, oculto, onPointerDown, onOpen, hover }: { p: Proyecto; oculto: boolean; onPointerDown: (e: React.PointerEvent, p: Proyecto, asa: boolean) => void; onOpen: () => void; hover: boolean }) {
  return (
    <motion.div
      layout="position"
      data-card
      data-card-id={p.id}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={spring.soft}
      whileHover={hover ? { y: lift } : undefined}
      whileTap={{ scale: 0.98 }}
      onPointerDown={(e) => onPointerDown(e, p, false)}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen())}
      role="button"
      tabIndex={0}
      aria-label={`${p.nombre}, ${api.cliente(p.clienteId).nombre}. Abrir detalle`}
      className="cursor-grab select-none active:cursor-grabbing"
    >
      <CardBody p={p} oculto={oculto} onAsa={(e) => onPointerDown(e, p, true)} />
    </motion.div>
  );
}

function CardBody({ p, oculto = false, levantada = false, onAsa }: { p: Proyecto; oculto?: boolean; levantada?: boolean; onAsa?: (e: React.PointerEvent) => void }) {
  if (nocturna) return <CardBodyNocturna p={p} oculto={oculto} levantada={levantada} onAsa={onAsa} />;
  const cover = (
    <div className={`relative rounded-[var(--r-cover)] ${formal ? 'h-[6px]' : 'h-[54px]'}`} style={{ background: `linear-gradient(120deg, ${p.tono[0]}, ${p.tono[1]})` }}>
      {!formal && <span className="absolute top-2.5 left-2.5 rounded-[var(--r-chip)] bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink">{p.etiqueta}</span>}
    </div>
  );
  return (
    <div
      className={`glass-flat rounded-[var(--r-tile)] ${formal ? 'overflow-hidden' : 'p-2'}`}
      style={levantada ? { boxShadow: 'var(--shadow-lift)', background: 'rgb(255 255 255 / .92)' } : undefined}
    >
      {/* la portada es lo que viaja hasta la cabecera del detalle (layoutId) */}
      {levantada ? cover : oculto ? <div className={formal ? 'h-[6px]' : 'h-[54px]'} /> : <motion.div layoutId={`portada-${p.id}`} transition={spring.soft} style={{ borderRadius: formal ? 0 : 16 }}>{cover}</motion.div>}
      <div className={formal ? 'px-3 pt-2.5 pb-3' : 'px-2 pt-2.5 pb-1'}>
        <div className="flex items-start gap-1">
          <div className="min-w-0 flex-1">
            {formal && <p className="etiqueta mb-1 !text-[10.5px] text-ocean">{p.etiqueta}</p>}
            <h3 className={`leading-snug ${formal ? 'text-[14px] font-medium' : 'text-[15px] font-semibold'}`}>{p.nombre}</h3>
            <p className="truncate text-[13px] text-ink-2">{api.cliente(p.clienteId).nombre}</p>
          </div>
          <span
            onPointerDown={(e) => {
              e.stopPropagation();
              onAsa?.(e);
            }}
            className="-mt-1 -mr-2 grid size-10 shrink-0 touch-none place-items-center rounded-[var(--r-ctl)] text-ink-2"
            aria-hidden
          >
            <GripVertical size={formal ? 16 : 18} />
          </span>
        </div>
        <div className={`overflow-hidden rounded-[var(--r-bar)] bg-ink/8 ${formal ? 'mt-2.5 h-1' : 'mt-3 h-1.5'}`}>
          <div className="h-full rounded-[var(--r-bar)]" style={{ width: `${Math.round(p.progreso * 100)}%`, background: 'linear-gradient(90deg, #5ED6D0, #0A7EA4)' }} />
        </div>
        <div className={`flex items-center justify-between ${formal ? 'mt-2.5' : 'mt-3'}`}>
          <AvatarStack ids={p.equipo} size={formal ? 24 : 28} />
          <span className={formal ? 'text-xs text-ink-2 tabular-nums' : 'glass-soft rounded-[var(--r-chip)] px-2.5 py-1 text-xs font-medium text-ink-2'}>{fechaCorta(p.entrega)}</span>
        </div>
      </div>
    </div>
  );
}

/** Nocturna: la tarjeta es una portada con desenfoque de movimiento y el título encima, como una carátula. */
function CardBodyNocturna({ p, oculto, levantada, onAsa }: { p: Proyecto; oculto: boolean; levantada: boolean; onAsa?: (e: React.PointerEvent) => void }) {
  const arte = <Portada p={p} className="h-full w-full rounded-[var(--r-cover)]" />;
  return (
    <div className="glass-flat rounded-[var(--r-tile)] p-1.5" style={levantada ? { boxShadow: 'var(--shadow-lift)', background: '#161C2B' } : undefined}>
      <div className="relative h-[124px]">
        {levantada ? arte : oculto ? <div className="h-full rounded-[var(--r-cover)] bg-white/[.04]" /> : (
          <motion.div layoutId={`portada-${p.id}`} transition={spring.soft} className="h-full" style={{ borderRadius: 16 }}>{arte}</motion.div>
        )}
        <div className="pointer-events-none absolute inset-0 rounded-[var(--r-cover)]" style={{ background: 'linear-gradient(to top, rgb(4 7 14 / .78), rgb(4 7 14 / .1) 62%, rgb(4 7 14 / 0))' }} />
        <span className="absolute top-2 left-2 rounded-full border border-white/25 bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-white">{p.etiqueta}</span>
        <div className="absolute right-3 bottom-2.5 left-3 text-white">
          <h3 className="text-[16px] leading-snug font-semibold tracking-[-0.01em]">{p.nombre}</h3>
          <p className="truncate text-[12.5px] text-white/85">{api.cliente(p.clienteId).nombre}</p>
        </div>
      </div>
      <div className="flex items-center gap-2.5 pt-2 pr-0 pb-0.5 pl-1.5">
        <AvatarStack ids={p.equipo} size={26} max={3} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between text-[11.5px] text-ink-2 tabular-nums">
            <span>{Math.round(p.progreso * 100)} %</span>
            <span>{fechaCorta(p.entrega)}</span>
          </div>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-ink/10">
            <div className="h-full rounded-full" style={{ width: `${Math.round(p.progreso * 100)}%`, background: 'var(--play-grad)' }} />
          </div>
        </div>
        <span
          onPointerDown={(e) => {
            e.stopPropagation();
            onAsa?.(e);
          }}
          className="grid size-10 shrink-0 touch-none place-items-center rounded-full text-ink-2"
          aria-hidden
        >
          <GripVertical size={18} />
        </span>
      </div>
    </div>
  );
}
