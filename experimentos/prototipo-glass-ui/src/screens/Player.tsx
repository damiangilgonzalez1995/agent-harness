import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Download, Heart, Mic, MoonStar, MoreHorizontal, Pause, Play, RotateCcw, RotateCw, Share } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GradientBackdrop } from '../components/GradientBackdrop';
import { seeded } from '../lib/caps';
import { enter, spring } from '../lib/springs';

const DURATION = 12 * 60 + 30;
const BARS = 70;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function Waveform({ progress, onSeek }: { progress: number; onSeek: (p: number) => void }) {
  const peaks = useMemo(() => {
    const r = seeded(42);
    return Array.from({ length: BARS }, (_, i) => {
      const env = 0.45 + 0.55 * Math.sin((i / BARS) * Math.PI) ** 0.6;
      return Math.max(0.12, env * (0.35 + 0.65 * r()));
    });
  }, []);
  const ref = useRef<HTMLDivElement>(null);
  const seekFrom = (clientX: number) => {
    const b = ref.current!.getBoundingClientRect();
    onSeek(Math.min(1, Math.max(0, (clientX - b.left) / b.width)));
  };
  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Posición de la sesión"
      aria-valuemin={0}
      aria-valuemax={DURATION}
      aria-valuenow={Math.round(progress * DURATION)}
      aria-valuetext={`${mmss(progress * DURATION)} de ${mmss(DURATION)}`}
      onPointerDown={(e) => { seekFrom(e.clientX); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
      onPointerMove={(e) => e.buttons === 1 && seekFrom(e.clientX)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onSeek(Math.min(1, progress + 0.02));
        if (e.key === 'ArrowLeft') onSeek(Math.max(0, progress - 0.02));
      }}
      className="relative flex h-16 cursor-pointer touch-none items-center justify-between rounded-lg"
    >
      {peaks.map((p, i) => (
        <span
          key={i}
          className="w-[2.5px] rounded-full bg-white"
          style={{ height: `${p * 100}%`, opacity: i / BARS < progress ? 1 : 0.35, transition: 'opacity .15s' }}
        />
      ))}
      <span aria-hidden className="absolute -top-1 -bottom-1 w-[2px] rounded-full bg-white" style={{ left: `${progress * 100}%`, boxShadow: '0 0 10px rgb(255 255 255 / .8)' }} />
    </div>
  );
}

