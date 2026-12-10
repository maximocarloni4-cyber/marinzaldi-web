// Copia los partials (header/footer) dentro de cada página HTML de la raíz,
// entre los marcadores <!-- @partial:NOMBRE --> y <!-- /@partial:NOMBRE -->.
// En WordPress estos bloques pasan a ser header.php y footer.php.
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

export function syncPartial(html, name, content) {
  const open = `<!-- @partial:${name} -->`;
  const close = `<!-- /@partial:${name} -->`;
  const start = html.indexOf(open);
  const end = html.indexOf(close, start + open.length);
  if (start === -1 || end === -1) return html;
  return html.slice(0, start + open.length) + '\n' + content + '\n' + html.slice(end);
}

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const partials = {};
  for (const name of ['header', 'footer']) {
    partials[name] = (await readFile(path.join(root, 'partials', `${name}.html`), 'utf8')).trim();
  }
  const pages = (await readdir(root)).filter((f) => f.endsWith('.html'));
  for (const file of pages) {
    const full = path.join(root, file);
    const before = await readFile(full, 'utf8');
    let after = before;
    for (const [name, content] of Object.entries(partials)) after = syncPartial(after, name, content);
    if (after !== before) await writeFile(full, after);
    console.log(`${after !== before ? 'actualizado' : 'sin cambios'}  ${file}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => { console.error(err); process.exit(1); });
}
