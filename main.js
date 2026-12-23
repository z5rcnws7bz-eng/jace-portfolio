const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)');

// ── Light rays: colour depends on the angle from a point just above the page ─
const FRAG = `precision highp float;
uniform vec2 size; uniform float t, grow;
float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
float noise(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(hash(i),hash(i+1.),f); }
vec3 hue(float a){ // a: -1 far left, 0 straight down, 1 far right
  vec3 c = vec3(.95,.91,.70);
  c = mix(c, vec3(.66,.87,.58), smoothstep(-.95,-.74,a));
  c = mix(c, vec3(.29,.80,.97), smoothstep(-.74,-.55,a));
  c = mix(c, vec3(.52,.70,1.0), smoothstep(-.52,-.32,a));
  c = mix(c, vec3(.90,.50,1.0), smoothstep(-.30,-.13,a));
  c = mix(c, vec3(1.0,.57,.50), smoothstep(-.07,.09,a));
  c = mix(c, vec3(.91,.68,.25), smoothstep(.14,.33,a));
  c = mix(c, vec3(.55,.83,.55), smoothstep(.36,.54,a));
  c = mix(c, vec3(.42,.83,.95), smoothstep(.54,.70,a));
  return mix(c, vec3(.66,.80,1.0), smoothstep(.72,.95,a));
}
void main(){
  vec2 p = vec2(gl_FragCoord.x - size.x*.5, size.y - gl_FragCoord.y + 26.);
  float a = atan(p.x, p.y) / 1.5708;
  float w = a + (noise(a*3.+t*.10)-.5)*.10;
  float streak = .74 + .28*noise(a*9.+t*.16) + .10*(noise(a*22.-t*.12)-.5);
  float spread = min(size.x*.53, 760.);
  vec2 q = abs(vec2(p.x/spread, p.y/252.)); float d = pow(pow(q.x,2.5)+pow(q.y,2.5), .4) / max(grow,.001);
  float glow = pow(1.-smoothstep(.0,1.,d), 1.15);
  float alpha = clamp(glow*streak*1.15,0.,1.) * grow;
  alpha += (hash(dot(gl_FragCoord.xy,vec2(.129,.782)))-.5)/255.;
  gl_FragColor = vec4(hue(w)*alpha, alpha);
}`;
(() => {
  const box = $('.rays'), c = $('canvas', box), gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { box.classList.add('flat'); return; }
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { box.classList.add('flat'); return; }
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['size', 't', 'grow'].map(n => [n, gl.getUniformLocation(p, n)]));
  let seen; try { seen = sessionStorage.rays; sessionStorage.rays = 1; } catch {}
  const start = performance.now(), span = seen ? 500 : 1800; let on = true, last = 0, raf = 0;
  function draw(now = performance.now()) {
    // One canvas pixel per CSS pixel is plenty: there is no detail finer than that in the glow.
    const w = c.clientWidth, h = c.clientHeight; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
    const k = Math.min(1, (now - start) / span);
    gl.uniform2f(u.size, w, h); gl.uniform1f(u.t, still.matches ? 0 : now / 1000); gl.uniform1f(u.grow, still.matches ? 1 : 1 - (1 - k) ** 3);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) { raf = 0; if (!on || document.hidden || still.matches) return; if (now - last > 30) { last = now; draw(now); } raf = requestAnimationFrame(loop); }
  const go = () => { draw(); if (!raf) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) go(); }).observe(box);
  addEventListener('resize', () => draw()); document.addEventListener('visibilitychange', go); still.addEventListener('change', go); go();
})();

