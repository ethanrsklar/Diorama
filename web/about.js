// The About page: what Diorama is, where a site's files live, and what the software is made of.
import { html } from '../vendor/preact.js';
import { LOCAL } from './env.js';
import { A } from './ui.js';

const REPO = 'https://github.com/ethanrsklar/diorama';

// Where the work lives depends on which version is running, so that part of the page says what is true here.
const WHERE = LOCAL
  ? [
    ['While you edit', 'Drafts, photos and settings stay in this browser on this computer. Nothing is sent anywhere while you work, and nobody else can see your drafts.'],
    ['When you publish', 'Your site goes to your own GitHub account as plain web pages, at a free github.io address or a domain you own. Diorama keeps no copy and runs no server of its own.'],
    ['To keep it safe', 'Clearing this browser\u2019s data deletes the drafts in it. Export a zip from the editor after each session and keep it somewhere safe. The zip opens in Diorama on any computer.'],
  ]
  : [
    ['While you edit', 'Drafts, photos and settings are stored on this server, under your account. People you invite to a site can edit it too.'],
    ['When you publish', 'This server hosts your site at a free address or a domain you own, with forms, a store, members and page passwords.'],
    ['To keep it safe', 'Export a zip from the editor whenever you like. It opens in Diorama on any computer, and its plain web pages run on any web host.'],
  ];

const MAKE = [
  ['Twenty-eight kinds of scene', 'A city that spells your name, a small planet, a museum by torchlight, a snow globe, a pop-up book, a paper theatre, a darkroom. Every one is set up with ordinary fields.'],
  ['The whole site as a place', 'An entrance screen, sound, a cursor, page changes, and a television, film or video tape look over everything.'],
  ['Still good without the movement', 'Visitors who ask their device for less motion, and anyone without scripts, get the same words and pictures laid out plainly.'],
  ['A visual editor', 'Place text, photos, video, buttons and forms on an even grid, and see each change as you make it.'],
  ['Designs to start from', 'Pick a template, then change the fonts, colors, header, footer and every section.'],
  ['Phones and tablets', 'Every page stacks for small screens by itself, or you can arrange the phone layout yourself.'],
  ['Video without the upload limit', 'Use YouTube or Vimeo links for background video and players, at full quality.'],
  ['Your own address', 'Connect a domain you own, with a security certificate set up for you.'],
  ['Pages you can preview', 'Click through your site the way visitors will before anything goes live.'],
];

export function About() {
  document.title = 'About | Diorama';
  return html`<main class="about">
    <section class="ab-hero"><h1>A website builder for sites people walk through</h1>
      <p>Diorama builds websites that move: scenes that play as visitors scroll, objects that turn toward the pointer, live backdrops, sound and entrances. It grew out of Proofsheet and keeps all of its everyday tools. It is free to use, and its source code is open for anyone to read, run or improve.</p>
      <div class="row"><${A} href="/templates" cls="b big">Start a site<//><a class="b ghost big" href=${REPO}>Read the source code</a></div></section>
    <section class="ab-sec"><h2>Where your work lives</h2><div class="ab-grid">${WHERE.map(([h, p]) => html`<div><h3>${h}</h3><p>${p}</p></div>`)}</div></section>
    <section class="ab-sec ab-paper"><h2>What you can make</h2><div class="ab-grid">${MAKE.map(([h, p]) => html`<div><h3>${h}</h3><p>${p}</p></div>`)}</div></section>
    <section class="ab-sec"><h2>Two ways to run it</h2><div class="ab-two">
      <div><h3>In your browser</h3><p>The version on GitHub Pages needs no account and no install. Open it, build, and publish to your own GitHub account.</p></div>
      <div><h3>On your own server</h3><p>Run Diorama with Docker or Node to host sites for yourself or a group, with sign-ins, contact forms, online stores and private client galleries.</p><p><a href=${REPO + '#readme'}>Setup instructions</a></p></div></div></section>
    <section class="ab-sec ab-paper"><h2>Open source</h2><div class="ab-text">
      <p>Diorama is free software under the GNU Affero General Public License, version 3. You can use it, change it and host it, including for paid work. If you run a changed version for other people, you share your changes under the same license.</p>
      <p>The sites you make belong to you. Diorama claims nothing in your words, photos or designs.</p>
      <p>The typefaces are under the SIL Open Font License. The placeholder photos are CC0. Platform logos come from Simple Icons (CC0) and a few icons from Tabler Icons (MIT). The full list is in the repository.</p>
      <p class="ab-links"><a href=${REPO}>Source code</a><a href=${REPO + '/issues'}>Report a problem or ask for a feature</a><a href=${REPO + '/blob/main/LICENSE'}>License</a><a href=${REPO + '/blob/main/docs/THIRD-PARTY.md'}>Credits</a></p></div></section>
  </main>`;
}
