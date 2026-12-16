import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Bell, LayoutDashboard, Plus, SquareKanban, Users } from 'lucide-react';
import { useState } from 'react';
import { GradientBackdrop } from './components/GradientBackdrop';
import { FondoBruma, FondoNocturna } from './components/Fondos';
import { LensFilter } from './components/LensFilter';
import { Avatar, Logo } from './components/ui';
import { proyectos as inicial, yo, type Proyecto } from './data/mock';
import { useMedia, useRuta, type Ruta } from './lib/hooks';
import { spring } from './lib/springs';
import { bruma, ESTILOS, estilo, formal, nocturna, urlEstilo } from './lib/estilo';
import { params } from './lib/caps';
import { Resumen } from './screens/Resumen';
import { crearProyecto, Proyectos } from './screens/Proyectos';
import { Equipo } from './screens/Equipo';
import { Detalle } from './screens/Detalle';

const NAV = [
  { id: 'resumen', nombre: 'Resumen', Icon: LayoutDashboard },
  { id: 'proyectos', nombre: 'Proyectos', Icon: SquareKanban },
  { id: 'equipo', nombre: 'Equipo', Icon: Users },
] as const;

export function App() {
  const [ruta, ir] = useRuta();
  const [proyectos, setProyectos] = useState<Proyecto[]>(inicial);
  const movil = useMedia('(max-width: 767px)');
  const escritorio = useMedia('(min-width: 1024px)');
  const seleccionado = ruta.pantalla === 'proyectos' && ruta.proyectoId ? proyectos.find((p) => p.id === ruta.proyectoId) : undefined;

  const actualizar = (p: Proyecto) => setProyectos((ps) => ps.map((x) => (x.id === p.id ? p : x)));

  return (
    <MotionConfig reducedMotion="user">
      <LensFilter />
      {/* fondo fijo: hermano de todo el cristal, sin transform ni opacity intermedios (§11) */}
      <div className="fixed inset-0 -z-10">
        {bruma ? (
          <FondoBruma />
        ) : nocturna ? (
          <FondoNocturna />
        ) : formal ? (
          /* formal: el gradiente vive en la franja superior, más lento y tenue; abajo manda el blanco de lectura */
          <GradientBackdrop
            colors={['#D6F3F0', '#7FD8D4', '#BFEFEA', '#5BA9C9', '#9DBFE0']}
            speed={0.04}
            distortion={0.6}
            swirl={0.3}
            veil="linear-gradient(180deg, rgb(244 247 249 / .35) 0%, rgb(244 247 249 / .78) 34%, rgb(244 247 249 / .96) 62%, #F4F7F9 100%)"
          />
        ) : (
          <GradientBackdrop
            colors={['#BFEFEA', '#0FB5BA', '#5ED6D0', '#0A7EA4', '#1B4F8C']}
            speed={0.12}
            distortion={0.85}
            swirl={0.5}
            veil="linear-gradient(180deg, rgb(247 249 250 / .3), rgb(247 249 250 / .1) 50%, rgb(247 249 250 / .28))"
          />
        )}
      </div>

      {!movil && <Sidebar ruta={ruta} ir={ir} ancho={escritorio} />}
      {movil && <MobileHeader />}

      <main className="min-w-0 md:pl-[var(--nav-md)] lg:pl-[var(--nav-lg)]">
        <div className={`mx-auto w-full max-w-[1240px] px-4 md:px-8 md:pb-14 ${formal ? 'pt-4 pb-32 md:pt-7' : 'pt-3 pb-36 md:pt-8'}`}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={ruta.pantalla} exit={{ opacity: 0, transition: { duration: 0.14 } }}>
              {ruta.pantalla === 'resumen' && <Resumen proyectos={proyectos} abrir={(id) => ir({ pantalla: 'proyectos', proyectoId: id })} movil={movil} />}
              {ruta.pantalla === 'proyectos' && (
                <Proyectos proyectos={proyectos} setProyectos={setProyectos} seleccionado={seleccionado?.id} abrir={(id) => ir({ pantalla: 'proyectos', proyectoId: id })} movil={movil} escritorio={escritorio} />
              )}
              {ruta.pantalla === 'equipo' && <Equipo proyectos={proyectos} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {movil && (
        <BottomBar
          ruta={ruta}
          ir={ir}
          nuevo={() => {
            setProyectos((ps) => [crearProyecto(), ...ps]);
            ir({ pantalla: 'proyectos' });
          }}
        />
      )}

      <AnimatePresence>
        {seleccionado && <Detalle key={seleccionado.id} proyecto={seleccionado} actualizar={actualizar} cerrar={() => ir({ pantalla: 'proyectos' })} movil={movil} />}
      </AnimatePresence>

      {params.get('bar') !== '0' && <ConmutadorEstilo movil={movil} />}
    </MotionConfig>
  );
}

/** Conmutador de variante: herramienta de la demo, deliberadamente ajena al diseño (negro opaco, monoespaciado). */
function ConmutadorEstilo({ movil }: { movil: boolean }) {
  return (
    <div
      className="fixed left-3 z-[60] flex items-center gap-1 rounded-full bg-black p-1 font-mono text-[11px] text-white/60 shadow-[0_2px_8px_rgb(0_0_0/.3)]"
      style={{ bottom: movil ? (formal ? 'calc(76px + env(safe-area-inset-bottom))' : '96px') : 12 }}
      data-conmutador
    >
      {!movil && <span className="px-2">estilo</span>}
      {ESTILOS.map((e) => {
        const activo = e === estilo;
        return (
          <a key={e} href={urlEstilo(e)} onClick={(ev) => { ev.preventDefault(); location.href = urlEstilo(e); }} aria-current={activo ? 'true' : undefined} className={`rounded-full py-1 ${movil ? 'px-2' : 'px-2.5'} ${activo ? 'bg-white text-black' : 'hover:text-white'}`}>
            {e}
          </a>
        );
      })}
    </div>
  );
}

function Sidebar({ ruta, ir, ancho }: { ruta: Ruta; ir: (r: Ruta) => void; ancho: boolean }) {
  if (formal) return <SidebarFormal ruta={ruta} ir={ir} ancho={ancho} />;
  return (
    <aside className={`glass fixed top-4 bottom-4 left-4 z-30 flex flex-col rounded-[var(--r-shell)] ${ancho ? 'w-[248px] p-5' : 'w-[76px] items-center px-2 py-5'}`}>
      <div className={ancho ? 'px-1.5' : ''}>
        <Logo withName={ancho} size={ancho ? 36 : 40} />
      </div>
      <nav aria-label="Principal" className="mt-10 flex flex-col gap-1.5">
        {NAV.map(({ id, nombre, Icon }) => {
          const activo = ruta.pantalla === id;
          return (
            <motion.button
              key={id}
              onClick={() => ir({ pantalla: id })}
              whileTap={{ scale: 0.96 }}
              whileHover={{ x: ancho ? 2 : 0 }}
              transition={spring.snappy}
              aria-current={activo ? 'page' : undefined}
              aria-label={nombre}
              className={`btn-seg relative flex h-12 items-center rounded-[var(--r-ctl)] text-[15px] ${ancho ? 'gap-3 px-4' : 'w-12 justify-center'} ${activo ? 'font-semibold text-ink' : 'font-medium text-ink-2'}`}
            >
              {activo && (
                <motion.span
                  layoutId="nav-active"
                  transition={spring.snappy}
                  className="ui-activo absolute inset-0 rounded-[var(--r-ctl)]"
                />
              )}
              <Icon size={20} strokeWidth={1.8} className="relative" />
              {ancho && <span className="relative">{nombre}</span>}
              {activo && ancho && !nocturna && <span className="relative ml-auto size-1.5 rounded-full" style={{ background: 'var(--gold)' }} aria-hidden />}
            </motion.button>
          );
        })}
      </nav>
      <div className={`mt-auto flex items-center gap-3 ${ancho ? 'rounded-[var(--r-tile)] glass-soft p-2.5' : ''}`}>
        <Avatar persona={yo} size={ancho ? 38 : 44} />
        {ancho && (
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold">{yo.nombre}</span>
            <span className="block truncate text-xs text-ink-2">{yo.rol}</span>
          </span>
        )}
      </div>
    </aside>
  );
}

/** Formal: barra lateral anclada al borde (Mica), separador hairline, indicador dorado de 2 px en el activo. */
function SidebarFormal({ ruta, ir, ancho }: { ruta: Ruta; ir: (r: Ruta) => void; ancho: boolean }) {
  return (
    <aside className={`glass fixed inset-y-0 left-0 z-30 flex flex-col border-r border-[var(--hairline)] ${ancho ? 'w-[240px] px-3 py-4' : 'w-[64px] items-center px-2 py-4'}`}>
      <div className={ancho ? 'px-2' : ''}>
        <Logo withName={ancho} size={ancho ? 30 : 32} />
      </div>
      {ancho && <p className="etiqueta mt-8 px-3 !text-[11px]">Espacio de trabajo</p>}
      <nav aria-label="Principal" className={`flex flex-col gap-0.5 ${ancho ? 'mt-2' : 'mt-8'}`}>
        {NAV.map(({ id, nombre, Icon }) => {
          const activo = ruta.pantalla === id;
          return (
            <motion.button
              key={id}
              onClick={() => ir({ pantalla: id })}
              whileTap={{ scale: 0.98 }}
              transition={spring.snappy}
              aria-current={activo ? 'page' : undefined}
              aria-label={nombre}
              className={`relative flex h-9 items-center rounded-[var(--r-ctl)] text-[14px] transition-colors ${ancho ? 'gap-2.5 px-3' : 'w-10 justify-center'} ${activo ? 'font-medium text-ink' : 'text-ink-2 hover:bg-ink/[.04]'}`}
            >
              {activo && (
                <motion.span layoutId="nav-active" transition={spring.snappy} className="absolute inset-0 rounded-[var(--r-ctl)] bg-white shadow-[0_0_0_1px_rgb(11_37_64/.08),0_1px_2px_rgb(11_37_64/.06)]">
                  <span className="absolute top-2 bottom-2 left-0 w-[2px] rounded-[1px] bg-gold" aria-hidden />
                </motion.span>
              )}
              <Icon size={17} strokeWidth={1.75} className="relative" />
              {ancho && <span className="relative">{nombre}</span>}
            </motion.button>
          );
        })}
      </nav>
      <div className={`mt-auto flex items-center gap-2.5 ${ancho ? 'border-t border-[var(--hairline)] px-2 pt-3' : ''}`}>
        <Avatar persona={yo} size={ancho ? 30 : 32} ring={false} />
        {ancho && (
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[13px] font-medium">{yo.nombre}</span>
            <span className="block truncate text-xs text-ink-2">{yo.rol}</span>
          </span>
        )}
      </div>
    </aside>
  );
}

function MobileHeader() {
  /* nocturna: cabecera sin cristal que se va con el scroll (como la referencia); ahorra un backdrop-filter */
  if (nocturna)
    return (
      <header className="relative z-30 flex h-16 items-center justify-between px-4 pt-2">
        <Logo size={32} />
        <div className="flex items-center gap-2">
          <motion.button whileTap={{ scale: 0.92 }} aria-label="Avisos" className="glass-flat relative grid size-11 place-items-center rounded-full text-ink">
            <Bell size={19} strokeWidth={1.8} />
            <span className="absolute top-2.5 right-3 size-2 rounded-full ring-2 ring-[#0B101B]" style={{ background: 'var(--play-grad)' }} />
          </motion.button>
          <Avatar persona={yo} size={40} />
        </div>
      </header>
    );
  if (formal)
    return (
      <header className="glass sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--hairline)] pr-2 pl-4">
        <Logo size={28} />
        <div className="flex items-center gap-1">
          <motion.button whileTap={{ scale: 0.98 }} aria-label="Avisos" className="relative grid size-11 place-items-center rounded-[var(--r-ctl)] text-ink">
            <Bell size={18} strokeWidth={1.75} />
            <span className="absolute top-3 right-3 size-1.5 rounded-full bg-ocean" />
          </motion.button>
          <Avatar persona={yo} size={30} ring={false} />
        </div>
      </header>
    );
  return (
    <header className="sticky top-0 z-30 px-3 pt-3">
      <div className="glass flex h-14 items-center justify-between rounded-[var(--r-ctl)] pr-1.5 pl-3">
        <Logo size={32} />
        <div className="flex items-center gap-1">
          <motion.button whileTap={{ scale: 0.96 }} aria-label="Avisos" className="relative grid size-11 place-items-center rounded-[var(--r-ctl)] text-ink">
            <Bell size={20} strokeWidth={1.8} />
            <span className="absolute top-2.5 right-3 size-2 rounded-full bg-ocean ring-2 ring-white" />
          </motion.button>
          <Avatar persona={yo} size={36} />
        </div>
      </div>
    </header>
  );
}

function BottomBar({ ruta, ir, nuevo }: { ruta: Ruta; ir: (r: Ruta) => void; nuevo: () => void }) {
  if (nocturna) return <BottomBarNocturna ruta={ruta} ir={ir} nuevo={nuevo} />;
  if (formal)
    return (
      <nav aria-label="Principal" className="glass fixed inset-x-0 bottom-0 z-30 flex border-t border-[var(--hairline)] pb-[env(safe-area-inset-bottom)]">
        {NAV.map(({ id, nombre, Icon }) => {
          const activo = ruta.pantalla === id;
          return (
            <motion.button
              key={id}
              onClick={() => ir({ pantalla: id })}
              whileTap={{ scale: 0.98 }}
              transition={spring.snappy}
              aria-current={activo ? 'page' : undefined}
              className={`relative flex h-[60px] flex-1 flex-col items-center justify-center gap-1 text-[11px] ${activo ? 'font-medium text-ink' : 'text-ink-2'}`}
            >
              {activo && <motion.span layoutId="tab-active" transition={spring.snappy} className="absolute inset-x-6 top-0 h-[2px] bg-gold" />}
              <Icon size={18} strokeWidth={1.75} />
              <span>{nombre}</span>
            </motion.button>
          );
        })}
      </nav>
    );
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-[max(16px,env(safe-area-inset-bottom))] z-30 mx-auto flex w-fit gap-1 rounded-[var(--r-ctl)] p-1.5 glass">
      {NAV.map(({ id, nombre, Icon }) => {
        const activo = ruta.pantalla === id;
        return (
          <motion.button
            key={id}
            onClick={() => ir({ pantalla: id })}
            whileTap={{ scale: 0.96 }}
            transition={spring.snappy}
            aria-current={activo ? 'page' : undefined}
            className={`btn-seg relative flex h-14 w-[92px] flex-col items-center justify-center gap-0.5 rounded-[var(--r-ctl)] text-[11px] ${activo ? 'font-semibold text-ink' : 'font-medium text-ink-2'}`}
          >
            {activo && <motion.span layoutId="tab-active" transition={spring.snappy} className="ui-activo absolute inset-0 rounded-[var(--r-ctl)]" />}
            <Icon size={21} strokeWidth={1.8} className="relative" />
            <span className="relative">{nombre}</span>
          </motion.button>
        );
      })}
    </nav>
  );
}