export function Player() {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0.38);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      // acelerado ×8 para que se note en el prototipo
      setProgress((p) => (p >= 1 ? 0 : p + ((t - last) / 1000) * 8 / DURATION));
      last = t;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const actions = [
    { icon: Heart, label: liked ? 'Quitar de favoritos' : 'Añadir a favoritos', on: () => setLiked((v) => !v), active: liked },
    { icon: Download, label: 'Descargar' },
    { icon: MoonStar, label: 'Temporizador' },
    { icon: Share, label: 'Compartir' },
  ];
  let k = 0;

  return (
    <>
      <GradientBackdrop
        colors={['#1E5BFF', '#7A4DD8', '#C0509A', '#E5195E']}
        speed={0.25}
        distortion={0.9}
        swirl={0.7}
        veil="linear-gradient(to bottom, rgb(0 0 0 / .12), rgb(0 0 0 / .05) 40%, rgb(0 0 0 / .42))"
      />
      <div className="scroll">
        <div className="flex min-h-full flex-col px-5 pt-14 pb-8">
          <div className="flex items-center justify-between">
            <button aria-label="Cerrar reproductor" className="grid size-11 place-items-center rounded-full"><ChevronDown size={24} strokeWidth={1.6} /></button>
            <div className="text-center leading-tight">
              <span className="block text-[11px] font-medium tracking-[.08em] text-white/70 uppercase">Reproduciendo de</span>
              <span className="block text-[13px] font-medium">Dormir</span>
            </div>
            <button aria-label="Más opciones" className="grid size-11 place-items-center rounded-full"><MoreHorizontal size={22} strokeWidth={1.6} /></button>
          </div>

          {/* portada */}
          <motion.div {...enter(k++)} className="grain relative mx-auto mt-5 size-[216px] rounded-[32px]" style={{ background: 'radial-gradient(80% 70% at 30% 20%, #3E7BFF, transparent 70%), radial-gradient(70% 70% at 80% 85%, #FF3D6E, transparent 70%), linear-gradient(160deg, #2A3FCC, #8A2F8F)', boxShadow: '0 24px 60px rgb(20 0 60 / .45), inset 0 0 0 1px rgb(255 255 255 / .2)' }}>
            <span className="absolute top-1/2 left-1/2 size-28 -translate-1/2 rounded-full" style={{ boxShadow: 'inset 0 0 0 1px rgb(255 255 255 / .45), 0 0 0 18px rgb(255 255 255 / .06), 0 0 0 19px rgb(255 255 255 / .22), 0 0 0 40px rgb(255 255 255 / .04)', background: 'radial-gradient(circle at 35% 30%, rgb(255 255 255 / .55), rgb(255 255 255 / 0) 60%)' }} />
          </motion.div>

          <motion.h1 {...enter(k++)} className="mt-7 text-center text-[34px] leading-[1.08] font-light tracking-[-0.02em]">
            Marea lenta<br />antes de dormir
          </motion.h1>

          <div className="mt-5 flex justify-center gap-2.5">
            <motion.button {...enter(k++)} whileTap={{ scale: 0.96 }} className="glass glass-pill flex h-11 items-center gap-2 pr-4 pl-1.5 text-[13px]">
              <span className="grid size-8 place-items-center rounded-full text-[12px] font-medium" style={{ background: 'rgb(255 255 255 / .25)' }}>LO</span>
              Lena Ortiz
            </motion.button>
            <motion.button {...enter(k++)} whileTap={{ scale: 0.96 }} className="glass glass-pill flex h-11 items-center gap-2 pr-4 pl-1.5 text-[13px]">
              <span className="grid size-8 place-items-center rounded-full" style={{ background: 'rgb(255 255 255 / .25)' }}><Mic size={15} /></span>
              Narra Iker Sol
            </motion.button>
          </div>

          <div className="mt-5 flex justify-center gap-6">
            {actions.map(({ icon: Icon, label, on, active }) => (
              <motion.button key={label} whileTap={{ scale: 0.88 }} transition={spring.snappy} onClick={on} aria-label={label} aria-pressed={on ? !!active : undefined} className="grid size-11 place-items-center rounded-full">
                <Icon size={21} strokeWidth={1.6} fill={active ? '#fff' : 'none'} />
              </motion.button>
            ))}
          </div>

          <div className="mt-auto pt-4">
            <Waveform progress={progress} onSeek={setProgress} />
            <div className="mt-2 flex justify-between text-[12px] text-white/75 tabular-nums">
              <span>{mmss(progress * DURATION)}</span>
              <span>-{mmss((1 - progress) * DURATION)}</span>
            </div>

            <div className="mt-3 flex items-center justify-center gap-9">
              <button aria-label="Retroceder 15 segundos" onClick={() => setProgress((p) => Math.max(0, p - 15 / DURATION))} className="grid size-12 place-items-center rounded-full">
                <RotateCcw size={24} strokeWidth={1.5} />
              </button>
              <motion.button
                whileTap={{ scale: 0.92 }}
                transition={spring.snappy}
                onClick={() => setPlaying((v) => !v)}
                aria-label={playing ? 'Pausar' : 'Reproducir'}
                className="relative grid size-[76px] place-items-center overflow-hidden rounded-full"
                style={{ background: 'var(--grad-sun)', boxShadow: 'inset 0 1px 0 rgb(255 255 255 / .45), 0 14px 34px rgb(255 92 138 / .4)' }}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={playing ? 'pause' : 'play'}
                    initial={{ opacity: 0, scale: 0.5, rotate: -90 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.5, rotate: 90 }}
                    transition={spring.snappy}
                    className="grid place-items-center"
                  >
                    {playing ? <Pause size={28} fill="#fff" strokeWidth={0} /> : <Play size={28} fill="#fff" strokeWidth={0} className="ml-1" />}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
              <button aria-label="Avanzar 15 segundos" onClick={() => setProgress((p) => Math.min(1, p + 15 / DURATION))} className="grid size-12 place-items-center rounded-full">
                <RotateCw size={24} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