// Everything that belongs to one page. It runs again when a link swaps the page in place (see the end of
// this file); `signal` then removes the last page's window listeners.
function setup(signal) {
$$('.rise').forEach((e, i) => e.style.setProperty('--d', Math.min(i, 12)));

// ── Index: tabs filter the cards, which are laid out in two columns ─────────
const feed = $('#feed');
if (feed) {
  const cards = $$('.card', feed), tabs = $$('[data-tab]'), line = $('.underline'), narrow = matchMedia('(max-width: 640px)');
  const cols = [0, 1].map(() => Object.assign(document.createElement('div'), { className: 'col' }));
  const show = { featured: c => 'featured' in c.dataset, projects: c => c.dataset.kind === 'project', research: c => c.dataset.kind === 'research', creative: c => c.dataset.kind === 'creative' };
  // Short silent previews play only while their card is on screen, and stay still for reduced motion.
  const clips = $$('.art-clip video', feed), eye = new IntersectionObserver(l => l.forEach(({ target: v, isIntersecting: on }) => { if (on && !still.matches) v.play().catch(() => {}); else v.pause(); }), { threshold: .25 });
  const watch = () => clips.forEach(v => { v.muted = true; eye.unobserve(v); eye.observe(v); }); // moving a card pauses its video, so look again
  still.addEventListener('change', watch, { signal }); signal.addEventListener('abort', () => eye.disconnect());
  let tab = 'featured';
  function lay(animate) {
    const list = cards.filter(show[tab]), tall = [0, 0], use = narrow.matches ? 1 : 2;
    cols.forEach(c => c.replaceChildren());
    list.forEach((card, n) => {
      const [w, h] = $('.art', card).style.aspectRatio.split('/').map(Number), k = use === 1 || tall[0] <= tall[1] ? 0 : 1;
      tall[k] += h / w; card.style.setProperty('--n', n); card.classList.toggle('in', !!animate); cols[k].append(card);
    });
    feed.classList.add('cols'); feed.replaceChildren(...cols.slice(0, use)); watch();
  }
  function under() { const b = tabs.find(b => b.dataset.tab === tab); line.style.transform = `translateX(${b.offsetLeft}px) scaleX(${b.offsetWidth})`; }
  function pick(name, animate = true) { tab = name; tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab)); under(); lay(animate); }
  const fromHash = () => show[location.hash.slice(1)] ? location.hash.slice(1) : null;
  tabs.forEach(b => b.addEventListener('click', () => { if (b.dataset.tab === tab) return; pick(b.dataset.tab); history.replaceState(history.state, '', tab === 'featured' ? location.pathname + location.search : '#' + tab); }));
  $('.tabs').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = tabs[(tabs.indexOf(document.activeElement) + d + tabs.length) % tabs.length]; n.focus(); n.click(); });
  addEventListener('hashchange', () => { const t = fromHash(); if (t && t !== tab) pick(t); }, { signal });
  narrow.addEventListener('change', () => { lay(); under(); }, { signal }); addEventListener('resize', under, { signal }); document.fonts?.ready.then(under);
  pick(fromHash() || 'featured', false);
  if (fromHash()) { // jump to the bar; once more after loading, in case late styles or fonts moved it
    const sec = $('.index'), jump = () => { scrollTo({ top: sec.offsetTop + parseFloat(getComputedStyle(sec).paddingTop) - 32, behavior: 'instant' }); at = scrollY; }; let at;
    jump(); addEventListener('load', () => { if (Math.abs(scrollY - at) < 2) jump(); }, { once: true, signal });
  }
}

// ── Copy an email address ──────────────────────────────────────────────────
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  const label = $('.copy-label', b), a = b.dataset.copy;
  try { await navigator.clipboard.writeText(a); label.textContent = 'copied'; label.setAttribute('role', 'status'); setTimeout(() => { label.textContent = a; }, 1400); } catch { location.href = 'mailto:' + a; }
}));

// ── Zoom: click a screenshot, arrows move, Escape closes ───────────────────
const shots = $$('[data-zoom]');
if (shots.length && window.HTMLDialogElement) {
  const box = document.createElement('dialog'); box.className = 'zoom'; box.setAttribute('aria-label', 'Image viewer');
  box.innerHTML = '<img alt=""><button class="prev" type="button" aria-label="Previous image">‹</button><button class="next" type="button" aria-label="Next image">›</button><button class="close" type="button" aria-label="Close">×</button>';
  document.body.append(box); const img = $('img', box); let at = 0;
  if (shots.length < 2) $$('.prev,.next', box).forEach(b => b.remove());
  const set = i => { at = (i + shots.length) % shots.length; const s = $('img', shots[at]); img.src = shots[at].href; img.alt = s.alt; };
  const from = () => { // where the thumbnail is, relative to the enlarged image
    const a = shots[at].getBoundingClientRect(), b = img.getBoundingClientRect(); return b.width ? `translate(${a.x + a.width / 2 - b.x - b.width / 2}px, ${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${a.width / b.width})` : 'scale(.9)';
  };
  const move = back => still.matches ? null : img.animate([{ transform: from() }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)', direction: back ? 'reverse' : 'normal' });
  const close = async () => { try { await move(true)?.finished; } catch {} box.close(); shots[at].focus({ preventScroll: true }); };
  shots.forEach((s, i) => s.addEventListener('click', async e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); set(i); box.showModal(); try { await img.decode(); } catch {} move(); }));
  box.addEventListener('click', e => { if (e.target.closest('.prev')) set(at - 1); else if (e.target.closest('.next')) set(at + 1); else close(); });
  box.addEventListener('cancel', e => { e.preventDefault(); close(); });
  box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') set(at + 1); if (e.key === 'ArrowLeft') set(at - 1); });
}

