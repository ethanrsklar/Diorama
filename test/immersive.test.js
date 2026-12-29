import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SECTIONS, newSection } from '../shared/sections.js';
import { toGrid, NESTS } from '../shared/grid.js';
import { cleanDoc, makeCtx, renderPage } from '../shared/render.js';
import { WORLD_FIELDS } from '../shared/world.js';
import { buildStatic } from '../shared/static.js';
import { TEMPLATES } from '../shared/templates.js';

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
  assert.equal(SCENES.length, 25);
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
