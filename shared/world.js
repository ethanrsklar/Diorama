// Site-wide immersive settings: the live backdrop, the entrance, sound, the cursor, scrolling, page changes and the screen.
// Everything here is optional. Visitors who ask their device for less motion get the same content, standing still.
import { esc, isHex } from './util.js';

const o = (...a) => a, tab = (t, l) => l.map((f) => ({ ...f, tab: t }));
export const LIVE = o(['none', 'None'], ['mist', 'Mist'], ['liquid', 'Liquid color'], ['contour', 'Contour lines'], ['stars', 'Star field'], ['dither', 'Dithered waves'], ['hills', 'Rolling hills'], ['floor', 'Horizon grid'], ['static', 'TV static'], ['ripple', 'Ripples'], ['daylight', 'The sky where the visitor is'], ['gradient', 'Soft gradient'], ['clouds', 'Daytime clouds'], ['sea', 'Open water'], ['leaves', 'Light through leaves'], ['paper', 'Folded paper'], ['velvet', 'Velvet curtain'], ['rays', 'Turning sunburst'], ['spots', 'Spots'], ['bokeh', 'Out-of-focus lights']);
export const BACKDROP = [
  { key: 'live', type: 'select', label: 'Live backdrop', hint: 'Drawn in your palette. It moves with the pointer and the scroll.', options: LIVE, def: 'none' },
  { key: 'liveK', type: 'range', label: 'Strength', min: 10, max: 100, step: 5, unit: '%', def: 70, when: (s) => s.live !== 'none' },
  { key: 'liveV', type: 'range', label: 'Speed', min: 0, max: 300, step: 10, unit: '%', def: 100, when: (s) => s.live !== 'none' },
  { key: 'liveS', type: 'range', label: 'Scale', min: 40, max: 250, step: 10, unit: '%', def: 100, when: (s) => s.live !== 'none' }
];
const gate = (w) => w.gate !== 'none';
export const WORLD_FIELDS = [
  ...tab('Backdrop', BACKDROP.map((f) => (f.key === 'live' ? { ...f, label: 'Behind the whole site', hint: 'Sits still behind every page while sections in the Base color scroll over it.' } : f))),
  ...tab('Entrance', [
    { key: 'gate', type: 'select', label: 'Entrance screen', options: o(['none', 'None'], ['click', 'Title and a button'], ['sound', 'Sound on or off, in giant blocks'], ['hold', 'Hold to enter'], ['start', 'Press start']), def: 'none', hint: 'Shows on the first page of a visit. See it in Preview.' },
    { key: 'gateTitle', type: 'text', label: 'Title', max: 120, hint: 'Empty uses the site title', when: gate }, { key: 'gateText', type: 'text', label: 'Line under it', max: 200, when: gate },
    { key: 'gateBtn', type: 'text', label: 'Main button', max: 40, hint: 'Empty uses a standard one. Entering this way turns sound on when the site has sound.', when: gate }, { key: 'gateAlt', type: 'text', label: 'Second button', max: 40, hint: 'Enters without sound', when: (w) => gate(w) && w.gate !== 'hold' },
    { key: 'gateMedia', type: 'media', label: 'Picture or video behind it', accept: 'visual', when: gate }, { key: 'gateTone', type: 'select', label: 'Color', options: o(['base', 'Base'], ['tint', 'Tint'], ['inverse', 'Inverse'], ['accent', 'Accent']), def: 'base', when: gate },
    { key: 'gateOnce', type: 'toggle', label: 'Only once a visit', def: true, when: gate }]),
  ...tab('Sound', [
    { key: 'sound', type: 'select', label: 'Background sound', options: o(['none', 'None'], ['track', 'My own track'], ['pad', 'Built-in ambient tone']), def: 'none', hint: 'Never starts by itself. Visitors turn it on at the entrance or with the sound button.' },
    { key: 'track', type: 'media', label: 'Track', accept: 'audio', when: (w) => w.sound === 'track' }, { key: 'volume', type: 'range', label: 'Volume', min: 5, max: 100, step: 5, unit: '%', def: 45, when: (w) => w.sound !== 'none' },
    { key: 'ticks', type: 'toggle', label: 'Soft ticks on links and buttons', def: false, hint: 'Only while sound is on', when: (w) => w.sound !== 'none' },
    { key: 'soundAt', type: 'select', label: 'Sound button', options: o(['br', 'Bottom right'], ['bl', 'Bottom left'], ['bc', 'Bottom middle']), def: 'br', when: (w) => w.sound !== 'none' }]),
  ...tab('Cursor', [
    { key: 'cursor', type: 'select', label: 'Cursor', options: o(['none', 'Standard'], ['dot', 'Dot that grows on links'], ['ring', 'Trailing ring'], ['invert', 'Inverting disc'], ['cross', 'Crosshair with coordinates'], ['light', 'Spotlight']), def: 'none', hint: 'For visitors with a mouse. Touch screens are left alone.' },
    { key: 'curLabel', type: 'toggle', label: 'Say what a click does', def: true, hint: 'Shows View, Drag or Play inside the cursor', when: (w) => ['dot', 'ring', 'invert'].includes(w.cursor) }]),
  ...tab('Scroll', [
    { key: 'smooth', type: 'toggle', label: 'Weighted scrolling', def: false, hint: 'The page glides to a stop after the wheel does' }, { key: 'bar', type: 'toggle', label: 'Progress line at the top', def: false },
    { key: 'heads', type: 'select', label: 'Headings arrive by', options: o(['none', 'Just being there'], ['rise', 'Rising word by word'], ['letters', 'Letter by letter'], ['decode', 'Decoding'], ['focus', 'Coming into focus'], ['split', 'Color split']), def: 'none' }]),
  ...tab('Pages', [{ key: 'change', type: 'select', label: 'Between pages', options: o(['none', 'Nothing'], ['fade', 'Fade'], ['curtain', 'Curtain'], ['blocks', 'Blocks'], ['iris', 'Iris'], ['static', 'TV static']), def: 'none', hint: 'Plays on your published site. Preview shows the second half of it.' }, { key: 'changeC', type: 'color', label: 'Color', def: '', clear: true, hint: 'Empty uses the accent', when: (w) => !['none', 'fade', 'static'].includes(w.change) }]),
  ...tab('Screen', [
    { key: 'screen', type: 'select', label: 'Seen through', options: o(['none', 'Nothing'], ['crt', 'Scan lines'], ['tv', 'An old television'], ['film', 'Projected film'], ['tape', 'Video tape'], ['bars', 'Letterbox']), def: 'none' },
    { key: 'hudL', type: 'text', label: 'Bottom left note', max: 80, ph: 'Philadelphia {time}', hint: '{time} is the time where you are, {scroll} is how far down the page, {x} and {y} follow the pointer' }, { key: 'hudR', type: 'text', label: 'Bottom right note', max: 80, ph: 'Scroll {scroll}' }])
];
export const WORLD_TABS = ['Backdrop', 'Entrance', 'Sound', 'Cursor', 'Scroll', 'Pages', 'Screen'];