// ── Every film gets the same control bar: play, position, time, sound, full screen ─
// Films start silent and loop. Without this script the browser's own controls stay.
const glyph = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SPEAKER = '<path d="M3.5 9.5v5h3.3l5 4.2V5.300L6.800 9.500Z" fill="currentColor"/>';
const GLYPH = {
  play: glyph('<path d="M7.500 5v14l11.500-7Z" fill="currentColor"/>'),
  pause: glyph('<path d="M8 5.500v13M16 5.500v13" stroke-width="4.600"/>'),
  loud: glyph(SPEAKER + '<path d="M15.600 9a4.200 4.200 0 0 1 0 6M18.200 6.200a8.200 8.200 0 0 1 0 11.600"/>'),
  mute: glyph(SPEAKER + '<path d="m16 9.400 5.200 5.200m0-5.200L16 14.600"/>'),
  grow: glyph('<path d="M14.500 4H20v5.500M20 4l-5.600 5.600M9.500 20H4v-5.500M4 20l5.600-5.600M4 9.500V4h5.500M4 4l5.600 5.600M20 14.500V20h-5.500M20 20l-5.600-5.600"/>'),
  shrink: glyph('<path d="M20 9.500h-5.500V4M14.500 9.500 20 4M4 14.500h5.500V20M9.500 14.500 4 20M9.500 4v5.500H4M9.500 9.500 4 4M14.500 20v-5.500H20M14.500 14.500 20 20"/>'),
};
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
$$('.player').forEach(d => {
  const v = $('video', d), sound = $('.sound', d), bar = document.createElement('div');
  bar.className = 'controls'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Video controls');
  bar.innerHTML = `<button type="button" class="c-play"></button><input type="range" class="c-seek" min="0" max="1" step="any" value="0" aria-label="Position"><span class="c-time" aria-hidden="true"><b>0:00</b> / <i>0:00</i></span>${sound ? '<button type="button" class="c-mute"></button><input type="range" class="c-vol" min="0" max="1" step=".05" value="0" aria-label="Volume">' : ''}<button type="button" class="c-full"></button>`;
  v.removeAttribute('controls'); v.muted = true; d.append(bar);
  const play = $('.c-play', bar), seek = $('.c-seek', bar), now = $('b', bar), end = $('i', bar), mute = $('.c-mute', bar), vol = $('.c-vol', bar), full = $('.c-full', bar);
  const face = (b, icon, label) => { b.innerHTML = GLYPH[icon]; b.setAttribute('aria-label', label); b.title = label; };
  const toggle = () => { if (v.paused) v.play().catch(() => {}); else v.pause(); };

  // the bar steps aside while the film plays and nobody is using it
  let timer = 0, asleep = false;
  const busy = () => v.paused || $(':focus-visible', bar) || $(':active', bar), hide = () => { if (!busy()) d.classList.add('idle'); };
  const wake = () => { d.classList.remove('idle'); clearTimeout(timer); timer = setTimeout(hide, 2600); };
  d.addEventListener('pointerdown', e => { asleep = e.pointerType !== 'mouse' && d.classList.contains('idle'); }, true);
  ['pointermove', 'pointerdown', 'focusin', 'focusout', 'keydown'].forEach(t => d.addEventListener(t, wake));
  d.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(timer); timer = setTimeout(hide, 300); } });

  const len = () => Number.isFinite(v.duration) ? v.duration : 0;
  const place = () => {
    const n = len(), t = v.currentTime; if (n) { seek.max = n; seek.value = t; } seek.style.setProperty('--p', n ? t / n : 0);
    now.textContent = clock(t); end.textContent = clock(Math.round(n)); seek.setAttribute('aria-valuetext', `${clock(t)} of ${clock(Math.round(n))}`);
  };
  let frame = 0; const run = () => { place(); frame = v.paused || !v.isConnected ? 0 : requestAnimationFrame(run); };
  const state = () => { face(play, v.paused ? 'play' : 'pause', v.paused ? 'Play' : 'Pause'); wake(); if (!v.paused && !frame) run(); };
  ['play', 'pause'].forEach(t => v.addEventListener(t, state));
  ['loadedmetadata', 'durationchange', 'seeked'].forEach(t => v.addEventListener(t, place));
  seek.addEventListener('input', () => { v.currentTime = +seek.value; place(); });
  seek.addEventListener('keydown', e => { const s = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (s) { e.preventDefault(); v.currentTime = Math.min(len(), Math.max(0, v.currentTime + s)); place(); } });
  play.addEventListener('click', toggle);
  v.addEventListener('click', () => { if (asleep) asleep = false; else toggle(); }); // on a phone the first tap only brings the bar back

  if (sound) {
    const mark = () => {
      const on = !v.muted && v.volume > 0, l = on ? v.volume : 0; sound.setAttribute('aria-pressed', on); $('span', sound).textContent = on ? 'Sound on' : 'Sound off';
      face(mute, on ? 'loud' : 'mute', on ? 'Mute' : 'Turn the sound on'); vol.value = l; vol.style.setProperty('--p', l); vol.setAttribute('aria-valuetext', `${Math.round(l * 100)}%`);
    };
    const flip = () => { if (!v.muted && v.volume) v.muted = true; else { v.muted = false; if (!v.volume) v.volume = 1; v.play().catch(() => {}); } mark(); };
    v.addEventListener('volumechange', mark); sound.hidden = false; [sound, mute].forEach(b => b.addEventListener('click', flip));
    vol.addEventListener('input', () => { v.volume = +vol.value; v.muted = !+vol.value; mark(); }); mark();
  }

  const big = () => document.fullscreenElement === d, size = () => face(full, big() ? 'shrink' : 'grow', big() ? 'Exit full screen' : 'Full screen');
  if (!d.requestFullscreen && !v.webkitEnterFullscreen) full.hidden = true;
  full.addEventListener('click', () => { if (big()) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen().catch(() => {}); else v.webkitEnterFullscreen(); });
  d.addEventListener('fullscreenchange', size); size();

  if (still.matches) { v.autoplay = false; v.pause(); } else v.play().catch(() => {}); // starts still for people who prefer less motion
  state(); place();
});
}
let leave = new AbortController(); setup(leave.signal);

