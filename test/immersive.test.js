import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SECTIONS, newSection } from '../shared/sections.js';
import { toGrid, NESTS } from '../shared/grid.js';
import { cleanDoc, makeCtx, renderPage } from '../shared/render.js';
import { WORLD_FIELDS } from '../shared/world.js';
import { buildStatic } from '../shared/static.js';
import { TEMPLATES } from '../shared/templates.js';
import { MARKS } from '../shared/util.js';
import { toneHex } from '../shared/theme.js';
import { customFonts } from '../shared/render.js';
import { addFiles } from '../web/fontfiles.js';

import { execFileSync } from 'node:child_process';
test('the scripts that sites load are valid', () => { for (const f of ['immerse.js', 'site.js', 'extras.js', 'preview.js', 'live.js']) execFileSync(process.execPath, ['--check', new URL('../runtime/' + f, import.meta.url).pathname], { stdio: 'pipe' }); });

const SCENES = Object.keys(SECTIONS).filter((k) => SECTIONS[k].scene);
const doc = (sections, world) => cleanDoc({ title: 'T', world, pages: [{ id: 'home1', title: 'Home', sections }] });
const html = (d, o) => renderPage(makeCtx({ doc: d, page: d.pages[0], ...o }));
const js = fs.readFileSync(new URL('../runtime/immerse.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../runtime/immerse.css', import.meta.url), 'utf8');

