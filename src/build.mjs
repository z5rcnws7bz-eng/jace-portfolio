// Builds the site from content.json: index.html, about.html and one page per project in projects/.
// Run `node src/build.mjs` after editing content.json or this file. No dependencies.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const { items, experience } = JSON.parse(read('src/content.json'));
const SITE = 'https://z5rcnws7bz-eng.github.io/jace-portfolio/';
const DESC = 'Jace E. Roman is a Temple University student, computational researcher, and founder of qevora.';
const v = p => createHash('sha1').update(read(p)).digest('hex').slice(0, 8);
const esc = s => s.replace(/&(?!\w+;)/g, '&amp;').replace(/"/g, '&quot;');
const strip = s => s.replace(/<[^>]+>/g, '');

const I = (d, extra = '') => `<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" ${extra || 'fill="currentColor"'}>${d}</svg>`;
const LINE = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {
  star: I('<path d="M12 4v16M5 8l14 8M19 8 5 16"/>', LINE),
  linkedin: I('<path fill-rule="evenodd" d="M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm1.600 7.600V18.500h3V9.600Zm1.500-4.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400ZM10.600 9.600V18.500h3v-4.700c0-1.300.5-2.100 1.600-2.100s1.500.8 1.500 2.100v4.700h3v-5.200c0-2.700-1.300-4-3.300-4-1.500 0-2.400.8-2.800 1.500V9.600Z"/>'),
  github: I('<path d="M12 2a10 10 0 0 0-3.160 19.490c.5.090.68-.220.68-.480v-1.700c-2.780.6-3.370-1.340-3.370-1.340-.450-1.160-1.110-1.470-1.110-1.470-.910-.620.070-.610.070-.610 1 .070 1.530 1.030 1.530 1.030.890 1.530 2.340 1.090 2.910.830.090-.650.350-1.090.630-1.340-2.220-.250-4.560-1.110-4.560-4.940 0-1.090.390-1.980 1.030-2.680-.1-.250-.450-1.270.1-2.650 0 0 .840-.270 2.750 1.020a9.560 9.560 0 0 1 5 0c1.910-1.290 2.750-1.020 2.750-1.020.550 1.380.200 2.400.100 2.650.640.700 1.030 1.590 1.030 2.680 0 3.840-2.340 4.690-4.570 4.930.360.310.680.920.680 1.850V21c0 .270.180.580.690.480A10 10 0 0 0 12 2Z"/>'),
  x: I('<path d="M17.700 3h3.300l-7.200 8.200L22.300 21h-6.600l-5.200-6.200L4.600 21H1.300l7.700-8.800L1 3h6.800l4.700 5.700L17.700 3Zm-1.200 16.100h1.800L6.900 4.800H4.900l11.600 14.300Z"/>'),
  scholar: I('<path d="M12 3 1 10l11 7 9-5.730V18h2v-8L12 3ZM5 14.500V18c0 1.700 3.100 3.500 7 3.500s7-1.800 7-3.500v-3.500l-7 4.500-7-4.500Z"/>'),
  paper: I('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>', LINE),
  mail: I('<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="m4 7 8 6 8-6"/>', LINE),
  arrow: I('<path d="M7 17 17 7M9 7h8v8"/>', LINE),
  right: I('<path d="M5 12h14M13 6l6 6-6 6"/>', LINE),
  left: I('<path d="M19 12H5M11 6l-6 6 6 6"/>', LINE),
  copy: I('<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6.500A2.500 2.500 0 0 0 13.500 4h-7A2.500 2.500 0 0 0 4 6.500v7A2.500 2.500 0 0 0 6.500 16H8"/>', LINE),
  mute: I('<path d="M11 5 6 9H3v6h3l5 4V5ZM16 9.500l5 5M21 9.500l-5 5"/>', LINE),
  sound: I('<path d="M11 5 6 9H3v6h3l5 4V5ZM15.500 9a4.200 4.200 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>', LINE),
  pin: I('<path d="M14.600 2.600 21.400 9.400l-1.700 1.200-1.400-.3-3.500 3.500.2 3.600-1.500 1.500-4-4L4.800 19.600l-.9-.9 4.700-4.700-4-4 1.500-1.500 3.600.2 3.500-3.500-.3-1.400 1.700-1.200Z"/>'),
};
const SOCIAL = [
  ['linkedin.com/in/jace-e-roman-707403344', 'https://www.linkedin.com/in/jace-e-roman-707403344/', 'linkedin'],
  ['github.com/z5rcnws7bz-eng', 'https://github.com/z5rcnws7bz-eng', 'github'],
  ['x.com/rom3ndev', 'https://x.com/rom3ndev', 'x'],
  ['google scholar', 'https://scholar.google.com/citations?user=FJ5T8KwAAAAJ', 'scholar'],
  ['zenodo', 'https://zenodo.org/search?q=metadata.creators.person_or_org.name%3A%22Roman%2C%20Jace%20E.%22&amp;l=list&amp;p=1&amp;s=10&amp;sort=bestmatch', 'paper'],
];
const ext = u => /^https?:/.test(u) ? ' target="_blank" rel="noopener"' : '';
const social = ([label, url, icon]) => `<a class="ilink" href="${url}"${ext(url)}><span class="swap">${ICON[icon]}${ICON.arrow}</span><span class="label">${label}</span></a>`;
const email = a => `<button class="ilink" type="button" data-copy="${a}"><span class="swap">${ICON.mail}${ICON.copy}</span><span class="copy-label">${a}</span></button>`;

function page({ path, title, desc, body, cls = '', schema = '' }) {
  const up = path.includes('/') ? '../' : '';
  const canonical = SITE + (path === 'index.html' ? '' : path);
  // Links and images in content are written from the site root.
  body = body.replace(/(href|src|poster)="(?!https?:|mailto:|#|data:)([^"]+)"/g, (m, a, u) => `${a}="${up}${u}"`);
  writeFileSync(new URL(path, root), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="${path === 'index.html' ? 'profile' : 'article'}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta name="theme-color" content="#f3f6fe">
${schema}<script>(()=>{document.documentElement.classList.add('js')${path === 'index.html' ? ";const to={'#work':'about.html#experience','#contact':'about.html#contact','#about':'about.html'}[location.hash];if(to)location.replace(to)" : ''}})()</script>
<link rel="icon" type="image/png" sizes="32x32" href="${up}favicon-32x32.png?v=${v('favicon-32x32.png')}">
<link rel="icon" type="image/png" sizes="512x512" href="${up}favicon.png?v=${v('favicon.png')}">
<link rel="apple-touch-icon" sizes="180x180" href="${up}apple-touch-icon.png?v=${v('apple-touch-icon.png')}">
<link rel="preload" href="${up}assets/fonts/host-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}style.css?v=${v('style.css')}">
</head>
<body class="${cls}">
<div class="rays" aria-hidden="true"><canvas></canvas></div>
${body}
<script src="${up}main.js?v=${v('main.js')}" defer></script>
</body>
</html>
`);
}

const footer = `<footer class="wrap foot"><span>Jace E. Roman, Philadelphia</span><nav aria-label="Elsewhere"><a href="https://orcid.org/0009-0005-9268-2049" target="_blank" rel="me noopener">ORCID</a><a href="https://www.instagram.com/jacromanoo/" target="_blank" rel="noopener">Instagram</a><a href="https://qevora.dev" target="_blank" rel="noopener">qevora</a></nav></footer>`;

// ── Cards ──────────────────────────────────────────────────────────────────
const pic = (src, lazy) => `<img src="${src}" alt="" decoding="async"${lazy ? ' loading="lazy"' : ''}>`;
const ART = {
  phone: (a, l) => `<span class="phone">${pic(a.img, l)}</span>`,
  fan: (a, l) => a.imgs.map(s => `<span class="win">${pic(s, l)}</span>`).join(''),
  window: (a, l) => `<span class="win">${pic(a.img, l)}</span>`,
  sheets: (a, l) => a.imgs.map(s => `<span class="sheet">${pic(s, l)}</span>`).join(''),
  poster: (a, l) => `<span class="sheet">${pic(a.img, l)}</span>`,
  figure: (a, l) => `<span class="sheet">${pic(a.img, l)}</span>`,
  cover: (a, l) => pic(a.img, l),
  clip: (a, l) => `${pic(a.img, l)}<video src="${a.video}" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>`, // plays while on screen, see main.js
  keys: a => a.keys.map(k => `<span class="cap">${k}</span>`).join(''),
};
const name = i => i.short || i.title;
const card = (i, n) => `<article class="card" data-kind="${i.kind}"${i.featured ? ' data-featured' : ''} style="--i:${n}"><a href="projects/${i.slug}.html" aria-label="${esc(name(i))}"><span class="art art-${i.art.type}" style="aspect-ratio:${i.aspect}">${ART[i.art.type](i.art, n > 1)}</span>${i.pin ? `<span class="pin" title="Pinned">${ICON.pin}</span>` : ''}<span class="go" aria-hidden="true"><span>${esc(name(i))}</span>${ICON.right}</span></a><p class="cap-row"><span>${esc(name(i))}</span><span>${i.tag}</span></p></article>`;

page({
  path: 'index.html', title: 'Jace E. Roman', desc: DESC,
  schema: `<script type="application/ld+json">\n${read('src/schema.json')}</script>\n`,
  body: `<main>
<section class="intro">
<header class="top rise"><div><h1>Hi, I’m Jace</h1><p class="role">Software Engineer &amp; Researcher</p><p class="role study">Health Professions Major , Applied Ai Minor @TempleUni</p></div></header>
<p class="rise">Research, code, row. Repeat.</p>
<p class="rise">I’m the founder of <a class="brand" href="https://qevora.dev/about/"><img src="assets/qevora.svg" alt="">qevora</a> and previous intern at both <a class="brand" href="https://www.seas.upenn.edu" target="_blank" rel="noopener"><img src="assets/icons/upenn.png" alt="">UPenn Engineering</a> and <a class="brand" href="https://www.templehealth.org" target="_blank" rel="noopener"><img src="assets/icons/templehealth.png" alt="">Temple Hospital</a>.</p>
<p class="rise">I’m looking for software engineering internships and entry-level roles, plus health care shadowing in any specialty, including administration.</p>
<div class="ilinks rise"><a class="ilink" href="about.html"><span class="swap">${ICON.star}${ICON.right}</span>learn a little bit about me (experience)</a>
${SOCIAL.map(social).join('\n')}
${email('jace.roman@temple.edu')}
${email('jace@qevora.dev')}</div>
</section>
<section class="wrap index" aria-labelledby="index-title">
<div class="bar rise"><h2 id="index-title">Index</h2><div class="tabs" role="group" aria-label="Filter the index"><button type="button" data-tab="featured" aria-pressed="true">Featured</button><button type="button" data-tab="creative" aria-pressed="false">Creative direction</button><button type="button" data-tab="projects" aria-pressed="false">Projects</button><button type="button" data-tab="research" aria-pressed="false">Research</button><span class="underline" aria-hidden="true"></span></div></div>
<div id="feed" class="rise">${items.map(card).join('\n')}</div>
</section>
</main>
${footer}`,
});

// ── Project pages ──────────────────────────────────────────────────────────
items.forEach((i, n) => {
  const next = items[(n + 1) % items.length];
  const paper = i.kind === 'research', creative = i.kind === 'creative';
  const tall = i.images.length && i.images[0].h > i.images[0].w;
  const shots = i.images.map((m, k) => m.sound ? `<div class="shot player"><video src="${m.video}" poster="${m.src}" width="${m.w}" height="${m.h}" controls autoplay muted loop playsinline aria-label="${esc(m.alt)}"></video><button class="sound" type="button" aria-pressed="false" hidden>${ICON.mute}${ICON.sound}<span>Sound off</span></button></div>` : m.video ? `<button class="shot film" type="button" aria-label="${esc(m.alt)}. Play or pause"><video src="${m.video}" poster="${m.src}" width="${m.w}" height="${m.h}" autoplay muted loop playsinline></video></button>` : `<a class="shot" href="${m.src}" data-zoom><img src="${m.src}" alt="${esc(m.alt)}" width="${m.w}" height="${m.h}" decoding="async"${k > 1 ? ' loading="lazy"' : ''}></a>`).join('');
  const what = i.slug === 'hemodyn-ai-v2' ? 'Poster' : 'Pages';
  page({
    path: `projects/${i.slug}.html`, title: `${name(i)} · Jace E. Roman`, desc: strip(i.paras[0]).slice(0, 180).replace(/\s\S*$/, '…'), cls: 'detail',
    body: `<main>
<section class="intro">
<header class="top rise"><a class="back" href="index.html#${paper ? 'research' : creative ? 'creative' : 'projects'}">${ICON.left}Index</a></header>
<h1 class="rise">${esc(i.title)}</h1>
<p class="role rise">${i.tag}</p>
${i.paras.map(p => `<p class="rise">${p}</p>`).join('\n')}
${i.links.length || i.pdf ? `<div class="ilinks rise">${[...(i.pdf ? [[what === 'Poster' ? 'Open the poster PDF' : 'Open the full PDF', i.pdf]] : []), ...i.links].map(([t, u]) => `<a class="ilink" href="${u}"${ext(u) || ' target="_blank"'}><span class="swap one">${ICON.arrow}</span>${t}</a>`).join('\n')}</div>` : ''}
${i.stack.length ? `<ul class="stack rise" aria-label="Skills and tools">${i.stack.map(s => `<li>${s}</li>`).join('')}</ul>` : ''}
</section>
${shots ? `<section class="wrap shots rise ${paper && tall ? 'pages' : tall ? 'phones' : i.images.length === 1 ? 'single' : 'wide'}${creative && i.images[0].w / i.images[0].h < 1.3 ? ' square' : ''}" aria-label="${paper ? what : creative ? (i.images[0].video ? 'Film' : 'Artwork') : 'Screenshots'}">${shots}</section>` : ''}
${i.credits ? `<section class="wrap credits rise" aria-label="Credits">${i.credits.map(c => `<p>${c}</p>`).join('')}</section>` : ''}
<nav class="wrap nextup" aria-label="Next project"><a href="projects/${next.slug}.html"><span>Next</span><strong>${esc(name(next))}</strong>${ICON.right}</a></nav>
</main>
${footer}`,
  });
});

// ── About ──────────────────────────────────────────────────────────────────
page({
  path: 'about.html', title: 'About · Jace E. Roman', desc: DESC, cls: 'detail',
  body: `<main>
<section class="intro">
<header class="top rise"><a class="back" href="index.html">${ICON.left}Index</a></header>
<h1 class="rise">A little bit about me</h1>
<p class="role rise">Software engineer, computational researcher and rowing athlete</p>
<p class="rise">I’m the founder of <a class="brand" href="https://qevora.dev/about/"><img src="assets/qevora.svg" alt="">qevora</a>, where I’m building qevora Studio, a native macOS research app that brings sources, AI agents, code and writing into one workspace.</p>
<p class="rise">I’m a software engineer and medicine undergrad at <a href="https://temple.edu" target="_blank" rel="noopener">Temple University</a>. I built <a href="projects/hemodyn-ai-v2.html">HemoDyn</a>, a physics-guided machine learning framework for early prediction of hemodynamic changes across progressive arterial stenosis.</p>
<p class="rise">I’ve shadowed radiation oncology at <a href="https://www.templehealth.org" target="_blank" rel="noopener">Temple Hospital</a> and spent my most recent summer at <a href="https://www.seas.upenn.edu/" target="_blank" rel="noopener">UPenn Engineering &amp; Applied Sciences</a>.</p>
<h2 class="rise">Outside of work</h2>
<dl class="facts rise"><div><dt>Community service</dt><dd>206.93 hours</dd></div><div><dt>Research</dt><dd>~446 hours</dd></div><div><dt>Drawing</dt><dd>2M+ views on TikTok</dd></div><div><dt>Overwatch, competitively</dt><dd>600+ hours</dd></div></dl>
<h2 id="experience" class="rise">Experience</h2>
<ol class="exp rise">${experience.map(e => `<li><img src="${e.icon}" alt="" width="20" height="20" loading="lazy"><div><h3>${esc(e.org)}</h3><p class="what">${esc(e.role)}</p><p>${esc(e.text)}</p></div></li>`).join('')}</ol>
<h2 id="contact" class="rise">Contact</h2>
<p class="rise">Feel free to reach out about anything :)</p>
<div class="ilinks rise">${email('jace.roman@temple.edu')}
${email('jace@qevora.dev')}
${SOCIAL.map(social).join('\n')}</div>
</section>
</main>
${footer}`,
});

const urls = ['', 'about.html', ...items.map(i => `projects/${i.slug}.html`)];
writeFileSync(new URL('sitemap.xml', root), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`built ${urls.length} pages`);
