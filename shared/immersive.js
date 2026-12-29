// Scenes: full-screen sections that respond to the scroll, the pointer and sound.
// Each one renders ordinary HTML that reads well by itself. runtime/immerse.js and immerse.css turn it into the scene,
// so search engines, screen readers and visitors who ask for less motion get the content without the movement.
import { stats } from './stats.js';
import { esc, clamp, inked, unmark, MARKS } from './util.js';
import { toneFill } from './theme.js';
import { originals } from './originals.js';
import { originals3d } from './originals3d.js';

// What visitors can be shown or spared, scene by scene. Everything starts switched on.
const common = { title: 'Heading', text: 'Text', btns: 'Buttons', tip: 'Hint for visitors', caps: 'Titles and captions', list: 'List of links', pointer: 'Reacts to the pointer' };
const FEATURES = {
  city: { title: 0, intro: 'Line at street level', text: 1, btns: 1, lights: 'Lit windows', moon: 'Moon and stars', pointer: 1 },
  planet: { title: 1, text: 1, labels: 'Name tags', caps: 'Place details', pics: 'Pictures of places', towns: 'Town lights at night', glow: 'Glow of the air', pointer: 1 },
  museum: { title: 1, caps: 'Wall labels', shine: 'Polished floor', sky: 'Skylights', end: 'Words at the end', tip: 1, pointer: 1 },
  globe: { title: 1, text: 1, btns: 1, flakes: 'Falling flakes', glint: 'Window reflected in the glass', table: 'Table', end: 'Words once inside', pointer: 1 },
  popup: { title: 'Title on the cover', caps: 'Page titles', text: 'Page text', papers: 'Cut paper', pointer: 1 },
  buried: { text: 1, btns: 1, demo: 'Digs by itself while nobody does', tip: 1, pointer: 'Light follows the pointer' },
  shards: { caps: 1, list: 1, pointer: 1 },
  monuments: { title: 1, text: 1, caps: 'Details below each number', count: 'Numbers count up', rise: 'Towers rise from the floor', focus: 'Light up one at a time', shadows: 'Shadows', over: 'Pull back at the end to show them all', pointer: 1 },
  figures: { title: 1, focus: 'Dim the ones that wait', count: 'Numbers count up', charts: 'Charts', draw: 'Charts draw themselves', pulse: 'Light runs along the lines', caps: 'Details', prog: 'Progress marks' },
  graph: { title: 1, text: 1, focus: 'Light up one point at a time', values: 'Large value beside the graph', count: 'Values run between points', caps: 'Notes', rise: 'Draws as visitors scroll', pulse: 'Light runs along the lines', dots: 'Dots on the points', guide: 'Guide line to the bottom', grid: 'Grid lines', axis: 'Labels along the bottom', over: 'Pull back at the end to show it all', pointer: 1 },
  theatre: { title: 1, text: 1, btns: 1, shadows: 'Paper shadows', pointer: 1 },
  darkroom: { title: 1, caps: 1, wire: 'Prints on the line', ripple: 'Ripples', tip: 1, pointer: 1 },
  dial: { title: 1, caps: 'Text of each station', freq: 'Frequencies', noise: 'Static', scramble: 'Scrambled letters', presets: 'Preset buttons' },
  table: { text: 1, caps: 'Titles and text on prints', end: 'Words at the end', pointer: 1 },
  letters: { text: 1, btns: 1, tidy: 'Put them back button' },
  wall: { title: 1, text: 1, loop: 'Loop controls', caps: 'Words on the tiles', ring: 'Ripple across the tiles' },
  object: { title: 'Giant words', note: 'Small note', text: 1, btns: 1 },
  reveal: { title: 1, text: 1, btns: 1, demo: 'Shows itself while nobody moves' },
  chapters: { caps: 1, text: 1, btns: 1 }, words: { pics: 'Pictures in the line' },
  flight: { title: 1, text: 1, caps: 'Captions', end: 'Words and buttons at the end', pointer: 1 }, grow: { title: 'Words that part', end: 'Words over the full picture' },
  reel: { title: 1, caps: 'Labels', text: 'Text of each project', pointer: 1 }, deck: { title: 1, text: 'Intro', nums: 'Card numbers' }, sideways: { title: 1, caps: 'Words on the panels' },
  orbit: { title: 1, text: 1, btns: 1, pointer: 1 }, desktop: { menu: 'Menu bar and clock', mark: 'Words on the wallpaper', icons: 'Icons' }, listen: { title: 1, text: 1, shapes: 'Shapes that move to the music', covers: 'Covers' }
};
const withFeatures = (all) => {
  for (const [k, d] of Object.entries(all)) {
    // Anything that visitors scroll through can also play by itself, on one screen.
    if (d.fields.some((x) => ['len', 'per'].includes(x.key)) || k === 'sideways') {
      d.fields = [...d.fields, { key: 'play', type: 'select', label: 'How it plays', hint: 'By itself takes one screen of the page and starts when visitors reach it.', options: [['scroll', 'As visitors scroll'], ['once', 'By itself, once'], ['loop', 'By itself, over and over']], def: 'scroll' }, { key: 'pace', type: 'range', label: 'Playing speed', min: 25, max: 300, step: 5, unit: '%', def: 100, when: (s) => s.play !== 'scroll' }];
      const by = d.render; d.render = (c, s) => { const h = by(c, s); return s.play === 'scroll' ? h : h.replace('class="x-scn', `data-auto="${s.play}" data-pace="${s.pace}" class="x-scn x-auto`).replace('Plays as visitors scroll. Press Preview to try it.', 'Plays by itself. Press Preview to see it.'); };
    }
    const f = Object.entries(FEATURES[k] || {}).map(([p, l]) => [p, typeof l === 'string' ? l : common[p]]), draw = d.render; if (!f.length) continue;
    d.fields = [...d.fields, { key: 'off', type: 'parts', label: 'Features', options: f, def: '', hidden: true }];
    d.render = (c, s) => { const h = draw(c, s); return s.off ? h.replace(`class="x-scn`, `data-off="${s.off}" class="x-scn ${s.off.split(' ').map((p) => 'xno-' + p).join(' ')}`) : h; };
  }
  return all;
};