test('a page without scenes or immersive settings loads none of it', () => {
  const h = html(doc([newSection('text')])); assert.doesNotMatch(h, /immerse\.|x-live|x-gate|imm'/);
});
test('every scene renders in each layout, on the page and in the editor, and has code to run it', () => {
  assert.equal(SCENES.length, 28);
  for (const t of SCENES) for (const [v] of SECTIONS[t].variants || [['']]) for (const edit of [false, true]) {
    const h = html(doc([toGrid(newSection(t, v ? { variant: v } : {}))]), { edit });
    assert.match(h, /immerse\.js/, t); assert.doesNotMatch(h, /undefined|NaN|\[object/, `${t} ${v}`);
    assert.match(js, new RegExp(`\\nS\\.${t} = `), t); assert.ok(!NESTS.includes(t));
  }
});
test('every choice in the 3D originals has something behind it', () => {
  const v = (t) => SECTIONS[t].variants.map(([k]) => k);
  for (const k of [...v('globe'), 'torch', 'lamps', 'open', ...v('city'), 'sand', 'snow', 'soil', 'theme']) assert.match(js, new RegExp(`[ {]${k}: `), k);
  const h = html(doc([toGrid(newSection('popup', { items: SECTIONS.theatre.fields.find((f) => f.key === 'items').fields[0].options.filter(([k]) => k !== 'picture').map(([back]) => ({ title: back, back, front: back })) }))])); assert.doesNotMatch(h, /undefined|NaN/); assert.equal((h.match(/class="x-spr"/g) || []).length, 10);
});
test('words with a drawn mark: drawn in place, plain everywhere else, and nothing else gets through', () => {
  const d = doc([newSection('text', { heading: 'We are {circle:loud} <b>and</b>\n{wave:x', body: '<p><span class="ul ul-wave evil" onclick="x">a</span><span class="tc-ff00aa ul-nope">b</span><span class="tc-javascript">c</span></p>' })]), h = html(d);
  assert.match(h, /<span class="ul ul-circle">loud<\/span> &lt;b&gt;/); assert.match(h, /\{wave:x/); assert.match(h, /<span class="ul ul-wave">a<\/span><span class="tc-ff00aa" style="color:#ff00aa">b<\/span>c/); assert.doesNotMatch(h, /evil|onclick|nope/);
  const k = html(doc([newSection('shards', { items: [{ title: '{box:Boxed}', media: 'demo:arch' }, { title: 'Two', media: 'demo:arch' }] })])); assert.match(k, /<\/span> Boxed<\/button>/);
  const css = fs.readFileSync(new URL('../runtime/site.js', import.meta.url), 'utf8'); for (const [m] of MARKS) if (m !== 'circle') assert.ok(css.includes(`'${m}'`), m); // The circle is what is left.
});
test('colors in elements: palette names, shades, extra colors and hex, and nothing else', () => {
  const t = cleanDoc({ theme: { accent: '#ff0000', x1: '#00ff00' } }).theme;
  assert.equal(toneHex(t, 'accent'), '#ff0000'); assert.equal(toneHex(t, 'x1'), '#00ff00'); assert.equal(toneHex(t, 'x2'), '#ff0000'); assert.notEqual(toneHex(t, 'accent-l'), toneHex(t, 'accent-d'));
  const h = html(cleanDoc({ theme: { x1: '#00ff00' }, pages: [{ id: 'home1', title: 'H', sections: [newSection('deck', { items: [{ title: 'a', tone: '#123456' }, { title: 'b', tone: 'x1' }, { title: 'c', tone: '"><script>' }] })] }] }));
  assert.match(h, /xd-own" style="--i:0;--cb:#123456;/); assert.match(h, /--cb:#00ff00;/); assert.match(h, /xd-tint" style="--i:2;"/); assert.doesNotMatch(h, /<script>"/);
});
test('text formats and uploaded font families reach the stylesheet', () => {
  const d = cleanDoc({ theme: { fmtH: 'zbi', fmtB: 'b', heading: 'c:abcd1234' }, fonts: [{ name: 'Mine', media: 'abcd1234', files: [{ media: 'abcd1234', w: 400 }, { media: 'bold1234', w: 712, i: 1 }, { media: '"}x' }] }], pages: [{ id: 'home1', title: 'H', sections: [] }] });
  assert.equal(d.theme.fmtH, 'bi'); assert.deepEqual(d.fonts[0].files, [{ media: 'abcd1234', w: 400, i: false }, { media: 'bold1234', w: 700, i: true }]);
  const h = customFonts({ doc: d, media: (id) => ({ src: () => '/m/' + id }) }); assert.match(h, /font-weight:400}/); assert.match(h, /font-weight:700;font-style:italic}/);
  const css = html(d); assert.match(css, /--hw:700/); assert.match(css, /\.ps\{font-weight:700/);
});
test('font files sort themselves into families', () => {
  const f = []; addFiles(f, [['a1a1', 'Brand-Regular.woff2'], ['b1b1', 'Brand-BoldItalic.woff2'], ['c1c1', 'Roman Holiday.otf'], ['a1a1', 'Brand-Regular.woff2']]);
  assert.deepEqual(f.map((x) => [x.name, x.files.length]), [['Brand', 2], ['Roman Holiday', 1]]); assert.deepEqual(f[0].files[1], { media: 'b1b1', w: 700, i: true });
});
test('every scene that takes a picture takes a video, from a file or from YouTube', () => {
  const V = 'vidtest000000001', media = { [V]: { id: V, kind: 'video', ext: 'mp4', widths: [] } };
  for (const t of SCENES) { const F = SECTIONS[t].fields, own = F.filter((f) => ['media', 'gallery'].includes(f.type) || (f.type === 'items' && f.fields.some((g) => g.key === 'media' && g.accept === 'visual'))); if (!own.length || ['object', 'listen'].includes(t)) continue;
    for (const id of [V, 'yt:aqz-KE-bpKQ']) { const v = t === 'globe' ? { variant: 'picture' } : {}, s = newSection(t, { ...v, ...Object.fromEntries(own.map((f) => [f.key, f.type === 'media' ? id : f.type === 'gallery' ? [{ media: id }] : [{ title: 'a', media: id, cut: 'picture' }]])), ...(t === 'words' ? { words: 'a [1] b' } : {}) }); const h = html(doc([toGrid(s)]), { media, siteId: 'x' }); if (id === V) assert.match(h, /<video [^>]*autoplay muted/, t); else assert.match(h, /data-wv="youtube"|i\.ytimg/, t); assert.doesNotMatch(h, /undefined|NaN/, t); } }
});
test('hostile text and addresses in scenes stay harmless', () => {
  const bad = '"><img src=x onerror=alert(1)><script>x</script>', link = 'javascript:alert(1)';
  const fill = (fs) => Object.fromEntries(fs.map((f) => [f.key, f.type === 'items' ? [fill(f.fields), fill(f.fields)] : f.type === 'gallery' ? [{ media: 'demo:arch', caption: bad, href: link }] : f.type === 'media' ? 'demo:arch' : f.type === 'link' ? link : ['range', 'toggle', 'select'].includes(f.type) ? bad : bad]));
  for (const t of SCENES) for (const edit of [false, true]) { const h = html(doc([toGrid(newSection(t, fill(SECTIONS[t].fields)))]), { edit }); assert.doesNotMatch(h, /<img src=x|<script>x|href="javascript/, t); }
  const h = html(doc([], fill(WORLD_FIELDS.map((f) => (f.key === 'gate' ? { ...f, type: 'x' } : f))))); assert.doesNotMatch(h, /<img src=x|<script>x/);
  const g = html(doc([], { gate: 'hold', gateTitle: bad, gateText: bad, gateBtn: bad, hudL: bad, sound: 'pad' })); assert.match(g, /x-gated/); assert.doesNotMatch(g, /<img src=x|<script>x/);
});
test('every choice in the immersive settings has a style or a program behind it', () => {
  const opts = (k) => WORLD_FIELDS.find((f) => f.key === k).options.map(([v]) => v).filter((v) => v !== 'none');
  for (const v of opts('live')) assert.match(js, new RegExp(`\\n  ${v}: \\[`), v);
  for (const v of opts('gate').filter((x) => x !== 'none')) assert.match(css + js, new RegExp(`xg-${v}|'${v}'`), v);
  for (const v of opts('screen')) assert.match(css, new RegExp(`xs-${v}`), v);
  for (const v of opts('change')) assert.match(css, new RegExp(`xp-${v}`), v);
  for (const v of opts('cursor')) assert.match(css, new RegExp(`xc-${v}`), v);
  for (const k of ['form', 'mat']) for (const [v] of SECTIONS.object.fields.find((f) => f.key === k).options) assert.match(js, new RegExp(`[\\s{,]${v}: '`), v);
});
test('immersive designs export as plain files that bring everything they need', () => {
  const l = TEMPLATES.filter((t) => t.type.includes('immersive')); assert.ok(l.length >= 10);
  for (const t of l) { const o = buildStatic({ doc: t.doc, media: {}, siteId: 'x'.repeat(16) }); assert.ok(o.files.includes('/_ps/immerse.js') && o.files.includes('/_ps/immerse.css'), t.id); assert.doesNotMatch(o.text['index.html'], /undefined|NaN/, t.id); }
});
test('the entrance and the movement come off when the script cannot load', () => {
  assert.match(html(doc([], { gate: 'click' })), /onerror="document\.documentElement\.classList\.remove\('imm','x-gated','x-turn'\)"/);
});
test('the runtime files are served', async () => { const { assetPath } = await import('../server/export.js'); assert.ok(fs.existsSync(assetPath('/_ps/immerse.js')) && fs.existsSync(assetPath('/_ps/immerse.css'))); });
test('every scene has a Features menu, and switching a part off reaches the page', () => {
  for (const t of SCENES) {
    const d = SECTIONS[t], off = d.fields.find((f) => f.key === 'off'); assert.ok(off?.options.length || d.fields.some((f) => f.type === 'toggle'), t); if (!off) continue;
    assert.equal(off.hidden, true, t); for (const [k, l] of off.options) { assert.ok(l, `${t} ${k}`); assert.ok(css.includes(`xno-${k}`) || js.includes(`'${k}'`), `${t}: nothing happens for ${k}`); }
    const pic = (f) => (f.type === 'gallery' ? [{ media: 'demo:arch' }] : 'demo:arch'), all = off.options.map(([k]) => k).join(' '), s = newSection(t, { heading: 'Hi', words: 'a b', ...Object.fromEntries(d.fields.filter((f) => ['media', 'gallery'].includes(f.type)).map((f) => [f.key, pic(f)])), off: all + ' nonsense"><b>' });
    assert.equal(s.off, all, t); const h = html(doc([toGrid(s)])); for (const [k] of off.options) assert.ok(h.includes(`xno-${k}`), `${t} ${k}`); assert.doesNotMatch(html(doc([toGrid(newSection(t, { heading: 'Hi', words: 'a b' }))])), /xno-/, t);
  }
});
test('a picture can fill its frame or show all of itself, in scenes, galleries, backgrounds and lines of text', () => {
  for (const [k, css2] of [['w', 'contain'], ['f', 'cover']]) {
    const id = 'demo:arch!' + k, want = new RegExp(`object-fit:${css2}!important`);
    for (const s of [newSection('words', { words: 'a [1] b', images: [{ media: id }] }), newSection('gallery', { images: [{ media: id }] }), newSection('text', { heading: 'x', style: { image: id } }), newSection('flight', { images: [{ media: id }] }), newSection('museum', { items: [{ media: id }] })]) assert.match(html(doc([toGrid(s)])), want, s.type);
  }
  assert.match(html(doc([toGrid(newSection('words', { words: 'a [1] b', images: [{ media: 'demo:arch!w' }] }))])), /x-inl" style="aspect-ratio/);
  assert.match(html(doc([toGrid(newSection('gallery', { images: [{ media: 'yt:aqz-KE-bpKQ!w' }] }))])), /embed\/aqz-KE-bpKQ/);
  assert.equal(newSection('gallery', { images: [{ media: 'demo:arch!x' }] }).images.length, 0);
});
test('marks are drawn on words that arrive one at a time and on words that part', () => {
  const h = html(doc([toGrid(newSection('words', { words: 'We {wave:make good} things {evil:x}' }))])); assert.match(h, /<span class="ul ul-wave" data-hold><span class="x-wd"[^>]*>make<\/span> <span class="x-wd"[^>]*>good<\/span><\/span>/);
  const g = html(doc([toGrid(newSection('grow', { heading: 'Step {circle:right/in}' }))])); assert.match(g, /<span>Step <span class="ul ul-circle">right<\/span><\/span> <span><span class="ul ul-circle">in<\/span><\/span>/);
});
test('stats: charts follow their numbers, and a graph keeps the values it was given', () => {
  const f = html(doc([toGrid(newSection('figures', { items: [{ value: '64%', show: 'dots', part: 10 }, { value: '3 of 4', show: 'ring', part: 75 }, { value: '9', show: 'line', points: '1, x, 5' }] }))]));
  assert.equal((f.match(/<i class="v"/g) || []).length, 64); assert.match(f, /--p:75/); assert.match(f, /x-ch2 spark/); assert.doesNotMatch(f, /NaN|undefined/);
  const g = html(doc([toGrid(newSection('graph', { labels: 'Jan, Feb', before: '$', after: 'k', items: [{ title: 'A', points: '-1.5, 1200' }] }))])); assert.match(g, /<td>-\$1\.5k<\/td>/); assert.match(g, /<td>\$1,200\.0k<\/td>/); assert.match(g, /Feb/); assert.doesNotMatch(g, /NaN|undefined/);
  for (const items of [[], [{ points: '5' }], [{ points: '0, 0, 0' }], [{ points: '-4, -9' }]]) for (const variant of ['flat', 'bars3']) assert.doesNotMatch(html(doc([toGrid(newSection('graph', { variant, items }))])), /NaN|undefined|Infinity/);
  assert.match(html(doc([toGrid(newSection('monuments', { items: [{ value: '1' }] }))])), /data-floor="solid"/);
});
test('scenes can play by themselves, and typed numbers are read however they are written', async () => {
  const { figuresIn } = await import('../shared/stats.js'); const same = (s, l) => assert.deepEqual(figuresIn(s), l, s);
  same('5 9 14', [5, 9, 14]); same('5\n9', [5, 9]); same('5,9,14', [5, 9, 14]); same('$1,200, $1,500', [1200, 1500]); same('1,200 1,500', [1200, 1500]); same('120,190,270', [120, 190, 270]); same('-4%, 2.5%', [-4, 2.5]); same('', []);
  assert.match(html(doc([toGrid(newSection('figures', { items: [{ value: '9', show: 'line' }] }))])), /x-ch2 spark/);
  for (const t of SCENES) { const f = SECTIONS[t].fields.find((x) => x.key === 'play'); if (!f) continue; const mk = (play) => html(doc([toGrid(newSection(t, { heading: 'Hi', words: 'a b', images: [{ media: 'demo:arch' }], play }))])); assert.doesNotMatch(mk('scroll'), /x-auto/, t); assert.match(mk('loop'), /data-auto="loop" data-pace="100" class="x-scn x-auto/, t); }
  assert.ok(SCENES.filter((t) => SECTIONS[t].fields.some((x) => x.key === 'play')).length >= 18);
});