// The canvas a backdrop is drawn on. immerse.js fills it. Until then, or without WebGL, a still gradient shows.
export const backdrop = (s, cls = '') => (s.live && s.live !== 'none' ? `<div class="x-live xl-${s.live}${cls}" data-live="${s.live}" data-k="${s.liveK}" data-v="${s.liveV}" data-z="${s.liveS}" aria-hidden="true"><canvas></canvas></div>` : '');
// Parts that show in the editor too.
export function worldBack(c) {
  const w = c.doc.world; if (!w) return '';
  return backdrop(w, ' x-world') + (w.screen !== 'none' ? `<div class="x-screen xs-${w.screen}" aria-hidden="true"><i></i><b></b></div>` : '') + (w.hudL || w.hudR ? `<div class="x-hud" aria-hidden="true"${c.doc.tz ? ` data-tz="${esc(c.doc.tz)}"` : ''}>${w.hudL ? `<span data-t="${esc(w.hudL)}">${esc(fill(w.hudL))}</span>` : '<span></span>'}${w.hudR ? `<span data-t="${esc(w.hudR)}">${esc(fill(w.hudR))}</span>` : ''}</div>` : '');
}
const fill = (t) => t.replace('{time}', '12:00').replace('{scroll}', '0%').replace('{x}', '000').replace('{y}', '000');
export const worldClass = (w) => (w ? [w.live !== 'none' && 'x-wl', w.heads !== 'none' && 'x-hx xh-' + w.heads, w.screen !== 'none' && 'x-scr-' + w.screen, w.smooth && 'x-smooth'].filter(Boolean).join(' ') : '');
const hasSound = (c) => { const w = c.doc.world; return w.sound === 'pad' || (w.sound === 'track' && !!c.media(w.track)); };
// Parts that only a visitor gets: the entrance, the sound button, the cursor, the progress line and page changes.
export function worldFront(c, pic) {
  const w = c.doc.world; if (!w || c.edit) return ''; let h = ''; const snd = hasSound(c);
  if (snd) { const m = w.sound === 'track' && c.media(w.track); h += `<button type="button" class="x-snd at-${w.soundAt}" aria-pressed="false" aria-label="Sound" data-v="${w.volume}"${m ? ` data-src="${esc(m.src())}"` : ''}${w.ticks ? ' data-ticks' : ''}><i></i><i></i><i></i><i></i><span>Sound off</span></button>`; }
  if (w.cursor !== 'none') h += `<div class="x-cur xc-${w.cursor}" aria-hidden="true"${w.curLabel ? ' data-label' : ''}><i></i><b></b></div>`;
  if (w.bar) h += '<div class="x-bar" aria-hidden="true"></div>';
  if (w.change !== 'none') h += `<div class="x-page xp-${w.change}" data-change="${w.change}" aria-hidden="true"${isHex(w.changeC) ? ` style="--pc:${w.changeC}"` : ''}></div>`;
  if (w.gate !== 'none') {
    const m = c.media(w.gateMedia), t = w.gateTitle || c.doc.title, main = w.gateBtn || { click: snd ? 'Enter with sound' : 'Enter', sound: 'Turn on', hold: 'Hold to enter', start: 'Press start' }[w.gate], alt = w.gateAlt || (snd ? { click: 'or enter in silence', sound: 'Turn off', start: 'Start without sound' }[w.gate] : w.gate === 'sound' ? 'Enter' : '');
    h += `<dialog class="x-gate xg-${w.gate}${w.gateTone !== 'base' ? ' sc-' + w.gateTone : ''}${m ? ' has-m' : ''}" data-gate="${w.gate}"${w.gateOnce ? ' data-once' : ''} aria-label="${esc(t)}">${m ? `<div class="xg-m">${pic(c, m)}</div>` : ''}<div class="xg-in"><p class="xg-t h1">${esc(t)}</p>${w.gateText ? `<p class="xg-s">${esc(w.gateText)}</p>` : ''}<div class="xg-b">${w.gate === 'sound' && !snd ? '' : `<button type="button" class="xg-go" data-go="on">${w.gate === 'hold' ? '<svg viewBox="0 0 120 48" aria-hidden="true"><rect x="2" y="2" width="116" height="44" rx="22"/><rect class="r" x="2" y="2" width="116" height="44" rx="22" pathLength="100"/></svg>' : ''}<span>${esc(main)}</span></button>`}${alt ? `<button type="button" class="xg-no" data-go="off"><span>${esc(alt)}</span></button>` : ''}</div>${w.gate === 'hold' ? '<p class="xg-k">Hold the button or the space bar</p>' : ''}</div></dialog>`;
  }
  return h;
}
// Set before the page draws, so an entrance or a page change never flashes the page underneath.
export function worldHead(c) {
  const w = c.doc.world || {}; let s = "var r=document.documentElement.classList;if(!matchMedia('(prefers-reduced-motion:reduce)').matches)r.add('imm');";
  if (w.gate && w.gate !== 'none') s += `try{if(!${w.gateOnce ? "sessionStorage.getItem('ps-in')" : 'false'})r.add('x-gated')}catch(e){}`;
  if (w.change && w.change !== 'none') s += "try{if(sessionStorage.getItem('ps-pt')){r.add('x-turn')}}catch(e){}";
  return s;
}
const active = (w) => !!w && (['live', 'gate', 'sound', 'cursor', 'heads', 'change', 'screen'].some((k) => w[k] && w[k] !== 'none') || w.smooth || w.bar || !!w.hudL || !!w.hudR);
// Pages that use none of this never load its script or stylesheet.
export const immersive = (c, SECTIONS) => active(c.doc.world) || [c.page, ...(c.sealed ? c.doc.pages : [])].some((p) => (p?.sections || []).some((s) => (s.style.live && s.style.live !== 'none') || SECTIONS[s.type]?.scene || (s.blocks || []).some((b) => b.sec && SECTIONS[b.sec.type]?.scene)));
