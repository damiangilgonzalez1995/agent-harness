import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DotNumber } from '../components/DotNumber';
import { GradientBackdrop } from '../components/GradientBackdrop';
import { LensFilter } from '../components/LensFilter';
import { seeded } from '../lib/caps';
import { enter, spring } from '../lib/springs';

const DAYS = [
  { s: 'S', name: 'domingo' }, { s: 'M', name: 'lunes' }, { s: 'T', name: 'martes' }, { s: 'W', name: 'miércoles' },
  { s: 'T', name: 'jueves' }, { s: 'F', name: 'viernes' }, { s: 'S', name: 'sábado' },
];

type Day = { mu: number; sigma: number; amp: number; listen: number; pulse: number; sleep: number; calm: number };

function week(offset: number): Day[] {
  const r = seeded(1000 + offset * 17);
  return DAYS.map(() => ({
    mu: 0.35 + r() * 0.45,
    sigma: 0.09 + r() * 0.08,
    amp: 0.45 + r() * 0.5,
    listen: Math.round(18 + r() * 40),
    pulse: Math.round(58 + r() * 14),
    sleep: Math.round((6 + r() * 2.4) * 10) / 10,
    calm: Math.round(55 + r() * 40),
  }));
}

const W = 300, H = 196, BASE = 174, TOP = 18, N = 40;
function bell(d: Day) {
  const pts = Array.from({ length: N + 1 }, (_, i) => {
    const x = i / N;
    const y = d.amp * Math.exp(-((x - d.mu) ** 2) / (2 * d.sigma ** 2)) + 0.04 * Math.sin(x * 9);
    return [x * W, BASE - Math.max(0, y) * (BASE - TOP)] as const;
  });
  // Catmull-Rom → Bézier cúbica: misma cantidad de números siempre, así Motion puede interpolar `d`.
  let line = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(N, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    line += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  const peak = { x: d.mu * W, y: BASE - d.amp * (BASE - TOP) - 0.04 * Math.sin(d.mu * 9) * (BASE - TOP) };
  return { line, area: `${line} L ${W} ${BASE} L 0 ${BASE} Z`, peak };
}

const hhmm = (x: number) => {
  const m = Math.round((6 + x * 18) * 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};

function delta(a: number, b: number) {
  return Math.round(((a - b) / b) * 100);
}

export function Dashboard() {
  const [offset, setOffset] = useState(0);
  const [day, setDay] = useState(3);
  const data = useMemo(() => week(offset), [offset]);
  const d = data[day];
  const prev = data[(day + 6) % 7];
  const { line, area, peak } = bell(d);
  const start = new Date(2026, 10, 15 + offset * 7);
  const end = new Date(start); end.setDate(start.getDate() + 6);
  const f = (x: Date) => x.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');

  const metrics = [
    { label: 'Escucha', value: d.listen, unit: 'min', unitLabel: 'minutos', tint: 'var(--grad-ember)', delta: delta(d.listen, prev.listen) },
    { label: 'Pulso', value: d.pulse, unit: 'lpm', unitLabel: 'latidos por minuto', tint: 'var(--grad-aqua)', delta: delta(d.pulse, prev.pulse) },
    { label: 'Sueño', value: d.sleep, decimals: 1, unit: 'h', unitLabel: 'horas', tint: 'var(--grad-dusk)', delta: delta(d.sleep, prev.sleep) },
    { label: 'Calma', value: d.calm, unit: '%', unitLabel: 'por ciento', tint: 'var(--grad-sun)', delta: delta(d.calm, prev.calm) },
  ];
  let k = 0;

  return (
    <>
      <LensFilter />
      <GradientBackdrop
        colors={['#FF7A45', '#E5195E', '#FF5C8A', '#FFB020']}
        speed={0.12}
        distortion={1}
        swirl={0.5}
        veil="linear-gradient(to bottom, rgb(40 0 20 / .18), rgb(40 0 20 / .05) 45%, rgb(40 0 20 / .25))"
      />
      <div className="scroll">
        <div className="px-5 pt-14 pb-10">
          <header className="flex items-end justify-between">
            <div>
              <span className="block text-[12px] font-medium tracking-[.08em] text-white/80 uppercase">Tu ritmo</span>
              <h1 className="text-[34px] leading-[1.08] font-light tracking-[-0.02em]">Semana tranquila</h1>
            </div>
          </header>

          {/* tarjeta grande */}
          <motion.section {...enter(k++)} className="glass glass-card mt-5 px-5 pt-4 pb-3" style={{ background: "linear-gradient(135deg, rgb(255 255 255 / .16), rgb(255 255 255 / .02)), rgb(70 0 30 / .22)" }} aria-label="Escucha diaria">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="block text-[12px] text-white/75">Pico de escucha</span>
                <span className="block text-[22px] font-light tracking-[-0.01em] tabular-nums">{hhmm(d.mu)}</span>
              </div>
              <div className="glass-flat glass-pill flex h-9 items-center text-[12px]">
                <button onClick={() => setOffset((o) => o - 1)} aria-label="Semana anterior" className="grid h-9 w-8 place-items-center rounded-full"><ChevronLeft size={15} /></button>
                <span className="px-0.5 whitespace-nowrap tabular-nums">{f(start)} – {f(end)}</span>
                <button onClick={() => setOffset((o) => o + 1)} aria-label="Semana siguiente" className="grid h-9 w-8 place-items-center rounded-full"><ChevronRight size={15} /></button>
              </div>
            </div>

            <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 block w-full overflow-visible" role="img" aria-label={`Escucha del ${DAYS[day].name}: máximo a las ${hhmm(d.mu)}, ${d.listen} minutos en total`}>
              <defs>
                <linearGradient id="bell-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity=".38" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0, 1 / 3, 2 / 3, 1].map((x) => (
                <text key={x} x={x * W} y={H - 2} fill="rgb(255 255 255 / .6)" fontSize="10" textAnchor={x === 0 ? 'start' : x === 1 ? 'end' : 'middle'}>
                  {Math.round(6 + x * 18)}h
                </text>
              ))}
              <line x1="0" x2={W} y1={BASE} y2={BASE} stroke="rgb(255 255 255 / .2)" />
              <motion.path animate={{ d: area }} initial={false} transition={spring.heavy} fill="url(#bell-fill)" />
              <motion.path animate={{ d: line }} initial={false} transition={spring.heavy} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
              <motion.line animate={{ x1: peak.x, x2: peak.x, y1: peak.y }} initial={false} transition={spring.soft} y2={BASE} stroke="#fff" strokeOpacity=".8" strokeWidth="1.5" strokeDasharray="2 4" strokeLinecap="round" />
              <motion.circle animate={{ cx: peak.x, cy: peak.y }} initial={false} transition={spring.soft} r="10" fill="rgb(255 255 255 / .25)" stroke="#fff" strokeWidth="2" />
              <motion.circle animate={{ cx: peak.x, cy: peak.y }} initial={false} transition={spring.soft} r="4" fill="#fff" />
            </svg>

            <div className="mt-1 flex justify-between" role="radiogroup" aria-label="Día de la semana">
              {DAYS.map((x, i) => (
                <button
                  key={i}
                  role="radio"
                  aria-checked={day === i}
                  aria-label={x.name}
                  onClick={() => setDay(i)}
                  className="relative grid size-11 place-items-center rounded-full"
                >
                  {day === i ? (
                    <motion.span layoutId="day-active" transition={spring.snappy} className="absolute inset-[4px] rounded-full bg-white shadow-[0_4px_12px_rgb(0_0_0/.2)]" />
                  ) : (
                    <span className="absolute inset-[4px] rounded-full border border-[var(--glass-edge)]" />
                  )}
                  <span className={`relative text-[13px] font-medium ${day === i ? 'text-[#1a0a12]' : 'text-white/85'}`}>{x.s}</span>
                </button>
              ))}
            </div>
          </motion.section>

          {/* píldoras de métrica */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            {metrics.map((m) => (
              <motion.button key={m.label} {...enter(k++)} whileTap={{ scale: 0.96 }} className="metric-pill" style={{ ['--tint' as string]: m.tint }}>
                <span className="top">
                  <span className="label">{m.label}</span>
                  <span className="delta" aria-label={`${m.delta >= 0 ? 'sube' : 'baja'} ${Math.abs(m.delta)} % frente al día anterior`}>
                    {m.delta >= 0 ? '↑' : '↓'} {Math.abs(m.delta)}%
                  </span>
                </span>
                <DotNumber value={m.value} decimals={m.decimals} unit={m.unit} unitLabel={m.unitLabel} size={38} />
              </motion.button>
            ))}

            {/* celda final con lente */}
            <motion.div
              {...enter(k++)}
              className="glass glass-pill col-span-2 flex h-[76px] items-center justify-between overflow-hidden pr-2 pl-6"
              style={{ backgroundImage: 'repeating-linear-gradient(115deg, rgb(255 255 255 / .16) 0 2px, transparent 2px 9px), linear-gradient(135deg, rgb(255 255 255 / .18), rgb(255 255 255 / .04))' }}
            >
              <span>
                <span className="block text-[15px] font-medium">Añadir un registro</span>
                <span className="block text-[12px] text-white/75">Agua, ánimo, una nota…</span>
              </span>
              <motion.button
                className="lens grid size-[60px] place-items-center"
                whileTap={{ scale: 1.12 }}
                transition={spring.snappy}
                aria-label="Añadir un registro"
              >
                <Plus size={26} strokeWidth={1.8} />
              </motion.button>
            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
}