// ── Scroll sound: one soft tick per section, higher near the top of the page ─
// Generated here, no audio files: a short tone, two overtones, a quick falling knock and a little room echo.
(() => {
  const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
  const SCALE = [0, -2, -5, -7, -9], note = i => 1174.66 * 2 ** (SCALE[i % 5] / 12 - Math.floor(i / 5)); // F major pentatonic, going down from D6
  const ticks = {}; let ac, out, at, due = 0;
  function room() { // 0.4 s of fading noise, different in each ear
    const sr = ac.sampleRate, n = Math.round(sr * .4), b = ac.createBuffer(2, n, sr); let s = 7;
    for (const c of [0, 1]) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { s = s * 16807 % 2147483647; d[i] = i < sr * .006 ? 0 : (s / 1073741823.5 - 1) * .0066 * (1 - i / n) ** 2.2; } }
    return b;
  }
  function tick(f) {
    const sr = ac.sampleRate, n = Math.round(sr * .06), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), w = 2 * Math.PI * f;
    const env = (t, rise, fall) => t < rise ? t / rise : Math.exp((rise - t) / fall);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      d[i] = .017 * Math.sin(w * t) * env(t, .0022, .0074) + .0029 * Math.sin(w * 2.57 * t) * env(t, .0022, .0048) + .0008 * Math.sin(w * 4.2 * t) * env(t, .0022, .0049)
        + .044 * Math.sin(w * (.1 * t + .0236 * (1 - Math.exp(-t / .0328)))) * env(t, .0011, .0032);
    }
    return b;
  }
  // Browsers keep a site silent until it has been clicked, tapped or typed on once.
  function wake() {
    if (!ac) { ac = new Ctx(); out = ac.createGain(); out.gain.value = 1.1; const echo = ac.createConvolver(); echo.normalize = false; echo.buffer = room(); out.connect(ac.destination); out.connect(echo).connect(ac.destination); }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, wake, { passive: true });
  function play(i) { const s = ac.createBufferSource(); s.buffer = ticks[i] ||= tick(note(i)); s.connect(out); s.start(); }

  // The current section is the last one whose top has passed the middle of the window. Near the end of
  // the page that line slides down to the bottom edge, so the last sections get their tick too.
  // Returns its place on the scale: 0 is the top of the page, and long pages share 13 notes.
  const PARTS = '.intro, .intro h2, .exp li, #feed .card, .shot, .nextup, .detail .intro > p, .detail .ilinks, .stack';
  function current() {
    const h = innerHeight, max = document.documentElement.scrollHeight - h, slide = Math.min(h / 2, max);
    const line = h - h / 2 * (slide > 0 ? Math.min(1, Math.max(0, (max - scrollY) / slide)) : 1);
    const all = $$(PARTS).map(e => e.getBoundingClientRect().top).sort((a, b) => a - b), tops = all.filter((y, i) => !i || y - all[i - 1] > 24); // side by side counts once
    const passed = y => tops.filter(t => t <= y).length, first = Math.max(1, passed(h / 2 - scrollY)); // already on screen at the top
    part = Math.max(0, passed(line) - first); return part / Math.max(1, (tops.length - first) / 12);
  }
  let part = 0; const settle = () => { current(); at = part; };
  addEventListener('scroll', () => { due ||= requestAnimationFrame(() => {
    due = 0; const now = Math.round(current()); if (part === at) return;
    at = part; if (!ac) wake(); if (ac.state === 'running') play(now);
  }); }, { passive: true });
  for (const e of ['resize', 'load', 'pageswapped']) addEventListener(e, settle);
  document.addEventListener('click', e => { if (e.target.closest('[data-tab]')) settle(); }); settle();
})();

