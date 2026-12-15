// Cambia package.json.version y ejecuta npm run versionar antes de publicar.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const version = JSON.parse(readFileSync(root+'package.json','utf8')).version;
if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Versión inválida en package.json');
const dirs = ['js','games','css','tests','tools'];
const files = ['index.html',...dirs.flatMap(dir=>readdirSync(root+dir,{recursive:true})
  .filter(f=>/\.(?:m?js|css)$/.test(f)&&f!=='versionar.mjs').map(f=>dir+'/'+f))];
const check = process.argv.includes('--check');
let differences = 0;
for (const file of files) {
  const previous = readFileSync(root+file,'utf8');
  // Solo las versiones de las rutas locales; no toca el SDK de Firebase ni datos.
  const next = previous.replace(/\?v=\d+(?:\.\d+){1,3}/g,'?v='+version);
  if (previous !== next) {
    differences++;
    if (check) console.error('Versión distinta: '+file);
    else writeFileSync(root+file,next);
  }
  if (/\?v=\$\{/.test(previous)) throw Error('Versión dinámica no unificada: '+file);
}
if (check && differences) process.exitCode=1;
else console.log(check?'Versiones consistentes: '+version:'Versión '+version+' · '+differences+' archivo(s) actualizado(s).');

// La primera sección del historial es la fuente del resumen de publicación.
const historial = readFileSync(root + 'CHANGELOG.md', 'utf8');
const ultima = historial.split(/^## /m)[1]?.trim();
if (!ultima?.startsWith(version + ' — ')) throw Error('Falta la versión ' + version + ' en CHANGELOG.md');
const notas = ultima.split('\n').filter(linea => linea.startsWith('- ')).slice(0, 4);
if (!notas.length) throw Error('Añade las novedades como viñetas en CHANGELOG.md');
const archivo = root + 'README.md';
const actual = readFileSync(archivo, 'utf8');
const marca = '<!-- novedades -->';
const partes = actual.split(marca);
if (partes.length !== 2) throw Error('Se necesita una sola marca de novedades en README.md');
const nuevo = partes[0] + marca + '\n## Novedades de la versión ' + version + '\n\n' + notas.join('\n') + '\n';
if (actual !== nuevo) {
  if (check) throw Error('Resumen desactualizado. Ejecuta npm run versionar');
  writeFileSync(archivo, nuevo);
}
