// Builds the small files the site serves (repo root) from the readable ones in src/.
//   npm ci && npm run build     write them
//   npm run check               fail if a served file does not match src/
// Every .html and .js file in src/ is minified to the same name in the root. Nothing else is touched
// (games/, fonts/, sw.js, and the libraries that already come small).
// Names at the top level of a script are kept: the scripts on the page share them.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { minify } from 'terser';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

// Scripts lifted out of index.html into a file of their own (<id>.js in the root), found by their id.
//   here:   loads at the same spot in the page, so everything still runs in the same order
//   later:  loads once the page is up. `stub` holds its place until then
//   opened: loads the first time it is used. `stub` is what loads it (ppLoad), `before` runs just ahead of the real code
// The build stops if one of them is missing, so a renamed script cannot slip back in unnoticed.
const SPLIT = {
  'pp-widgets': { when: 'here' },
  'pp-mp4-muxer': { when: 'later', stub: 'var Mp4Muxer={};' },
  'pp-tutorial': { when: 'later' },
  'pp-imgedit': {
    when: 'opened',
    before: 'delete window.PPImageEdit;',
    stub: `(()=>{let p;const load=()=>p||(p=new Promise((ok,no)=>{const s=document.createElement('script');s.src='@@SRC@@';s.onload=ok;` +
      `s.onerror=()=>{p=null;s.remove();no(new Error('The picture editor could not be loaded.'))};document.head.append(s)}));` +
      `window.PPImageEdit={open:(...a)=>load().then(()=>window.PPImageEdit.open(...a)),toDataURL:b=>load().then(()=>window.PPImageEdit.toDataURL(b)),isOpen:()=>false}})();`,
  },
};
const checkOnly = process.argv.includes('--check');

// ascii_only off keeps emoji and accents as they are; inline_script writes </script> safely inside a page
// Results are kept in node_modules/.cache, by the code, this file and the package versions, so only changed scripts are redone.
const CACHE = path.join(ROOT, 'node_modules', '.cache', 'minify');
const TOOLS = ['tools/minify.mjs', 'package-lock.json'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('');
async function js(code, name) {
  const file = path.join(CACHE, crypto.createHash('sha256').update(TOOLS).update(code).digest('hex'));
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  const r = await minify({ [name]: code }, {
    ecma: 2020, toplevel: false, keep_fnames: false,
    compress: { passes: 3, toplevel: false }, mangle: { toplevel: false },
    format: { comments: false, ascii_only: false, inline_script: true },
  });
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(file, r.code);
  return r.code;
}

function css(code, name) {
  return esbuild.transformSync(code, { loader: 'css', minify: true, charset: 'utf8', legalComments: 'none', sourcefile: name }).code.trim();
}

// Scripts and styles go through their minifier, <pre> and <textarea> stay as they are, comments go, and indentation
// shrinks to one line break (never to nothing: a space between two inline elements shows on screen).
async function html(text, name, extra) {
  const re = /<!--[\s\S]*?-->|<(script|style|pre|textarea)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  const squeeze = s => s.replace(/[ \t]*\r?\n\s*/g, '\n');
  let out = '', at = 0, m;
  const put = s => { out += s; };
  while ((m = re.exec(text))) {
    put(squeeze(text.slice(at, m.index)));
    at = m.index + m[0].length;
    if (m[0].startsWith('<!--')) continue;
    const tag = m[1].toLowerCase(), attrs = m[2], body = m[3];
    const type = (/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs) || [])[1];
    const line = `${name}:${text.slice(0, m.index).split('\n').length}`;
    let b = body;
    if (tag === 'style' && body.trim()) b = css(body, line);
    else if (tag === 'script' && body.trim() && (!type || /^(text|application)\/javascript$/i.test(type))) {
      b = await js(body, line);
      const id = (/\bid\s*=\s*"([^"]+)"/.exec(attrs) || [])[1], sp = extra && Object.hasOwn(SPLIT, id) && SPLIT[id];
      if (sp) {
        const code = (sp.before || '') + b + '\n', file = id + '.js';
        extra[file] = { out: code, from: Buffer.byteLength(body) };
        // ?v= changes with the code, so a browser never pairs a new page with an old copy of the file
        const src = `./${file}?v=${crypto.createHash('sha256').update(code).digest('hex').slice(0, 10)}`;
        if (sp.when !== 'opened') put((sp.stub ? `<script>${sp.stub}</script>` : '') + `<script id="${id}" src="${src}"${sp.when === 'later' ? ' defer' : ''}></script>`);
        else put(`<script>${sp.stub.replace('@@SRC@@', src)}</script>`);
        continue;
      }
    }
    put(`<${m[1]}${attrs}>${b}</${m[1]}>`);
  }
  put(squeeze(text.slice(at)));
  return out.replace(/\n{2,}(?=<)/g, '\n');
}

const kb = n => (n / 1024).toFixed(0).padStart(6) + ' KB';
let stale = 0, a = 0, b = 0, bz = 0;
function emit(f, from, out) {
  const to = path.join(ROOT, f), size = Buffer.byteLength(out), z = zlib.gzipSync(out, { level: 9 }).length;
  a += from; b += size; bz += z;
  if (checkOnly) {
    if (!fs.existsSync(to) || fs.readFileSync(to, 'utf8') !== out) { stale++; console.log(`${f} does not match src/. Run: npm run build`); }
  } else {
    fs.writeFileSync(to, out);
    console.log(`${f.padEnd(26)}${kb(from)} ->${kb(size)}  (download ${kb(z).trim()})`);
  }
}
for (const f of fs.readdirSync(SRC).filter(f => /\.(html|js)$/.test(f)).sort()) {
  const text = fs.readFileSync(path.join(SRC, f), 'utf8'), extra = f === 'index.html' ? {} : null;
  const out = (f.endsWith('.html') ? await html(text, f, extra) : await js(text, f)) + '\n';
  let from = Buffer.byteLength(text);
  if (extra) {
    const gone = Object.keys(SPLIT).filter(id => !extra[id + '.js']);
    if (gone.length) throw new Error('index.html has no script with id: ' + gone.join(', '));
    for (const [n, e] of Object.entries(extra)) { emit(n, e.from, e.out); from -= e.from; }
  }
  emit(f, from, out);
}
if (checkOnly) { if (stale) process.exit(1); console.log('All served files match src/.'); }
else console.log(`${'Total'.padEnd(26)}${kb(a)} ->${kb(b)}  (download ${kb(bz).trim()})`);
