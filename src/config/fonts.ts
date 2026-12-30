/** Tipografías disponibles. Se descargan de Google Fonts solo las que usa cada tienda. */
export interface FontDef {
  label: string;
  family: string;
  google: string; // vacío = ya viene cargada en index.html
  kind: 'titulo' | 'texto' | 'ambas';
}

const F = (label: string, name: string, weights: string, kind: FontDef['kind'], fallback = 'sans-serif'): FontDef => ({
  label,
  family: `'${name}', ${fallback}`,
  google: `family=${name.replace(/ /g, '+')}${weights ? `:wght@${weights}` : ''}`,
  kind,
});

export const FONT_LIST: Record<string, FontDef> = {
  poppins: { label: 'Poppins', family: "'Poppins', sans-serif", google: '', kind: 'ambas' },
  inter: { label: 'Inter', family: "'Inter', sans-serif", google: '', kind: 'texto' },
  bodoni: F('Bodoni', 'Bodoni Moda', '400;500;600;700', 'titulo', 'serif'),
  playfair: F('Playfair', 'Playfair Display', '500;700;900', 'titulo', 'serif'),
  cormorant: F('Cormorant', 'Cormorant Garamond', '500;600;700', 'titulo', 'serif'),
  newsreader: F('Newsreader', 'Newsreader', '400;500;600;700', 'ambas', 'serif'),
  marcellus: F('Marcellus', 'Marcellus', '', 'titulo', 'serif'),
  bitter: F('Bitter', 'Bitter', '500;600;700;800', 'titulo', 'serif'),
  bricolage: F('Bricolage', 'Bricolage Grotesque', '500;600;700;800', 'titulo'),
  schibsted: F('Schibsted', 'Schibsted Grotesk', '500;600;700;800', 'titulo'),
  sora: F('Sora', 'Sora', '400;500;600;700', 'titulo'),
  syne: F('Syne', 'Syne', '500;600;700;800', 'titulo'),
  anton: F('Anton', 'Anton', '', 'titulo'),
  'archivo-black': F('Archivo Black', 'Archivo Black', '', 'titulo'),
  fredoka: F('Fredoka', 'Fredoka', '500;600;700', 'titulo'),
  instrument: F('Instrument', 'Instrument Sans', '400;500;600;700', 'ambas'),
  jost: F('Jost', 'Jost', '400;500;600;700', 'texto'),
  figtree: F('Figtree', 'Figtree', '400;500;600;700', 'ambas'),
  mulish: F('Mulish', 'Mulish', '400;500;600;700', 'texto'),
  franklin: F('Franklin', 'Libre Franklin', '400;500;600;700', 'texto'),
  lato: F('Lato', 'Lato', '400;700', 'texto'),
  montserrat: F('Montserrat', 'Montserrat', '400;500;600;700', 'texto'),
  archivo: F('Archivo', 'Archivo', '400;500;600;700', 'texto'),
  nunito: F('Nunito', 'Nunito', '400;600;700', 'texto'),
  karla: F('Karla', 'Karla', '400;500;700', 'texto'),
  work: F('Work Sans', 'Work Sans', '400;500;600;700', 'texto'),
};

const loaded = new Set<string>();

export function loadFonts(keys: string[]) {
  const families = keys.filter((k) => FONT_LIST[k]?.google && !loaded.has(k));
  if (families.length === 0) return;
  families.forEach((k) => loaded.add(k));
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${Array.from(new Set(families)).map((k) => FONT_LIST[k].google).join('&')}&display=swap`;
  document.head.appendChild(link);
}

export function fontFamily(key: string): string {
  return (FONT_LIST[key] || FONT_LIST.poppins).family;
}