/** Nocturna: barra flotante de cristal con 4 iconos (sin texto); el activo lleva un disco claro y "+" va en degradado. */
function BottomBarNocturna({ ruta, ir, nuevo }: { ruta: Ruta; ir: (r: Ruta) => void; nuevo: () => void }) {
  const item = (id: (typeof NAV)[number]['id']) => {
    const { nombre, Icon } = NAV.find((n) => n.id === id)!;
    const activo = ruta.pantalla === id;
    return (
      <motion.button
        key={id}
        onClick={() => ir({ pantalla: id })}
        whileTap={{ scale: 0.9 }}
        transition={spring.snappy}
        aria-current={activo ? 'page' : undefined}
        aria-label={nombre}
        className={`relative grid size-12 place-items-center rounded-full ${activo ? 'text-[#070A12]' : 'text-ink-2'}`}
      >
        {activo && <motion.span layoutId="tab-active" transition={spring.snappy} className="absolute inset-0 rounded-full bg-[#EEF3F9] shadow-[0_4px_14px_rgb(0_0_0/.4)]" />}
        <Icon size={21} strokeWidth={1.9} className="relative" />
      </motion.button>
    );
  };
  return (
    <nav aria-label="Principal" className="glass fixed inset-x-0 bottom-[max(16px,env(safe-area-inset-bottom))] z-30 mx-auto flex w-fit items-center gap-2 rounded-full p-1.5">
      {item('resumen')}
      {item('proyectos')}
      <motion.button onClick={nuevo} whileTap={{ scale: 0.9 }} transition={spring.snappy} aria-label="Nuevo proyecto" className="boton-play size-12">
        <Plus size={22} strokeWidth={2.2} />
      </motion.button>
      {item('equipo')}
    </nav>
  );
}
