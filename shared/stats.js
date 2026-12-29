// Scenes made of numbers: stats that take turns, and graphs that draw themselves. Everything is drawn in the exact colors
// of the palette on the section's own background, with no lighting that would shift them.
import { esc, clamp } from './util.js';
import { contrast, readableOn, toneHex } from './theme.js';
import { TONES } from './originals.js';

// Reads numbers however they were typed: with commas, spaces or new lines between them, with $ or %, and with 1,200 for twelve hundred
// when something other than a bare comma separates the values.
export const figuresIn = (s, max = 60) => { let t = String(s ?? '').trim(); if (/[,;]\s|[;\n]|\d\s+\S*\d/.test(t)) t = t.replace(/(\d),(?=\d{3}(?!\d))/g, '$1'); return t.split(/[,;\s]+/).map((x) => parseFloat(x.replace(/[^\d.eE+-]/g, ''))).filter(Number.isFinite).slice(0, max); };
const round = (n) => Math.round(n * 100) / 100;
// How full a ring, a bar or a grid of dots is: the number itself when it is a percentage, the slider otherwise.
const share = (q) => { const m = /(-?\d+(?:\.\d+)?)\s*%/.exec(q.value); return clamp(m ? +m[1] : q.part, 0, 100); };

export const stats = ({ HEAD, opt, empty, scn, title, FULL }) => {
  const G = 'Stats', per = (def) => ({ key: 'per', type: 'range', label: 'Scrolling for each', min: 0.3, max: 3, step: 0.1, unit: ' screens', def });
  // A color that can be read as text on the background. One too close to it gives way to the text color.
  const inkFor = (t, k) => (contrast(k, t.bg) >= 1.7 ? k : t.fg);
  const chart = (c, q) => {
    const p = share(q);
    if (q.show === 'ring') return `<svg class="x-ch2 ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50"/><circle class="v" cx="60" cy="60" r="50" pathLength="100" style="--p:${p}"/></svg>`;
    if (q.show === 'bar') return `<div class="x-ch2 bar" aria-hidden="true"><i style="--p:${p}"></i></div>`;
    if (q.show === 'dots') return `<div class="x-ch2 dots" aria-hidden="true">${Array.from({ length: 100 }, (_, i) => `<i${i < Math.round(p) ? ` class="v" style="--o:${i}"` : ''}></i>`).join('')}</div>`;
    if (q.show === 'line') { const l = figuresIn(q.points); if (l.length < 2) return c.edit ? empty(c, 'Type at least two points for this line in the panel') : ''; const lo = Math.min(...l), hi = Math.max(...l), at = l.map((v, i) => `${round(4 + (i / (l.length - 1)) * 232)} ${round(92 - ((v - lo) / (hi - lo || 1)) * 80)}`); return `<svg class="x-ch2 spark" viewBox="0 0 240 100" aria-hidden="true"><path class="base" d="M4 98H236"/><path class="v" pathLength="100" d="M${at.join('L')}"/><path class="run" pathLength="100" d="M${at.join('L')}"/><circle class="beat" cx="${at.at(-1).split(' ')[0]}" cy="${at.at(-1).split(' ')[1]}" r="5"/><circle cx="${at.at(-1).split(' ')[0]}" cy="${at.at(-1).split(' ')[1]}" r="5"/></svg>`; }
    return '';
  };
  return {
    figures: {
      scene: true, label: 'Stats, one at a time', group: G, hint: 'Each stat gets its moment. Scrolling lights one up, counts it up and draws its chart, then hands over to the next.', style: FULL,
      variants: opt(['stage', 'One fills the screen'], ['list', 'A list that lights up'], ['wheel', 'Numbers on a turning wheel'], ['cards', 'Wall of cards']),
      fields: [HEAD, { key: 'items', type: 'items', label: 'Stats', max: 12, title: 'value', fields: [{ key: 'value', type: 'text', label: 'Number', ph: '1,200+', hint: 'With any sign you like: $4.2M, 98%, 12x' }, { key: 'title', type: 'text', label: 'Label' }, { key: 'body', type: 'textarea', label: 'Details' },
        { key: 'show', type: 'select', label: 'Chart beside it', options: opt(['none', 'None'], ['ring', 'Ring'], ['bar', 'Bar'], ['dots', 'Hundred dots'], ['line', 'Small line graph']), def: 'none' }, { key: 'part', type: 'range', label: 'How full', hint: 'A number with a % sign sets this by itself', min: 0, max: 100, step: 1, unit: '%', def: 75, when: (q) => ['ring', 'bar', 'dots'].includes(q.show) && !/\d\s*%/.test(q.value) }, { key: 'points', type: 'text', label: 'Points on the line', hint: 'Two or more numbers with commas or spaces between them', def: '4, 7, 6, 11, 18', when: (q) => q.show === 'line' }, { key: 'tone', type: 'tone', label: 'Color', options: TONES, def: 'accent' }] }, per(0.9),
        { key: 'flood', type: 'toggle', label: 'Fill the background with each color', hint: 'Off keeps one solid background throughout', def: false }],
      preset: { heading: 'In numbers', items: [{ value: '98%', title: 'Would hire again', show: 'ring' }, { value: '1,200+', title: 'Projects delivered', show: 'line', points: '3, 5, 9, 14, 22, 31', tone: 'second' }, { value: '64%', title: 'Work from referrals', show: 'dots' }] },
      render(c, s) {
        const n = s.items.length; if (!n) return empty(c, 'Add a stat in the panel'); const t = c.doc.theme;
        return scn(c, 'figures', `${s.heading || c.edit ? title(c, s, 'h2 x-top', '') : ''}<div class="x-fgs">${s.items.map((q, i) => { const k = toneHex(t, q.tone); return `<article class="x-fg${q.show !== 'none' ? ' has-c' : ''}" style="--i:${i};--k:${k};--c:${inkFor(t, k)};--t:${readableOn(k, t.fg, t.bg)};--len:${Math.max(2, q.value.length)}"><div class="x-fv">${c.text(s, `items.${i}.value`, 'p', 'h1 x-fnum', '0')}${c.text(s, `items.${i}.title`, 'h3', 'h3', 'Label')}</div><div class="x-fd">${chart(c, q)}${c.text(s, `items.${i}.body`, 'p', 'lead pre', '')}</div></article>`; }).join('')}</div><div class="x-fp2" aria-hidden="true">${s.items.map(() => '<i></i>').join('')}</div>`, { screens: Math.max(1, n * s.per), still: 0.6 / n, cls: `xn2-${s.variant}${s.flood ? ' flood' : ''}`, data: ` data-n="${n}" data-kind="${s.variant}"` });
      }
    },
    graph: {
      scene: true, label: 'Graph that draws itself', group: G, hint: 'A line, area or bar graph that draws as visitors scroll. It stops at every point, lights it up and shows its value, then pulls back to show the whole thing.', style: FULL,
      variants: opt(['flat', 'Line graph'], ['line', 'Line graph in 3D'], ['area', 'Filled area in 3D'], ['bars', 'Bars'], ['bars3', 'Bars in 3D']),
      fields: [HEAD, { key: 'text', type: 'rich', label: 'Text' }, { key: 'labels', type: 'textarea', label: 'Labels along the bottom', hint: 'One for each point, separated by commas', ph: '2022, 2023, 2024' },
        { key: 'items', type: 'items', label: 'Data sets', hint: 'Each one is a line or a set of bars', max: 4, title: 'title', fields: [{ key: 'title', type: 'text', label: 'Name' }, { key: 'points', type: 'textarea', label: 'Values', hint: 'Two or more numbers with commas or spaces between them', def: '12, 18, 31' }, { key: 'tone', type: 'tone', label: 'Color', options: TONES, def: 'accent' }] },
        { key: 'before', type: 'text', label: 'Before each value', ph: '$', max: 8 }, { key: 'after', type: 'text', label: 'After each value', ph: 'k', max: 12 }, { key: 'notes', type: 'textarea', label: 'Notes', hint: 'One line for each point, shown while it is lit. Leave a line empty to skip a point.' }, per(0.6),
        { key: 'smooth', type: 'toggle', label: 'Curved lines', hint: 'Turn off for straight lines between points', def: true }, { key: 'zero', type: 'toggle', label: 'Scale starts at zero', hint: 'Bars always do', def: true }],
      preset: { heading: 'Growing up', labels: '2021, 2022, 2023, 2024, 2025, 2026', items: [{ title: 'Projects', points: '12, 19, 27, 41, 58, 80' }], notes: 'The first year\n\n\nA second studio' },
      render(c, s) {
        const t = c.doc.theme, rows = s.items.map((q) => ({ q, v: figuresIn(q.points), k: inkFor(t, toneHex(t, q.tone)) })).filter((r) => r.v.length > 1), n = Math.min(60, Math.max(0, ...rows.map((r) => r.v.length))); if (!rows.length) return empty(c, 'Add a line with at least two values in the panel');
        const lab = s.labels.split(/[,\n]+/).map((x) => x.trim()), note = s.notes.split('\n').map((x) => x.trim()), dp = Math.min(3, Math.max(0, ...rows.flatMap((r) => r.v.map((v) => (String(v).split('.')[1] || '').length)))), say = (v) => (v === undefined ? '' : `${v < 0 ? '-' : ''}${s.before}${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })}${s.after}`);
        // Without movement: the same graph, drawn flat, with its values in a table underneath.
        const all = rows.flatMap((r) => r.v), bars = s.variant.startsWith('bars'), lo = Math.min(...all, ...(s.zero || bars ? [0] : [])), hi = Math.max(...all, ...(s.zero || bars ? [0] : [])), y = (v) => round(290 - ((v - lo) / (hi - lo || 1)) * 270), x = (i) => round(bars ? ((i + 0.5) / n) * 1000 : 8 + (i / (n - 1)) * 984);
        const plain = `<svg class="x-gs" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">${rows.map((r, j) => (bars ? r.v.map((v, i) => { const w = 700 / n / rows.length; return `<rect x="${round(x(i) - 350 / n + j * w)}" y="${Math.min(y(v), y(0))}" width="${round(w * 0.94)}" height="${round(Math.abs(y(v) - y(0)))}" fill="${r.k}"/>`; }).join('') : `<path d="M${r.v.map((v, i) => `${x(i)} ${y(v)}`).join('L')}" fill="none" stroke="${r.k}" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`)).join('')}</svg>`;
        const table = `<div class="x-gt"><table><thead><tr><th scope="col"><span class="sr">Point</span></th>${rows.map((r) => `<th scope="col" style="color:${r.k}">${esc(r.q.title || 'Value')}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: n }, (_, i) => `<tr><th scope="row">${esc(lab[i] || String(i + 1))}${note[i] ? `<small>${esc(note[i])}</small>` : ''}</th>${rows.map((r) => `<td>${esc(say(r.v[i]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        const data = JSON.stringify({ l: rows.map((r) => ({ t: r.q.title, v: r.v, k: r.k })), x: Array.from({ length: n }, (_, i) => lab[i] || ''), n: note.slice(0, n), b: s.before, a: s.after, dp });
        return scn(c, 'graph', `<canvas aria-hidden="true"></canvas><div class="x-lead0">${title(c, s, 'h1 sz-xl')}${c.rich(s, 'text', 'lead', '')}</div>${plain}${table}`, { screens: Math.max(2, (n + 1) * s.per), still: 1, cls: 'xg2-' + s.variant, data: ` data-n="${n}" data-kind="${s.variant}"${s.smooth ? ' data-smooth' : ''}${s.zero ? ' data-zero' : ''} data-g="${esc(data)}"` });
      }
    }
  };
};
