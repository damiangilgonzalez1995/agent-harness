import { motion } from 'motion/react';
import { ArrowRight, Menu } from 'lucide-react';
import { useState } from 'react';
import { GradientBackdrop } from '../components/GradientBackdrop';
import { HaloLogo } from '../components/HaloLogo';
import { enter, spring } from '../lib/springs';

const PILLS = ['Respirar', 'Dormir', 'Foco'];

export function Editorial() {
  const [pill, setPill] = useState(0);
  let k = 0;
  return (
    <div className="light absolute inset-0" style={{ background: 'var(--canvas)', color: '#0B0C10' }}>
      <div className="scroll">
        <div className="px-5 pt-14 pb-28">
          <header className="flex items-center justify-between">
            <HaloLogo dark />
            <span className="text-[12px] font-medium tracking-[.08em] text-black/55 uppercase">Diario · nº 12</span>
            <button aria-label="Menú" className="grid size-11 place-items-center rounded-full"><Menu size={22} strokeWidth={1.6} /></button>
          </header>

          <motion.h1 {...enter(k++)} className="mt-5 text-[40px] leading-[1.06] font-light tracking-[-0.03em]">
            Escucha <span className="font-medium">cómo</span> respira{' '}
            <span className="inline-chip">tu casa</span> de noche, y deja que el{' '}
            <span className="font-medium">silencio</span>{' '}
            <span className="inline-chip" style={{ background: 'var(--grad-dusk)' }}>8 min</span> haga el resto.
          </motion.h1>

          {/* recortes en elipse y óvalo */}
          <div className="relative mt-6 h-[186px]">
            <motion.figure {...enter(k++)} className="grain absolute top-0 left-0 m-0 h-[132px] w-[212px] rounded-[50%]" style={{ background: 'radial-gradient(60% 70% at 30% 35%, #FFB020, transparent 70%), radial-gradient(70% 80% at 80% 70%, #E5195E, transparent 70%), linear-gradient(120deg, #FF7A45, #C0185A)' }}>
              <span className="absolute inset-0 rounded-[50%]" style={{ background: 'radial-gradient(40% 30% at 35% 30%, rgb(255 255 255 / .45), transparent 70%)', filter: 'blur(4px)' }} />
            </motion.figure>
            <motion.figure {...enter(k++)} className="grain absolute top-[14px] right-2 m-0 h-[172px] w-[112px] rounded-[50%]" style={{ background: 'radial-gradient(70% 50% at 50% 25%, #FFC9A8, transparent 70%), radial-gradient(80% 60% at 40% 85%, #E5195E, transparent 75%), linear-gradient(180deg, #FF8E6B, #B3164F)' }}>
              <span className="absolute inset-x-[30%] top-[18%] h-[22%] rounded-full" style={{ background: 'rgb(255 255 255 / .35)', filter: 'blur(8px)' }} />
            </motion.figure>
            <figcaption className="absolute bottom-0 left-1 max-w-[190px] text-[12px] leading-snug text-black/60">
              Dos formas, un mismo calor: así suena la hora azul cuando apagas la pantalla.
            </figcaption>
          </div>

          {/* bloque de gradiente con píldoras de cristal */}
          <motion.section {...enter(k++)} className="relative mt-5 h-[188px] overflow-hidden rounded-[32px]" aria-label="Elige un tema">
            <GradientBackdrop colors={['#FF7A45', '#E5195E', '#FFB020', '#C0185A']} speed={0.15} distortion={1} swirl={0.6} veil="linear-gradient(to top, rgb(40 0 20 / .3), transparent 60%)" />
            <div className="absolute inset-x-5 top-5 text-white">
              <span className="block text-[12px] font-medium tracking-[.08em] uppercase opacity-85">Esta semana</span>
              <span className="mt-1 block text-[24px] leading-tight font-light tracking-[-0.02em]">¿Qué necesitas<br />escuchar hoy?</span>
            </div>
            <div className="absolute inset-x-4 bottom-4 flex gap-2" role="radiogroup" aria-label="Tema">
              {PILLS.map((p, i) => (
                <motion.button
                  key={p}
                  role="radio"
                  aria-checked={pill === i}
                  onClick={() => setPill(i)}
                  whileTap={{ scale: 0.96 }}
                  transition={spring.snappy}
                  className={`glass glass-pill h-11 flex-1 text-[14px] font-medium ${pill === i ? 'text-[#2a0716]' : 'text-white'}`}
                  style={{
                    background: pill === i ? 'rgb(255 255 255 / .92)' : 'linear-gradient(135deg, rgb(255 255 255 / .34), rgb(255 255 255 / .1))',
                    WebkitBackdropFilter: 'blur(18px) saturate(120%)',
                    backdropFilter: 'blur(18px) saturate(120%)',
                    boxShadow: 'inset 0 1px 0 rgb(255 255 255 / .55), inset 0 -1px 0 rgb(0 0 0 / .12), 0 6px 18px rgb(80 0 30 / .22)',
                  }}
                >
                  {p}
                </motion.button>
              ))}
            </div>
          </motion.section>
        </div>
      </div>

      {/* píldora de navegación blanca */}
      <motion.a
        {...enter(k++)}
        href="#"
        onClick={(e) => e.preventDefault()}
        className="absolute bottom-5 left-1/2 flex h-14 -translate-x-1/2 items-center gap-4 rounded-full bg-white pr-1.5 pl-5 text-[13px] font-medium whitespace-nowrap shadow-[0_10px_30px_rgb(0_0_0/.12),0_1px_0_rgb(0_0_0/.04)]"
      >
        Siguiente lectura
        <span className="grid size-11 place-items-center rounded-full bg-[#0B0C10] text-white"><ArrowRight size={18} /></span>
      </motion.a>
    </div>
  );
}
