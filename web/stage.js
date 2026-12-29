// The front page's stage: a design running as visitors would get it, in the same sandbox the editor's Preview uses.
import { html, useState, useEffect, useRef } from '../vendor/preact.js';
import { livePage, findPage, FRAME } from './live.js';
import { TEMPLATES } from '../shared/templates.js';
import { A } from './ui.js';

const SHOW = ['mainstreet', 'firstsnow', 'smallworld', 'afterhours', 'papermoon', 'vitrine'].map((id) => TEMPLATES.find((t) => t.id === id)).filter(Boolean);
// No entrance, sound or cursor here: this one shares the page with a menu and a start button.
const quiet = (t) => ({ ...t.doc, world: { ...t.doc.world, gate: 'none', sound: 'none', cursor: 'none', change: 'none', smooth: false } });
export function Stage() {
  const [i, setI] = useState(0), [at, setAt] = useState(''), frame = useRef(), now = useRef(); const t = SHOW[i]; now.current = { doc: quiet(t), at: at || t.doc.home };
  useEffect(() => {
    const on = (e) => {
      const m = e.data; if (!frame.current || e.source !== frame.current.contentWindow || !m?.ps) return; const { doc, at } = now.current;
      if (m.type === 'ready') frame.current.contentWindow.postMessage({ ps: 1, type: 'page', ...livePage(doc, at, { media: {}, siteId: '', allowCode: false }), blobs: {}, local: {}, session: {} }, '*');
      if (m.type === 'go') { const to = findPage(doc, String(m.path)); if (to.id) setAt(to.id); }
    };
    addEventListener('message', on); return () => removeEventListener('message', on);
  }, []);
  return html`<div class="st-box"><iframe key=${t.id + at} ref=${frame} src=${FRAME} sandbox="allow-scripts" title=${`${t.name}, running`}></iframe></div>
    <div class="st-bar"><div role="group" aria-label="Designs on the stage">${SHOW.map((x, n) => html`<button type="button" aria-pressed=${n === i} onClick=${() => { setAt(''); setI(n); }}>${x.name}</button>`)}</div><span>Scroll inside the frame</span><${A} href=${'/templates/' + t.id}>Use this one<//></div>`;
}
