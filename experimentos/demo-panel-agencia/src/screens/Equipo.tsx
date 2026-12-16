import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { DotNumber } from '../components/DotNumber';
import { Avatar } from '../components/ui';
import { personas, type Persona, type Proyecto } from '../data/mock';
import { useMedia } from '../lib/hooks';
import { enter, spring } from '../lib/springs';
import { formal, nocturna } from '../lib/estilo';

export function Equipo({ proyectos }: { proyectos: Proyecto[] }) {
  const puntero = useMedia('(hover: hover) and (pointer: fine)');
  const reduce = useReducedMotion();
  const inclinar = puntero && !reduce && !formal; // formal: sin inclinación 3D
  const disponibles = personas.filter((p) => p.disponible).length;
  return (
    <div className="flex flex-col gap-5">
      <motion.div {...enter(0)} className="pt-2">
        <p className="text-sm font-medium text-ink-2">{personas.length} personas · {disponibles} con hueco esta semana</p>
        <h1 className="titulo-pantalla mt-1">Equipo</h1>
      </motion.div>
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${formal ? 'gap-3' : 'gap-4 lg:gap-5'}`}>
        {personas.map((p, i) => (
          <motion.div key={p.id} {...enter(i + 1)}>
            <Ficha p={p} inclinar={inclinar} hover={puntero && formal} proyectos={proyectos.filter((x) => x.equipo.includes(p.id) && x.estado !== 'entregado')} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Ficha({ p, inclinar, hover, proyectos }: { p: Persona; inclinar: boolean; hover: boolean; proyectos: Proyecto[] }) {
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [6, -6]), { stiffness: 200, damping: 18 });
  const ry = useSpring(useTransform(mx, [0, 1], [-7, 7]), { stiffness: 200, damping: 18 });
  const gx = useTransform(mx, (v) => `${v * 100}%`);
  const gy = useTransform(my, (v) => `${v * 100}%`);
  const brillo = useMotionTemplate`radial-gradient(240px circle at ${gx} ${gy}, rgb(255 255 255 / ${nocturna ? 0.1 : 0.7}), transparent 60%)`;

  return (
    <motion.article
      className={`glass-flat relative overflow-hidden rounded-[var(--r-card)] ${formal ? 'p-4 transition-[border-color,box-shadow] duration-150 hover:border-ocean/30 hover:shadow-[0_4px_12px_rgb(11_37_64/.08)]' : 'p-5'}`}
      style={inclinar ? { rotateX: rx, rotateY: ry, transformPerspective: 900 } : undefined}
      onPointerMove={(e) => {
        if (!inclinar) return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width);
        my.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        mx.set(0.5);
        my.set(0.5);
      }}
      whileHover={inclinar ? { y: -4, transition: spring.soft } : hover ? { y: -1, transition: spring.snappy } : undefined}
      whileTap={{ scale: formal ? 0.99 : 0.98 }}
    >
      {inclinar && <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: brillo }} />}
      <div className="relative flex items-start justify-between">
        <Avatar persona={p} size={formal ? 40 : 60} ring={!formal} />
        <span className={`inline-flex items-center gap-1.5 rounded-[var(--r-chip)] px-2 py-1 text-xs ${formal ? 'font-medium' : 'font-semibold'} ${p.disponible ? 'chip-hueco' : 'glass-soft text-ink-2'}`}>
          <span className={`size-2 rounded-full ${p.disponible ? 'bg-teal' : 'bg-ink-2/50'}`} />
          {p.disponible ? 'Con hueco' : 'Al completo'}
        </span>
      </div>
      <h2 className={`relative leading-tight font-semibold ${formal ? 'mt-3 text-[15px]' : 'mt-4 text-lg'}`}>{p.nombre}</h2>
      <p className="relative text-sm text-ink-2">{p.rol}</p>
      <div className="relative mt-4 flex items-end justify-between">
        <div>
          <p className={formal ? 'etiqueta !text-[11px]' : 'text-xs font-medium text-ink-2'}>Esta semana</p>
          <DotNumber value={p.horasSemana} unit="h" size={formal ? 30 : 34} />
        </div>
        <div className="text-right">
          <p className={formal ? 'etiqueta !text-[11px]' : 'text-xs font-medium text-ink-2'}>Proyectos</p>
          <DotNumber value={proyectos.length} size={formal ? 30 : 34} />
        </div>
      </div>
      <div className={`relative mt-3 overflow-hidden rounded-[var(--r-bar)] bg-ink/8 ${formal ? 'h-1' : 'h-1.5'}`}>
        <div className="h-full rounded-[var(--r-bar)]" style={{ width: `${(p.horasSemana / 40) * 100}%`, background: nocturna ? 'var(--play-grad)' : 'linear-gradient(90deg, #5ED6D0, #0A7EA4)' }} />
      </div>
    </motion.article>
  );
}
