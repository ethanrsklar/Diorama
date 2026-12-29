// More of Diorama's own scenes, all in three dimensions: a city that spells your name, a small planet, a museum at night,
// a snow globe, a pop-up book, something buried in sand, and pictures that only line up from one spot.
// The same rule applies: readable HTML first, the scene on top.
import { esc, clamp, inked } from './util.js';
import { ownTone, readableOn, toneHex } from './theme.js';
import { CUT, rnd, DROPS, inkOf, TONES } from './originals.js';

const POPS = [['none', 'Nothing'], ...DROPS.filter(([k]) => k !== 'picture')];
export const originals3d = ({ HEAD, BTN, opt, buttons, empty, scn, vis, shape, title, linked, FULL, BUTTONS, len }) => {
  const G = 'Diorama originals in 3D', cv = '<canvas aria-hidden="true"></canvas>';
  const tip = (t) => `<p class="x-tip2" aria-hidden="true">${t}</p>`;
  const pic = (label = 'Picture or video') => ({ key: 'media', type: 'media', label, accept: 'visual' }), film = (m) => (m?.kind === 'video' ? ' film' : '');
  const per = (def) => ({ key: 'per', type: 'range', label: 'Scrolling for each', min: 0.5, max: 3, step: 0.25, unit: ' screens', def });
  const END = { key: 'end', type: 'text', label: 'Words at the end' };
  const end = (s, cls = 'h1 sz-xl') => (s.end ? `<p class="x-out ${cls}">${inked(s.end)}</p>` : '');
  const idx = (s, label) => (s.items.length > 1 ? `<nav class="x-idx" aria-label="${label}">${s.items.map((q, i) => `<button type="button" data-to="${i}"><span>${String(i + 1).padStart(2, '0')}</span> ${esc(q.title || 'Untitled')}</button>`).join('')}</nav>` : '');
  return {
    city: {
      scene: true, label: 'City that spells a word', group: G, hint: 'Visitors start down in the streets at night. Scrolling lifts them over the roofs, and the towers turn out to be your name.', style: FULL,
      variants: opt(['night', 'Night'], ['dusk', 'Dusk'], ['day', 'Daylight'], ['model', 'White model']),
      fields: [{ ...HEAD, label: 'Words the city spells', max: 40, hint: 'One to three short lines read best' }, { key: 'text', type: 'rich', label: 'Text' }, BUTTONS, { key: 'intro', type: 'text', label: 'Line at street level' }, { key: 'tall', type: 'range', label: 'Height of the towers', min: 20, max: 140, step: 5, unit: '%', def: 75 }, { key: 'cars', type: 'toggle', label: 'Traffic in the streets', def: true }, len(3)],
      preset: { heading: 'YOUR\nNAME', intro: 'Start on the ground.' },
      render: (c, s) => scn(c, 'city', `${cv}${title(c, s, 'h1 sz-xl x-ghosted', 'Words the city spells')}${s.intro ? `<p class="x-intro h2">${inked(s.intro)}</p>` : ''}<div class="x-cap">${c.rich(s, 'text', 'lead', '')}${buttons(c, s.buttons)}</div>`, { screens: s.len, still: 0.93, cls: 'xy-' + s.variant, data: ` data-tone="${['night', 'dusk'].includes(s.variant) ? 'light' : 'dark'}" data-sky="${s.variant}" data-tall="${s.tall}"${s.cars ? ' data-cars' : ''}` })
    },
    planet: {
      scene: true, label: 'Small planet', group: G, hint: 'A little world made in your colors, with your projects planted around it. Scrolling or dragging rolls it from one to the next, through day and night.', style: FULL,
      variants: opt(['side', 'Words beside it'], ['big', 'Close up, from below']),
      fields: [HEAD, { key: 'text', type: 'rich', label: 'Text' }, { key: 'items', type: 'items', label: 'Places', max: 12, title: 'title', fields: [{ key: 'title', type: 'text', label: 'Name' }, { key: 'body', type: 'textarea', label: 'Text' }, pic(), ...BTN] }, per(1),
        { key: 'seed', type: 'range', label: 'World number', hint: 'Every number is a different map', min: 1, max: 99, step: 1, def: 7 }, { key: 'sea', type: 'range', label: 'Water', min: 0, max: 100, step: 5, unit: '%', def: 55 }, { key: 'clouds', type: 'toggle', label: 'Clouds', def: true }, { key: 'stars', type: 'toggle', label: 'Stars behind it', hint: 'Turn off for a plain color. A backdrop, picture or video from Background replaces them.', def: true }],
      preset: { heading: 'A small world', items: [{ title: 'First place' }, { title: 'Second place' }, { title: 'Third place' }] },
      render(c, s) {
        const n = s.items.length; if (!n) return empty(c, 'Add a place in the panel');
        return scn(c, 'planet', `${cv}<div class="x-pins" aria-hidden="true">${s.items.map((q, i) => `<button type="button" tabindex="-1" class="x-pin" data-to="${i}"><i></i><span>${esc(q.title || String(i + 1))}</span></button>`).join('')}</div><div class="x-lead0">${title(c, s, 'h1 sz-xl')}${c.rich(s, 'text', 'lead', '')}</div>${s.items.map((q, i) => { const m = c.media(q.media); return `<article class="x-plc" style="--i:${i}">${m ? `<div class="x-pic">${vis(c, m, '30vw', i < 2)}</div>` : ''}${c.text(s, `items.${i}.title`, 'h2', 'h2', 'Name')}${c.text(s, `items.${i}.body`, 'p', 'pre', '')}${q.btn ? buttons(c, [q]) : ''}</article>`; }).join('')}`, { screens: Math.max(1.5, n * s.per), still: 0, cls: 'xe-' + s.variant, data: ` data-n="${n}" data-seed="${s.seed}" data-sea="${s.sea}"${s.clouds ? ' data-clouds' : ''}${s.stars ? ' data-stars' : ''}` });
      }
    },
    monuments: {
      scene: true, label: 'Numbers as towers', group: 'Stats', hint: 'Your stats stand as towers with the numbers on their faces. Scrolling walks from one to the next, lighting each as it rises and counts up, then pulls back to show them all.', style: FULL,
      variants: opt(['towers', 'Towers in a row'], ['columns', 'Round columns'], ['ring', 'Towers in a circle']),
      fields: [HEAD, { key: 'text', type: 'rich', label: 'Text' }, { key: 'items', type: 'items', label: 'Numbers', max: 8, title: 'value', fields: [{ key: 'value', type: 'text', label: 'Number', ph: '1,200+', hint: 'With any sign you like: $4.2M, 98%, 12x' }, { key: 'title', type: 'text', label: 'Label' }, { key: 'body', type: 'textarea', label: 'Details', hint: 'Shown below while visitors stand in front of it' }, { key: 'tone', type: 'tone', label: 'Color', options: TONES, def: 'accent' }] }, per(1),
        { key: 'byval', type: 'toggle', label: 'Taller towers for larger numbers', hint: 'Turn off when the numbers measure different things', def: true }, { key: 'tall', type: 'range', label: 'Height of the towers', min: 50, max: 180, step: 5, unit: '%', def: 100 }, { key: 'floor', type: 'select', label: 'Floor and background', hint: 'Solid keeps the section color and your palette exact', options: opt(['solid', 'Solid color'], ['shaded', 'Lit, with shading'], ['polished', 'Lit, with reflections']), def: 'solid' }],
      preset: { heading: 'By the numbers', items: [{ value: '12', title: 'Years', tone: 'accent' }, { value: '80+', title: 'Projects', tone: 'second' }, { value: '9', title: 'Countries', tone: 'tint' }, { value: '98%', title: 'Would hire again', tone: 'ink' }] },
      render(c, s) {
        const n = s.items.length; if (!n) return empty(c, 'Add numbers in the panel'); const t = c.doc.theme, hex = (v) => toneHex(t, v);
        return scn(c, 'monuments', `${cv}<div class="x-lead0">${title(c, s, 'h1 sz-xl')}${c.rich(s, 'text', 'lead', '')}</div><div class="x-stats">${s.items.map((q, i) => `<article class="x-stt" style="--k:${hex(q.tone)};--t:${readableOn(hex(q.tone), t.fg, t.bg)}">${c.text(s, `items.${i}.value`, 'p', 'h1', '0')}${c.text(s, `items.${i}.title`, 'h2', 'h3', 'Label')}${c.text(s, `items.${i}.body`, 'p', 'pre', '')}</article>`).join('')}</div>`, { screens: Math.max(2, (n + 1.4) * s.per), still: 1, cls: 'xn-' + s.variant, data: ` data-n="${n}" data-kind="${s.variant}" data-tall="${s.tall}" data-floor="${s.floor}"${s.byval ? ' data-byval' : ''}` });
      }
    },
    museum: {
      scene: true, label: 'Museum after dark', group: G, hint: 'Your pictures hang in a building with the lights off. Visitors walk through by scrolling and carry the torch.', style: FULL,
      variants: opt(['torch', 'By torchlight'], ['lamps', 'Lamps notice you'], ['open', 'Lights on']),
      fields: [HEAD, { key: 'items', type: 'items', label: 'Pictures and videos on the walls', max: 12, title: 'title', fields: [{ key: 'title', type: 'text', label: 'Title' }, { key: 'body', type: 'text', label: 'Wall label', ph: 'Year, material, size' }, pic(), { key: 'href', type: 'link', label: 'Link' }] }, per(1.25), { key: 'wall', type: 'color', label: 'Wall paint', hint: 'Empty uses the accent color' }, END],
      preset: { heading: 'After hours', items: [{ title: 'Picture one' }, { title: 'Picture two' }, { title: 'Picture three' }], end: 'Mind the step' },
      render(c, s) {
        const n = s.items.length; if (!n) return empty(c, 'Add pictures in the panel');
        return scn(c, 'museum', `${cv}<div class="x-lead0">${title(c, s, 'h1 sz-xl')}</div>${s.items.map((q, i) => { const m = c.media(q.media); return linked(c, q.href, 'x-exh', `<div class="x-pic${film(m)}" data-ar="${m && m.w && m.h ? shape(m, 0.6, 1.7).toFixed(3) : 1.333}">${vis(c, m, '60vw', i < 3) || (c.edit ? empty(c, 'Add a picture') : '')}</div><div class="x-lbl">${c.text(s, `items.${i}.title`, 'h2', 'h3', 'Title')}${c.text(s, `items.${i}.body`, 'p', '', '')}</div>`); }).join('')}${end(s)}${tip(s.variant === 'torch' ? 'Point the torch' : 'Look around')}`, { screens: Math.max(2, (n + 0.6) * s.per), still: 0.5 / (n + 0.6), cls: 'xm-' + s.variant, data: ` data-tone="light" data-n="${n}" data-lit="${s.variant}"${/^#[0-9a-f]{6}$/i.test(s.wall) ? ` data-wall="${s.wall}"` : ''}` });
      }
    },
    globe: {
      scene: true, label: 'Snow globe', group: G, hint: 'A glass globe that visitors shake with the pointer or by dragging. Scrolling goes through the glass and stands them in the snow.', style: FULL,
      variants: opt(['house', 'A house'], ['forest', 'A forest'], ['town', 'A town'], ['picture', 'Your picture']),
      fields: [HEAD, { key: 'text', type: 'rich', label: 'Text' }, BUTTONS, { ...pic('Picture or video inside'), when: (s) => s.variant === 'picture' }, { key: 'flake', type: 'select', label: 'What falls', options: opt(['snow', 'Snow'], ['glitter', 'Glitter'], ['petals', 'Petals']), def: 'snow' }, { key: 'much', type: 'range', label: 'How much', min: 20, max: 200, step: 10, unit: '%', def: 100 }, { key: 'end', type: 'text', label: 'Words once inside' }, len(2.5)],
      preset: { heading: 'Shake it', end: 'Now you are in it' },
      render: (c, s) => { const m = s.variant === 'picture' && c.media(s.media); return scn(c, 'globe', `<canvas aria-hidden="true"></canvas><canvas class="x-flk" aria-hidden="true"></canvas>${m ? `<div class="x-pic${film(m)}" data-ar="${m.w && m.h ? shape(m, 0.55, 1.9).toFixed(3) : 1.778}">${vis(c, m, '60vw', true)}</div>` : ''}<div class="x-lead0">${title(c, s, 'h1 sz-xl')}</div><div class="x-cap">${c.rich(s, 'text', 'lead', '')}${buttons(c, s.buttons)}</div>${end(s)}`, { screens: s.len, still: 0, data: ` data-in="${s.variant}" data-flake="${s.flake}" data-much="${s.much}"` }); }
    },
    popup: {
      scene: true, label: 'Pop-up book', group: G, hint: 'A book opens on the table. Each page turn stands up a new paper scene around your picture.', style: FULL,
      fields: [{ ...HEAD, label: 'Title on the cover' }, { key: 'sub', type: 'text', label: 'Small line on the cover' }, { key: 'items', type: 'items', label: 'Pages', max: 10, title: 'title', fields: [{ key: 'title', type: 'text', label: 'Title' }, { key: 'body', type: 'textarea', label: 'Text' }, pic('Picture or video that stands up'), { key: 'back', type: 'select', label: 'Paper behind it', options: POPS, def: 'peaks' }, { key: 'front', type: 'select', label: 'Paper in front of it', options: POPS, def: 'trees' }, { key: 'tone', type: 'tone', label: 'Page color', options: TONES, def: 'paper' }, ...BTN] }, per(1)],
      preset: { heading: 'A short\nstory', sub: 'Scroll to open', items: [{ title: 'Page one', back: 'peaks', front: 'trees' }, { title: 'Page two', back: 'skyline', front: 'waves', tone: 'tint' }] },
      render(c, s) {
        const n = s.items.length; if (!n) return empty(c, 'Add a page in the panel');
        const cut = (k, i, j, tone) => { if (k === 'none') return ''; const d = CUT[k](rnd(i * 11 + j * 5 + k.length * 13 + 3)), fit = ['moon', 'crescent'].includes(k) ? 'xMidYMax meet' : 'none'; return `<div class="x-pp3" data-y="${j ? 0.72 : 0.16}" data-h="${j ? 0.3 : 0.62}" aria-hidden="true"><svg viewBox="0 0 1200 500" preserveAspectRatio="${fit}"><path d="${d}" style="fill:${tone}"/></svg></div>`; };
        return scn(c, 'popup', `<div class="x-book"><div class="x-cov">${title(c, s, 'h1')}${s.sub ? `<p>${inked(s.sub)}</p>` : ''}</div>${s.items.map((q, i) => { const m = c.media(q.media), bg = inkOf(c, q.tone), on = ownTone(q.tone) ? readableOn(toneHex(c.doc.theme, q.tone), c.doc.theme.fg, c.doc.theme.bg) : { accent: 'var(--on-a1)', second: 'var(--on-a2)', ink: 'var(--bg)' }[q.tone] || 'var(--fg)'; return `<article class="x-spr" style="--i:${i};--pgc:${bg};--pgi:${on}"><div class="x-pg l">${c.text(s, `items.${i}.title`, 'h2', 'h2', 'Title')}</div><div class="x-pg r">${c.text(s, `items.${i}.body`, 'p', 'pre', '')}${q.btn ? buttons(c, [q]) : ''}</div>${cut(q.back, i, 0, q.tone === 'second' ? `color-mix(in srgb,${on} 40%,${bg})` : `color-mix(in srgb,var(--a2) 88%,${on})`)}${m ? `<div class="x-pp3 x-pic" data-y=".46" data-h=".56" data-ar="${m.w && m.h ? shape(m, 0.6, 1.9).toFixed(3) : 1.4}">${vis(c, m, '50vw', i < 2)}</div>` : ''}${cut(q.front, i, 1, q.tone === 'accent' ? on : 'var(--a1)')}</article>`; }).join('')}</div>`, { screens: Math.max(1, (n + 0.4) * s.per), still: 1 / (n + 0.4), data: ` data-n="${n}"` });
      }
    },
    buried: {
      scene: true, label: 'Buried', group: G, hint: 'A picture and your words lie under the ground. Visitors brush it away, it piles up at the sides, and the wind slowly covers it again.', style: FULL,
      variants: opt(['sand', 'Sand'], ['snow', 'Snow'], ['soil', 'Dark soil'], ['theme', 'Dust in your accent color']),
      fields: [{ ...HEAD, label: 'Buried words', max: 40 }, pic('Buried picture or video'), { key: 'text', type: 'rich', label: 'Text' }, BUTTONS, { key: 'brush', type: 'range', label: 'Brush size', min: 4, max: 24, step: 1, unit: '%', def: 9 }, { key: 'wind', type: 'range', label: 'Covered again after', hint: '0 leaves it uncovered', min: 0, max: 120, step: 5, unit: 's', def: 30 }, { key: 'height', type: 'range', label: 'Height', min: 50, max: 100, step: 5, unit: '% of screen', def: 100 }],
      preset: { heading: 'DIG HERE' },
      render: (c, s) => { const m = c.media(s.media); return scn(c, 'buried', `${m ? `<div class="x-pic${film(m)}">${vis(c, m, '100vw', true)}</div>` : ''}${cv}${title(c, s, 'h1 sz-xl x-ghosted', 'Buried words')}<div class="x-cap">${c.rich(s, 'text', 'lead', '')}${buttons(c, s.buttons)}</div>${tip('Brush it away')}`, { cls: 'xd2-' + s.variant, data: `${{ sand: ' data-tone="dark"', snow: ' data-tone="dark"', soil: ' data-tone="light"', theme: '' }[s.variant]} data-dirt="${s.variant}" data-brush="${s.brush}" data-wind="${s.wind}"` }).replace('class="x-stg"', `class="x-stg" style="--h:${s.height}"`); }
    },
    shards: {
      scene: true, label: 'One true angle', group: G, hint: 'Each picture is in pieces, hanging at different depths. Scrolling walks around it until everything lines up for a moment.', style: FULL,
      fields: [{ key: 'items', type: 'items', label: 'Pictures and videos', max: 10, title: 'title', fields: [{ key: 'title', type: 'text', label: 'Title' }, { key: 'body', type: 'text', label: 'Small line' }, pic(), { key: 'href', type: 'link', label: 'Link' }] }, per(1.25), { key: 'cuts', type: 'range', label: 'Pieces across', min: 3, max: 9, step: 1, def: 6 }, { key: 'deep', type: 'range', label: 'Depth', min: 20, max: 100, step: 5, unit: '%', def: 70 }],
      preset: { items: [{ title: 'First picture' }, { title: 'Second picture' }] },
      render(c, s) {
        const n = s.items.length; if (!n) return empty(c, 'Add pictures in the panel');
        return scn(c, 'shards', `<div class="x-room3">${s.items.map((q, i) => { const m = c.media(q.media); return linked(c, q.href, 'x-shp', `<div class="x-pic${film(m)}" data-ar="${m && m.w && m.h ? shape(m, 0.6, 1.9).toFixed(3) : 1.4}">${vis(c, m, '70vw', i < 2) || (c.edit ? empty(c, 'Add a picture') : '')}</div><div class="x-lbl">${c.text(s, `items.${i}.title`, c.first && !i ? 'h1' : 'h2', 'h2', 'Title')}${c.text(s, `items.${i}.body`, 'p', '', '')}</div>`).replace('class="x-shp"', `class="x-shp" style="--i:${i}"`); }).join('')}</div>${idx(s, 'Pictures')}`, { screens: Math.max(1.5, n * s.per), still: 0.5 / n, data: ` data-n="${n}" data-cuts="${s.cuts}" data-deep="${s.deep}"` });
      }
    }
  };
};
