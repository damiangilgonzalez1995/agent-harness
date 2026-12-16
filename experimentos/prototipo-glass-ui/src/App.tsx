import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { params } from './lib/caps';
import { Home } from './screens/Home';
import { Player } from './screens/Player';
import { Dashboard } from './screens/Dashboard';
import { Editorial } from './screens/Editorial';

const VARIANTS = [
  { key: 'A', label: 'Inicio', C: Home },
  { key: 'B', label: 'Reproductor', C: Player },
  { key: 'C', label: 'Métricas', C: Dashboard },
  { key: 'D', label: 'Editorial', C: Editorial },
] as const;

function initial() {
  const v = (params.get('variant') ?? 'A').toUpperCase();
  return Math.max(0, VARIANTS.findIndex((x) => x.key === v));
}

export function App() {
  const [i, setI] = useState(initial);
  const go = (d: number) => setI((p) => (p + d + VARIANTS.length) % VARIANTS.length);

  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set('variant', VARIANTS[i].key);
    history.replaceState(null, '', url);
  }, [i]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const V = VARIANTS[i];
  return (
    <MotionConfig reducedMotion="user">
      {params.get('bar') !== '0' && (
        <nav className="switcher" aria-label="Variantes del prototipo">
          <button onClick={() => go(-1)} aria-label="Variante anterior"><ChevronLeft size={18} /></button>
          <span aria-live="polite">{V.key} — {V.label}</span>
          <button onClick={() => go(1)} aria-label="Variante siguiente"><ChevronRight size={18} /></button>
        </nav>
      )}
      <div className="stage">
        <div className="phone">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={V.key}
              className="screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <V.C />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
