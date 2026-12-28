// Small chess engine: rules, exchange counting, search. Squares are 0x88 (rank*16+file, a1 = 0).
// Pieces: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king. White positive, black negative.
const Engine = (() => {
  const VAL = [0, 100, 300, 310, 500, 900, 0], PTS = [0, 1, 3, 3, 5, 9, 100];
  const LET = ' pnbrqk', NAME = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
  const N = [31, 33, 14, 18, -31, -33, -14, -18], D = [15, 17, -15, -17], O = [1, -1, 16, -16], K = [...D, ...O];
  const DIRS = [, , N, D, O, K, K];
  const sq = s => s.charCodeAt(0) - 97 + (s.charCodeAt(1) - 49) * 16;
  const nm = i => String.fromCharCode(97 + (i & 7)) + ((i >> 4) + 1);

  function parse(fen) {
    const [pl, t, c, e] = fen.split(' '), b = new Int8Array(128), k = [0, 0];
    pl.split('/').forEach((row, r) => { let f = 0; for (const ch of row) {
      if (ch > '0' && ch < '9') { f += +ch; continue; }
      const v = LET.indexOf(ch.toLowerCase()), w = ch !== ch.toLowerCase(), i = (7 - r) * 16 + f++;
      b[i] = w ? v : -v; if (v === 6) k[w ? 0 : 1] = i;
    } });
    let cr = 0; for (const ch of c) cr |= { K: 1, Q: 2, k: 4, q: 8 }[ch] || 0;
    return { b, t: t === 'w' ? 1 : -1, c: cr, e: e && e !== '-' ? sq(e) : -1, k };
  }
  function fen(p) {
    const rows = [];
    for (let r = 7; r >= 0; r--) { let s = '', n = 0; for (let f = 0; f < 8; f++) { const v = p.b[r * 16 + f]; if (!v) { n++; continue; } if (n) s += n, n = 0; const l = LET[Math.abs(v)]; s += v > 0 ? l.toUpperCase() : l; } rows.push(s + (n || '')); }
    const c = (p.c & 1 ? 'K' : '') + (p.c & 2 ? 'Q' : '') + (p.c & 4 ? 'k' : '') + (p.c & 8 ? 'q' : '');
    return `${rows.join('/')} ${p.t > 0 ? 'w' : 'b'} ${c || '-'} ${p.e < 0 ? '-' : nm(p.e)} 0 1`;
  }
  // Is square s attacked by side `by` (1 or -1)?
  function attacked(b, s, by) {
    for (const d of by > 0 ? [-15, -17] : [15, 17]) { const i = s + d; if (!(i & 0x88) && b[i] === by) return true; }
    for (const d of N) { const i = s + d; if (!(i & 0x88) && b[i] === 2 * by) return true; }
    for (let j = 0; j < 8; j++) {
      let i = s + K[j], first = true;
      while (!(i & 0x88)) { const v = b[i] * by; if (b[i]) { if (v === 5 || v === (j < 4 ? 3 : 4) || (first && v === 6)) return true; break; } i += K[j]; first = false; }
    }
    return false;
  }
  function pseudo(p, capsOnly) {
    const { b, t } = p, out = [], add = (f, to) => out.push({ f, t: to, x: Math.abs(b[to]) });
    for (let i = 0; i < 120; i++) {
      if (i & 0x88) { i += 7; continue; }
      const v = b[i] * t; if (v <= 0) continue;
      if (v === 1) {
        const up = 16 * t, last = t > 0 ? 7 : 0, pr = (to, x) => { if (to >> 4 === last) for (const q of [5, 2, 4, 3]) out.push({ f: i, t: to, x, p: q }); else out.push({ f: i, t: to, x }); };
        for (const d of [up - 1, up + 1]) { const to = i + d; if (to & 0x88) continue; if (b[to] * t < 0) pr(to, Math.abs(b[to])); else if (to === p.e) out.push({ f: i, t: to, x: 1, ep: 1 }); }
        if (!b[i + up] && (!capsOnly || (i + up) >> 4 === last)) { pr(i + up, 0); if (!capsOnly && i >> 4 === (t > 0 ? 1 : 6) && !b[i + 2 * up]) add(i, i + 2 * up); }
        continue;
      }
      for (const d of DIRS[v]) { let to = i + d; while (!(to & 0x88)) { if (b[to] * t > 0) break; if (b[to] || !capsOnly) add(i, to); if (b[to] || v === 2 || v === 6) break; to += d; } }
      if (v === 6 && !capsOnly) {
        const h = t > 0 ? 0 : 112, ks = t > 0 ? 1 : 4, qs = t > 0 ? 2 : 8;
        if (i === h + 4 && p.c & (ks | qs) && !attacked(b, i, -t)) {
          if (p.c & ks && b[h + 7] === 4 * t && !b[h + 5] && !b[h + 6] && !attacked(b, h + 5, -t)) out.push({ f: i, t: h + 6, x: 0, c: 1 });
          if (p.c & qs && b[h] === 4 * t && !b[h + 1] && !b[h + 2] && !b[h + 3] && !attacked(b, h + 3, -t)) out.push({ f: i, t: h + 2, x: 0, c: 1 });
        }
      }
    }
    return out;
  }
  function make(p, m) {
    const b = p.b.slice(), t = p.t, v = b[m.f], k = [p.k[0], p.k[1]]; let c = p.c;
    b[m.t] = m.p ? m.p * t : v; b[m.f] = 0;
    if (m.ep) b[m.t - 16 * t] = 0;
    if (Math.abs(v) === 6) { k[t > 0 ? 0 : 1] = m.t; c &= t > 0 ? 12 : 3; if (m.c) { const r = m.t > m.f ? [m.t + 1, m.t - 1] : [m.t - 2, m.t + 1]; b[r[1]] = b[r[0]]; b[r[0]] = 0; } }
    for (const s of [m.f, m.t]) { if (s === 0) c &= ~2; if (s === 7) c &= ~1; if (s === 112) c &= ~8; if (s === 119) c &= ~4; }
    return { b, t: -t, c, e: Math.abs(v) === 1 && Math.abs(m.t - m.f) === 32 ? (m.t + m.f) / 2 : -1, k };
  }
  const check = (p, side = p.t) => attacked(p.b, p.k[side > 0 ? 0 : 1], -side);
  function legal(p, capsOnly) { return pseudo(p, capsOnly).filter(m => !check(make(p, m), p.t)); }
  const find = (p, uci) => legal(p).find(m => m.f === sq(uci) && m.t === sq(uci.slice(2)) && (!m.p || m.p === (uci[4] ? LET.indexOf(uci[4]) : 5)));
  const uci = m => nm(m.f) + nm(m.t) + (m.p ? LET[m.p] : '');
  const passTurn = p => ({ ...p, t: -p.t, e: -1 });

  // Points the side to move wins by starting a capture sequence on square s.
  function see(p, s) {
    const cs = legal(p, true).filter(m => m.t === s && !m.ep); if (!cs.length) return 0;
    cs.sort((a, b) => PTS[Math.abs(p.b[a.f])] - PTS[Math.abs(p.b[b.f])]);
    return Math.max(0, seeMove(p, cs[0]));
  }
  const seeMove = (p, m) => PTS[m.x] - see(make(p, m), m.t);
  // Pieces of `side` that the other side could profitably take right now.
  function loose(p, side) {
    const q = p.t === side ? passTurn(p) : p, out = [];
    for (let i = 0; i < 120; i++) if (!(i & 0x88) && p.b[i] * side > 1 && p.b[i] * side < 6 && see(q, i) >= 2) out.push(i);
    return out;
  }

  const mid = i => 3.5 - Math.max(Math.abs((i & 7) - 3.5), Math.abs((i >> 4) - 3.5));
  function evaluate(p) {
    const { b } = p; let s = 0, n = [0, 0], tot = 0;
    for (let i = 0; i < 120; i++) { if (i & 0x88) { i += 7; continue; } const v = b[i]; if (v) { const a = Math.abs(v); if (a < 6) n[v > 0 ? 0 : 1] += VAL[a]; } }
    tot = n[0] + n[1]; const end = tot < 2600;
    for (let i = 0; i < 120; i++) {
      if (i & 0x88) { i += 7; continue; }
      const v = b[i]; if (!v) continue;
      const a = Math.abs(v), w = v > 0 ? 1 : -1, r = w > 0 ? i >> 4 : 7 - (i >> 4), f = i & 7; let x = VAL[a];
      if (a === 1) x += r * (end ? 12 : 3) + (f > 2 && f < 5 ? r * 7 : 0);
      else if (a === 2) x += mid(i) * 14 - (r === 0 ? 12 : 0);
      else if (a === 3) x += mid(i) * 7 - (r === 0 ? 14 : 0);
      else if (a === 4) x += r === 6 ? 18 : 0;
      else if (a === 5) x += end ? mid(i) * 4 : -(r > 1 ? 8 : 0);
      else x += end ? mid(i) * 12 : r === 0 && (f === 6 || f === 2 || f === 1) ? 35 : -r * 14;
      s += w * x;
    }
    if (!n[0] !== !n[1]) { // a lone king: drive it to the edge and bring your own king closer
      const w = n[0] ? 1 : -1, L = p.k[w > 0 ? 1 : 0], A = p.k[w > 0 ? 0 : 1];
      s += w * ((3 - mid(L)) * 60 - 12 * (Math.abs((L & 7) - (A & 7)) + Math.abs((L >> 4) - (A >> 4))));
    }
    return s * p.t;
  }
  const order = (p, ms) => ms.sort((a, b) => (b.x * 10 + (b.p || 0) * 10 - (b.x ? Math.abs(p.b[b.f]) : 0)) - (a.x * 10 + (a.p || 0) * 10 - (a.x ? Math.abs(p.b[a.f]) : 0)));
  function quiet(p, a, b, d) {
    const s = evaluate(p); if (s >= b || d === 0) return s; if (s > a) a = s;
    for (const m of order(p, pseudo(p, true))) { if (s + VAL[m.x] + (m.p ? 800 : 0) + 120 < a) continue; const q = make(p, m); if (check(q, p.t)) continue; const v = -quiet(q, -b, -a, d - 1); if (v >= b) return v; if (v > a) a = v; }
    return a;
  }
  function ab(p, d, a, b, ply) {
    const chk = check(p); if (chk && ply < 6) d++;
    if (d <= 0) return quiet(p, a, b, 6);
    let any = false;
    for (const m of order(p, pseudo(p))) { const q = make(p, m); if (check(q, p.t)) continue; any = true; const v = -ab(q, d - 1, -b, -a, ply + 1); if (v >= b) return v; if (v > a) a = v; }
    return any ? a : chk ? -10000 + ply : 0;
  }
  function best(p, d) {
    let a = -99999, mv = null;
    for (const m of order(p, legal(p))) { const v = -ab(make(p, m), d - 1, -99999, -a, 1); if (v > a) { a = v; mv = m; } }
    return { score: mv ? a : check(p) ? -10000 : 0, move: mv };
  }
  // The opponent's best reply. A check is looked at one move deeper, as it is inside the search, so scores compare fairly.
  const reply = q => best(q, check(q) ? 3 : 2);
  // How a move compares with the best one, and what the reply would be.
  function judge(p, m) {
    const top = best(p, 3), q = make(p, m), r = reply(q);
    return { loss: top.score + r.score, top, reply: r.move, after: -r.score, q };
  }
  // Practice opponent. Level 1 wobbles a lot, level 3 hardly at all.
  function play(p, lvl) {
    const ms = legal(p), d = [0, 1, 2, 3][lvl], noise = [0, 170, 70, 12][lvl];
    if (lvl === 1 && Math.random() < .12) return ms[Math.random() * ms.length | 0];
    let bm = null, bs = -1e9;
    for (const m of ms) { const s = -ab(make(p, m), d - 1, -99999, 99999, 1) + (Math.random() - .5) * 2 * noise; if (s > bs) { bs = s; bm = m; } }
    return bm;
  }
  const scores = (p, d) => legal(p).filter(m => !m.p || m.p === 5).map(m => ({ m, s: -ab(make(p, m), d - 1, -99999, 99999, 1) }));
  function san(p, m) {
    const v = Math.abs(p.b[m.f]), q = make(p, m); let s;
    if (m.c) s = m.t > m.f ? 'O-O' : 'O-O-O';
    else {
      const x = m.x ? 'x' : '';
      if (v === 1) s = (m.x ? nm(m.f)[0] + 'x' : '') + nm(m.t) + (m.p ? '=' + LET[m.p].toUpperCase() : '');
      else { const o = legal(p).filter(n => n.t === m.t && n.f !== m.f && p.b[n.f] === p.b[m.f]); let dis = ''; if (o.length) dis = o.every(n => (n.f & 7) !== (m.f & 7)) ? nm(m.f)[0] : o.every(n => n.f >> 4 !== m.f >> 4) ? nm(m.f)[1] : nm(m.f); s = LET[v].toUpperCase() + dis + x + nm(m.t); }
    }
    return s + (check(q) ? legal(q).length ? '+' : '#' : '');
  }
  function over(p) {
    if (!legal(p).length) return check(p) ? 'mate' : 'stalemate';
    const v = [...p.b].filter(x => x && Math.abs(x) < 6).map(Math.abs);
    return !v.length || (v.length === 1 && (v[0] === 2 || v[0] === 3)) ? 'bare' : '';
  }
  return { parse, fen, legal, pseudo, evaluate, make, check, see, seeMove, loose, best, reply, judge, play, scores, san, over, find, uci, sq, nm, attacked, passTurn, NAME, PTS };
})();
if (typeof module !== 'undefined') module.exports = Engine;
