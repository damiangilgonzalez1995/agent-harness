import { useEffect, useState, useSyncExternalStore } from 'react';

export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => matchMedia(query).matches,
  );
}

export type Ruta = { pantalla: 'resumen' | 'proyectos' | 'equipo'; proyectoId?: string };

function leer(): Ruta {
  const [, a, b] = location.hash.replace(/^#/, '').split('/');
  if (a === 'proyectos') return { pantalla: 'proyectos', proyectoId: b || undefined };
  if (a === 'equipo') return { pantalla: 'equipo' };
  return { pantalla: 'resumen' };
}

/** Navegación interna por hash (#/resumen, #/proyectos, #/proyectos/p3, #/equipo). */
export function useRuta(): [Ruta, (r: Ruta) => void] {
  const [ruta, setRuta] = useState(leer);
  useEffect(() => {
    const on = () => setRuta(leer());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const ir = (r: Ruta) => {
    location.hash = `/${r.pantalla}${r.proyectoId ? '/' + r.proyectoId : ''}`;
  };
  return [ruta, ir];
}
