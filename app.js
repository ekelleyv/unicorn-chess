const $ = id => document.getElementById(id), KEY = 'unicorn-chess', calm = matchMedia('(prefers-reduced-motion: reduce)');
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, any = a => a[Math.random() * a.length | 0];
const mk = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const ICON = { home: '<svg viewBox="0 0 24 24"><path d="M3 11.500L12 4l9 7.500V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>', next: '<svg viewBox="0 0 24 24"><path d="M4 12h15M13 5.500L19.500 12L13 18.500"/></svg>', yes: '<svg viewBox="0 0 24 24"><path d="M4.500 12.500l5 5.500L20 6.500"/></svg>', no: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>', back: '<svg viewBox="0 0 24 24"><path d="M9 5L4 10l5 5M4.500 10H14a6 6 0 0 1 0 12h-3"/></svg>' };

/* ---------- what is remembered ---------- */
// day: the next day to play, top: days finished, step: where today got to, last: the date a day was last finished, sk: how well each friend is known (0 to 5)
// dot: how well Dot plays (0 to 4). plan: which 20 days this progress belongs to
const fresh = () => ({ v: 1, plan: 2, dot: 2, day: 0, top: 0, step: 0, last: '', name: '', asked: false, th: 1, seen: [], coach: false, tough: 1, sk: [0, 3, 3, 3, 3, 3, 3], big: null, mute: false, uid: '', at: 0 });
const valid = o => o && o.v === 1 && Array.isArray(o.sk);
// Progress from the first set of days keeps its presents and starts the new days
const fit = o => o.plan === 2 ? { ...fresh(), ...o, ...(o.tough ? {} : { tough: 1, dot: Math.max(2, o.dot) }) } : { ...fresh(), at: o.at, uid: o.uid || '', mute: !!o.mute, top: o.top || 0, sk: o.sk.map(x => Math.max(3, x)) };
let S = fresh(), doc = null, timer = 0, busy = false, dirty = false; try { const o = JSON.parse(localStorage.getItem(KEY)); if (valid(o)) S = fit(o); } catch (e) {}
const note = t => { $('warn').textContent = t; };
function save() { S.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} dirty = true; if (doc && !timer) timer = setTimeout(flush, 800); }
async function flush() {
  clearTimeout(timer); timer = 0; if (!doc || busy || !dirty) return; busy = true; dirty = false;
  try { await doc.set({ at: S.at, json: JSON.stringify(S) }); note(''); }
  catch (e) { if (['invalid_argument', 'not_granted', 'revoked', 'capability_disabled'].includes(e.code)) { doc = null; note('Progress is kept on this device only.'); } else { dirty = true; note('Couldn’t save. Trying again.'); } }
  busy = false; if (doc && dirty && !timer) timer = setTimeout(flush, 5000);
}
async function connect() {
  const c = window.claude, [db, user] = c && c.use ? await Promise.all([c.use('db'), c.use('user')]) : []; if (!db || !user) throw 0;
  const id = await user.id(); if (!id) throw 0; if (S.uid && S.uid !== id) S = fresh();
  const d = db.doc('data/users/' + id + '/progress'); let s = await d.get(); if (!s.exists && s.metadata && s.metadata.fromCache) { await new Promise(r => setTimeout(r, 1500)); s = await d.get(); if (!s.exists && s.metadata.fromCache) throw 0; }
  let o = null; if (s.exists) try { o = JSON.parse(s.data().json); } catch (e) {}
  if (valid(o) && (o.at || 0) > (S.at || 0)) S = fit(o);
  S.uid = id; doc = d; if (S.at && !(o && o.at >= S.at)) { dirty = true; flush(); } if (!$('home').hidden) home(true);
}

/* ---------- sound: recorded voices, and small tunes made on the fly ---------- */
let AC = null, unlocked = false; const VO = new Audio(); VO.preload = 'auto'; let hush = () => {};
function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running') AC.resume(); } catch (e) {}
}
for (const t of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(t, unlock, { capture: true, passive: true });
function tone(f, at = 0, len = .25, type = 'sine', vol = .16, to = 0) { if (S.mute || !AC || AC.state !== 'running') return; const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + len + .05); }
const DO = [523, 587, 659, 698, 784, 880, 988, 1047]; let step = 0;
const FX = { star: () => { const f = DO[step++ % 8]; tone(f, 0, .5, 'triangle', .2); tone(f * 2, .06, .4, 'sine', .08); }, boing: () => tone(170, 0, .32, 'triangle', .22, 330), tap: () => tone(440, 0, .1, 'sine', .12, 520), move: v => v === 2 ? [0, .17, .34].forEach((t, i) => tone(300 + i * 60, t, .15, 'triangle', .17, 480 + i * 60)) : v === 4 || v === 3 || v === 5 ? tone(260, 0, .3, 'sine', .14, 560) : tone(350, 0, .14, 'triangle', .16, 460), magic: () => [0, 2, 4, 7, 4, 7].forEach((n, i) => tone(DO[n] * 2, i * .08, .4, 'sine', .09)), yay: () => [0, 2, 4, 7].forEach((n, i) => tone(DO[n], i * .11, .45, 'triangle', .16)), party: () => [0, 0, 4, 4, 5, 5, 4].forEach((n, i) => tone(DO[n], i * .19, .4, 'triangle', .16)) };
const face = { p: () => Art.piece(2), r: () => Art.piece(4), b: () => Art.piece(3), q: () => Art.piece(5), k: () => Art.piece(6), w: () => Art.piece(1), d: () => Art.dragon };
// The child's name stays on this device. NAMES lists the ones Poppy has been recorded saying.
const named = t => t.replace('~', S.name ? ', ' + S.name : ''), slug = t => t.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), voiced = t => t && NAMES.has(slug(t));
let lastSaid = '';
// Shows the words, plays the voice, and is done when the voice is.
function say(k, quiet) {
  hush(); const L = LINES[k]; if (!L) return Promise.resolve(); if (!quiet) lastSaid = k; const out = $('home').hidden ? $('words') : $('say0'), who = $('home').hidden ? $('who') : $('poppy');
  out.textContent = named(L[0]); const own = L[3] && voiced(S.name) ? 'n/' + slug(S.name) + '.mp3' : '', file = 'v/' + (FILE[k] || k) + '.mp3', queue = !own ? [file] : L[3] === 'a' ? [file, own] : [own, file]; if (who.id === 'who' && who.dataset.w !== L[2]) { who.innerHTML = face[L[2]](); who.dataset.w = L[2]; }
  return new Promise(done => { let t = 0, over = false; const end = () => { if (over) return; over = true; clearTimeout(t); who.classList.remove('on'); hush = () => {}; done(); }, wait = s => { clearTimeout(t); t = setTimeout(end, s * 1000); }, read = Math.max(1.1, L[1].split(' ').length * .3);
    hush = () => { VO.pause(); end(); }; if (S.mute) return wait(read); who.classList.add('on'); wait(read * 1.5 + 6);
    const next = () => { if (over) return; const src = queue.shift(); if (!src) return end(); VO.onended = next; VO.onerror = () => queue.length ? next() : wait(read); VO.src = src; const p = VO.play(); if (p) p.catch(() => { if (!over) wait(read); }); }; next(); });
}
const warm = new Set(); function ready(...ks) { for (const k of ks) if (LINES[k] && !warm.has(k)) { warm.add(k); const a = new Audio(); a.preload = 'auto'; a.src = 'v/' + k + '.mp3'; } }

/* ---------- touch: works with several fingers or a palm on the glass, and with a keyboard ---------- */
function tap(el, fn) { let id = null, t0 = 0; el.addEventListener('pointerdown', e => { id = e.pointerId; el.classList.add('down'); }); const up = e => { if (e.pointerId !== id) return; id = null; el.classList.remove('down'); const r = el.getBoundingClientRect(), g = 24; if (e.type === 'pointerup' && e.clientX > r.left - g && e.clientX < r.right + g && e.clientY > r.top - g && e.clientY < r.bottom + g) { t0 = performance.now(); fn(e); } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('click', e => { if (performance.now() - t0 > 700) fn(e); }); return el; }
for (const t of ['gesturestart', 'contextmenu', 'dragstart']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!$('adult').contains(e.target) && !$('ask').contains(e.target)) e.preventDefault(); }, { passive: false });

