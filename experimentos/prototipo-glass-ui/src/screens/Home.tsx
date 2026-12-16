import { motion } from 'motion/react';
import { ArrowUpRight, Bell, Compass, Home as HomeIcon, Play, Search, BarChart3, User } from 'lucide-react';
import { useState } from 'react';
import { GradientBackdrop } from '../components/GradientBackdrop';
import { HaloLogo } from '../components/HaloLogo';
import { enter, spring } from '../lib/springs';

const CHIPS = ['Todo', 'Dormir', 'Meditar', 'Foco', 'Respirar', 'Paisajes'];

// "Fotos" hechas con capas de gradiente: cada tarjeta, su atmósfera.
const TOPICS = [
  { title: 'Dormir', sub: '24 sesiones', bg: 'radial-gradient(70% 60% at 30% 20%, #4B5BD6 0%, transparent 70%), radial-gradient(60% 60% at 80% 70%, #1B1F4A 0%, transparent 70%), linear-gradient(160deg, #20264F, #0E1022)' },
  { title: 'Foco', sub: '18 sesiones', bg: 'radial-gradient(60% 55% at 70% 25%, #E8A13A 0%, transparent 70%), radial-gradient(70% 60% at 20% 80%, #7A3B1E 0%, transparent 70%), linear-gradient(160deg, #5A2E17, #1A0F0A)' },
  { title: 'Calma', sub: '31 sesiones', bg: 'radial-gradient(60% 60% at 25% 30%, #3FA98F 0%, transparent 70%), radial-gradient(60% 60% at 85% 75%, #1D4E5E 0%, transparent 70%), linear-gradient(160deg, #164441, #0A1A1C)' },
  { title: 'Energía', sub: '12 sesiones', bg: 'radial-gradient(60% 55% at 75% 30%, #E0457B 0%, transparent 70%), radial-gradient(70% 60% at 20% 75%, #5B2A7A 0%, transparent 70%), linear-gradient(160deg, #4A1B45, #170A16)' },
];

const QUICK = [
  { title: 'Tres respiraciones', sub: 'Respirar · 3 min', thumb: 'linear-gradient(140deg, #3FA98F, #1D4E5E)' },
  { title: 'Bajar el ruido', sub: 'Meditar · 7 min', thumb: 'linear-gradient(140deg, #4B5BD6, #20264F)' },
  { title: 'Lluvia en el patio', sub: 'Paisajes · 20 min', thumb: 'linear-gradient(140deg, #8E7BB5, #2D2440)' },
];

const TABS = [
  { id: 'home', icon: HomeIcon, label: 'Inicio' },
  { id: 'explore', icon: Compass, label: 'Explorar' },
  { id: 'stats', icon: BarChart3, label: 'Progreso' },
  { id: 'me', icon: User, label: 'Perfil' },
];