export const scenes = ({ opt, HEAD, BTN, RATIOS, button, buttons, empty, clip }) => {
  const FULL = { width: 'full', padTop: 'none', padBottom: 'none' };
  const len = (def, label = 'Length') => ({ key: 'len', type: 'range', label, hint: 'How many screens of scrolling it takes', min: 1, max: 12, step: 0.5, unit: ' screens', def });
  const vis = (c, m, sizes = '100vw', eager) => (m ? (m.kind === 'video' ? clip(c, m) : c.img(m, { sizes, r: '', eager })) : '');
  // For scenes that draw the picture themselves. They can draw an uploaded video, but only the cover of a YouTube one.
  const cover = (c, m, sizes, eager) => (m?.web ? (m.poster ? `<img src="${m.poster}" alt="">` : '') : vis(c, m, sizes, eager));
  const shape = (m, lo, hi) => (m.fit === 'w' ? clamp(m.w / m.h, 0.35, 3) : clamp(m.w / m.h, lo, hi));
  const title = (c, s, cls, ph = 'Heading') => c.text(s, 'heading', c.first ? 'h1' : 'h2', cls, ph);
  // trk: the scene stays put for `len` screens while the page scrolls past it.
  const scn = (c, type, inner, { screens = 0, still = 0.35, cls = '', data = '' } = {}) => `<div class="x-scn x-${type}${screens ? ' x-trk' : ''}${cls ? ' ' + cls : ''}" data-scene="${type}" data-still="${still}"${data}${screens ? ` style="--len:${screens}"` : ''}><div class="x-stg">${inner}</div>${c.edit && screens ? '<span class="wvt">Plays as visitors scroll. Press Preview to try it.</span>' : ''}</div>`;
  const pics = (label, max = 24) => ({ key: 'images', type: 'gallery', label, max });
  const linked = (c, href, cls, inner) => (href && !c.edit ? `<a class="${cls}" ${c.href(href)}>${inner}</a>` : `<div class="${cls}">${inner}</div>`);
  const BUTTONS = { key: 'buttons', type: 'items', label: 'Buttons', max: 3, title: 'btn', fields: BTN };
  const G = 'Scenes';
  return withFeatures({
    ...originals3d({ HEAD, BTN, opt, buttons, empty, scn, vis, cover, shape, title, linked, FULL, BUTTONS, len }),
    ...stats({ HEAD, opt, empty, scn, title, FULL }),
    ...originals({ HEAD, BTN, opt, buttons, empty, scn, vis, cover, shape, title, linked, FULL, BUTTONS, len }),
    object: {
      scene: true, label: '3D object', group: G, hint: 'A glass, chrome or clay object floating over giant words. It bends what is behind it and follows the pointer.', style: FULL,
      variants: opt(['over', 'Over giant words'], ['side', 'Beside the words'], ['low', 'Words along the bottom']),
      fields: [{ ...HEAD, label: 'Giant words', max: 60 }, { key: 'text', type: 'rich', label: 'Text' }, BUTTONS, { key: 'note', type: 'text', label: 'Small note', hint: 'Top left corner' },
        { key: 'form', type: 'select', label: 'Object', options: opt(['tile', 'Rounded tile'], ['ball', 'Ball'], ['ring', 'Ring'], ['gem', 'Cut gem'], ['blob', 'Melting blob'], ['coin', 'Coin'], ['knot', 'Knot'], ['chain', 'Chain links']), def: 'tile' },
        { key: 'mat', type: 'select', label: 'Made of', options: opt(['glass', 'Glass'], ['chrome', 'Chrome'], ['film', 'Soap film'], ['clay', 'Clay'], ['dots', 'Printed dots']), def: 'glass' },
        { key: 'logo', type: 'media', label: 'Picture or logo on the front', accept: 'image', hint: 'For the tile and the coin. A transparent PNG works best.', when: (s) => ['tile', 'coin'].includes(s.form) },
        { key: 'osize', type: 'range', label: 'Object size', min: 30, max: 110, step: 5, unit: '%', def: 65 }, { key: 'spin', type: 'range', label: 'Turning speed', min: 0, max: 200, step: 10, unit: '%', def: 60 }, { key: 'follow', type: 'toggle', label: 'Turn toward the pointer', def: true },
        { key: 'height', type: 'range', label: 'Height', min: 50, max: 100, step: 5, unit: '% of screen', def: 100 }],
      preset: { heading: 'Your name', text: '<p>One line about what you make.</p>' },
      render: (c, s) => { const m = c.media(s.logo), n = Math.max(3, ...(s.heading || 'x').split('\n').map((l) => l.length));
        return scn(c, 'object', `${s.note ? `<p class="x-note">${esc(s.note)}</p>` : ''}${title(c, s, 'h1 x-giant', 'Giant words')}<div class="x-obj" aria-hidden="true"><canvas></canvas></div><div class="x-cap">${c.rich(s, 'text', 'lead', 'Text')}${buttons(c, s.buttons)}</div>`, { cls: `xo-${s.variant}`, data: ` data-form="${s.form}" data-mat="${s.mat}" data-size="${s.osize}" data-spin="${s.spin}"${s.follow ? ' data-follow' : ''}${m ? ` data-logo="${esc(m.src(960))}"` : ''}` }).replace('class="x-stg"', `class="x-stg" style="--h:${s.height};--len:${n}"`); }
    },
    reveal: {
      scene: true, label: 'Cursor reveal', group: G, hint: 'Two pictures lined up. Moving the pointer wipes through the first to show the second.', style: FULL,
      fields: [{ key: 'a', type: 'media', label: 'First picture', accept: 'visual' }, { key: 'b', type: 'media', label: 'Hidden picture', accept: 'visual', hint: 'The same size and framing as the first works best' }, HEAD, { key: 'text', type: 'rich', label: 'Text' }, BUTTONS,
        { key: 'brush', type: 'range', label: 'Brush size', min: 4, max: 40, step: 1, unit: '%', def: 15 }, { key: 'linger', type: 'range', label: 'Trail stays for', min: 0.3, max: 6, step: 0.1, unit: 's', def: 1.6 }, { key: 'pos', type: 'position', label: 'Text position', def: 'bl' }, { key: 'ink', type: 'select', label: 'Text color', options: opt(['light', 'Light'], ['dark', 'Dark'], ['theme', 'Same as the theme']), def: 'light' }, { key: 'whole', type: 'toggle', label: 'Show the whole picture', hint: 'For cut-outs with a transparent background', def: false }, { key: 'height', type: 'range', label: 'Height', min: 50, max: 100, step: 5, unit: '% of screen', def: 100 }],
      preset: { heading: 'Look closer' },
      render: (c, s) => { const a = c.media(s.a), b = c.media(s.b);
        return scn(c, 'reveal', `<div class="x-rv${s.whole ? ' whole' : ''}">${a ? `<div class="x-a">${vis(c, a, '100vw', true)}</div>` : empty(c, 'Add two pictures')}${b ? `<div class="x-b">${vis(c, b, '100vw', true)}</div>` : ''}<canvas aria-hidden="true"></canvas></div><div class="x-copy p-${s.pos}">${title(c, s, 'h1 sz-xl')}${c.rich(s, 'text', 'lead', '')}${buttons(c, s.buttons)}</div>`, { cls: 'x-ink-' + s.ink, data: `${s.ink === 'theme' ? '' : ` data-ink="${s.ink}"`} data-brush="${s.brush}" data-linger="${s.linger}"${s.whole ? ' data-whole' : ''}` }).replace('class="x-stg"', `class="x-stg" style="--h:${s.height}"`); }
    },
    chapters: {
      scene: true, label: 'Chapters', group: G, hint: 'Full-screen pictures that change as visitors scroll, with a title on each', style: FULL,
      variants: opt(['fade', 'Dissolve'], ['wipe', 'Wipe up'], ['iris', 'Iris'], ['zoom', 'Fly through'], ['blinds', 'Blinds'], ['split', 'Split doors']),
      fields: [{ key: 'items', type: 'items', label: 'Chapters', max: 16, title: 'title', fields: [{ key: 'title', type: 'text', label: 'Title' }, { key: 'kicker', type: 'text', label: 'Line above' }, { key: 'body', type: 'textarea', label: 'Text' }, { key: 'media', type: 'media', label: 'Picture or video', accept: 'visual' }, ...BTN] },
        { key: 'per', type: 'range', label: 'Scrolling for each', min: 0.5, max: 3, step: 0.25, unit: ' screens', def: 1 }, { key: 'pos', type: 'position', label: 'Text position', def: 'bl' }, { key: 'dim', type: 'range', label: 'Darken pictures', min: 0, max: 90, step: 5, unit: '%', def: 35 }, { key: 'index', type: 'toggle', label: 'Show the list of chapters', def: true }],
      preset: { items: [{ title: 'Chapter one', kicker: 'Part 1' }, { title: 'Chapter two', kicker: 'Part 2' }, { title: 'Chapter three', kicker: 'Part 3' }] },
      render(c, s) {
        if (!s.items.length) return empty(c, 'Add a chapter in the panel'); const h = c.first;
        const l = s.items.map((q, i) => { const m = c.media(q.media); return `<article class="x-ch" style="--i:${i}"><div class="x-chm">${m ? vis(c, m, '100vw', !i) : ''}<i style="opacity:${s.dim / 100}"></i></div><div class="x-copy p-${s.pos}">${c.text(s, `items.${i}.kicker`, 'p', 'x-kick', '')}${c.text(s, `items.${i}.title`, h && !i ? 'h1' : 'h2', 'h1 sz-xl', 'Title')}${c.text(s, `items.${i}.body`, 'p', 'lead pre', '')}${q.btn ? `<div class="btns">${button(c, q)}</div>` : ''}</div></article>`; }).join('');
        const nav = s.index && s.items.length > 1 ? `<nav class="x-idx" aria-label="Chapters">${s.items.map((q, i) => `<button type="button" data-to="${i}"><span>${String(i + 1).padStart(2, '0')}</span> ${esc(q.title || 'Untitled')}</button>`).join('')}</nav>` : '';
        return scn(c, 'chapters', l + nav, { screens: Math.max(1, (s.items.length - 1) * s.per), still: 0, cls: 'xt-' + s.variant, data: ` data-ink="light" data-n="${s.items.length}"` });
      }
    },
    words: {
      scene: true, label: 'Words that light up', group: G, hint: 'A statement that fills in word by word, with small pictures set into the line', style: { width: 'full', padTop: 'none', padBottom: 'none', align: 'left' },
      variants: opt(['light', 'Light up'], ['focus', 'Come into focus'], ['rise', 'Rise into place'], ['zoom', 'One big line that flies past']),
      fields: [{ key: 'words', type: 'textarea', label: 'Statement', max: 900, hint: 'Write [1] or [2] to set a picture from the list below into the line' }, pics('Pictures and videos in the line', 9), len(2.5), { key: 'size', type: 'select', label: 'Size', options: opt(['m', 'Medium'], ['l', 'Large'], ['xl', 'Huge']), def: 'l' }],
      preset: { words: 'We make things people stop scrolling for, then go back and look at twice.' },
      render(c, s) {
        const t = s.words.trim(); if (!t) return empty(c, 'Write a statement in the panel'); let n = 0;
        const pic = (k) => { const m = c.media(s.images[k - 1]?.media); return m ? `<span class="x-inl"${m.fit === 'w' && m.w && m.h ? ` style="aspect-ratio:${m.w}/${m.h}"` : ''}>${vis(c, m, '20vw')}</span>` : ''; };
        // A mark can run over several words. Each word still arrives by itself, and the stroke follows the last of them.
        const parts = []; t.split(new RegExp(`(\\{(?:${MARKS.map(([k]) => k).join('|')}):[^{}\\n]+\\})`)).forEach((x) => { const m = /^\{(\w+):([^{}]+)\}$/.exec(x); if (x) parts.push(m ? [m[1], m[2]] : ['', x]); });
        const body = c.edit ? c.text(s, 'words', 'p', `x-say xz-${s.size}`, 'Statement') : `<p class="x-say xz-${s.size}">${parts.map(([mk, txt]) => { const h = txt.split(/(\s+)/).filter((w) => w).map((w) => { if (/^\s+$/.test(w)) return /\n/.test(w) ? '<br>' : ' '; const p = /^\[(\d)\]([.,;:!?]?)$/.exec(w); return p ? `<span class="x-wd" style="--i:${n++}">${pic(+p[1])}${p[2]}</span>` : `<span class="x-wd" style="--i:${n++}">${esc(w)}</span>`; }).join(''); return mk ? `<span class="ul ul-${mk}" data-hold>${h}</span>` : h; }).join('')}</p>`;
        return scn(c, 'words', body, { screens: s.len, still: 0.6, cls: 'xw-' + s.variant, data: ` data-n="${n}"` });
      }
    },
    flight: {
      scene: true, label: 'Fly-through', group: G, hint: 'Pictures and videos hang in space and rush past as visitors scroll', style: FULL,
      variants: opt(['tunnel', 'Tunnel'], ['helix', 'Spiral'], ['wall', 'Wall of pictures']),
      fields: [HEAD, { key: 'text', type: 'rich', label: 'Text' }, pics('Pictures and videos', 40), { key: 'end', type: 'text', label: 'Words at the end' }, BUTTONS, len(5), { key: 'spread', type: 'range', label: 'Spread', min: 40, max: 160, step: 5, unit: '%', def: 100 }],
      preset: { heading: 'Selected work' },
      render(c, s) {
        if (!s.images.length) return (c.edit ? title(c, s, 'h2') : '') + empty(c, 'Choose pictures in the panel');
        const l = s.images.map((x, i) => { const m = c.media(x.media); return m ? linked(c, x.href, 'x-fp', vis(c, m, '40vw', i < 4) + (x.caption ? `<span class="x-fc">${esc(x.caption)}</span>` : '')).replace('class="x-fp"', `class="x-fp" style="--i:${i};--ar:${(m.w && m.h ? shape(m, 0.6, 1.8) : 1.5).toFixed(3)}"`) : ''; }).join('');
        return scn(c, 'flight', `<div class="x-mid">${title(c, s, 'h1 sz-xl')}${c.rich(s, 'text', 'lead', '')}</div><div class="x-sky">${l}</div>${s.end || s.buttons.length ? `<div class="x-end">${s.end ? `<p class="h1">${inked(s.end)}</p>` : ''}${buttons(c, s.buttons)}</div>` : ''}`, { screens: s.len, still: 0.22, cls: 'xf-' + s.variant, data: ` data-kind="${s.variant}" data-spread="${s.spread}"` });
      }
    },
    grow: {
      scene: true, label: 'Picture that takes over', group: G, hint: 'A small window between two words opens until the picture fills the screen', style: FULL,
      fields: [{ key: 'media', type: 'media', label: 'Picture or video', accept: 'visual' }, { ...HEAD, label: 'Words that part', hint: 'The line splits in the middle, or at a / you type' }, { key: 'over', type: 'text', label: 'Words over the full picture' }, { key: 'text', type: 'rich', label: 'Text over the full picture' }, BUTTONS, len(2.5),
        { key: 'cut', type: 'select', label: 'Window', options: opt(['rect', 'Rectangle'], ['round', 'Rounded'], ['circle', 'Circle'], ['slit', 'Thin slit']), def: 'round' }, { key: 'dim', type: 'range', label: 'Darken the picture', min: 0, max: 90, step: 5, unit: '%', def: 30 }],
      preset: { heading: 'Step/inside', over: 'This is the room.' },
      render(c, s) {
        const m = c.media(s.media), raw = s.heading, plain = unmark(raw) === raw, w = raw.split(' '), mid = Math.ceil(w.length / 2);
        // A mark that the split runs through goes on both halves.
        const t = (raw.includes('/') ? raw : w.length > 1 ? `${w.slice(0, mid).join(' ')}/${w.slice(mid).join(' ')}` : plain ? `${raw.slice(0, Math.ceil(raw.length / 2))}/${raw.slice(Math.ceil(raw.length / 2))}` : `${raw}/`).replace(/\{(\w+):([^{}/]*)\/([^{}]*)\}/, '{$1:$2}/{$1:$3}').replace(/\{\w+:\}/g, ''), at = t.indexOf('/'), a = t.slice(0, at), b = t.slice(at + 1);
        const tag = c.first ? 'h1' : 'h2';
        return scn(c, 'grow', `<${tag} class="h1 x-part"><span>${inked(a.trim())}</span> <span>${inked(b.trim())}</span></${tag}><div class="x-win">${vis(c, m, '100vw', true) || empty(c, 'Add a picture or video')}<i style="opacity:${s.dim / 100}"></i></div><div class="x-over">${s.over ? `<p class="h1">${inked(s.over)}</p>` : ''}${c.rich(s, 'text', 'lead', '')}${buttons(c, s.buttons)}</div>`, { screens: s.len, still: 0.25, cls: 'xc-' + s.cut });
      }
    },
    reel: {
      scene: true, label: '3D reel', group: G, hint: 'Projects on a turning drum, a ring or a strip bent through a lens', style: FULL,
      variants: opt(['drum', 'Turning drum'], ['ring', 'Ring'], ['lens', 'Strip through a lens']),
      fields: [HEAD, { key: 'items', type: 'items', label: 'Projects', max: 24, title: 'title', fields: [{ key: 'title', type: 'text', label: 'Title' }, { key: 'meta', type: 'text', label: 'Detail', ph: 'Client, year, role' }, { key: 'body', type: 'textarea', label: 'Text' }, { key: 'media', type: 'media', label: 'Picture or video', accept: 'visual' }, { key: 'href', type: 'link', label: 'Link' }] },
        { key: 'per', type: 'range', label: 'Scrolling for each', min: 0.3, max: 2, step: 0.1, unit: ' screens', def: 0.6 }, { key: 'bend', type: 'range', label: 'Bend', min: 0, max: 100, step: 5, unit: '%', def: 55 }, { key: 'ghost', type: 'toggle', label: 'Giant titles behind', def: true }, { key: 'index', type: 'toggle', label: 'Show the list of projects', def: true }],
      preset: { items: [{ title: 'First project', meta: 'Client, year' }, { title: 'Second project', meta: 'Client, year' }, { title: 'Third project', meta: 'Client, year' }] },
      render(c, s) {
        const n = s.items.length; if (!n) return empty(c, 'Add a project in the panel');
        const cards = s.items.map((q, i) => { const m = c.media(q.media); return linked(c, q.href, 'x-card', `<span class="x-pic">${(s.variant === 'lens' ? cover(c, m, '60vw', i < 3) : vis(c, m, '60vw', i < 3)) || (c.edit ? '<span class="ph"><span>Add a picture</span></span>' : '')}</span><span class="x-lab">${c.text(s, `items.${i}.title`, 'strong', 'h3', 'Title')}${c.text(s, `items.${i}.meta`, 'span', 'meta', '')}</span>`).replace('class="x-card"', `class="x-card" style="--i:${i}" data-i="${i}"`); }).join('');
        const ghost = s.ghost ? `<div class="x-ghost h1" aria-hidden="true">${s.items.map((q) => `<span>${esc(q.title)}</span>`).join('')}</div>` : '';
        const idx = s.index ? `<nav class="x-idx" aria-label="Projects">${s.items.map((q, i) => `<button type="button" data-to="${i}"><span>${String(i + 1).padStart(2, '0')}</span> ${esc(q.title || 'Untitled')}</button>`).join('')}</nav>` : '';
        const says = s.items.some((q) => q.body) ? `<div class="x-says">${s.items.map((q, i) => `<p data-i="${i}">${esc(q.body)}</p>`).join('')}</div>` : '';
        return scn(c, 'reel', `${title(c, s, 'h2 x-top', '')}${ghost}<div class="x-drum">${cards}</div>${s.variant === 'lens' ? '<canvas aria-hidden="true"></canvas>' : ''}${idx}${says}`, { screens: Math.max(1, (n - 1) * s.per), still: n > 2 ? 1 / (n - 1) : 0, cls: 'xr-' + s.variant, data: ` data-kind="${s.variant}" data-bend="${s.bend}" data-n="${n}"` }).replace('class="x-stg"', `class="x-stg" style="--n:${n}"`);
      }
    },
    deck: {
      scene: true, label: 'Stacked cards', group: G, hint: 'Cards that land on top of each other, the ones below tilting back', style: { width: 'full', padTop: 'm', padBottom: 'm' },
      variants: opt(['tilt', 'Tilted back'], ['toss', 'Tossed on a table'], ['flat', 'Neat stack']),
      fields: [HEAD, { key: 'text', type: 'rich', label: 'Intro' }, { key: 'items', type: 'items', label: 'Cards', max: 12, title: 'title', fields: [{ key: 'title', type: 'text', label: 'Title' }, { key: 'body', type: 'textarea', label: 'Text' }, { key: 'media', type: 'media', label: 'Picture or video', accept: 'visual' }, { key: 'tone', type: 'tone', label: 'Color', options: opt(['tint', 'Tint'], ['accent', 'Accent'], ['second', 'Second accent'], ['ink', 'Text color'], ['paper', 'Background']), def: 'tint' }, ...BTN] }],
      preset: { items: [{ title: 'Think', body: 'What it is for and who will see it.', tone: 'accent' }, { title: 'Make', body: 'Sketches, then the real thing.', tone: 'second' }, { title: 'Show', body: 'Out in the world, on time.', tone: 'ink' }] },
      render: (c, s) => scn(c, 'deck', `${title(c, s, 'h2 x-top', '')}${c.rich(s, 'text', 'intro', '')}<div class="x-cards" style="--n:${s.items.length}">${s.items.map((q, i) => { const m = c.media(q.media); const f = toneFill(c.doc.theme, q.tone); return `<article class="x-dc xd-${f.k}${m ? ' has-m' : ''}" style="--i:${i};${f.st}"><div class="x-dci"><div class="x-dct"><span class="x-num" aria-hidden="true">${i + 1}</span>${c.text(s, `items.${i}.title`, 'h3', 'h2', 'Title')}${c.text(s, `items.${i}.body`, 'p', 'pre', 'Text')}${q.btn ? `<div class="btns">${button(c, q)}</div>` : ''}</div>${m ? `<div class="x-dcm">${vis(c, m, '50vw')}</div>` : ''}</div></article>`; }).join('')}</div>`, { cls: 'xk-' + s.variant })
    },
    sideways: {
      scene: true, label: 'Sideways scroll', group: G, hint: 'Scrolling down moves the page across through a row of panels', style: FULL,
      fields: [HEAD, { key: 'items', type: 'items', label: 'Panels', max: 20, title: 'title', fields: [{ key: 'title', type: 'text', label: 'Title' }, { key: 'body', type: 'textarea', label: 'Text' }, { key: 'media', type: 'media', label: 'Picture or video', accept: 'visual' }, { key: 'size', type: 'select', label: 'Width', options: opt(['s', 'Narrow'], ['m', 'Medium'], ['l', 'Wide'], ['full', 'Whole screen']), def: 'm' }, { key: 'tone', type: 'tone', label: 'Color', options: opt(['none', 'None'], ['tint', 'Tint'], ['accent', 'Accent'], ['second', 'Second accent'], ['ink', 'Text color']), def: 'none' }, { key: 'href', type: 'link', label: 'Link' }] },
        { key: 'gap', type: 'range', label: 'Gap', min: 0, max: 120, step: 4, unit: 'px', def: 24 }, { key: 'drift', type: 'toggle', label: 'Pictures drift inside their frames', def: true }],
      preset: { heading: 'The long\nway round', items: [{ title: 'One', size: 'm', tone: 'accent' }, { title: 'Two', size: 'l', tone: 'tint' }, { title: 'Three', size: 's', tone: 'second' }] },
      render: (c, s) => scn(c, 'sideways', `<div class="x-row" style="--gap:${s.gap}px">${s.heading || c.edit ? `<div class="x-pan xz-m x-first">${title(c, s, 'h1 sz-xl', 'Heading')}</div>` : ''}${s.items.map((q, i) => { const m = c.media(q.media); const f = toneFill(c.doc.theme, q.tone); return linked(c, q.href, `x-pan xz-${q.size} xd-${f.k}${m ? ' has-m' : ''}`, `${m ? `<span class="x-pm">${vis(c, m, '70vw')}</span>` : ''}<span class="x-pt">${c.text(s, `items.${i}.title`, 'strong', 'h2', 'Title')}${c.text(s, `items.${i}.body`, 'span', 'pre', '')}</span>`).replace('class="x-pan', `style="${f.st}" class="x-pan`); }).join('')}</div>`, { screens: Math.max(1.5, s.items.length * 0.7), still: 0, data: s.drift ? ' data-drift' : '' })
    },
    orbit: {
      scene: true, label: 'Orbit', group: G, hint: 'Pictures and videos circle a heading, passing in front of it and behind it', style: FULL,
      fields: [HEAD, { key: 'text', type: 'rich', label: 'Text' }, BUTTONS, pics('Pictures and videos', 18), { key: 'osize', type: 'range', label: 'Picture size', min: 5, max: 40, step: 1, unit: '%', def: 15 }, { key: 'tip', type: 'range', label: 'Tilt', min: -40, max: 40, step: 1, unit: '°', def: 14 }, { key: 'speed', type: 'range', label: 'Seconds for one turn', min: 8, max: 120, step: 2, def: 40 }, { key: 'cut', type: 'select', label: 'Picture shape', options: opt(['rect', 'As it is'], ['square', 'Rounded square'], ['circle', 'Circle']), def: 'square' }, { key: 'line', type: 'toggle', label: 'Draw the orbit line', def: true }, { key: 'height', type: 'range', label: 'Height', min: 50, max: 100, step: 5, unit: '% of screen', def: 100 }],
      preset: { heading: 'Everything\naround one idea' },
      render: (c, s) => scn(c, 'orbit', `<div class="x-mid">${title(c, s, 'h1 sz-xl')}${c.rich(s, 'text', 'lead', '')}${buttons(c, s.buttons)}</div>${s.line ? '<i class="x-ol" aria-hidden="true"></i>' : ''}<div class="x-sky">${s.images.map((x, i) => { const m = c.media(x.media); return m ? linked(c, x.href, 'x-op', vis(c, m, '30vw', i < 6)).replace('class="x-op"', `class="x-op${m.fit === 'w' ? ' whole' : ''}" style="--i:${i};--ar:${(s.cut === 'rect' || m.fit === 'w') && m.w && m.h ? (m.w / m.h).toFixed(3) : 1}"`) : ''; }).join('') || (c.edit ? empty(c, 'Choose pictures in the panel') : '')}</div>`, { cls: 'xc-' + s.cut, data: ` data-tip="${s.tip}" data-speed="${s.speed}"` }).replace('class="x-stg"', `class="x-stg" style="--h:${s.height};--os:${s.osize};--tip:${s.tip}deg"`)
    },
    desktop: {
      scene: true, label: 'Desktop', group: G, hint: 'Your site as a computer: icons, windows visitors can drag, and a clock', style: FULL,
      variants: opt(['classic', 'Classic'], ['glass', 'Glass'], ['tv', 'Inside a television']),
      fields: [{ ...HEAD, label: 'Name in the menu bar' }, { key: 'items', type: 'items', label: 'Icons', max: 30, title: 'title', fields: [{ key: 'title', type: 'text', label: 'Name' }, { key: 'icon', type: 'media', label: 'Icon', accept: 'image' }, { key: 'media', type: 'media', label: 'Picture or video in the window', accept: 'visual' }, { key: 'body', type: 'textarea', label: 'Text in the window' }, ...BTN, { key: 'direct', type: 'toggle', label: 'Open the link instead of a window' }, { key: 'open', type: 'toggle', label: 'Open at the start' }] },
        { key: 'mark', type: 'text', label: 'Words on the wallpaper' }, { key: 'wall', type: 'media', label: 'Wallpaper', accept: 'visual' }, { key: 'height', type: 'range', label: 'Height', min: 50, max: 100, step: 5, unit: '% of screen', def: 100 }],
      preset: { heading: 'My OS', items: [{ title: 'Read me', body: 'Double check the date, then write to me.', open: true }, { title: 'Work' }, { title: 'About' }, { title: 'Contact' }] },
      render(c, s) {
        const FILE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 4h20l10 10v30H10z" fill="var(--bg)" stroke="var(--fg)" stroke-width="2"/><path d="M30 4v10h10M16 22h18M16 29h18M16 36h11" fill="none" stroke="var(--fg)" stroke-width="2"/></svg>';
        const w = c.media(s.wall), id = (i) => `w-${esc(s.id)}-${i}`;
        const icons = s.items.map((q, i) => { const m = c.media(q.icon) || (c.media(q.media)?.kind === 'image' && c.media(q.media)), inner = `<span class="x-ii">${m ? c.img(m, { sizes: '80px', r: '1/1', alt: '' }) : FILE}</span><span class="x-in">${esc(q.title || 'Untitled')}</span>`; return q.direct && q.href ? `<a class="x-ic" ${c.href(q.href, !!q.newTab)}>${inner}</a>` : `<button type="button" class="x-ic" data-win="${id(i)}" aria-expanded="false">${inner}</button>`; }).join('');
        const wins = s.items.map((q, i) => { if (q.direct && q.href) return ''; const m = c.media(q.media); return `<section class="x-w" id="${id(i)}" style="--i:${i}" aria-label="${esc(q.title || 'Window')}"${q.open ? ' data-open' : ''}><header><button type="button" class="x-x" aria-label="Close ${esc(q.title)}"></button><h3>${esc(q.title || 'Untitled')}</h3></header><div class="x-wb">${m ? `<div class="im">${vis(c, m, '40vw')}</div>` : ''}${c.text(s, `items.${i}.body`, 'p', 'pre', 'Text')}${q.btn ? `<div class="btns">${button(c, q)}</div>` : ''}</div></section>`; }).join('');
        return scn(c, 'desktop', `<div class="x-tv"><div class="x-glass">${w ? `<div class="x-paper">${vis(c, w, '100vw', true)}</div>` : ''}${s.mark ? `<div class="x-mark h1" aria-hidden="true">${esc(s.mark)}</div>` : ''}<div class="x-menu"><strong>${c.text(s, 'heading', c.first ? 'h1' : 'h2', '', 'Name') || esc(c.doc.title)}</strong><span class="x-clock"></span></div><div class="x-icons">${icons}</div>${wins}</div></div>`, { cls: 'xy-' + s.variant }).replace('class="x-stg"', `class="x-stg" style="--h:${s.height}"`);
      }
    },
    listen: {
      scene: true, label: 'Listening room', group: G, hint: 'Your tracks, with shapes that move to the music', style: FULL,
      variants: opt(['ring', 'Ring'], ['bars', 'Wall of bars'], ['wave', 'Landscape']),
      fields: [HEAD, { key: 'text', type: 'rich', label: 'Text' }, { key: 'items', type: 'items', label: 'Tracks', max: 40, title: 'title', fields: [{ key: 'title', type: 'text', label: 'Title' }, { key: 'sub', type: 'text', label: 'Detail' }, { key: 'media', type: 'media', label: 'Audio file', accept: 'audio' }, { key: 'cover', type: 'media', label: 'Cover', accept: 'image' }, { key: 'href', type: 'link', label: 'Link', hint: 'Somewhere to buy or stream it' }] }, { key: 'height', type: 'range', label: 'Height', min: 50, max: 100, step: 5, unit: '% of screen', def: 100 }],
      preset: { heading: 'Turn it up', items: [{ title: 'First track', sub: '3:12' }, { title: 'Second track', sub: '4:05' }] },
      render: (c, s) => scn(c, 'listen', `<canvas aria-hidden="true"></canvas><div class="x-room"><div>${title(c, s, 'h1 sz-xl')}${c.rich(s, 'text', 'lead', '')}</div><ol class="x-trk2">${s.items.map((q, i) => { const m = c.media(q.media), k = c.media(q.cover); return `<li class="x-t"${m ? ` data-src="${esc(m.src())}"` : ''}><button type="button" class="x-play" aria-label="Play ${esc(q.title || 'track')}"${m ? '' : ' disabled'}>${k ? c.img(k, { sizes: '64px', r: '1/1', alt: '' }) : ''}<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M8 5v14l11-7z"/><path class="pa" d="M7 5h4v14H7zM14 5h4v14h-4z"/></svg></button><span>${c.text(s, `items.${i}.title`, 'strong', '', 'Title')}${c.text(s, `items.${i}.sub`, 'span', 'meta', '')}</span>${q.href ? `<a ${c.href(q.href)}>Get it</a>` : m || !c.edit ? '' : '<span class="meta">Add an audio file</span>'}<i class="x-seek"></i>${m ? `<audio preload="none" controls src="${esc(m.src())}"></audio>` : ''}</li>`; }).join('')}</ol></div>`, { data: ` data-kind="${s.variant}"` }).replace('class="x-stg"', `class="x-stg" style="--h:${s.height}"`)
    }
  });
};
