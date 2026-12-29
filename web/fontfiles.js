// Uploaded font files, sorted into families by their names: "Brand-BoldItalic.woff2" is Brand, 700, italic.
const WEIGHTS = [['extra ?light|ultra ?light', 200], ['extra ?bold|ultra ?bold', 800], ['semi ?bold|demi ?bold|demi', 600], ['hairline|thin', 100], ['light', 300], ['medium', 500], ['black|heavy', 900], ['bold', 700], ['regular|normal|book|roman', 400]];
export function readName(file) {
  const raw = file.replace(/\.\w+$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim(); let t = raw, w = 0;
  const any = /\b(variable|var|vf)\b|\[[^\]]*wght[^\]]*\]/i.test(t); t = t.replace(/\b(variable ?font|variable|vf|var)\b|\[[^\]]*\]|\bwght\b/gi, ' ');
  const i = /\b(italic|oblique)\b/i.test(t); t = t.replace(/\b(italic|oblique)\b/gi, ' ');
  if (!any) for (const [k, n] of WEIGHTS) { const re = new RegExp(`\\b(${k})\\s*$`, 'i'); if (re.test(t)) { w = n; t = t.replace(re, ' '); break; } }
  return { family: t.replace(/\s+/g, ' ').trim() || raw, w, i };
}
// Adds files to the list of families and returns the id of the first family they went to.
export function addFiles(fonts, files) {
  let first = '';
  for (const [media, name] of files) {
    if (fonts.some((f) => f.media === media || f.files?.some((x) => x.media === media))) { first ||= fonts.find((f) => f.media === media || f.files?.some((x) => x.media === media)).media; continue; }
    const { family, w, i } = readName(name); let f = fonts.find((x) => x.name.toLowerCase() === family.toLowerCase());
    if (!f) { f = { name: family, media, files: [] }; fonts.push(f); } else if (!f.files) f.files = [{ media: f.media, w: 0, i: false }];
    f.files.push({ media, w, i }); first ||= f.media;
  }
  // A lone file covers every weight, and so does an old one once a real bold joins it as regular.
  for (const f of fonts) if (f.files?.length > 1) { const up = f.files.filter((x) => !x.i); if (up.length > 1) for (const x of up) if (!x.w) x.w = up.some((y) => y.w === 400) ? 0 : 400; }
  return first;
}
