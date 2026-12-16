import { motion } from 'motion/react';
import { useId } from 'react';
import { api, type Id, type Persona } from '../data/mock';
import { spring } from '../lib/springs';
import { formal } from '../lib/estilo';
import { DotNumber } from './DotNumber';

/** Logo de Nácar Estudio: concha/onda en azules con un único punto dorado. */
export function Logo({ size = 34, withName = true }: { size?: number; withName?: boolean }) {
  const id = useId();
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
        <defs>
          <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5ED6D0" />
            <stop offset=".55" stopColor="#0A7EA4" />
            <stop offset="1" stopColor="#1B4F8C" />
          </linearGradient>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#C9A24A" />
            <stop offset="1" stopColor="#E9CF86" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="38" height="38" rx={formal ? 9 : 13} fill={`url(#${id}a)`} />
        <path d="M8 26c4-7 8-7 12 0s8 7 12 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        <path d="M8 18c4-7 8-7 12 0s8 7 12 0" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
        <circle cx="29.5" cy="10.5" r="3.6" fill={`url(#${id}g)`} />
      </svg>
      {withName && (
        <span className="leading-none">
          <span className={`block font-semibold tracking-[-0.02em] text-ink ${formal ? 'text-[15px]' : 'text-[17px]'}`}>Nácar</span>
          <span className={`block pt-0.5 font-medium tracking-[0.14em] text-ink-2 uppercase ${formal ? 'text-[10px]' : 'text-[11px]'}`}>estudio</span>
        </span>
      )}
    </span>
  );
}

export function Avatar({ persona, size = 36, ring = true }: { persona: Persona; size?: number; ring?: boolean }) {
  return (
    <span
      title={persona.nombre}
      className="inline-grid shrink-0 place-items-center rounded-full font-semibold text-white"
      style={{
        width: size, height: size, fontSize: size * 0.36,
        background: `linear-gradient(135deg, ${persona.tono[0]}, ${persona.tono[1]})`,
        boxShadow: ring ? (formal ? '0 0 0 2px var(--avatar-ring)' : '0 0 0 2px var(--avatar-ring), 0 4px 10px rgb(16 64 110 / .18)') : undefined,
        textShadow: '0 1px 2px rgb(11 37 64 / .35)',
      }}
    >
      {persona.iniciales}
    </span>
  );
}

/** Avatares apilados que se separan al pasar por encima. */
export function AvatarStack({ ids, size = 34, max = 4 }: { ids: Id[]; size?: number; max?: number }) {
  const shown = ids.slice(0, max);
  return (
    <motion.span className="inline-flex items-center" initial="rest" animate="rest" whileHover="open" aria-label={`Equipo: ${ids.map((i) => api.persona(i).nombre).join(', ')}`} role="img">
      {shown.map((id, i) => (
        <motion.span
          key={id}
          variants={{ rest: { x: 0 }, open: { x: i * (size * 0.3) } }}
          transition={spring.snappy}
          style={{ marginLeft: i === 0 ? 0 : -size * 0.16, zIndex: shown.length - i }}
        >
          <Avatar persona={api.persona(id)} size={size} />
        </motion.span>
      ))}
      {ids.length > max && (
        <motion.span variants={{ rest: { x: 0 }, open: { x: max * size * 0.3 } }} transition={spring.snappy} className="ml-1 text-xs font-medium text-ink-2">
          +{ids.length - max}
        </motion.span>
      )}
    </motion.span>
  );
}

/** Anillo de progreso dorado que se dibuja con muelle. */
export function ProgressRing({ value, size = 132, stroke: s0 = 12 }: { value: number; size?: number; stroke?: number }) {
  const id = useId();
  const stroke = formal ? Math.round(s0 * 0.55) : s0;
  const r = (size - stroke) / 2;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`Progreso ${Math.round(value * 100)} %`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#C9A24A" />
            <stop offset=".6" stopColor="#E9CF86" />
            <stop offset="1" stopColor="#C9A24A" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: 'var(--track)' }} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id}r)`} strokeWidth={stroke} strokeLinecap={formal ? 'butt' : 'round'}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.max(0.001, value) }}
          transition={formal ? { ...spring.soft, stiffness: 120, damping: 22, delay: 0.2 } : { type: 'spring', stiffness: 60, damping: 16, delay: 0.25 }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-ink" aria-hidden>
        <DotNumber value={Math.round(value * 100)} unit="%" size={size * (formal ? 0.3 : 0.27)} />
      </span>
    </div>
  );
}

export function Chip({ children }: { children: React.ReactNode }) {
  return <span className="glass-soft inline-flex items-center rounded-[var(--r-chip)] px-2.5 py-1 text-[11px] font-medium text-ink-2">{children}</span>;
}