/* ---------- running a game: leaving a screen stops whatever was going on ---------- */
let run = 0; const GONE = Symbol('gone');
const sleep = ms => { const r = run; return new Promise((ok, no) => setTimeout(() => r === run ? ok() : no(GONE), ms)); };
const told = async (k, q) => { const r = run; await say(k, q); if (r !== run) throw GONE; };
const go = async f => { const r = ++run; hush(); try { await f(); } catch (e) { if (e !== GONE) { console.error(e); if (r === run) home(); } } };
const press = (...els) => { const r = run; return new Promise((ok, no) => els.forEach(([el, v]) => tap(el, () => r === run ? ok(v) : no(GONE)))); };
function show(id) { $('band').hidden = false; for (const x of ['home', 'pick', 'stage']) $(x).hidden = x !== id; document.body.classList.toggle('play', id !== 'home'); }
const field = $('field'), acts = $('acts'), clear = () => { field.replaceChildren(); acts.replaceChildren(); };
const button = (icon, label, cls = 'dn') => { const b = mk(cls, ICON[icon], 'button'); b.setAttribute('aria-label', label); return b; };
function sparkle(el, n = 14) { if (calm.matches) return; const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; for (let i = 0; i < n; i++) { const s = mk('', Math.random() < .5 ? '<svg viewBox="0 0 20 20"><path d="M10 0L13 7L20 10L13 13L10 20L7 13L0 10L7 7z" fill="' + any(Art.RB) + '"/></svg>' : '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7" fill="' + any(Art.RB) + '"/></svg>', 'i'), a = Math.random() * 6.3, d = r.width * (.5 + Math.random() * .7) + 20; s.style.cssText = `left:${x - 10}px;top:${y - 10}px`; $('fx').append(s); s.animate([{ transform: 'scale(.3)' }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(1.2)`, opacity: 1, offset: .6 }, { transform: `translate(${Math.cos(a) * d * 1.2}px,${Math.sin(a) * d * 1.2 + 30}px) scale(0)`, opacity: 0 }], { duration: 800 + Math.random() * 400, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => s.remove(); } }
function confetti() { if (calm.matches) return; for (let i = 0; i < 60; i++) { const s = mk('', `<svg viewBox="0 0 20 20"><rect x="4" y="2" width="12" height="16" rx="4" fill="${Art.RB[i % 6]}"/></svg>`, 'i'); s.style.cssText = `left:${Math.random() * 100}%;top:-30px`; $('fx').append(s); s.animate([{ transform: 'rotate(0)' }, { transform: `translate(${Math.random() * 120 - 60}px,${innerHeight + 60}px) rotate(${Math.random() * 900}deg)` }], { duration: 1900 + Math.random() * 1700, delay: Math.random() * 700, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'backwards' }).onfinish = () => s.remove(); } }
const wiggle = el => { if (!calm.matches) el.animate([0, -9, 9, -7, 5, 0].map(d => ({ rotate: d + 'deg' })), 380); }, dance = el => { if (!calm.matches) el.animate([{ translate: '0 0' }, { translate: '0 -22%', rotate: '-9deg' }, { translate: '0 0' }, { translate: '0 -22%', rotate: '9deg' }, { translate: '0 0' }], { duration: 800 }); };

/* ---------- a board: blue starts at the top, pink at the bottom ---------- */
const WAY = '<svg viewBox="0 0 24 16"><path d="M12 2L22 14H2z"/></svg>'; let toldPawns = false;
let board = null;
function mkBoard(c, r, spare) {
  const el = mk('board', '<div class="cells"></div>'); el.style.cssText = `--c:${c};--r:${r};--spare:${spare || '0px'}`; field.append(el);
  const cells = Array.from({ length: c * r }, (_, i) => { const d = mk('cell' + (((i / c | 0) + i % c + (c === 5 || r % 2 ? 1 : 0)) % 2 ? ' dk' : '')); el.firstChild.append(d); return d; }), pcs = new Map();
  const at = (e, s) => { e.style.setProperty('--x', s % c); e.style.setProperty('--y', s / c | 0); };
  const B = { el, cells, pcs, c, r, H: null, sel: -1, lock: false,
    put(s, html, cls) { const e = mk('on ' + cls, html); at(e, s); el.append(e); return e; },
    piece(s, v) { const e = B.put(s, Art.piece(v), 'pc'); e.v = v; if ((c === 5 || B.way) && Math.abs(v) === 1) e.append(mk('way ' + (v > 0 ? 'up1' : 'down1'), WAY, 'span')); // which way this pawn walks
      pcs.set(s, e); return e; },
    marks(...cs) { for (const d of cells) { d.classList.remove(...cs); } },
    beam(f, t) { const x = s => (s % c + .5) / c * 100, y = s => ((s / c | 0) + .5) / r * 100, w = el.clientWidth, h = el.clientHeight, dx = (x(t) - x(f)) * w / 100, dy = (y(t) - y(f)) * h / 100, e = mk('beam'); e.style.cssText = `left:${x(f)}%;top:calc(${y(f)}% - 1.6%);width:${Math.hypot(dx, dy)}px;rotate:${Math.atan2(dy, dx)}rad`; el.append(e); return e; },
    async move(f, t, quick) { // the piece on f goes to t; whatever stood there pops
      const e = pcs.get(f), v = Math.abs(e.v), dx = t % c - f % c, dy = (t / c | 0) - (f / c | 0), hit = pcs.get(t); pcs.delete(f); pcs.set(t, e); at(e, t); FX.move(v); const n = Math.max(Math.abs(dx), Math.abs(dy));
      if (!quick && !calm.matches) { const p = (x, y, up = 0) => ({ transform: `translate(${(x - dx) * 100}%,${(y - dy) * 100 - up}%)` }), k = v === 2 ? (() => { const a = Math.abs(dx) > Math.abs(dy), q = (i, up) => a ? p(Math.sign(dx) * i, 0, up) : p(0, Math.sign(dy) * i, up); return [p(0, 0), q(.5, 42), q(1, 0), q(1.5, 42), q(2, 0), p(dx * (a ? 1 : .5), dy * (a ? .5 : 1), 42), p(dx, dy)]; })() : [p(0, 0), p(dx, dy)]; e.style.zIndex = 9; e.animate(k, { duration: v === 2 ? 900 : 230 + n * 90, easing: v === 2 ? 'linear' : 'ease-in-out' }); await sleep(v === 2 ? 900 : 230 + n * 90); e.style.zIndex = ''; }
      if (hit) { sparkle(hit, 10); hit.remove(); } return hit;
    },
    drop(s) { const e = pcs.get(s); if (e) { pcs.delete(s); e.remove(); } },
    swap(s, v) { const e = pcs.get(s); e.v = v; e.innerHTML = Art.piece(v); } };
  // H: from() squares that may move, to(s) where from there, go(f, t, dropped), no(f, t)
  B.play = H => { B.H = H; const f = H.from(); B.pick(f.length === 1 ? f[0] : -1); for (const [s, e] of pcs) e.classList.toggle('can', f.length > 1 && f.includes(s)); };
  B.pick = s => { B.sel = s; B.marks('sel'); if (s >= 0) cells[s].classList.add('sel'); };
  const spot = e => { const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * c, y = (e.clientY - b.top) / b.height * r; return [x, y, Math.max(0, Math.min(r - 1, Math.floor(y))) * c + Math.max(0, Math.min(c - 1, Math.floor(x)))]; };
  let drag = null;
  const act = async (f, t, dropped) => { const H = B.H, ok = H.to(f).includes(t); B.lock = true; const rr = run; try { if (ok) { B.marks('sel', 'was', 'bad'); await H.go(f, t, dropped); } else { FX.boing(); const e = pcs.get(f); if (e) wiggle(e); H.no && H.no(f, t); B.pick(f); } } catch (e) { if (e !== GONE) { console.error(e); if (rr === run) home(); } } if (rr === run) B.lock = false; };
  el.addEventListener('pointerdown', e => {
    if (drag || B.lock || !B.H || e.button) return; e.preventDefault(); const [, , s] = spot(e), own = B.H.from(); unlock();
    if (own.includes(s)) { if (B.sel !== s) { FX.tap(); B.pick(s); B.H.picked && B.H.picked(s); } drag = { id: e.pointerId, f: s, x: e.clientX, y: e.clientY, e: pcs.get(s), on: false }; try { el.setPointerCapture(e.pointerId); } catch (x) {} return; }
    if (pcs.get(s) && pcs.get(s).v > 0 === B.H.pink && !(B.sel >= 0 && B.H.to(B.sel).includes(s))) { FX.boing(); wiggle(pcs.get(s)); B.H.none && B.H.none(s); return; }
    if (B.sel >= 0) act(B.sel, s); else { FX.tap(); for (const o of own) wiggle(pcs.get(o)); }
  });
  el.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on && Math.hypot(dx, dy) < 12) return; drag.on = true; drag.e.classList.add('up'); drag.e.style.translate = `${dx}px ${dy - el.clientWidth / c * .25}px`; });
  const end = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; d.e.classList.remove('up'); d.e.style.translate = ''; if (!d.on || e.type !== 'pointerup' || B.lock) return; let [x, y, s] = spot(e); const to = B.H.to(d.f), near = t => Math.hypot(t % c + .5 - x, (t / c | 0) + .5 - y); if (!to.includes(s)) { const b = [...to].sort((a, q) => near(a) - near(q))[0]; if (b !== undefined && near(b) < .62) s = b; } if (s !== d.f) act(d.f, s, true); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  return board = B;
}
let heldNo = 0; const nope = v => { const n = performance.now(); if (n - heldNo > 2600) { heldNo = n; say('no' + v, true); } };
const cheer = async tried => { FX.yay(); await told(tried > 2 ? 'yay4' : any(['yay1', 'yay2', 'yay3']), true); };
const grade = (v, miss) => { S.sk[v] = Math.max(0, Math.min(5, S.sk[v] + (miss < 2 ? .5 : miss > 4 ? -.5 : 0))); };

/* ---------- the games ---------- */
// th (0 to 4) is how hard the puzzles are: more friends on the board as she gets better. Recent ones don't come back.
function pickPuzzle(k) {
  const kinds = k === 'mix' ? any([['free'], ['save'], ['two'], ['mate'], ['free', 'two'], ['save', 'two']]) : [k], all = PUZZLES.filter(z => kinds.includes(z.k)), a = Math.min(.75, S.th / 5) * all.length | 0, near = all.slice(a, a + Math.max(12, all.length * .3)), fresh1 = near.filter(z => !S.seen.includes(z.f)), z = any(fresh1.length ? fresh1 : near);
  S.seen = [...S.seen, z.f].slice(-80); return z;
}
const P = {
  async meet({ v }) {
    ready('no' + v, 'star', 'stars'); clear(); const n = 5, B = mkBoard(5, 5); let s = v === 1 ? 22 : 12; const e = B.piece(s, v); if (!calm.matches) e.animate([{ scale: 0 }, { scale: 1.3 }, { scale: 1 }], 600); FX.magic(); const talk = told('hi' + v); talk.catch(() => {}); await sleep(1500);
    const tour = { 4: [2, 4, 14, 12], 3: [0, 12, 8, 24, 12], 5: [2, 14, 12, 24, 4, 12], 6: [7, 8, 13, 12], 2: [3, 12, 5, 16, 7], 1: [17, 12, 7, 2] }[v];
    for (const t of tour) { await sleep(500); await B.move(s, t); s = t; } if (v === 1) { FX.magic(); sparkle(B.pcs.get(s), 24); B.swap(s, 5); }
    await talk; dance(B.pcs.get(s)); const b = button('next', 'Next'); b.classList.add('call'); acts.append(b); await press([b]); tick();
  },
  async path({ v, k }) { for (const i of k) { await puzzle(v, LEVELS[v][i], i); tick(); await praise(); } },
  async mix({ p, n }) { const seq = []; while (seq.length < n) seq.push(...shuffle(p)); for (const v of seq.slice(0, n)) { await puzzle(v, Rules.path(v, Math.max(1, Math.min(5, Math.round(S.sk[v])))), 9); tick(); await praise(); } },
  async find({ p, n }) {
    ready(...p.map(v => 'find' + v), ...p.map(v => 'am' + v)); clear(); await told('find'); const seq = shuffle(p); while (seq.length < 4) seq.push(any(p.filter(x => x !== seq.at(-1))));
    for (const v of seq.slice(0, 4)) {
      clear(); const t = any([1, 1, -1]), shown = shuffle([v, ...shuffle(p.filter(x => x !== v)).slice(0, n - 1)]), box = mk('tiles'); box.style.setProperty('--s', shown.length < 3 ? 'min(44cqw,70cqh)' : shown.length < 4 ? 'min(30cqw,46cqh,60cqmin)' : shown.length < 5 ? 'min(44cqmin,46cqw,46cqh)' : 'min(29cqw,46cqh)'); field.append(box);
      const ts = shown.map(x => { const b = mk('tile', Art.piece(x * t), 'button'); b.v = x; b.setAttribute('aria-label', Art.NAMES[x]); box.append(b); return b; }); say('find' + v); 
      const r = run; let miss = 0; await new Promise((ok, no) => ts.forEach(b => tap(b, () => { if (r !== run) return no(GONE); if (b.v === v) return ok(b); miss++; FX.boing(); wiggle(b); say('am' + b.v, true).then(() => { if (r === run && $('words').isConnected && box.isConnected && !box.done) say('find' + v); }); }))); box.done = true;
      const w = ts.find(b => b.v === v); FX.star(); sparkle(w); dance(w); await told('am' + v, true); tick(); await praise(true);
    }
  },
  async setup({ part }) {
    ready('set', 'set2', 'setno'); clear(); const R = [4, 2, 3, 5, 6, 3, 2, 4], B = mkBoard(8, 2, 'calc(34cqmin + 20px)'), ghosts = new Map(); B.el.style.setProperty('--g', S.day < 12 ? .42 : .2); const want = s => s < 8 ? 1 : R[s - 8];
    const open = part === 'pawns' ? [0, 1, 2, 3, 4, 5, 6, 7] : [8, 9, 10, 11, 12, 13, 14, 15]; if (part === 'pawns') R.forEach((v, i) => B.piece(8 + i, v)); if (part === 'back') for (let i = 0; i < 8; i++) B.piece(i, 1); for (const s of open) ghosts.set(s, B.put(s, Art.piece(want(s)), 'ghost'));
    const hand = mk('hand', '', 'button'); field.append(hand); let queue = part === 'pawns' ? Array(8).fill(1) : S.day < 12 ? [4, 4, 2, 2, 3, 3, 5, 6] : shuffle(R), v = 0, miss = 0; const r = run; say('set');
    await new Promise((ok, no) => {
      const next = () => { v = queue.shift(); if (!v) return ok(); hand.innerHTML = Art.piece(v); hand.setAttribute('aria-label', Art.NAMES[v]); if (!calm.matches) hand.animate([{ scale: .6 }, { scale: 1.08 }, { scale: 1 }], 260); }, help = () => { for (const [s, g] of ghosts) if (want(s) === v) { g.style.opacity = .85; wiggle(g); } };
      const drop = s => { if (r !== run) return no(GONE); if (ghosts.has(s) && want(s) === v) { ghosts.get(s).remove(); ghosts.delete(s); const e = B.piece(s, v); FX.star(); sparkle(e, 8); dance(e); miss = 0; next(); } else if (!B.pcs.has(s)) { FX.boing(); wiggle(hand); say('setno', true); if (++miss > 1) help(); } };
      const where = e => { const b = B.el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 8, y = (e.clientY - b.top) / b.height * 2; if (x < -.5 || x > 8.5 || y < -.7 || y > 2.7) return -1; const best = [...ghosts.keys()].filter(s => want(s) === v).find(s => Math.hypot(s % 8 + .5 - x, (s / 8 | 0) + .5 - y) < .95); return best ?? Math.max(0, Math.min(1, Math.floor(y))) * 8 + Math.max(0, Math.min(7, Math.floor(x))); };
      B.el.addEventListener('pointerup', e => { const s = where(e); if (s >= 0) drop(s); });
      let fly = null, id = null; hand.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; try { hand.setPointerCapture(id); } catch (x) {} FX.tap(); fly = mk('fly', Art.piece(v)); fly.style.width = fly.style.height = Math.max(hand.clientWidth * .8, B.el.clientWidth / 7) + 'px'; fly.style.left = e.clientX + 'px'; fly.style.top = e.clientY + 'px'; document.body.append(fly); hand.classList.add('lift'); });
      hand.addEventListener('pointermove', e => { if (fly && e.pointerId === id) { fly.style.left = e.clientX + 'px'; fly.style.top = e.clientY + 'px'; } }); const end = e => { if (e.pointerId !== id) return; id = null; fly && fly.remove(); fly = null; hand.classList.remove('lift'); const s = where(e); if (e.type === 'pointerup' && s >= 0) drop(s); }; hand.addEventListener('pointerup', end); hand.addEventListener('pointercancel', end); next();
    });
    hand.remove(); if (part === 'all') for (let i = 0; i < 8; i++) { const e = B.piece(i, 1); if (!calm.matches) e.animate([{ scale: 0 }, { scale: 1.3 }, { scale: 1 }], 300); FX.star(); await sleep(130); } for (const e of B.pcs.values()) dance(e); await cheer(0); tick(2); await praise(true);
  },
  async catch({ p }) {
    ready('catch', 'catchno', 'got'); for (const [i, v] of p.entries()) { clear(); const X = Rules.catching(v), B = mkBoard(5, 5); X.b.forEach((q, s) => q && B.piece(s, q)); let miss = 0; if (i % 3 === 0) say('catch'); else { $('words').textContent = LINES.catch[0]; lastSaid = 'catch'; }
      await turn(B, { from: () => [X.s], to: () => X.goal, pink: true, no: () => { miss++; if (miss === 1) say('catchno', true); else nope(v) }}); await B.move(X.s, X.goal[0]); FX.star(); dance(B.pcs.get(X.goal[0])); await told('got', true); grade(v, miss); tick(); await praise(true); }
  },
  async tiptoe({ p }) {
    ready('tip', 'tip2', 'seen'); for (const [i, v] of p.entries()) { clear(); const X = Rules.tiptoe(v), n = 5, B = mkBoard(5, 5); let s = X.s, g = X.guard[1], seen = X.seen, miss = 0; const star = B.put(X.stars[0], Art.star, 'thing'); B.piece(s, v); B.piece(g, -X.guard[0]); const shade = () => seen.forEach(q => B.cells[q].classList.add('look'));  say(i < 1 ? 'tip' : 'tip2');
      while (s !== X.stars[0]) { const cl = new Set(g >= 0 ? [g] : []), real = () => { const b = Array(25).fill(0); b[s] = v; if (g >= 0) b[g] = -1; b[X.stars[0]] = -1; return Rules.reach(b, n, s); };
        const [f, t] = await turn(B, { from: () => [s], to: real, pink: true, no: () => { miss++; nope(v); } });
        await B.move(f, t); if (t === g) { g = -1; seen = []; B.marks('look'); FX.star(); await told('got', true); s = t; } else if (seen.includes(t)) { miss++; shade(); const bm = B.beam(g, t); FX.boing(); wiggle(B.pcs.get(g)); await told('seen', true); bm.remove(); await B.move(t, f); if (miss < 3) B.marks('look'); } else s = t; }
      star.remove(); FX.star(); sparkle(B.pcs.get(s)); dance(B.pcs.get(s)); await cheer(miss); tick(); await praise(true); }
  },
  async check({ p }) {
    ready('check', 'checkyes', 'checkno'); for (const [i, v] of p.entries()) { clear(); const X = Rules.checking(v), n = 5, B = mkBoard(5, 5), k = X.b.indexOf(-6); X.b.forEach((q, s) => q && B.piece(s, q)); let miss = 0, t; if (i % 3 === 0) say('check'); else { $('words').textContent = LINES.check[0]; lastSaid = 'check'; }
      for (;;) { [, t] = await turn(B, { from: () => [X.s], to: () => Rules.reach(X.b, n, X.s).filter(q => q !== k), pink: true, no: () => nope(v)}); await B.move(X.s, t); if (Rules.checked(Rules.put(X.b, X.s, t), n, -1)) break; miss++; FX.boing(); await told('checkno', true); await B.move(t, X.s); }
      B.beam(t, k); FX.magic(); wiggle(B.pcs.get(k)); dance(B.pcs.get(t)); await told('checkyes', true); await sleep(500); grade(v, miss); tick(); await praise(true); }
  },
  async save({ p }) {
    ready('save', 'saveyes', 'saveno'); for (const [i, v] of p.entries()) { clear(); const X = Rules.saving(v), n = 5, B = mkBoard(5, 5); X.b.forEach((q, s) => q && B.piece(s, q)); let miss = 0, t; if (i % 3 === 0) say('save'); else { $('words').textContent = LINES.save[0]; lastSaid = 'save'; }
      for (;;) { [, t] = await turn(B, { from: () => [X.s], to: () => Rules.reach(X.b, n, X.s), pink: true, no: () => nope(6)}); await B.move(X.s, t); if (X.goal.includes(t)) break; miss++; const bm = B.beam(Rules.back(Rules.put(X.b, X.s, t), n, t, -1), t); FX.boing(); wiggle(B.pcs.get(t)); await told('saveno', true); bm.remove(); await B.move(t, X.s); }
      FX.star(); sparkle(B.pcs.get(t)); dance(B.pcs.get(t)); await told('saveyes', true); grade(6, miss); tick(); await praise(true); }
  },
  async mate({ p }) {
    ready('mate', 'mateyes', 'mateno', 'matecheck'); for (const [i, kind] of p.entries()) { clear(); const X = kind === 'help' ? Rules.helping() : kind === 'back' ? Rules.backing() : Rules.mating(kind), n = 5, B = mkBoard(5, 5), k = X.b.indexOf(-6), all = Rules.legal(X.b, n, 1); X.b.forEach((q, s) => q && B.piece(s, q)); let miss = 0, f, t; if (i % 3 === 0) say('mate'); else { $('words').textContent = LINES.mate[0]; lastSaid = 'mate'; }
      for (;;) { [f, t] = await turn(B, { from: () => [...new Set(all.map(m => m[0]))], to: s => all.filter(m => m[0] === s).map(m => m[1]), pink: true, no: s => { nope(Math.abs(X.b[s])); }}); const hit = X.b[t]; await B.move(f, t); const q = Rules.put(X.b, f, t); if (Rules.mated(q, n, -1)) break; miss++; FX.boing();
        if (Rules.checked(q, n, -1)) { const out = Rules.legal(q, n, -1).filter(m => m[0] === k).map(m => m[1])[0]; say('mateno', true); if (out !== undefined && !B.pcs.has(out)) { await B.move(k, out); await sleep(700); await B.move(out, k); } else await sleep(1500); } else await told('matecheck', true); await B.move(t, f); if (hit) B.piece(t, hit); }
      FX.magic(); wiggle(B.pcs.get(k)); dance(B.pcs.get(t)); sparkle(B.pcs.get(k), 24); await told('mateyes', true); tick(); await praise(true); }
  },
  // The move is tried, and if it isn't the one, she sees what goes wrong and it goes back
  async free({ p }) {
    ready('free', 'freeno', 'got'); for (const [i, v] of p.entries()) { const X = Rules.lonely(v); await tryout(v, X, i % 3 ? null : 'free', async (B, t) => { if (X.goal.includes(t)) return true; const q = Rules.put(X.b, X.s, t), g = Rules.back(q, 5, t, -1); if (g < 0) { FX.boing(); return false; } const bm = B.beam(g, t); say('freeno', true); await sleep(700); bm.remove(); await B.move(g, t); await sleep(900); return false; }, 'free'); await done1(['got', 'yay2', 'yay3'][i % 3]); }
  },
  async run({ p }) {
    ready('run', 'runno', 'runyes'); for (const [i, v] of p.entries()) { const X = Rules.running(v); await tryout(v, X, i % 3 ? null : 'run', async (B, t) => { if (X.goal.includes(t)) return true; const g = Rules.back(Rules.put(X.b, X.s, t), 5, t, -1), bm = B.beam(g, t); FX.boing(); wiggle(B.pcs.get(t)); await told('runno', true); bm.remove(); return false; }, 'run'); await done1('runyes'); }
  },
  async fork({ p }) {
    ready('fork', 'forkno', 'forkbad', 'forkyes'); for (const [i, v] of p.entries()) { let X = null; while (!X) X = Rules.forking(v); await tryout(v, X, i % 3 ? null : 'fork', async (B, t) => { const q = Rules.put(X.b, X.s, t), hit = Rules.foes(q, 5, t); if (X.goal.includes(t)) { for (const h of hit) { B.beam(t, h); wiggle(B.pcs.get(h)); } return true; } const g = Rules.back(q, 5, t, -1), bs = (g >= 0 ? [[g, t]] : hit.map(h => [t, h])).map(x => B.beam(...x)); FX.boing(); await told(g >= 0 ? 'forkbad' : 'forkno', true); bs.forEach(b => b.remove()); return false; }, 'fork'); await done1('forkyes'); }
  },
  async best({ p }) {
    ready('best', 'bestno', 'bestyes'); for (const [i, v] of p.entries()) { const X = Rules.biggest(v), box = mk('tally'); await tryout(v, X, i % 3 ? null : 'best', async (B, t) => { if (X.goal.includes(t)) return true; FX.boing(); await told(X.b[t] < 0 ? 'bestno' : 'catchno', true); return false; }, 'best', B => { if (i < 1) { for (const x of [...new Set(X.b.filter(q => q < 0))].sort((a, b) => b - a)) box.append(count(x)); field.append(box); B.el.style.setProperty('--spare', '108px'); } }); await done1('bestyes'); }
  },
  async worth({ quick }) {
    ready('more2', 'v1', 'v2', 'v3', 'v4', 'v5'); clear(); if (!quick) { const box = mk('tally shelf'); field.append(box); await told('worth'); for (const v of [1, 2, 3, 4, 5]) { const c = count(v); box.append(c); FX.star(); await told('v' + v); } const b = button('next', 'Next'); b.classList.add('call'); acts.append(b); await press([b]); }
    const pairs = shuffle([[1, 2], [3, 4], [4, 5], [1, 4], [2, 5], [3, 5], [2, 4]]).slice(0, 4); for (const [i, q] of pairs.entries()) { clear(); const box = mk('tiles'); box.style.setProperty('--s', 'min(42cqw,56cqh)'); field.append(box); const ts = shuffle(q).map(v => { const b = mk('tile', Art.piece(v), 'button'); b.v = v; b.setAttribute('aria-label', Art.NAMES[v]); const w = mk('pair'); w.append(b, mk('dots', i < 2 && !quick ? pips(v) : '')); box.append(w); return b; }), win = ts.find(b => b.v === Math.max(...q)); say(i ? 'more2' : 'quick');
      const r = run, reveal = () => ts.forEach(b => { b.nextSibling.innerHTML = pips(b.v); }); await new Promise((ok, no) => ts.forEach(b => tap(b, () => { if (r !== run) return no(GONE); reveal(); if (b === win) return ok(); FX.boing(); wiggle(b); say('swapno', true); }))); FX.star(); sparkle(win); dance(win); await told('v' + win.v, true); tick(); await praise(true); }
  },
  async swap({ p }) {
    ready('swap', 'swapy', 'swapn', 'swapno'); for (const [i, yes] of p.entries()) { clear(); const X = yes === 2 ? Rules.swapping(true, Math.random, true) : Rules.swapping(!!yes), B = mkBoard(5, 5, innerWidth < 600 ? '250px' : '204px'); X.b.forEach((q, s) => q && B.piece(s, q)); const v = X.b[X.s], w = X.b[X.t], a = B.beam(X.s, X.t);
      const box = mk('tally ask shut'), y = button('yes', 'Yes, good swap'), n = button('no', 'No, thank you', 'dn no'); box.append(count(v), n, y, count(w)); field.append(box); i % 3 ? quietly('swap') : say('swap'); const r = run, right = yes ? y : n; await new Promise((ok, no) => [y, n].forEach(b => tap(b, () => { if (r !== run) return no(GONE); if (b === right) return ok(); FX.boing(); wiggle(b); box.classList.remove('shut'); say('swapno', true); })));
      B.el.querySelectorAll('.beam').forEach(e => e.remove()); box.classList.remove('shut'); FX.star(); sparkle(right); if (yes) { await B.move(X.s, X.t); await sleep(300); if (X.g >= 0) await B.move(X.g, X.t); } else wiggle(B.pcs.get(X.s)); await told(yes ? 'swapy' : 'swapn', true); tick(); await praise(true); }
  },
  async rescue({ p }) {
    ready('block', 'take', 'saveno', 'saveyes'); for (const [i, kind] of p.entries()) { clear(); let X = null; while (!X) X = Rules.rescuing(kind); const n = 5, B = mkBoard(5, 5), own = X.b.flatMap((v, s) => v > 0 ? [s] : []); X.b.forEach((q, s) => q && B.piece(s, q)); let bm = null, miss = 0, f, t; say(kind);
      for (;;) { [f, t] = await turn(B, { from: () => own.filter(s => Rules.reach(X.b, n, s).length), to: s => Rules.reach(X.b, n, s), pink: true, no: s => nope(X.b[s]), none: () => say('none', true)}); const hit = X.b[t]; await B.move(f, t); if (X.goal.some(g => g[0] === f && g[1] === t)) break; miss++; const q = Rules.put(X.b, f, t), k = q.indexOf(6), g = Rules.back(q, n, k, -1); bm = B.beam(g, k); FX.boing(); wiggle(B.pcs.get(k)); await told('saveno', true); bm.remove(); await B.move(t, f); if (hit) B.piece(t, hit); }
      dance(B.pcs.get(t)); sparkle(B.pcs.get(t)); dance(B.pcs.get(X.k)); await done1('saveyes'); }
  },
  async begin() { // how to start a game: middle pawn, knight, bishop, castle
    ready('b1', 'b2', 'b3', 'b4', 'byes', 'bno'); clear(); const E = Engine, B = mkBoard(8, 8), out = i => (7 - (i >> 4)) * 8 + (i & 7); let p = E.parse(FULL); const draw = () => { for (const s of [...B.pcs.keys()]) if (p.b[(7 - (s / 8 | 0)) * 16 + s % 8] !== B.pcs.get(s).v) B.drop(s); for (let s = 0; s < 64; s++) { const v = p.b[(7 - (s / 8 | 0)) * 16 + s % 8]; if (v && !B.pcs.has(s)) B.piece(s, v); } }; draw();
    const good = [m => ['e2e4'].includes(E.uci(m)), m => ['g1f3', 'b1c3'].includes(E.uci(m)), m => Math.abs(p.b[m.f]) === 3 && ['f1c4', 'f1b5', 'f1d3', 'f1e2'].includes(E.uci(m)), m => m.c && m.t > m.f], replies = ['e7e5', 'b8c6', 'f8c5', 'd7d6'];
    for (let i = 0, k = 0, line = 'b1'; i < 4; k++) { const ms = E.legal(p).filter(m => !m.p), ok = ms.filter(good[i]); say(line); let m;
      for (;;) { const [f, t] = await turn(B, { from: () => [...new Set(ms.map(x => out(x.f)))], to: s => ms.filter(x => out(x.f) === s).map(x => out(x.t)), pink: true, none: () => say(line, true), no: () => say(line, true) }); m = ms.find(x => out(x.f) === f && out(x.t) === t); await B.move(f, t); if (ok.includes(m)) break; FX.boing(); await told('bno', true); const hit = p.b[m.t]; await B.move(t, f); if (hit) draw(); }
      p = E.make(p, m); draw(); FX.star(); sparkle(B.pcs.get(out(m.t)), 10); if (E.uci(m) === 'b1c3') line = 'b2b'; else line = 'b' + (++i + 1); if (i < 4) { await sleep(500); const q = E.find(p, replies[k]); if (q) { await B.move(out(q.f), out(q.t)); p = E.make(p, q); draw(); } else p = E.passTurn(p); } }
    FX.yay(); for (const [s, e] of B.pcs) if (e.v > 0 && s > 39) dance(e); await told('byes', true); tick(2); await praise(true);
  },
  // Real positions, checked with Stockfish. She isn't told who should move or why; a wrong move is played out so she sees what happens.
  async think({ k, n }) {
    ready('think', 'think2', 'oh', 'okay', 'slow', 'first1', 'first2', 'w_free', 'w_save', 'tricky'); const E = Engine, out = i => (7 - (i >> 4)) * 8 + (i & 7), inn = s => (7 - (s / 8 | 0)) * 16 + s % 8;
    for (let i = 0; i < n; i++) {
      const Z = pickPuzzle(k), p = E.parse(Z.f); clear(); const B = mkBoard(8, 8); B.way = true; const lay = q => { for (const s of [...B.pcs.keys()]) if (q.b[inn(s)] !== B.pcs.get(s).v) B.drop(s); for (let s = 0; s < 64; s++) if (q.b[inn(s)] && !B.pcs.has(s)) B.piece(s, q.b[inn(s)]); }; lay(p);
      const ms = E.legal(p).filter(m => !m.p || m.p === 5); let miss = 0, m; i % 3 ? quietly('think2') : say(i ? 'think2' : 'think');
      for (;;) {
        const [f, t] = await turn(B, { from: () => [...new Set(ms.map(x => out(x.f)))], to: s => ms.filter(x => out(x.f) === s).map(x => out(x.t)), pink: true, none: () => say('none', true), no: s => E.check(p) ? say('help', true) : nope(Math.abs(p.b[inn(s)])) }); m = ms.find(x => out(x.f) === f && out(x.t) === t);
        await B.move(f, t); const q = E.make(p, m); lay(q); if (Z.ok.includes(E.uci(m))) break; miss++; const r = E.over(q) ? null : E.best(q, 2).move, bites = r && (r.x || E.over(E.make(q, r)) === 'mate');
        await sleep(500); if (bites) { await B.move(out(r.f), out(r.t)); FX.boing(); await told('oh', true); } else { FX.boing(); await told('okay', true); } await sleep(300); lay(p); if (miss === 2) await told('slow', true);
        if (miss > 4) { const g = E.find(p, Z.ok[0]); await told('tricky', true); await B.move(out(g.f), out(g.t)); m = g; break; }
      }
      const s = out(m.t); if (miss < 5) { FX.star(); sparkle(B.pcs.get(s)); dance(B.pcs.get(s)); } S.th = Math.max(0, Math.min(4, S.th + (miss ? miss > 2 ? -.35 : 0 : .3)));
      if (miss < 5) await told(Z.k === 'mate' ? 'mateyes' : miss ? { free: 'w_free', save: 'w_save', two: 'forkyes' }[Z.k] : any(['first1', 'first2', { free: 'w_free', save: 'w_save', two: 'forkyes' }[Z.k]]), true); tick(); await praise(true);
    }
  },
  // Look, don't touch: how many could this friend catch?
  async count({ p }) {
    ready('count', 'countno', 'countyes'); for (const [i, v] of p.entries()) { clear(); const X = Rules.counting(v), B = mkBoard(5, 5, innerWidth < 600 ? '96px' : '132px'), hit = Rules.foes(X.b, 5, X.s); X.b.forEach((q, s) => q && B.piece(s, q)); B.cells[X.s].classList.add('sel'); const row = mk('nums'); field.append(row); i % 2 ? quietly('count') : say('count'); const r = run; let miss = 0;
      const bs = [0, 1, 2, 3, 4].map(x => { const b = mk('num', x, 'button'); b.v = x; row.append(b); return b; }); await new Promise((ok, no) => bs.forEach(b => tap(b, () => { if (r !== run) return no(GONE); if (b.v === hit.length) return ok(); miss++; FX.boing(); wiggle(b); say('countno', true); }))); for (const h of hit) { B.beam(X.s, h); wiggle(B.pcs.get(h)); } sparkle(bs[hit.length]); FX.star(); await told('countyes', true); grade(v, miss); tick(); await praise(true); }
  },
  // Mark every square a blue friend is looking at
  async paint({ p }) {
    ready('paint', 'paintno', 'paintyes'); for (const [i, v] of p.entries()) { clear(); const X = Rules.painting(v), B = mkBoard(5, 5), on = new Set(); X.b.forEach((q, s) => q && B.piece(s, q)); B.cells[X.s].classList.add('sel'); const b = button('yes', 'I’m done'); acts.append(b); i % 2 ? quietly('paint') : say('paint'); const r = run; let miss = 0;
      B.cells.forEach((c, s) => { if (s !== X.s) tap(c, () => { if (r !== run || b.done) return; FX.tap(); on.has(s) ? on.delete(s) : on.add(s); c.classList.toggle('look', on.has(s)); }); });
      await new Promise((ok, no) => tap(b, () => { if (r !== run) return no(GONE); const extra = [...on].filter(s => !X.want.includes(s)), left = X.want.filter(s => !on.has(s)); if (!extra.length && !left.length) { b.done = true; return ok(); } miss++; FX.boing(); wiggle(B.pcs.get(X.s)); say('paintno', true); if (miss > 1) extra.forEach(s => { on.delete(s); B.cells[s].classList.remove('look'); }); if (miss > 3) left.slice(0, 1).forEach(s => { on.add(s); B.cells[s].classList.add('look'); }); }));
      FX.magic(); for (const s of X.want) sparkle(B.cells[s], 4); dance(B.pcs.get(X.s)); await told('paintyes', true); tick(); await praise(true); }
  },
  // Get there in exactly so many moves, so she has to see the whole way first
  async plan({ p, n }) {
    ready('plan2', 'plan3', 'planno', 'planyes'); for (const [i, v] of p.entries()) { clear(); const X = Rules.planning(v, n), B = mkBoard(5, 5), row = mk('steps'); acts.append(row); for (const c of X.clouds) B.put(c, Art.cloud, 'cl'); const star = B.put(X.stars[0], Art.star, 'thing'); B.piece(X.s, v); let s = X.s, left = n, miss = 0; const cl = new Set(X.clouds), foot = () => { row.innerHTML = Array.from({ length: n }, (_, j) => `<i class="${j < left ? 'full' : ''}"></i>`).join(''); }; foot(); i % 2 ? quietly('plan' + n) : say('plan' + n);
      while (s !== X.stars[0]) { const [f, t] = await turn(B, { from: () => [s], to: () => Rules.moves(v, s, 5, new Set(X.stars), cl), pink: true, no: () => nope(v) }); await B.move(f, t); s = t; left--; foot(); if (!left && s !== X.stars[0]) { miss++; FX.boing(); await told('planno', true); B.drop(s); s = X.s; B.piece(s, v); left = n; foot(); } }
      star.remove(); FX.star(); sparkle(B.pcs.get(s)); dance(B.pcs.get(s)); await told('planyes', true); grade(v, miss); tick(); await praise(true); }
  },
  // Start a game with nobody telling her how: friends out, king castled
  async begin2() {
    ready('bal', 'balno', 'byes', 'oh'); const E = Engine, out = i => (7 - (i >> 4)) * 8 + (i & 7), inn = s => (7 - (s / 8 | 0)) * 16 + s % 8; clear(); const B = mkBoard(8, 8), draw = p => { for (const s of [...B.pcs.keys()]) if (p.b[inn(s)] !== B.pcs.get(s).v) B.drop(s); for (let s = 0; s < 64; s++) if (p.b[inn(s)] && !B.pcs.has(s)) B.piece(s, p.b[inn(s)]); }; let p = E.parse(FULL), k = 0, castled = false; draw(p); say('bal');
    for (;;) { const ms = E.legal(p).filter(m => !m.p || m.p === 5); const [f, t] = await turn(B, { from: () => [...new Set(ms.map(x => out(x.f)))], to: s => ms.filter(x => out(x.f) === s).map(x => out(x.t)), pink: true, none: () => say('none', true), no: s => nope(Math.abs(p.b[inn(s)])) }), m = ms.find(x => out(x.f) === f && out(x.t) === t), v = Math.abs(p.b[m.f]);
      await B.move(f, t); p = E.make(p, m); draw(p); k++; if (m.c) { castled = true; break; } if (v === 6 || k > 11) { FX.boing(); await told('balno', true); p = E.parse(FULL); k = 0; draw(p); continue; }
      await sleep(500); const ks = E.legal(p).filter(x => !x.p && E.over(E.make(p, x)) !== 'mate' && !E.check(E.make(p, x))), won = ks.filter(x => x.x > 1 && E.seeMove(p, x) >= 2), calmOnes = ks.filter(x => !x.x && ['e7e5', 'b8c6', 'g8f6', 'd7d6', 'f8e7', 'a7a6', 'h7h6'].includes(E.uci(x))), q = won[0] || calmOnes[0] || any(ks); if (!q) { p = E.passTurn(p); continue; } await B.move(out(q.f), out(q.t)); p = E.make(p, q); draw(p); if (won[0]) await told('oh', true); }
    FX.yay(); for (const [s, e] of B.pcs) if (e.v > 0 && s > 39) dance(e); await told('byes', true); tick(2); await praise(true);
  },
  async wiggle({ v }) { clear(); const h = mk('hero bounce', Art.piece(v)); field.append(h); await told('w' + v); const b = button('yes', 'I did it'); b.classList.add('call'); acts.append(b); await press([b]); sparkle(h, 24); await cheer(0); tick(); await praise(true); },
  async race() {
    const two = await who(); clear(); const C = 5, R = 6, B = mkBoard(C, R), b = Array(30).fill(0); for (let i = 0; i < C; i++) { b[i] = -1; b[25 + i] = 1; } b.forEach((v, s) => v && B.piece(s, v)); let side = 1, won = 0, first = true;
    const reach = s => { const v = b[s], r = (s / C | 0) - v, c = s % C, o = []; if (r < 0 || r >= R) return o; if (!b[r * C + c]) o.push(r * C + c); for (const d of [-1, 1]) if (c + d >= 0 && c + d < C && b[r * C + c + d] * v < 0) o.push(r * C + c + d); return o; }, all = t => b.flatMap((v, s) => v === t ? reach(s).map(q => [s, q]) : []);
    say(two ? 'race2' : 'race');
    for (;;) { let ms = all(side); if (!ms.length) { side = -side; ms = all(side); if (!ms.length) break; await told('pass', true); }
      let f, t; if (side === 1 || two) { if (!first && two) say(side > 0 ? 'pink' : 'blue', true); else if (!first) $('words').textContent = LINES.go[0]; first = false; [f, t] = await turn(B, { from: () => [...new Set(ms.map(m => m[0]))], to: s => ms.filter(m => m[0] === s).map(m => m[1]), pink: side > 0, no: () => nope(1), none: () => say('none', true)}); }
      else { dots(); await sleep(900); const calmMs = ms.filter(m => m[1] < 25 && !all(1).some(q => q[1] === m[1] && false)); const slow = calmMs.length ? calmMs : ms; [f, t] = Math.random() < .5 ? slow.reduce((a, m) => (m[0] / C | 0) < (a[0] / C | 0) ? m : a) : any(slow); }
      await B.move(f, t); b[t] = b[f]; b[f] = 0; if (t < C || t >= 25) { won = side; FX.magic(); sparkle(B.pcs.get(t), 24); B.swap(t, 5 * side); break; } side = -side; }
    await ending(won > 0 ? (two ? 'pinkwin' : 'win') : won < 0 ? (two ? 'bluewin' : 'dwin') : 'tie'); tick(2);
  },
  game: ({ f, big }) => chess(f, big)
};
const pips = v => Rules.WORTH[Math.abs(v)] ? Array(Rules.WORTH[Math.abs(v)]).fill(Art.star).join('') : '', count = v => { const e = mk('count', Art.piece(v) + `<span class="pips n${Rules.WORTH[Math.abs(v)]}">${pips(v)}</span>`); return e; };
const quietly = k => { $('words').textContent = LINES[k][0]; lastSaid = k; }, done1 = async k => { FX.star(); await told(k, true); tick(); await praise(true); };
// One friend, one good move to find. test shows what goes wrong, or says yes.
async function tryout(v, X, line, test, name, extra) {
  clear(); const B = mkBoard(5, 5), lay = () => { for (const s of [...B.pcs.keys()]) B.drop(s); X.b.forEach((q, s) => q && B.piece(s, q)); }; let miss = 0; lay(); extra && extra(B); const spoken = line ? say(line) : Promise.resolve(); if (!line) quietly(name); if (!toldPawns && X.b.some(q => Math.abs(q) === 1)) { const rr = run; spoken.then(() => { if (rr === run && board === B && B.H && !B.lock && !toldPawns) { toldPawns = true; say('updown', true); } }); }
  for (;;) { const [, t] = await turn(B, { from: () => [X.s], to: () => Rules.reach(X.b, 5, X.s), pink: true, no: () => nope(v)}); await B.move(X.s, t); if (await test(B, t)) { sparkle(B.pcs.get(t)); dance(B.pcs.get(t)); grade(v, miss); return; } miss++; lay(); }
}
const dots = () => { $('words').textContent = LINES.dragon[0]; if ($('who').dataset.w !== 'd') { $('who').innerHTML = Art.dragon; $('who').dataset.w = 'd'; } };
const ending = async k => { if (k !== 'dwin' && k !== 'dmate' && k !== 'tie') { confetti(); FX.party(); } else FX.yay(); await told(k); await sleep(500); };
// One turn: resolves with [from, to] when a piece that may go there does
function turn(B, H) { const r = run; return new Promise((ok, no) => { B.lock = false; B.play({ ...H, go: async (f, t) => { if (r !== run) return no(GONE); B.H = null; ok([f, t]); await new Promise(x => setTimeout(x, 0)); } }); }); }
async function who() { ready('race', 'race2', 'go', 'pink', 'blue', 'win'); clear(); const box = mk('tiles'); box.style.setProperty('--s', 'min(42cqw,62cqh,340px)'); field.append(box); const mkT = (a, t) => { const b = mk('tile sq', a + `<span>${t}</span>`, 'button'); box.append(b); return b; }, a = mkT(Art.dragon, 'Dot'), b = mkT(Art.hands, 'Grown-up'); say('who'); return press([a, false], [b, true]); }

async function puzzle(v0, L, k) {
  ready('no' + v0, 'stars', 'star'); clear(); let v = v0, s = L.s, left = [...L.stars], miss = 0; const n = L.n, B = mkBoard(n, n), things = new Map(), clouds = new Set(L.clouds); step = 0;
  for (const q of L.clouds) B.put(q, Art.cloud, 'cl'); for (const q of left) things.set(q, B.put(q, v === 1 ? Art.cupcake : Art.star, 'thing')); B.piece(s, v);
  say(v === 1 ? !left.length ? 'top' : k === 1 ? 'munch' : left.length > 1 ? 'cakes' : 'munch' : L.clouds.length && k === 4 ? (v === 2 ? 'hopcloud' : 'clouds') : left.length > 1 ? 'stars' : 'star');
  while (left.length || (v0 === 1 && v === 1)) {
    const [f, t] = await turn(B, { from: () => [s], to: () => Rules.moves(v, s, n, new Set(left), clouds), pink: true, no: () => { miss++; nope(v); } });
    await B.move(f, t); s = t; if (left.includes(t)) { left = left.filter(q => q !== t); const e = things.get(t); FX.star(); sparkle(e, 10); e.remove(); if (!calm.matches) B.pcs.get(t).animate([{ scale: 1 }, { scale: 1.2 }, { scale: 1 }], 260); }
    if (v === 1 && t < n) { v = 5; FX.magic(); sparkle(B.pcs.get(t), 24); B.swap(t, 5); await told('magic', true); }
  }
  dance(B.pcs.get(s)); if (!band.next()) await cheer(miss); grade(v0, miss); await sleep(250);
}

// Chess with the real rules, against Dot or a grown-up. The full game is kept if she stops partway. In a little game with pawns, a pawn at the top wins too.
async function chess(start, big) {
  ready('go', 'help', 'none', 'careful', 'psst', 'psstm', 'got1', 'got4', 'mateyes', 'later'); let two, p, past = [], hers = 0; const chase = !big && !/p/i.test(start.split(' ')[0]), kept = big && S.big; if (kept) { p = Engine.parse(S.big.f); two = S.big.two; } else { two = chase ? false : await who(); p = Engine.parse(start); }
  clear(); const B = mkBoard(8, 8), out = i => (7 - (i >> 4)) * 8 + (i & 7), inn = s => (7 - (s / 8 | 0)) * 16 + s % 8;
  const draw = () => { for (const s of [...B.pcs.keys()]) if (p.b[inn(s)] !== B.pcs.get(s).v) B.drop(s); for (let s = 0; s < 64; s++) if (p.b[inn(s)] && !B.pcs.has(s)) B.piece(s, p.b[inn(s)]); }; draw();
  const undo = button('back', 'Take it back', 'dn sm'), stop = button('yes', 'All done for now', 'dn sm'); acts.append(undo); let quit = null, nudged = 0, warned = ''; const r = run;
  const fin = async k => { if (big) S.big = null; undo.remove(); stop.remove(); if (!two && k === 'mate2') S.dot = Math.max(S.dot, Math.min(3, S.dot + 1)); if (k === 'dmate') S.dot = Math.max(0, S.dot - 1); await ending(k); tick(3); save(); }; say(chase ? 'chase' : kept ? 'keep' : big ? 'big' : two ? 'small2' : 'small');
  tap(undo, () => { if (r !== run || !quit || !past.length) return wiggle(undo); FX.tap(); let q; do q = past.pop(); while (q && !two && q.t !== 1); if (q) quit(q); }); tap(stop, () => { if (r === run && quit) quit('stop'); });
  for (let first = true; ; first = false) {
    const o = Engine.over(p); if (o === 'mate') return fin(p.t < 0 ? (two ? 'pinkwin' : 'mate2') : two ? 'bluewin' : 'dmate'); if (o) return fin('tie'); if (big) { S.big = { f: Engine.fen(p), two }; save(); }
    const ms = Engine.legal(p).filter(m => !m.p || m.p === 5), chk = Engine.check(p), side = p.t; let m; B.marks('bad'); if (chk && S.coach) B.cells[out(p.k[side > 0 ? 0 : 1])].classList.add('bad');
    if (side > 0 || two) {
      if (hers++ > 7 && !stop.isConnected) acts.append(stop);
      const mate1 = S.coach && !two && ms.find(x => Engine.over(Engine.make(p, x)) === 'mate'), gift = S.coach && !two && !mate1 && !chk && ms.filter(x => x.x > 1 && Engine.seeMove(p, x) >= 3).sort((a, b) => Engine.seeMove(p, b) - Engine.seeMove(p, a))[0];
      if (chk) say(S.coach ? 'help' : 'checkyes', true); else if (!first && two) say(side > 0 ? 'pink' : 'blue', true); else if (mate1 && hers - nudged > 1) { nudged = hers; say('psstm', true); } else if (gift && hers - nudged > 3) { nudged = hers; say('psst', true); } else if (!first && $('who').dataset.w === 'd') say('go', true);
      const asked = turn(B, { from: () => [...new Set(ms.map(x => out(x.f)))], to: s => ms.filter(x => out(x.f) === s).map(x => out(x.t)), pink: side > 0, none: () => say(chk ? 'help' : 'none', true), no: s => { chk ? say('help', true) : nope(Math.abs(p.b[inn(s)])); }});
      const got = await Promise.race([asked, new Promise(ok => { quit = ok; })]); quit = null;
      if (got === 'stop') { B.H = null; undo.remove(); stop.remove(); FX.yay(); await told(big ? 'later' : 'yay3'); tick(3); return; } if (!Array.isArray(got)) { p = got; B.H = null; B.marks('sel', 'was'); draw(); continue; } m = ms.find(x => out(x.f) === got[0] && out(x.t) === got[1]);
      // Before a move that gives something away, she gets one chance to look again
      const q = Engine.make(p, m), key = m.f + '-' + m.t; if (S.coach && !two && !chk && Engine.over(q) !== 'mate' && warned !== Engine.fen(p) + key && Engine.see(q, m.t) - Rules.WORTH[Math.abs(p.b[m.t])] >= 2) { warned = Engine.fen(p) + key; const by = Engine.legal(q, true).filter(x => x.t === m.t).sort((a, b) => Rules.WORTH[-q.b[a.f]] - Rules.WORTH[-q.b[b.f]])[0]; await B.move(out(m.f), out(m.t)); const bm = by && B.beam(out(by.f), out(m.t)); by && wiggle(B.pcs.get(out(by.f))); FX.boing(); await told('careful', true); bm && bm.remove(); await B.move(out(m.t), out(m.f)); draw(); continue; }
    } else { dots(); await sleep(900); m = dotMove(p, ms); }
    past.push(p); const took = Math.abs(p.b[m.t]) || (m.ep ? 1 : 0); B.marks('was', 'bad'); await B.move(out(m.f), out(m.t)); B.cells[out(m.t)].classList.add('was'); p = Engine.make(p, m); if (m.p) B.pcs.get(out(m.t)).v = 0; draw();
    if (m.p) { FX.magic(); sparkle(B.pcs.get(out(m.t)), 24); if (!big) { if (side > 0 || two) await told('magic', true); return fin(side > 0 ? (two ? 'pinkwin' : 'win') : two ? 'bluewin' : 'dwin'); } if (side > 0) say('magic', true); }
    else if (took) { FX.star(); if (side > 0 && !two) await told('got' + took, true); }
  }
}
// Dot gets better as she wins. At the first levels Dot often moves at random and never goes for checkmate.
function dotMove(p, ms) {
  const mates = x => Engine.over(Engine.make(p, x)) === 'mate'; if (Math.random() < [.85, .7, .55, .38, .15][S.dot]) { const l = ms.filter(x => !mates(x)); return any(l.length ? l : ms); }
  let m = Engine.play(p, S.dot < 4 ? 1 : 2); if (m.p && m.p !== 5) m = ms.find(x => x.f === m.f && x.t === m.t) || m; if (S.dot < 2 && mates(m)) { const l = ms.filter(x => !mates(x)); if (l.length) m = any(l); } return m;
}

/* ---------- a day ---------- */
const units = ([t, o]) => ({ path: () => o.k.length, mix: () => o.n, find: () => 4, setup: () => 2, catch: () => o.p.length, tiptoe: () => o.p.length, check: () => o.p.length, save: () => o.p.length, mate: () => o.p.length, free: () => o.p.length, run: () => o.p.length, fork: () => o.p.length, best: () => o.p.length, swap: () => o.p.length, rescue: () => o.p.length, think: () => o.n, count: () => o.p.length, paint: () => o.p.length, plan: () => o.p.length, begin2: () => 2, worth: () => 4, begin: () => 2, race: () => 2, game: () => 3 }[t] || (() => 1))();
const band = { on: false, total: 1, done: 0, shown: 0, at(d) { return Math.min(6, Math.floor(d / this.total * 6 + 1e-6)); }, next() { return this.on && this.at(this.done + 1) > this.shown; }, draw(n) { $('band').innerHTML = Art.rainbow(n); this.shown = n; } };
const tick = (n = 1) => { band.done += n; };
// When enough is done, one more colour appears
async function praise(late) { const n = band.on ? band.at(band.done) : 0; if (n > band.shown && n < 6) { band.draw(n); FX.magic(); sparkle($('band'), 18); await told('c' + (n - 1), true); } }
const plan = d => {
  const x = DAYS[d], st = x ? x.steps : [[any(['count', 'paint']), { p: shuffle([2, 3, 4, 5]).slice(0, 2) }], ['plan', { p: shuffle([2, 3, 4, 5]).slice(0, 2), n: any([2, 3]) }], ['think', { k: 'mix', n: 6 }]];
  const v = [4, 5, 2, 3, 1, 6][d % 6], at = Math.max(1, Math.ceil(st.length / 2)); return [...st.slice(0, at), ['wiggle', { v }], ...st.slice(at)];
};
const day = () => go(async () => {
  show('stage'); clear(); document.body.classList.remove('night'); const d = S.day, st = plan(d); if (S.step > st.length) S.step = 0; // equal: everything is done but the rainbow
  band.on = true; band.total = st.reduce((a, x) => a + units(x), 0); band.done = st.slice(0, S.step).reduce((a, x) => a + units(x), 0); band.draw(band.at(band.done));
  $('who').innerHTML = Art.piece(2); $('who').dataset.w = 'p';
  if (!S.step) { if (d === 0) { field.append(mk('hero', Art.rainbow(6))); FX.magic(); if (!S.asked) await told('hello0'); clear(); } const q = d < 20 ? DAYS[d].hero : 'star'; field.append(mk('hero bounce', typeof q === 'number' ? Art.piece(q) : Art[q])); FX.magic(); await told(d < 20 ? 's' + (d + 1) : 'more'); }
  for (let i = S.step; i < st.length; i++) { const base = st.slice(0, i).reduce((a, x) => a + units(x), 0); band.done = base; await P[st[i][0]](st[i][1]); band.done = base + units(st[i]); await praise(); S.step = i + 1; save(); }
  band.draw(6); confetti(); FX.party(); clear(); const box = mk('tiles'); box.style.setProperty('--s', 'min(27cqw,27cqh)'); for (const v of [4, 2, 6, 5, 3, 1]) { const e = mk('hero bounce', Art.piece(v)); e.style.cssText = 'width:min(28cqw,34cqh);height:min(28cqw,34cqh);animation-delay:-' + Math.random() + 's'; box.append(e); } field.append(box); await told(slug(S.name) === 'violet' ? 'rainv' : 'rain');
  const g = PRESENTS[S.top]; if (g) { clear(); const b = mk('hero bounce', Gifts.box, 'button'); b.setAttribute('aria-label', 'Open the present'); field.append(b); say('gift'); await press([b]); FX.magic(); sparkle(b, 40); clear(); const e = mk('hero', Gifts.art(g)); field.append(e); if (!calm.matches) e.animate([{ scale: 0, rotate: '-40deg' }, { scale: 1.2 }, { scale: 1, rotate: '0deg' }], 700); FX.yay(); await told('g_' + g); await sleep(300); }
  S.day = d + 1; S.top = Math.min(20, S.top + 1); S.step = 0; S.last = today(); save(); band.on = false; home(true, g); if (d === 19) await told('end'); await told('bye');
});
LINES.hello0 = [LINES.hello[0], LINES.hello[1], 'p']; LINES.mate2 = LINES.mateyes;
const FILE = { hello0: 'hello', mate2: 'mateyes' };
// Asked once, the first time she taps Play. A grown-up can change it later.
function askName(then) {
  const c = $('ask'), f = $('ask-name'), hint = $('ask-hint'); c.hidden = false; f.value = S.name; const look = () => { const t = f.value.trim(); hint.textContent = !t ? '' : voiced(t) ? 'Poppy can say ' + t[0].toUpperCase() + t.slice(1) + '!' : 'Poppy will show this name, but can’t say it out loud.'; $('ask-go').disabled = !t; }; f.oninput = look; look(); if (then) go(() => told('ask')); setTimeout(() => f.focus(), 50);
  const close = v => { c.hidden = true; f.blur(); scrollTo(0, 0); S.asked = true; if (v !== null) S.name = v.slice(0, 14); save(); if (voiced(S.name)) fetch('n/' + slug(S.name) + '.mp3').catch(() => {}); if (!then) return grown(); home(); if (v) go(() => told('nice')).then(() => { if (!$('home').hidden) then(); }); else then(); };
  $('ask-form').onsubmit = e => { e.preventDefault(); const t = f.value.trim().replace(/\s+/g, ' '); if (t) close(t[0].toUpperCase() + t.slice(1)); }; $('ask-skip').onclick = () => close(then ? null : ''); $('ask-skip').textContent = then ? 'Skip' : 'No name';
}

/* ---------- home, free play, grown-ups ---------- */
const done = () => S.last === today();
function home(keep, fresh2) {
  if (!keep) { run++; hush(); } clear(); $('adult').hidden = true; show('home'); band.on = false; const night = done(), tall = innerWidth < innerHeight, at = Gifts.AT[tall ? 'tall' : 'wide'];
  document.body.classList.toggle('night', night); $('arc').innerHTML = Art.rainbow(Math.min(6, Math.floor(S.top / 20 * 6 + .01) + (S.top ? 1 : 0)));
  $('poppy').innerHTML = Art.piece(2) + (S.top >= 20 ? `<span class="crown">${Gifts.art('crown')}</span>` : ''); $('poppy').classList.toggle('sleeping', night);
  $('land').replaceChildren(...PRESENTS.slice(0, S.top).filter(g => g !== 'crown').map(g => { const [x, y, k] = at[g], e = mk('gift' + (['sun', 'moon', 'kite', 'bee', 'bird'].includes(g) ? ' sky' : ''), Gifts.art(g)); e.style.cssText = `left:${x}%;top:${y}%;--k:${k * (tall ? 1.15 : 1)}`; if (g === fresh2) { FX.magic(); if (!calm.matches) e.animate([{ scale: 0 }, { scale: 1.5 }, { scale: 1 }], 900); setTimeout(() => sparkle(e, 30), 300); } return e; }));
  $('say0').textContent = night ? 'Night, night!' : named('Hi~!'); $('play').hidden = night; $('play-d').textContent = S.day < 20 ? 'Day ' + (S.day + 1) : ''; $('grown').lastChild.textContent = night && S.top ? 'Grown-ups: hold for today’s real board idea' : 'Grown-ups: hold';
}
tap($('play'), () => S.name || S.asked ? day() : askName(day)); tap($('poppy'), () => { dance($('poppy')); go(() => told(done() ? 'sleep' : S.top || S.step ? 'back' : 'hello')); }); tap($('free'), () => picker());
document.querySelectorAll('.home').forEach(b => { b.innerHTML = ICON.home; tap(b, () => home()); }); tap($('talk'), () => { if (lastSaid) say(lastSaid); });
function picker() {
  run++; hush(); document.body.classList.remove('night'); show('pick'); const t = (a, n, f) => { const b = mk('tile', a + `<span>${n}</span>`, 'button'); tap(b, () => f()); return b; };
  $('pals').replaceChildren(...[4, 3, 5, 6, 2, 1].map(v => t(Art.piece(v), Art.NAMES[v], () => freely(async i => { if (!i && S.sk[v] < 1) await P.meet({ v }); await puzzle(v, i < 6 && S.sk[v] < 2 ? LEVELS[v][i] : Rules.path(v, Math.max(1, Math.min(5, Math.round(S.sk[v])))), i < 6 ? i : 9); save(); }))));
  $('games').replaceChildren(t(Art.star, 'Best move', () => freely(() => P.think({ k: 'mix', n: 3 }))), t(Art.piece(2), 'Plan ahead', () => freely(() => P.plan({ p: shuffle([2, 3, 4, 5]).slice(0, 2), n: any([2, 3]) }))), t(Art.piece(-6), 'Checkmate', () => freely(() => P.think({ k: 'mate', n: 3 }))), t(Art.piece(1), 'Pawn race', () => freely(() => P.race())), t(Art.dragon, 'Little game', () => freely(() => chess('4k3/2pppp2/8/8/8/8/2PPPP2/4K3 w - - 0 1'))), t(Art.piece(6), 'Big game', () => freely(() => chess(FULL, 1)))); say0('free');
}
const say0 = k => { hush(); if (S.mute) return; VO.onended = VO.onerror = null; VO.src = 'v/' + k + '.mp3'; const p = VO.play(); p && p.catch(() => {}); };
// The same thing again and again, until she goes home. Each round ends with a choice: more, or something else.
const freely = f => go(async () => { show('stage'); clear(); $('band').innerHTML = ''; band.on = false; $('band').hidden = true; for (let i = 0; ; i++) await f(i); });
const esc = t => t.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
function grown() {
  run++; hush(); const el = $('adult'), d = Math.min(19, done() ? Math.max(0, S.day - 1) : S.day), x = DAYS[d]; el.hidden = false; el.scrollTop = 0;
  el.innerHTML = `<div><div class="row" style="justify-content:space-between;align-items:center"><h2>For grown-ups</h2><button class="btn pri" data-a="close">Close</button></div>
  <section><h3>Day ${d + 1}: ${x.name}</h3><p>${x.learn}</p><p><b>With a real board, 5 minutes:</b> ${x.real}</p></section>
  <section><h3>How it works</h3><p>There are 20 days for a child who can already play a game. Each has about 5 to 10 minutes of puzzles with a wiggle break in the middle, then something to try together on a real board. Play your full games there too. Missing days is fine, and a day left halfway picks up where it stopped.</p><p>Puzzles don’t say who should move. If a move goes wrong, Dot shows why and your child tries again. After five tries Poppy plays the answer. Games against Dot are still under Games, with no hints unless you turn them on below. Asking “what will Dot do next?” helps more than pointing.</p></section>
  <section><h3>How well Dot plays</h3><p>Dot gets a little better each time your child wins, and easier when they lose.</p><div class="row" style="margin-top:8px">${['Very easy', 'Easy', 'Medium', 'Harder', 'Tricky'].map((q, i) => `<button class="btn${i === S.dot ? ' pri' : ''}" data-l="${i}">${q}</button>`).join('')}</div></section>
  <section class="row"><button class="btn" data-a="name">${S.name ? 'Name: ' + esc(S.name) : 'Add a name'}</button><button class="btn" data-a="coach">Poppy’s hints in games: ${S.coach ? 'on' : 'off'}</button><button class="btn" data-a="mute">${S.mute ? 'Turn sound on' : 'Turn sound off'}</button>${done() ? `<button class="btn" data-a="more">Play day ${Math.min(20, S.day + 1)} now</button>` : ''}${S.step ? '<button class="btn" data-a="skip">Skip this game</button>' : ''}<button class="btn" data-a="reset">Start over</button></section>
  <section><h3>Go to a day</h3><div class="days">${DAYS.map((q, i) => `<button data-d="${i}" class="${i === S.day && !done() ? 'now' : ''}">${q.name}<small>Day ${i + 1}${i < S.day ? ', done' : ''}</small></button>`).join('')}</div></section></div>`;
  let sure = false; el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; if (b.dataset.l) { S.dot = +b.dataset.l; save(); const y = el.scrollTop; grown(); el.scrollTop = y; return; } if (b.dataset.d) { S.day = +b.dataset.d; S.step = 0; S.last = ''; save(); return home(); } if (a === 'close') return home(); if (a === 'name') return askName(); if (a === 'coach') { S.coach = !S.coach; save(); const y = el.scrollTop; grown(); el.scrollTop = y; return; } if (a === 'mute') { S.mute = !S.mute; save(); return grown(); } if (a === 'more') { S.last = ''; save(); return home(); } if (a === 'skip') { S.step++; save(); return home(); } if (a === 'reset') { if (!sure) { sure = true; b.textContent = 'Erase everything? Tap again'; return; } S = { ...fresh(), uid: S.uid, mute: S.mute }; save(); home(); } };
}
{ const g = $('grown'); let t = 0; const off = () => { clearTimeout(t); g.classList.remove('hold'); }; g.addEventListener('pointerdown', () => { g.classList.add('hold'); t = setTimeout(() => { off(); grown(); }, 1100); }); for (const x of ['pointerup', 'pointercancel', 'pointerleave']) g.addEventListener(x, off); g.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); grown(); } }); }
let wasTall = innerWidth < innerHeight, wasDay = today(); addEventListener('resize', () => { const t = innerWidth < innerHeight; if (t !== wasTall) { wasTall = t; if (!$('home').hidden) home(true); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { VO.pause(); flush(); } else if (today() !== wasDay) { wasDay = today(); if (!$('home').hidden) home(); } });
home(true); connect().catch(() => { if (!localStorageOK()) note('Progress can’t be saved here.'); });
function localStorageOK() { try { localStorage.setItem(KEY + '?', '1'); localStorage.removeItem(KEY + '?'); return true; } catch (e) { return false; } }
