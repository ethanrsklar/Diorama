// Starting designs built on the three-dimensional originals.
import { D, H, T, I, B, G, X, page, form, social, HD } from './designs3.js';

export const IMMERSIVE3D = [
  {
    id: 'mainstreet', name: 'Main Street', type: ['immersive', 'business', 'portfolio'], topic: ['Architecture', 'Film'], blurb: 'Start in the street at night, then rise over the roofs until the city spells your name',
    doc: {
      title: 'Main Street', theme: { bg: '#10131f', fg: '#f3efe6', accent: '#ff9d3c', accent2: '#4b6bdc', tint: '#1b2033', heading: 'big-shoulders', body: 'dm-sans', headingWeight: 800, headingCase: 'uppercase', tracking: -1, headingScale: 118, btnRadius: 2, radius: 2 },
      world: { heads: 'rise', change: 'blocks', smooth: true, sound: 'pad', volume: 20, soundAt: 'bc' },
      header: { ...HD, nameSize: 24 }, footer: { layout: 'big' }, social,
      pages: [
        page('home', 'Home', [
          X('city', { variant: 'night', heading: 'Main\nStreet', intro: 'Every city says something from above.', len: 3.5, tall: 80, text: '<p>A studio for places people walk through. Say what you design, and for whom.</p>', buttons: [{ btn: 'See the work', href: '#work' }] }),
          X('shards', { cuts: 6, deep: 75, items: [['North stair', 'Concrete, one long window', 'stairs'], ['The crossing', 'Glass over a six-lane road', 'skyline'], ['Quiet hall', 'Brick, daylight, nothing else', 'colonnade']].map(([title, body, m]) => ({ title, body, media: D(m) })) }, { anchor: 'work' }),
          G({ padTop: 'xl', padBottom: 'xl' }, {}, H(0, 0, 14, 6, 'Bring us an empty lot', 'xl'), T(0, 8, 9, 4, 'Write how a project starts, how long one takes and what you need from the client.', 'l'), B(0, 13, 6, 2, 'Start a project', 'page:contact'), I(15, 0, 10, 15, 'monoliths'))]),
        page('contact', 'Contact', [form('Start a project', { style: { padTop: 'xl', padBottom: 'l' } })])]
    }
  },
  {
    id: 'smallworld', name: 'Small World', type: ['immersive', 'blog', 'portfolio'], topic: ['Travel', 'Writing'], blurb: 'Roll a little planet from place to place, then open a pop-up book about the trip',
    doc: {
      title: 'Small World', theme: { bg: '#1b2350', fg: '#fff3dc', accent: '#ef7d57', accent2: '#3f9ab5', tint: '#2a3470', heading: 'fredoka', body: 'karla', headingWeight: 600, tracking: -2, bodySize: 18, headingScale: 108, btnRadius: 40, radius: 16 },
      world: { heads: 'letters', change: 'iris' },
      header: { ...HD, nameSize: 24 }, footer: { layout: 'center' }, social,
      pages: [
        page('home', 'Home', [
          X('planet', { variant: 'side', heading: 'We went the\nlong way', text: '<p>Four stops, one bag each. Roll the planet to follow along.</p>', seed: 7, sea: 50, per: 1.1, items: [['The ridge', 'ridge', 'Cold enough to see our breath in June.'], ['Dune town', 'dunes', 'The bakery opens at four. We learned this at five.'], ['High pass', 'peaks', 'Nine hours up. Twenty minutes of view.'], ['The big city', 'neon', 'Nobody slept and nobody minded.']].map(([title, m, body]) => ({ title, media: D(m), body })) }),
          X('popup', { heading: 'The trip,\non paper', sub: 'Scroll to open', per: 1.1, items: [{ title: 'We left on a Tuesday', body: 'Say how it started. Two or three short sentences fit on a page.', media: D('ridge'), back: 'peaks', front: 'trees', tone: 'ink' }, { title: 'It rained in every town', body: 'Say what went wrong, and who fixed it.', media: D('skyline'), back: 'clouds', front: 'waves', tone: 'second' }, { title: 'Then the road ran out', body: 'Say how it ended. Leave something out.', media: D('dunes'), back: 'moon', front: 'grass', tone: 'ink' }] }, { scheme: 'tint' })]),
        page('contact', 'Say hello', [form('Where to next?', { style: { padTop: 'xl', padBottom: 'l' } })])]
    }
  },
  {
    id: 'afterhours', name: 'After Hours', type: ['immersive', 'portfolio', 'events'], topic: ['Art', 'Photography'], blurb: 'Your pictures hang in a museum with the lights off, and visitors carry the torch',
    doc: {
      title: 'After Hours', theme: { bg: '#15110f', fg: '#f3e9da', accent: '#8c2f2b', accent2: '#c7a35a', tint: '#251c18', heading: 'bodoni-moda', body: 'instrument-sans', headingWeight: 500, tracking: -3, headingScale: 112, btnRadius: 0, radius: 0 },
      world: { gate: 'click', gateText: 'The guard has gone home. Bring a light.', sound: 'pad', volume: 18, soundAt: 'bl', heads: 'focus', change: 'fade' },
      header: { ...HD, nameSize: 24 }, footer: { layout: 'row' }, social,
      pages: [
        page('home', 'Home', [
          X('museum', { variant: 'torch', heading: 'After hours', per: 1.4, end: 'Exit through\nthe front', items: [['Low sun', 'Archival print, 2026', 'dunes'], ['Three vessels', 'Archival print, 2025', 'vessels'], ['Drape', 'Archival print, 2025', 'drape'], ['Halo', 'Archival print, 2024', 'halo'], ['Colonnade', 'Archival print, 2024', 'colonnade']].map(([title, body, m]) => ({ title, body, media: D(m) })) }),
          G({ padTop: 'xl', padBottom: 'xl' }, {}, H(0, 0, 13, 6, 'Come back when the lights are on', 'xl'), T(0, 9, 9, 5, 'Write where the show is, when it opens and who to ask for.', 'l'), B(0, 14, 6, 2, 'Plan a visit', 'page:contact'), I(15, 0, 9, 16, 'arch'))]),
        page('contact', 'Visit', [form('Plan a visit', { style: { padTop: 'xl', padBottom: 'l' } })])]
    }
  },
  {
    id: 'firstsnow', name: 'First Snow', type: ['immersive', 'events', 'store'], topic: ['Community', 'Food'], blurb: 'Shake the snow globe, scroll through the glass, then dig the rest out of a drift',
    doc: {
      title: 'First Snow', theme: { bg: '#1d3a4c', fg: '#f4f8f7', accent: '#d9483b', accent2: '#7fb2c4', tint: '#284c61', heading: 'caprasimo', body: 'nunito', headingWeight: 400, tracking: -2, bodySize: 18, headingScale: 108, btnRadius: 40, radius: 14 },
      world: { heads: 'letters', change: 'fade' },
      header: { ...HD, nameSize: 24 }, footer: { layout: 'center' }, social,
      pages: [
        page('home', 'Home', [
          X('globe', { variant: 'house', heading: 'First snow', len: 3, much: 120, text: '<p>A winter market, two weekends only. Go on, shake it.</p>', end: 'Come in, it is\nwarmer here' }),
          X('buried', { variant: 'snow', heading: 'Dec 12', media: D('balance'), brush: 10, wind: 40, text: '<p>Somebody buried the date. Clear it off.</p>', buttons: [{ btn: 'Reserve a stall', href: 'page:contact' }] }),
          G({ padTop: 'xl', padBottom: 'xl', align: 'center' }, {}, H(3, 0, 18, 4, 'What to bring', 'xl'), T(5, 5, 14, 5, 'Write the hours, the address and where to park.\nThen say what is for sale and whether dogs are welcome.', 'l'))]),
        page('contact', 'Contact', [form('Reserve a stall', { style: { padTop: 'xl', padBottom: 'l' } })])]
    }
  }
];
