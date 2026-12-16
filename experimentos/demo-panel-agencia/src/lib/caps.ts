export const params = new URLSearchParams(location.search);

export function hasWebGL2(): boolean {
  if (params.get('nogl') === '1') return false;
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/** backdrop-filter: url(#svg) solo funciona en Chromium (Safari y Firefox lo ignoran o lo rompen). */
export function supportsSvgBackdrop(): boolean {
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
  if (brands) return brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand));
  return /Chrome\//.test(navigator.userAgent); // Chrome, Edge, Opera; Chrome en iOS es CriOS (WebKit)
}

/** PRNG con semilla fija (mulberry32). */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
