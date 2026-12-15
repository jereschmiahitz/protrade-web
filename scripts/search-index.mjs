// Builds the site search index: dist/<site>/search-index.json, read by the search box in site.js.
// Run by scripts/build.sh after the files are copied. Plain Node, no packages.
// One entry per page, plus one per section that has an id and a heading (features rows, trades,
// pricing sections) and one per FAQ question, so a search can jump straight to the right spot.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.argv[2];
if (!root) { console.error('Usage: node scripts/search-index.mjs dist/<site>'); process.exit(1); }

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const SKIP_IDS = /^(main|menu|t-|p-|g-)/;   // the page itself, the menu, tab buttons/panels, trade group wrappers
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rarr: '→', larr: '←', middot: '·', times: '×', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };

const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e.toLowerCase()] ?? m));
const text = html => decode(html
  .replace(/<(script|style|template|svg)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<\/?(b|i|em|strong|code|abbr)\b[^>]*>/gi, '')   // inline: no space ("<b>Add</b>." stays "Add.")
  .replace(/<[^>]+>/g, ' '))
  .replace(/\s+/g, ' ').trim();
const first = (html, re) => { const m = html.match(re); return m ? text(m[1]) : ''; };
const cut = (s, n) => s.length > n ? s.slice(0, n).replace(/\s\S*$/, '') : s;

// Elements that carry an id, with their inner HTML (simple tag matching; the site's HTML is hand-written and tidy).
function sections(html) {
  const out = [], stack = [], re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  let m;
  while ((m = re.exec(html))) {
    const [all, close, tag0, attrs] = m, tag = tag0.toLowerCase();
    if (VOID.has(tag) || attrs.endsWith('/')) continue;
    if (!close) {
      const id = (attrs.match(/\bid="([^"]+)"/) || [])[1];
      stack.push({ tag, id, start: m.index + all.length });
    } else {
      let i = stack.length - 1;
      while (i >= 0 && stack[i].tag !== tag) i--;
      if (i < 0) continue;
      const el = stack[i]; stack.length = i;
      if (el.id) out.push({ id: el.id, html: html.slice(el.start, m.index) });
    }
  }
  return out;
}

function files(dir) {
  return readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === 'shared' ? [] : files(p);
    return f.endsWith('.html') && f !== '404.html' ? [p] : [];
  });
}

const entries = [];
for (const file of files(root).sort()) {
  const html = readFileSync(file, 'utf8');
  if (/<meta name="robots" content="[^"]*noindex/i.test(html)) continue;
  let url = '/' + relative(root, file).replace(/\\/g, '/').replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
  // Leave out what every page repeats: the closing "Questions?" box, "More guides" links, breadcrumbs.
  const main = (html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [, html])[1]
    .replace(/<section class="last"[\s\S]*?<\/section>/gi, '')
    .replace(/<div class="gnext"[\s\S]*?<\/div>/gi, '')
    .replace(/<nav class="crumbs"[\s\S]*?<\/nav>/gi, '');
  const h1 = first(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const short = url === '/' ? 'Home' : first(html, /<title>([\s\S]*?)<\/title>/i).replace(/\s*·\s*ProTrade.*$/, '');
  const desc = decode((html.match(/<meta name="description" content="([^"]*)"/i) || [, ''])[1]);
  const guide = url.startsWith('/guides/') && url !== '/guides/';
  const kind = guide ? 'Guide' : 'Page';
  // Guides are named by their title; other pages by their menu name, with the big heading as the summary.
  const page = { u: url, t: guide ? h1 : short, k: kind, d: guide ? desc : (h1 && h1 !== short ? h1.replace(/[.!?]?$/, '. ') : '') + desc, h: '', x: '' };
  // Heading words count more than body words.
  page.h = [...main.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi)].map(h => text(h[1])).join(' · ');
  page.x = cut(text(main.replace(/<header class="phead"[\s\S]*?<\/header>/i, '')), guide ? 2500 : 6000);
  if (guide) { const meta = [...(html.match(/<p class="gmeta">([\s\S]*?)<\/p>/i) || [, ''])[1].matchAll(/<span>([\s\S]*?)<\/span>/g)].map(x => text(x[1]).replace(/^⏱\s*/, '')).join(' · '); if (meta) page.m = meta; }
  entries.push(page);

  if (guide || url === '/guides/') continue;
  for (const s of sections(main)) {
    if (SKIP_IDS.test(s.id)) continue;
    const h = first(s.html, /<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/i);
    if (!h) continue;
    const body = s.html.replace(/<h[23]\b[^>]*>[\s\S]*?<\/h[23]>/i, '');   // the heading is already the title
    entries.push({ u: url + '#' + s.id, t: h, k: short, d: '', h: '', x: cut(text(body), 1200) });
  }
  for (const q of main.matchAll(/<details\b[^>]*>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/gi)) {
    const sec = sections(main).find(s => /<details/.test(s.html) && !SKIP_IDS.test(s.id) && s.html.includes(q[0]));
    entries.push({ u: url + (sec ? '#' + sec.id : ''), t: text(q[1]), k: 'Question', d: '', h: '', x: cut(text(q[2]), 800) });
  }
}

// Shorter keys, no empty fields.
for (const e of entries) for (const k of Object.keys(e)) if (e[k] === '') delete e[k];
writeFileSync(join(root, 'search-index.json'), JSON.stringify(entries));
console.log(`Search index: ${entries.length} entries`);
