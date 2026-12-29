// Immersive starting designs. Each one leans on a different mix of scenes and site-wide settings.
import { newSection } from './sections.js';
import { newBlock } from './grid.js';

export const D = (n) => 'demo:' + n;
export const at = (x, y, w, h) => ({ x, y, w, h });
export const H = (x, y, w, h, words, size = 'l', o) => newBlock('heading', { ...at(x, y, w, h), words, size, ...o });
export const T = (x, y, w, h, text, size = 'm', o) => newBlock('text', { ...at(x, y, w, h), body: text.split('\n').map((p) => `<p>${p}</p>`).join(''), size, ...o });
export const I = (x, y, w, h, n, o) => newBlock('image', { ...at(x, y, w, h), media: D(n), ...o });
export const B = (x, y, w, h, btn, href, o) => newBlock('button', { ...at(x, y, w, h), btn, href, ...o });
export const G = (style, set, ...blocks) => { let my = 0; blocks.forEach((b, i) => { b.ord = i; b.my = my; my += b.mh; }); return newSection('free', { gap: 12, rows: 1, ...set, blocks, style: { width: 'content', ...style } }); };
export const X = (type, f, style) => newSection(type, { ...f, ...(style ? { style } : {}) });
export const imgs = (l, caps) => l.split(' ').map((n, i) => ({ media: D(n), caption: caps?.[i] || '' }));
export const page = (id, title, sections, extra = {}) => ({ id, title, slug: id, sections, ...extra });
export const social = [{ type: 'Instagram', url: 'https://instagram.com/' }, { type: 'Email', url: 'you@example.com' }];
const bio = 'Write two or three sentences about who you are and where you work.\nThen add what a client should know before getting in touch.';
export const form = (heading, o) => newSection('contact', { heading, text: '<p>Tell me what you have in mind.</p>', variant: 'split', ...o });
const about = (heading, pic, o) => page('about', 'About', [G({ padTop: 'xl', padBottom: 'l', ...o }, {}, H(0, 0, 13, 8, heading, 'xl'), T(0, 10, 10, 7, bio, 'l'), I(14, 0, 11, 20, pic))]);
export const HD = { layout: 'left', look: 'adaptive', sticky: true, nameSize: 20 };