export function Home() {
  const [chip, setChip] = useState(0);
  const [tab, setTab] = useState('home');
  let k = 0;
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: 'var(--bg-0)' }} />
      <GradientBackdrop colors={['#0B0C10', '#1E1A33', '#2A1B3A', '#14161B']} speed={0.05} grain={false} style={{ opacity: 0.9 }} />

      <div className="scroll">
        <div className="px-5 pt-14 pb-32">
          {/* cabecera */}
          <header className="flex items-center justify-between">
            <HaloLogo />
            <div className="flex gap-2.5">
              <motion.button {...enter(k++)} whileTap={{ scale: 0.92 }} className="glass glass-pill grid size-11 place-items-center" aria-label="Avisos (2 nuevos)">
                <Bell size={19} strokeWidth={1.6} />
                <span className="absolute top-2.5 right-3 size-2 rounded-full" style={{ background: '#FF5C8A' }} />
              </motion.button>
              <motion.button {...enter(k++)} whileTap={{ scale: 0.92 }} className="glass glass-pill grid size-11 place-items-center overflow-hidden" aria-label="Tu perfil">
                <span className="grid size-8 place-items-center rounded-full text-[13px] font-medium" style={{ background: 'linear-gradient(140deg, #8E7BB5, #3B2F8F)' }}>A</span>
              </motion.button>
            </div>
          </header>

          <h1 className="mt-7 text-[34px] leading-[1.08] font-light tracking-[-0.02em]">
            Buenas noches,<br /><span className="text-[var(--ink-dim)]">Alba</span>
          </h1>

          {/* buscador */}
          <motion.label {...enter(k++)} className="glass-flat glass-pill mt-5 flex h-12 items-center gap-3 px-4.5 text-[15px]">
            <Search size={18} strokeWidth={1.6} className="opacity-60" />
            <input placeholder="Busca una sesión, un sonido…" className="w-full bg-transparent outline-none placeholder:text-white/45" aria-label="Buscar" />
          </motion.label>

          {/* chips */}
          <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5" style={{ scrollSnapType: 'x proximity', scrollPaddingInline: 20 }} role="tablist" aria-label="Filtrar por tema">
            {CHIPS.map((c, i) => (
              <motion.button
                key={c}
                role="tab"
                aria-selected={chip === i}
                onClick={() => setChip(i)}
                whileTap={{ scale: 0.96 }}
                transition={spring.snappy}
                className={`relative h-10 shrink-0 rounded-full px-4.5 text-[14px] ${chip === i ? 'font-medium text-white' : 'glass-flat text-white/75'}`}
                style={{ scrollSnapAlign: 'start' }}
              >
                {chip === i && (
                  <motion.span layoutId="chip-active" transition={spring.snappy} className="absolute inset-0 rounded-full" style={{ background: 'var(--grad-sun)', boxShadow: 'inset 0 1px 0 rgb(255 255 255 / .35)' }} />
                )}
                <span className="relative">{c}</span>
              </motion.button>
            ))}
          </div>

          {/* rejilla de temas */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            {TOPICS.map((t) => (
              <motion.button
                key={t.title}
                {...enter(k++)}
                whileTap={{ scale: 0.97 }}
                className="grain relative aspect-[1/0.92] rounded-[20px] text-left"
                style={{ background: t.bg }}
              >
                <span className="absolute -right-6 -top-6 size-24 rounded-full opacity-40" style={{ background: 'radial-gradient(circle, rgb(255 255 255 / .5), transparent 65%)', filter: 'blur(6px)' }} />
                <span className="absolute inset-0 rounded-[20px]" style={{ background: 'linear-gradient(to top, rgb(0 0 0 / .65), transparent 60%)' }} />
                <span className="absolute inset-0 rounded-[20px]" style={{ boxShadow: 'inset 0 0 0 1px rgb(255 255 255 / .1)' }} />
                <span className="absolute bottom-3.5 left-4 z-[2]">
                  <span className="block text-[17px] font-medium tracking-[-0.01em]">{t.title}</span>
                  <span className="block text-[12px] text-white/70">{t.sub}</span>
                </span>
              </motion.button>
            ))}
          </div>

          {/* rápido */}
          <div className="mt-7 flex items-baseline justify-between">
            <h2 className="text-[20px] font-light tracking-[-0.01em]">Rápido</h2>
            <button className="text-[13px] text-white/60">Ver todo</button>
          </div>
          <ul className="mt-3 flex flex-col gap-1">
            {QUICK.map((q) => (
              <motion.li key={q.title} {...enter(k++)} className="flex items-center gap-3.5 py-2">
                <span className="grain size-13 shrink-0 rounded-[14px]" style={{ background: q.thumb }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{q.title}</span>
                  <span className="block text-[13px] text-[var(--ink-dim)]">{q.sub}</span>
                </span>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  transition={spring.snappy}
                  aria-label={`Reproducir ${q.title}`}
                  className="grid size-11 place-items-center rounded-full"
                  style={{ background: 'var(--grad-sun)', boxShadow: 'inset 0 1px 0 rgb(255 255 255 / .4), 0 6px 16px rgb(255 92 138 / .3)' }}
                >
                  <Play size={16} fill="#fff" strokeWidth={0} className="ml-0.5" />
                </motion.button>
              </motion.li>
            ))}
          </ul>

          {/* banner pastel */}
          <motion.a {...enter(k++)} href="#" onClick={(e) => e.preventDefault()} className="glass glass-card mt-6 flex items-center gap-4 overflow-hidden p-5 text-[#1b1530]" style={{ borderRadius: 28 }}>
            <span aria-hidden className="absolute inset-0" style={{ background: 'var(--grad-pastel)', opacity: 0.92 }} />
            <span aria-hidden className="absolute -right-10 -bottom-14 size-40 rounded-full" style={{ background: 'radial-gradient(circle, rgb(255 255 255 / .6), transparent 65%)' }} />
            <span className="relative flex-1">
              <span className="block text-[12px] font-medium tracking-[.06em] uppercase opacity-70">Nuevo</span>
              <span className="mt-1 block text-[19px] leading-tight font-normal tracking-[-0.01em]">Siete noches para dormir mejor</span>
            </span>
            <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-[#1b1530] text-white">
              <ArrowUpRight size={18} />
            </span>
          </motion.a>
        </div>
      </div>

      {/* barra inferior flotante */}
      <nav aria-label="Principal" className="glass glass-pill absolute bottom-4 left-1/2 flex h-16 w-[72%] -translate-x-1/2 items-center justify-around px-2">
        {TABS.map(({ id, icon: Icon, label }) => (
          <button key={id} onClick={() => setTab(id)} aria-label={label} aria-current={tab === id ? 'page' : undefined} className="relative grid size-12 place-items-center rounded-full">
            {tab === id && (
              <motion.span layoutId="tab-active" transition={spring.snappy} className="absolute inset-0 rounded-full" style={{ background: 'rgb(255 255 255 / .2)', boxShadow: 'inset 0 1px 0 rgb(255 255 255 / .4), inset 0 0 0 1px rgb(255 255 255 / .18)' }} />
            )}
            <Icon size={22} strokeWidth={1.6} className={`relative ${tab === id ? 'text-white' : 'text-white/60'}`} />
          </button>
        ))}
      </nav>
    </>
  );
}
