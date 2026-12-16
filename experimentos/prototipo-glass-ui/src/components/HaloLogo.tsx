export function HaloLogo({ size = 28, dark = false }: { size?: number; dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden
        style={{
          width: size, height: size, borderRadius: '50%',
          background: 'radial-gradient(circle at 50% 50%, transparent 38%, transparent 39%), conic-gradient(from 200deg, #FFB020, #FF5C8A, #8B5CF6, #FFB020)',
          WebkitMask: 'radial-gradient(circle, transparent 34%, #000 36%)',
          mask: 'radial-gradient(circle, transparent 34%, #000 36%)',
        }}
      />
      <span style={{ fontWeight: 500, fontSize: size * 0.68, letterSpacing: '-0.02em', color: dark ? '#0B0C10' : 'var(--ink)' }}>halo</span>
    </span>
  );
}