export const IMMERSIVE = [
  {
    id: 'papermoon', name: 'Paper Moon', type: ['immersive', 'portfolio', 'events'], topic: ['Art', 'Writing', 'Community'], blurb: 'A curtain opens on a stage of cut paper, and the pointer carries the lamp',
    doc: {
      title: 'Paper Moon', theme: { bg: '#f7e8cf', fg: '#24203f', accent: '#b8322a', accent2: '#3f6c8f', tint: '#efd6ac', heading: 'caprasimo', body: 'karla', headingWeight: 400, tracking: -2, bodySize: 18, headingScale: 112, btnRadius: 40, radius: 4 },
      world: { heads: 'letters', change: 'curtain', cursor: 'none' },
      header: { ...HD, look: 'solid', scheme: 'accent', nameSize: 26, sticky: false }, footer: { layout: 'center', scheme: 'inverse' }, social,
      pages: [
        page('home', 'Home', [
          X('theatre', { variant: 'curtain', heading: 'Paper\nMoon', depth: 3, len: 3, text: '<p>Stories for small rooms. Say what you put on, and where.</p>', items: [{ cut: 'moon', tone: 'tint', high: 54, lift: 34 }, { cut: 'clouds', tone: 'paper', high: 40, lift: 46 }, { cut: 'peaks', tone: 'second', high: 58 }, { cut: 'skyline', tone: 'ink', high: 40, lift: 4 }, { cut: 'hills', tone: 'accent', high: 38, lift: -4 }, { cut: 'trees', tone: 'ink', high: 36, lift: -8 }] }),
          X('table', { variant: 'taped', heading: 'How a show\ngets made', mess: 70, end: 'Six weeks, start to curtain', items: [{ kind: 'note', title: 'The idea', body: 'It is usually written on the back of something else.', tone: 'second' }, { title: 'First cut', media: D('colonnade'), body: 'Cardboard, tape, one good knife.' }, { kind: 'words', title: 'Then the light' }, { title: 'Second cut', media: D('arch'), body: 'The door that would not open.' }, { kind: 'note', title: 'Opening night', body: 'Bring a jumper. The room is old.', tone: 'accent' }, { title: 'The house', media: D('stage') }] }, { scheme: 'tint' }),
          X('letters', { heading: 'Take\na bow', when: 'scroll', text: '<p>Next show in the spring.</p>', buttons: [{ btn: 'Get a seat', href: 'page:contact' }] }, { scheme: 'accent' })]),
        page('contact', 'Contact', [form('Get a seat', { style: { padTop: 'l', padBottom: 'l' } })])]
    }
  },
  {
    id: 'stopbath', name: 'Stop Bath', type: ['immersive', 'portfolio'], topic: ['Photography'], blurb: 'Your photographs come up in the tray under a red light, then hang on the line to dry',
    doc: {
      title: 'Your Name', theme: { bg: '#141011', fg: '#f1e7e0', accent: '#ff4028', accent2: '#c8a06a', tint: '#231b1c', heading: 'newsreader', body: 'work-sans', headingWeight: 400, tracking: -3, headingScale: 112, btnRadius: 0, radius: 0 },
      world: { heads: 'focus', change: 'fade', smooth: true, sound: 'pad', volume: 25, soundAt: 'bc' },
      header: { ...HD, nameSize: 24 }, footer: { layout: 'row' }, social,
      pages: [
        page('home', 'Home', [
          X('darkroom', { heading: '', per: 1.4, items: [['Ridge, 4 am', 'f/8, 12 seconds', 'ridge'], ['Stair', 'f/11, 9 seconds', 'stairs'], ['Dune 9', 'f/16, 14 seconds', 'dunes'], ['Fog line', 'f/8, 20 seconds', 'peaks']].map(([title, body, m]) => ({ title, body, media: D(m) })) }),
          X('words', { words: 'Everything here was printed by hand, in a room with one red bulb and a radio.', size: 'xl', len: 2 }),
          G({ padTop: 'l', padBottom: 'xl' }, {}, I(0, 0, 10, 15, 'drape'), H(12, 2, 12, 5, 'Prints are for sale', 'l'), T(12, 8, 10, 4, 'Write how they are made, how large they are and what they cost.', 'l'), B(12, 13, 6, 2, 'Ask about a print', 'page:contact'))]),
        page('contact', 'Contact', [form('Ask about a print', { style: { padTop: 'xl', padBottom: 'l' } })])]
    }
  },
  {
    id: 'allnight', name: 'All Night Radio', type: ['immersive', 'events', 'business'], topic: ['Music', 'Community'], blurb: 'Tune between projects on a radio dial, then play the page like an instrument',
    doc: {
      title: 'All Night Radio', theme: { bg: '#12302f', fg: '#f6ecd2', accent: '#f26b3a', accent2: '#e9b949', tint: '#1c4341', heading: 'righteous', body: 'outfit', headingWeight: 400, tracking: -2, headingScale: 108, btnRadius: 6, radius: 8 },
      world: { gate: 'click', gateText: 'Tune in. There is static between stations.', sound: 'pad', volume: 20, soundAt: 'bl', heads: 'split', change: 'static' },
      header: { ...HD, nameSize: 22 }, footer: { layout: 'big' }, social,
      pages: [
        page('home', 'Home', [
          X('dial', { per: 1, items: [['The Late Show', '88.1', 'trails', 'Two hours of road songs, Mondays at midnight.'], ['Front Row', '93.5', 'stage', 'Live sets, recorded from the third row.'], ['Slow Weather', '99.9', 'peaks', 'Long pieces for looking out of windows.'], ['Neon Kitchen', '106.7', 'neon', 'Cooking, loudly, with guests.']].map(([title, freq, m, body]) => ({ title, freq, media: D(m), body })) }),
          X('wall', { heading: 'Request line', text: '<p>Play something. We might use it.</p>', columns: 4, voice: 'pluck', key: 'penta', items: ['Hello', 'you', 'are', 'on', 'the', 'air', 'what', 'can', 'we', 'play', 'for', 'you'].map((title, i) => ({ title, tone: ['accent', 'tint', 'second', 'ink', 'tint'][(i * 3) % 5] })) })]),
        page('contact', 'Contact', [form('Call the station', { style: { padTop: 'xl', padBottom: 'l' } })])]
    }
  },
  {
    id: 'slowwindow', name: 'Slow Window', type: ['immersive', 'onepage', 'portfolio'], topic: ['Design', 'Writing', 'Community'], blurb: 'The sky matches the hour where each visitor is, and scrolling moves the day along',
    doc: {
      title: 'Slow Window', theme: { bg: '#1b2438', fg: '#fffaf0', accent: '#ff9f5a', accent2: '#8c6bb8', tint: '#28334d', heading: 'fraunces', body: 'instrument-sans', headingWeight: 400, tracking: -4, headingScale: 114, btnRadius: 40, radius: 14 },
      world: { live: 'daylight', liveK: 80, heads: 'focus', smooth: true, hudL: '{time}' },
      header: { ...HD, nameSize: 22 }, footer: { layout: 'center' }, social,
      pages: [page('home', 'Home', [
        X('letters', { heading: 'Slow\nWindow', when: 'touch', grav: 'moon', mix: false, text: '<p>It is the same time here as where you are.</p>' }),
        X('words', { words: 'Stay for a minute. The light will have moved by the time you reach the end.', size: 'xl', len: 3 }),
        X('orbit', { heading: 'Things on\nthe sill', images: imgs('vessels balance spheres discs arch chrome'), osize: 19, tip: -8, speed: 70, cut: 'circle' }),
        G({ padTop: 'xl', padBottom: 'xl', align: 'center' }, { fill: 80, vpos: 'center' }, H(2, 0, 20, 6, 'Come back\nat a different hour', 'xl', { align: 'center' }), B(9, 8, 6, 2, 'Write to me', 'https://example.com/', { align: 'center' }))])]
    }
  },
  {
    id: 'vitrine', name: 'Vitrine', type: ['immersive', 'portfolio', 'business'], topic: ['Design', 'Film'], blurb: 'A glass tile floats over your name and bends the fog behind it',
    doc: {
      title: 'Vitrine', theme: { bg: '#0d0f0e', fg: '#ece9e1', accent: '#ff5b2e', accent2: '#7fa79b', tint: '#1a1e1c', heading: 'archivo', body: 'instrument-sans', headingWeight: 600, tracking: -5, btnRadius: 40, radius: 6, headingScale: 104 },
      world: { cursor: 'ring', smooth: true, heads: 'rise', change: 'curtain', hudL: 'Studio time {time}', hudR: '{scroll}' },
      header: { ...HD, cta: 'Start a project', ctaHref: 'page:contact' }, footer: { layout: 'big', nav: true }, social,
      pages: [
        page('home', 'Home', [
          X('object', { heading: 'Vitrine', text: '<p>A small studio for films, sites and the odd object. Put your one line here.</p>', form: 'tile', mat: 'glass', osize: 74, spin: 60 }, { live: 'mist', liveK: 75, liveV: 90 }),
          X('words', { words: 'We build [1] things that make people slow down, lean in and [2] look twice.', images: imgs('chrome drape'), size: 'l', len: 2 }),
          X('reel', { variant: 'ring', items: [['Night drive', 'Film, 2026', 'trails'], ['Soft machine', 'Identity, 2026', 'chrome'], ['Held', 'Exhibition, 2025', 'balance'], ['Second skin', 'Campaign, 2025', 'drape'], ['Low sun', 'Series, 2025', 'dunes'], ['Afterimage', 'Film, 2024', 'halo']].map(([title, meta, m]) => ({ title, meta, media: D(m), href: 'page:about', body: 'Say what this was and who it was for.' })), per: 0.6 }),
          X('deck', { variant: 'tilt', items: [{ title: 'Look', body: 'We spend a week with you before anyone draws anything.', media: D('stairs'), tone: 'tint' }, { title: 'Build', body: 'One team, one room, from the first sketch to the last frame.', media: D('monoliths'), tone: 'second' }, { title: 'Release', body: 'Launch day is planned from day one.', media: D('spheres'), tone: 'accent' }] }),
          G({ padTop: 'xl', padBottom: 'xl' }, {}, H(0, 0, 18, 7, 'Bring us the\nstrange one', 'xl'), B(18, 4, 6, 2, 'Start a project', 'page:contact'))]),
        about('Four people\nand a kiln', 'arch'), page('contact', 'Contact', [form('Start a project', { style: { padTop: 'xl', padBottom: 'xl' } })])]
    }
  },
  {
    id: 'channel3', name: 'Channel 3', type: ['immersive', 'store', 'portfolio'], topic: ['Music', 'Fashion', 'Community'], blurb: 'Press start, then click around a desktop inside an old television',
    doc: {
      title: 'Channel 3', theme: { bg: '#e7e3d4', fg: '#17150f', accent: '#d4380d', accent2: '#1f7a5c', tint: '#c9c4b0', heading: 'silkscreen', body: 'jetbrains-mono', headingWeight: 400, tracking: -4, bodySize: 15, btnRadius: 0, radius: 0, btnStyle: 'hard' },
      world: { gate: 'start', gateText: 'A small website in a big plastic box', change: 'static', sound: 'pad', volume: 30, ticks: true, soundAt: 'bc' },
      header: { layout: 'left' }, footer: { layout: 'none' }, social,
      pages: [
        page('home', 'Home', [X('desktop', { variant: 'tv', heading: 'Channel 3', mark: '', items: [{ title: 'Read me', body: 'Welcome. Drag this window by its title bar.\n\nEvery icon can open a window like this one, or go straight to a page.', open: true }, { title: 'Records', media: D('vinyl'), body: 'Three pressings left of the first run.', btn: 'See the shelf', href: 'page:shelf' }, { title: 'Tapes', media: D('discs'), body: 'Recorded in one take in a garage.', btn: 'See the shelf', href: 'page:shelf' }, { title: 'Live', media: D('stage'), body: 'Saturday, doors at eight.' }, { title: 'Photos', media: D('neon'), body: 'From the last one.' }, { title: 'Contact', icon: D('halo'), href: 'page:contact', direct: true }], height: 100 }, { live: 'static', liveK: 60 })], { hideChrome: true }),
        page('shelf', 'Shelf', [G({ padTop: 'l', padBottom: 's' }, {}, H(0, 0, 24, 4, 'The shelf', 'xl')), newSection('gallery', { variant: 'grid', columns: 3, ratio: '1/1', gap: 18, captions: 'below', images: imgs('vinyl discs neon ink spheres chrome', ['LP, $28', 'Tape, $12', 'Poster, $20', 'Print, $35', 'Badge set, $9', 'Mirror, $60']) })]),
        page('contact', 'Contact', [form('Write in', { style: { padTop: 'l' } })])]
    }
  },
  {
    id: 'pressure', name: 'Pressure Drop', type: ['immersive', 'events', 'portfolio'], topic: ['Music'], blurb: 'Hold to enter, then a record told in full-screen chapters',
    doc: {
      title: 'Pressure Drop', theme: { bg: '#0b0709', fg: '#fbe9df', accent: '#ff4b1f', accent2: '#3956ff', tint: '#1d1216', heading: 'anton', body: 'rubik', headingWeight: 400, tracking: 0, headingCase: 'uppercase', headingScale: 116, btnRadius: 0 },
      world: { gate: 'hold', gateMedia: D('stage'), gateText: 'A record in four parts. Headphones help.', sound: 'pad', volume: 45, screen: 'film', cursor: 'dot', change: 'iris' },
      header: { ...HD, nameSize: 22 }, footer: { layout: 'row' }, social,
      pages: [
        page('home', 'Home', [
          X('chapters', { variant: 'zoom', dim: 40, items: [{ kicker: 'Part one', title: 'The room fills', body: 'Write the story of the record, one screen at a time.', media: D('stage') }, { kicker: 'Part two', title: 'Lights go down', body: 'Who was there and what it sounded like.', media: D('neon') }, { kicker: 'Part three', title: 'Everything at once', body: 'The song that nearly did not make it.', media: D('trails') }, { kicker: 'Part four', title: 'Walk home', body: 'The last track, and the quiet after.', media: D('skyline') }], per: 1.25 }),
          X('listen', { variant: 'ring', heading: 'Play it\nloud', text: '<p>Add your audio files here. The ring moves to the music.</p>', items: [['The room fills', '3:41', 'stage'], ['Lights go down', '4:12', 'neon'], ['Everything at once', '2:58', 'trails'], ['Walk home', '6:20', 'skyline']].map(([title, sub, m]) => ({ title, sub, cover: D(m) })) }),
          X('flight', { variant: 'wall', heading: 'On tour', images: imgs('stage neon halo bokeh trails skyline vinyl spheres'), end: 'See you\nout there', buttons: [{ btn: 'Dates', href: 'page:dates' }], len: 3 })]),
        page('dates', 'Dates', [newSection('credits', { heading: 'Dates', items: [{ when: 'Jan 16', title: 'City, venue', detail: 'Tickets' }, { when: 'Jan 22', title: 'City, venue', detail: 'Tickets' }, { when: 'Feb 6', title: 'City, venue', detail: 'Sold out' }], style: { padTop: 'xl', padBottom: 'xl' } })]),
        page('contact', 'Contact', [form('Book the show', { style: { padTop: 'xl', padBottom: 'l' } })])]
    }
  },
  {
    id: 'topline', name: 'Topline', type: ['immersive', 'portfolio', 'onepage'], topic: ['Photography', 'Fashion', 'Community'], blurb: 'One portrait wipes through to another, over drifting contour lines',
    doc: {
      title: 'Your Name', theme: { bg: '#efece6', fg: '#1b2a41', accent: '#e4572e', accent2: '#1b2a41', tint: '#dfdacf', heading: 'big-shoulders', body: 'manrope', headingWeight: 800, tracking: -1, headingCase: 'uppercase', headingScale: 122, btnRadius: 4, radius: 0 },
      world: { live: 'contour', liveK: 70, liveV: 80, cursor: 'invert', smooth: true, heads: 'letters', bar: true },
      header: { ...HD, layout: 'left', cta: 'Get in touch', ctaHref: 'page:contact' }, footer: { layout: 'big' }, social,
      pages: [
        page('home', 'Home', [
          X('reveal', { a: D('drape'), b: D('cloth'), heading: 'Your\nname', text: '<p>Use two portraits with the same framing. Move the pointer to see the second.</p>', brush: 17, linger: 1.8 }),
          X('words', { variant: 'zoom', words: 'Started at six. Never slowed down.', len: 2 }),
          X('sideways', { heading: 'The\nseason', gap: 22, items: [['First light', 'Say what happened here.', 'ridge', 'l'], ['Out of the gate', 'A line about this one.', 'stairs', 's'], ['Halfway', 'What changed.', 'peaks', 'm'], ['The long straight', 'Numbers go well here.', 'dunes', 'l'], ['Home', 'How it ended.', 'arch', 's']].map(([title, body, m, size]) => ({ title, body, media: D(m), size })) }),
          newSection('stats', { heading: 'So far', variant: 'plain', items: [{ value: '11', label: 'Seasons' }, { value: '204', label: 'Starts' }, { value: '37', label: 'Podiums' }, { value: '1', label: 'Dog' }], style: { padTop: 'xl', padBottom: 'xl' } }),
          X('grow', { heading: 'What is/next', media: D('peaks'), over: 'Spring, somewhere high', cut: 'slit', len: 2.5 })]),
        page('contact', 'Contact', [form('Get in touch', { style: { padTop: 'xl', padBottom: 'xl' } })])]
    }
  },
  {
    id: 'undertow', name: 'Undertow', type: ['immersive', 'business'], topic: ['Design', 'Writing'], blurb: 'Dithered water and printed dots, for science, software and field work',
    doc: {
      title: 'Undertow', theme: { bg: '#f1f6ef', fg: '#0c1f1a', accent: '#0f7b5f', accent2: '#c8e36b', tint: '#dbe8dc', heading: 'space-grotesk', body: 'space-grotesk', headingWeight: 500, tracking: -5, btnRadius: 0, radius: 0, headingScale: 106 },
      world: { cursor: 'cross', heads: 'decode', smooth: true, hudL: 'x {x}  y {y}' },
      header: { ...HD, layout: 'left' }, footer: { layout: 'columns', nav: true, scheme: 'inverse' }, social,
      pages: [
        page('home', 'Home', [
          X('object', { variant: 'side', heading: 'Listen\nunder\nthe noise', text: '<p>Say what your project measures, makes or finds out.</p>', form: 'blob', mat: 'dots', osize: 95, spin: 50, buttons: [{ btn: 'See the data', href: '#data' }, { btn: 'The project', href: 'page:about' }] }, { live: 'dither', liveK: 55, liveV: 80, scheme: 'base' }),
          X('words', { variant: 'focus', words: 'Six microphones. Nine hundred hours of tape. One sound nobody had written down.', size: 'l', len: 2 }),
          X('deck', { variant: 'flat', items: [{ title: 'Record', body: 'Where the data comes from, in two sentences.', tone: 'accent' }, { title: 'Sort', body: 'What the software keeps and what it throws away.', tone: 'ink' }, { title: 'Publish', body: 'Open files, open license, no sign-up.', tone: 'second' }] }, { anchor: 'data', padTop: 'l' }),
          newSection('faq', { heading: 'Questions', items: [{ q: 'Who is it for?', a: 'Answer in one line.' }, { q: 'What does it cost?', a: 'Answer in one line.' }, { q: 'Where does it run?', a: 'Answer in one line.' }], style: { padTop: 'l', padBottom: 'xl' } })]),
        about('Notes from\nthe boat', 'dunes'), page('contact', 'Contact', [form('Ask us', { style: { padTop: 'xl', padBottom: 'l' } })])]
    }
  },
  {
    id: 'longexposure', name: 'Long Exposure', type: ['immersive', 'portfolio'], topic: ['Photography', 'Film'], blurb: 'Your photographs hang in the dark and drift past as visitors scroll',
    doc: {
      title: 'Your Name', theme: { bg: '#07080d', fg: '#e9edf5', accent: '#f0c05a', accent2: '#6a7fd0', tint: '#141722', heading: 'instrument-serif', body: 'instrument-sans', headingWeight: 400, tracking: -2, headingScale: 118, btnRadius: 40, radius: 3 },
      world: { live: 'stars', liveK: 80, cursor: 'ring', smooth: true, sound: 'pad', volume: 35, gate: 'click', gateText: 'Photographs made slowly', heads: 'focus', change: 'fade' },
      header: { ...HD, nameSize: 26 }, footer: { layout: 'center' }, social,
      pages: [
        page('home', 'Home', [
          X('flight', { variant: 'tunnel', heading: 'Photographs\nmade slowly', images: imgs('peaks halo dunes trails arch skyline ridge bokeh stairs spheres colonnade cloth', ['Ridge, 4 am', '', 'Dune 9', '', 'Arch', '', 'Fog line', '', 'Stair', '', 'Cloister', '']), end: 'Stay a while', buttons: [{ btn: 'All photographs', href: 'page:work' }], len: 7 }),
          X('words', { words: 'Most of these took longer than a minute. One took [1] all night.', images: imgs('trails'), size: 'xl', len: 2.5 }),
          X('grow', { heading: 'Open/air', media: D('skyline'), over: 'New York, 40 minutes', cut: 'circle', len: 2.5 })]),
        page('work', 'Work', [newSection('gallery', { heading: 'Work', variant: 'mosaic', gap: 14, images: imgs('peaks halo dunes trails arch skyline ridge bokeh stairs'), style: { padTop: 'xl', padBottom: 'xl' } })]),
        about('Out late,\nmostly', 'halo'), page('contact', 'Contact', [form('Write to me', { style: { padTop: 'xl', padBottom: 'xl' } })])]
    }
  },
  {
    id: 'fisheye', name: 'Fisheye', type: ['immersive', 'portfolio'], topic: ['Design', 'Film'], blurb: 'A strip of projects pulled through a lens, with small type around the edge',
    doc: {
      title: 'Your Name', theme: { bg: '#d8dbe2', fg: '#14141c', accent: '#5b2be0', accent2: '#ff8fb1', tint: '#c7ccd6', heading: 'syne', body: 'jetbrains-mono', headingWeight: 700, tracking: -5, bodySize: 14, btnRadius: 0, radius: 0, headingScale: 104 },
      world: { cursor: 'invert', change: 'blocks', hudR: 'Local {time}', heads: 'split' },
      header: { ...HD, nameSize: 16, sub: 'Developer and designer' }, footer: { layout: 'big' }, social,
      pages: [
        page('home', 'Home', [
          X('reel', { variant: 'lens', bend: 65, per: 0.8, items: [['Hubbub', 'Site, 2026', 'neon'], ['Graph', 'Tool, 2026', 'discs'], ['Marble', 'Game, 2025', 'spheres'], ['Coat', 'Shop, 2025', 'cloth'], ['Tall order', 'Film, 2024', 'monoliths'], ['Rinse', 'Identity, 2024', 'ink']].map(([title, meta, m]) => ({ title, meta, media: D(m), href: 'page:about' })) }),
          X('object', { variant: 'low', heading: 'Say hello', form: 'knot', mat: 'film', osize: 80, spin: 90, text: '<p>Free from March. Remote, or anywhere with a train.</p>', buttons: [{ btn: 'Write to me', href: 'page:contact' }] }, { live: 'liquid', liveK: 80, liveV: 90 })]),
        about('I make\nthe web wobble', 'chrome'), page('contact', 'Contact', [form('Say hello', { style: { padTop: 'xl', padBottom: 'l' } })])]
    }
  },
  {
    id: 'daybreak', name: 'Daybreak', type: ['immersive', 'business'], topic: ['Design', 'Food'], blurb: 'Rolling hills under a moving sky, for a company with somewhere to be',
    doc: {
      title: 'Daybreak', theme: { bg: '#1d3b2a', fg: '#fff6e2', accent: '#d9a441', accent2: '#b9472c', tint: '#274b36', heading: 'bricolage-grotesque', body: 'dm-sans', headingWeight: 600, tracking: -4, btnRadius: 40, btnSize: 'l', radius: 18, headingScale: 106 },
      world: { smooth: true, heads: 'rise', bar: true },
      header: { ...HD, cta: 'Book a call', ctaHref: 'page:contact' }, footer: { layout: 'columns', nav: true, scheme: 'accent' }, social,
      pages: [
        page('home', 'Home', [
          G({ live: 'hills', liveK: 80, padTop: 'none', padBottom: 'none', width: 'content' }, { fill: 100, vpos: 'center' }, H(2, 0, 20, 6, 'Good work starts\nearly', 'xl', { align: 'center' }), T(6, 7, 12, 2, 'Say what your company does before breakfast, in one or two lines.', 'l', { align: 'center' }), B(9, 10, 6, 2, 'Book a call', 'page:contact', { align: 'center' })),
          X('words', { words: 'We bring a small team to your place, learn how the day really runs, and [1] build the thing that makes it shorter.', images: imgs('dunes'), size: 'l', len: 2.5 }),
          X('orbit', { heading: 'Everything\nyou already use', images: imgs('discs vinyl spheres balance chrome halo vessels ink'), osize: 17, tip: 12, text: '<p>Swap these for the logos of tools you work with.</p>' }, { scheme: 'accent' }),
          X('deck', { variant: 'toss', items: [{ title: 'Week one', body: 'We watch, and ask why.', media: D('ridge'), tone: 'second' }, { title: 'Week three', body: 'You try the first version.', media: D('peaks'), tone: 'accent' }, { title: 'Week six', body: 'It runs without us.', media: D('dunes'), tone: 'ink' }] })]),
        about('Up before\nthe trucks', 'ridge'), page('contact', 'Contact', [form('Book a call', { style: { padTop: 'xl', padBottom: 'xl' } })])]
    }
  },
  {
    id: 'loudhouse', name: 'Loud House', type: ['immersive', 'business', 'portfolio'], topic: ['Design', 'Music', 'Community'], blurb: 'Colour blocks, enormous type and a question about sound at the door',
    doc: {
      title: 'Loud House', theme: { bg: '#2b0f3a', fg: '#ffe3f1', accent: '#ff5fa2', accent2: '#ffc02e', tint: '#3d1851', heading: 'archivo', body: 'archivo', headingWeight: 800, tracking: -4, headingCase: 'uppercase', headingScale: 118, btnRadius: 0, radius: 0 },
      world: { gate: 'sound', gateTitle: 'This site has a sound of its own.\nWould you like to hear it?', sound: 'pad', ticks: true, volume: 50, change: 'blocks', cursor: 'dot', heads: 'rise' },
      header: { layout: 'left', look: 'solid', sticky: true, scheme: 'accent', active: 'pill', navWeight: '700', navCase: 'uppercase', nameSize: 22 }, footer: { layout: 'big', scheme: 'accent' }, social,
      pages: [
        page('home', 'Home', [
          G({ padTop: 'm', padBottom: 'none', bg: '#ffc02e' }, {}, H(5, 0, 19, 5, 'Make it', 'xxl'), H(0, 5, 24, 5, 'Louder than', 'xxl'), H(8, 10, 16, 5, 'that', 'xxl')),
          newSection('marquee', { text: 'Brands, Interfaces, Parties, Posters, Noise', size: 'xl', mark: 'star', speed: 30, style: { scheme: 'accent', padTop: 's', padBottom: 's' } }),
          X('sideways', { heading: 'Six loud\nthings', gap: 0, drift: true, items: [['Festival', 'neon', 'l', 'accent'], ['Label', 'vinyl', 'm', 'second'], ['Paint', 'ink', 'm', 'ink'], ['Arena', 'stage', 'full', 'none'], ['Toys', 'spheres', 'm', 'accent'], ['Chairs', 'balance', 's', 'second']].map(([title, m, size, tone]) => ({ title, body: 'Client, year', media: D(m), size, tone, href: 'page:about' })) }),
          X('object', { heading: 'Knock', form: 'chain', mat: 'chrome', osize: 100, spin: 80, text: '<p>Tell us what is too quiet.</p>', buttons: [{ btn: 'Knock', href: 'page:contact' }] }, { scheme: 'accent' })]),
        about('Neighbours\ncomplain', 'neon'), page('contact', 'Contact', [form('Knock', { style: { padTop: 'l', padBottom: 'l' } })])]
    }
  },
  {
    id: 'nightdrive', name: 'Night Drive', type: ['immersive', 'events', 'business'], topic: ['Music', 'Film'], blurb: 'A horizon grid, a turning drum of titles and video tape over all of it',
    doc: {
      title: 'Night Drive', theme: { bg: '#10061f', fg: '#ffeaf8', accent: '#ff3d81', accent2: '#ffb03a', tint: '#200d38', heading: 'michroma', body: 'sora', headingWeight: 400, tracking: -6, btnRadius: 2, radius: 4, headingScale: 88 },
      world: { screen: 'tape', cursor: 'dot', heads: 'split', change: 'static', sound: 'pad', volume: 40 },
      header: { ...HD, nameSize: 18, navCase: 'uppercase', navSize: 85 }, footer: { layout: 'big' }, social,
      pages: [
        page('home', 'Home', [
          X('object', { variant: 'low', heading: 'Night Drive', form: 'coin', mat: 'chrome', logo: '', osize: 62, spin: 110, text: '<p>Synths, headlights and a full tank.</p>' }, { live: 'floor', liveK: 90 }),
          X('reel', { variant: 'drum', items: [['Exit 9', 'Single, 2026', 'trails'], ['Low beam', 'EP, 2026', 'neon'], ['Overpass', 'Video, 2025', 'skyline'], ['Cruise', 'Album, 2025', 'chrome'], ['Idle', 'Single, 2024', 'halo']].map(([title, meta, m]) => ({ title, meta, media: D(m), body: 'One line about this release.' })), per: 0.7, bend: 60 }),
          X('listen', { variant: 'wave', heading: 'Radio on', items: [{ title: 'Exit 9', sub: '4:04' }, { title: 'Low beam', sub: '3:33' }, { title: 'Overpass', sub: '5:10' }] })]),
        page('contact', 'Contact', [form('Book Night Drive', { style: { padTop: 'xl', padBottom: 'xl' } })])]
    }
  }
];