// ── Links inside the site swap the page in place ───────────────────────────
// A full page load would silence the scroll sound until the next click. Anything unexpected loads normally.
(() => {
  if (!/^http/.test(location.protocol) || !window.fetch) return;
  const script = document.querySelector('script[src*="main.js"]').src, bare = () => location.pathname + location.search;
  let here = bare(), turn = 0, busy = false, timer = 0;
  const keep = () => { clearTimeout(timer); timer = 0; if (!busy) history.replaceState({ y: scrollY }, ''); };
  addEventListener('scroll', () => { if (!busy) { clearTimeout(timer); timer = setTimeout(keep, 250); } }, { passive: true });

  async function show(url, y) { // y: where to scroll back to, or undefined for a new visit
    const mine = ++turn; let doc;
    try {
      const r = await fetch(url.href.split('#')[0]); if (!r.ok) throw 0; doc = new DOMParser().parseFromString(await r.text(), 'text/html');
      const s = doc.querySelector('script[src*="main.js"]'); if (!doc.querySelector('main') || new URL(s.getAttribute('src'), r.url).href !== script) throw 0; // the site was updated
    } catch { if (mine === turn) y === undefined ? location.assign(url.href) : location.reload(); return; }
    if (mine !== turn) return;
    const swap = () => {
      if (mine !== turn) return;
      if (y === undefined) { keep(); history.pushState({ y: 0 }, '', url.href); }
      busy = true; here = bare(); leave.abort(); leave = new AbortController();
      $$('dialog.zoom').forEach(d => d.remove()); document.title = doc.title; document.body.className = doc.body.className;
      for (const s of ['main', '.foot']) $(s).replaceWith(document.importNode(doc.querySelector(s), true));
      scrollTo({ top: 0, behavior: 'instant' }); setup(leave.signal);
      const spot = url.hash && document.getElementById(url.hash.slice(1));
      if (y !== undefined) scrollTo({ top: y, behavior: 'instant' }); else if (spot) spot.scrollIntoView({ behavior: 'instant' });
      const m = $('main'); m.tabIndex = -1; m.style.outline = 'none'; m.focus({ preventScroll: true });
      busy = false; dispatchEvent(new Event('pageswapped'));
    };
    if (document.startViewTransition && !still.matches) document.startViewTransition(swap); else swap();
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
    const u = new URL(a.href), root = new URL('.', script).pathname;
    if (u.origin !== location.origin || !u.pathname.startsWith(root) || !/(\/|\.html)$/.test(u.pathname) || u.pathname + u.search === bare()) return;
    e.preventDefault(); show(u);
  });
  addEventListener('popstate', e => { if (bare() === here) { turn++; busy = false; return; } clearTimeout(timer); busy = true; show(new URL(location.href), e.state?.y ?? 0); });
})();
