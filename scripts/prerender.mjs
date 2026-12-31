// Escribe la portada, las guías y las páginas legales como HTML ya armado, para que
// Google y las vistas previas lean el contenido sin ejecutar la app. También hace
// sitemap.xml. Corre después de "vite build" (ver package.json).
//
// dist/index.html queda como está: es la base de las tiendas y del panel. La portada
// se guarda en dist/inicio.html y la entrega functions/[[path]].js.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const out = 'node_modules/.tmp/prerender.mjs';
await mkdir('node_modules/.tmp', { recursive: true });
await build({
  entryPoints: ['src/prerender.tsx'], outfile: out, bundle: true, platform: 'node', format: 'esm', jsx: 'automatic',
  packages: 'external', loader: { '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' },
});
const { renderAll, sitemap } = await import(pathToFileURL(out).href);

const shell = await readFile('dist/index.html', 'utf8');
if (!shell.includes('<div id="root"></div>')) throw new Error('Cambió index.html: no encuentro <div id="root"></div>.');
for (const page of renderAll()) {
  if (page.html.length < 1500) throw new Error(`La página ${page.file} salió casi vacía.`);
  const html = shell
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '')
    .replace('</head>', () => `  ${page.head}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${page.html}</div>`);
  await writeFile(`dist/${page.file}`, html);
}
await writeFile('dist/sitemap.xml', sitemap());
console.log('Páginas listas para buscadores.');
