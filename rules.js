// Small-board chess for the puzzles. Squares count from the top left: row * n + column. Pink pieces are positive, blue negative.
const Rules = (() => {
  const D = [[1, 1], [1, -1], [-1, 1], [-1, -1]], O = [[1, 0], [-1, 0], [0, 1], [0, -1]], K = [...O, ...D], N = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  const dirs = v => v === 2 ? N : v === 3 ? D : v === 4 ? O : K, some = (a, r) => a[r() * a.length | 0];
  // ---- one friend, with stars to fetch. A friend stops at a star, as it would when capturing.
  function moves(v, s, n, things, clouds) {
    const r = s / n | 0, c = s % n, out = [], on = (a, b) => a >= 0 && b >= 0 && a < n && b < n;
    if (v === 1) { if (r > 0) { const u = s - n; if (!things.has(u) && !clouds.has(u)) out.push(u); for (const d of [-1, 1]) if (on(r - 1, c + d) && things.has(u + d)) out.push(u + d); } return out; }
    for (const [a, b] of dirs(v)) { let y = r + a, x = c + b; while (on(y, x) && !clouds.has(y * n + x)) { out.push(y * n + x); if (things.has(y * n + x) || v === 2 || v === 6) break; y += a; x += b; } }
    return out;
  }
  // Shortest way to finish. A pawn also has to reach the top, where it turns into a queen.
  function solve(v, L, s = L.s, left = L.stars) {
    const clouds = new Set([...(L.clouds || []), ...(L.guard ? [L.guard[1]] : [])]), bad = new Set(L.seen || []), key = (v, s, l) => v + ':' + s + ':' + l.join(), start = { v, s, l: [...left].sort((a, b) => a - b), path: [] }, seen = new Set([key(v, s, start.l)]); let q = [start];
    const done = x => !x.l.length && (v !== 1 || x.v === 5); if (done(start)) return [];
    while (q.length) { const nx = []; for (const x of q) for (const t of moves(x.v, x.s, L.n, new Set(x.l), clouds)) { if (bad.has(t)) continue; const l = x.l.filter(y => y !== t), w = x.v === 1 && t < L.n ? 5 : x.v, y = { v: w, s: t, l, path: [...x.path, t] }; if (done(y)) return y.path; const k = key(w, t, l); if (!seen.has(k)) { seen.add(k); nx.push(y); } } q = nx; if (seen.size > 4e4) return null; }
    return null;
  }
  function safe(L) { const c = new Set(L.clouds || []), go = (s, l) => { if (s < L.n) return true; const ms = moves(1, s, L.n, new Set(l), c); return ms.length > 0 && ms.every(t => go(t, l.filter(x => x !== t))); }; return go(L.s, L.stars); }
  const SPEC = [[4, 1, 0, 1, 1], [4, 1, 0, 1, 1], [4, 2, 0, 2, 3], [5, 2, 0, 3, 4], [5, 3, 2, 3, 5], [5, 4, 3, 4, 7]]; // board, stars, clouds, fewest and most moves
  function path(v, k, rnd = Math.random) {
    k = Math.min(k, 5); let [n, st, cl, lo, hi] = SPEC[k]; if (v === 6) [lo, hi] = [[1, 1], [2, 2], [2, 4], [3, 5], [4, 6], [5, 8]][k]; if (v === 1) { st = [0, 1, 2, 2, 3, 3][k]; cl = 0; [lo, hi] = [[3, 3], [3, 4], [4, 5], [4, 7], [4, 8], [5, 9]][k]; }
    for (let t = 0; t < 6000; t++) {
      const all = Array.from({ length: n * n }, (_, i) => i), pick = () => all.splice(rnd() * all.length | 0, 1)[0], L = { n, s: v === 1 ? n * (n - 1) + (rnd() * n | 0) : pick(), stars: [], clouds: [] }; if (v === 1) all.splice(L.s, 1);
      while (L.stars.length < st) L.stars.push(pick()); while (L.clouds.length < cl) L.clouds.push(pick());
      if (v !== 1 && k < 4 && (L.s / n | 0) < n / 2) continue; if (v === 1 && L.stars.some(x => (x / n | 0) === n - 1)) continue;
      const p = solve(v, L); if (!p || p.length < lo || p.length > hi || (v === 1 && !safe(L))) continue;
      if (k < 2 && [3, 4, 5].includes(v) && Math.max(Math.abs((p[0] / n | 0) - (L.s / n | 0)), Math.abs(p[0] % n - L.s % n)) < 2) continue; return L;
    } return null;
  }
  // ---- several pieces: b is an array of n * n, 0 for empty
  function reach(b, n, s) { // squares a piece can go to, own pieces block
    const v = b[s], t = Math.sign(v), a = Math.abs(v), r = s / n | 0, c = s % n, out = [], on = (y, x) => y >= 0 && x >= 0 && y < n && x < n;
    if (a === 1) { const y = r - t; if (on(y, c) && !b[y * n + c]) out.push(y * n + c); for (const d of [-1, 1]) if (on(y, c + d) && b[y * n + c + d] * t < 0) out.push(y * n + c + d); return out; }
    for (const [e, f] of dirs(a)) { let y = r + e, x = c + f; while (on(y, x)) { const w = b[y * n + x]; if (w * t > 0) break; out.push(y * n + x); if (w || a === 2 || a === 6) break; y += e; x += f; } } return out;
  }
  function eyes(b, n, by) { // every square a side looks at, friends included
    const out = new Set(); for (let s = 0; s < n * n; s++) if (b[s] * by > 0) { const a = Math.abs(b[s]), r = s / n | 0, c = s % n, on = (y, x) => y >= 0 && x >= 0 && y < n && x < n; if (a === 1) { for (const d of [-1, 1]) if (on(r - by, c + d)) out.add((r - by) * n + c + d); continue; }
      for (const [e, f] of dirs(a)) { let y = r + e, x = c + f; while (on(y, x)) { out.add(y * n + x); if (b[y * n + x] || a === 2 || a === 6) break; y += e; x += f; } } } return out;
  }
  const put = (b, f, t) => { const c = b.slice(); c[t] = c[f]; c[f] = 0; return c; }, king = (b, side) => b.indexOf(6 * side);
  const checked = (b, n, side) => eyes(b, n, -side).has(king(b, side));
  const legal = (b, n, side) => { const o = []; for (let s = 0; s < n * n; s++) if (b[s] * side > 0) for (const t of reach(b, n, s)) if (Math.abs(b[t]) !== 6 && !(king(b, side) >= 0 && checked(put(b, s, t), n, side))) o.push([s, t]); return o; };
  const mated = (b, n, side) => checked(b, n, side) && !legal(b, n, side).length;
  const spread = (n, k, r) => { const a = Array.from({ length: n * n }, (_, i) => i), o = []; while (o.length < k) o.push(a.splice(r() * a.length | 0, 1)[0]); return o; };
  const near = (a, b, n) => Math.max(Math.abs((a / n | 0) - (b / n | 0)), Math.abs(a % n - b % n)) < 2;
  function catching(v, r = Math.random) { // exactly one of three blue friends can be caught
    for (let t = 0; t < 4000; t++) { const n = 5, p = spread(n, 4, r), b = Array(25).fill(0); if (v === 1 && p[0] < 10) continue; b[p[0]] = v; const kinds = [1, 2, 3, 4].sort(() => r() - .5); p.slice(1).forEach((s, i) => { b[s] = -kinds[i]; }); const hit = reach(b, n, p[0]).filter(s => b[s] < 0); if (hit.length === 1 && (v === 1 || v === 6 || v === 2 || !near(p[0], hit[0], n))) return { n, b, s: p[0], goal: hit }; } return null;
  }
  function tiptoe(v, r = Math.random) { // fetch the star without stopping where the blue friend looks
    for (let t = 0; t < 6000; t++) { const n = 5, [s, star, g] = spread(n, 3, r), kind = some([4, 3], r), b = Array(25).fill(0); b[g] = -kind; const seen = [...eyes(b, n, -1)]; if (seen.includes(s) || seen.includes(star) || near(s, g, n)) continue; const L = { n, s, stars: [star], clouds: [], guard: [kind, g], seen }, p = solve(v, L), q = solve(v, { ...L, seen: [] }); if (p && p.length >= 2 && p.length <= (v === 6 ? 5 : 3) && q && (q.length < p.length || q.some(x => seen.includes(x)))) return L; } return null;
  }
  function checking(v, r = Math.random) { // move so that you look at the blue king
    for (let t = 0; t < 4000; t++) { const n = 5, [s, k] = spread(n, 2, r), b = Array(25).fill(0); b[s] = v; b[k] = -6; if (near(s, k, n) || checked(b, n, -1)) continue; const all = reach(b, n, s), goal = all.filter(x => checked(put(b, s, x), n, -1) && !near(x, k, n)); if (goal.length && goal.length <= 5 && all.length > goal.length + 1) return { n, b, s, goal, kind: v }; } return null;
  }
  function saving(v, r = Math.random) { // the pink king steps away from danger
    for (let t = 0; t < 4000; t++) { const n = 5, [k, a] = spread(n, 2, r), b = Array(25).fill(0); b[k] = 6; b[a] = -v; if (near(k, a, n) || !checked(b, n, 1)) continue; const all = reach(b, n, k), goal = all.filter(x => !checked(put(b, k, x), n, 1)); if (goal.length && goal.length < all.length) return { n, b, s: k, goal, from: a }; } return null;
  }
  function mating(kind, r = Math.random) { // two rooks, or queen with king: finish in one move
    for (let t = 0; t < 40000; t++) { const n = 5, p = spread(n, 3, r), b = Array(25).fill(0), set = kind === 'rooks' ? [4, 4] : [5, 6]; b[p[0]] = -6; b[p[1]] = set[0]; b[p[2]] = set[1]; const [y, x] = [p[0] / n | 0, p[0] % n]; if (y && x && y < n - 1 && x < n - 1) continue; if (near(p[0], p[1], n) || near(p[0], p[2], n) || checked(b, n, -1)) continue; const goal = legal(b, n, 1).filter(([f, to]) => mated(put(b, f, to), n, -1)); if (goal.length >= 1 && goal.length <= 3) return { n, b, goal }; } return null;
  }
  // ---- thinking puzzles. WORTH is how many stars each friend is worth.
  const WORTH = [0, 1, 3, 3, 5, 9, 0], blank = () => Array(25).fill(0), foes = (b, n, s) => reach(b, n, s).filter(t => b[t] * b[s] < 0);
  const back = (b, n, t, side) => { for (let s = 0; s < n * n; s++) if (b[s] * side > 0 && reach(b, n, s).includes(t)) return s; return -1; }; // who of `side` could take on t
  const alone = (b, n, f, t) => back(put(b, f, t), n, t, -1) < 0;
  function lonely(v, r = Math.random) { // two blue friends can be caught, but only one has nobody looking after it
    for (let t = 0; t < 20000; t++) { const n = 5, p = spread(n, 5, r), b = blank(); if (v === 1) return null; b[p[0]] = v; p.slice(1).forEach(s => { b[s] = -some([1, 1, 2, 3, 4], r); }); if (p.slice(1).some(s => b[s] === -1 && s > 19)) continue; const hit = foes(b, n, p[0]); if (hit.length !== 2 || eyes(b, n, -1).has(p[0])) continue; const goal = hit.filter(x => alone(b, n, p[0], x)); if (goal.length === 1) return { n, b, s: p[0], goal }; } return null;
  }
  function running(v, r = Math.random) { // a blue friend is looking at hers: find a safe square
    for (let t = 0; t < 20000; t++) { const n = 5, p = spread(n, 3, r), b = blank(); b[p[0]] = v; b[p[1]] = -some([3, 4, 2], r); b[p[2]] = -some([1, 3, 4], r); if (!eyes(b, n, -1).has(p[0]) || (b[p[2]] === -1 && p[2] > 19)) continue; const from = back(b, n, p[0], -1), all = reach(b, n, p[0]), goal = all.filter(x => alone(b, n, p[0], x)); if (goal.length > 1 && goal.length < all.length - 1) return { n, b, s: p[0], from, goal }; } return null;
  }
  function forking(v, r = Math.random) { // one move that looks at two blue friends at once, from a safe square
    for (let t = 0; t < 60000; t++) { const n = 5, p = spread(n, 3, r), b = blank(), kinds = v === 1 ? [2, 3, 4, 5, 6] : v === 2 ? [3, 4, 5, 6] : v === 3 ? [2, 4, 6] : v === 4 ? [2, 3, 6] : [2, 3, 4, 6]; b[p[0]] = v; b[p[1]] = -some(kinds, r); b[p[2]] = -some(kinds, r); if (b[p[1]] === b[p[2]] && b[p[1]] === -6) continue; if (v === 1 && p[0] < 10) continue; if (foes(b, n, p[0]).length || eyes(b, n, -1).has(p[0])) continue; const goal = reach(b, n, p[0]).filter(x => { const q = put(b, p[0], x); return foes(q, n, x).length > 1 && alone(b, n, p[0], x); }); if (goal.length && goal.length < 3) return { n, b, s: p[0], goal }; } return null;
  }
  function biggest(v, r = Math.random) { // all can be caught safely: which one is worth the most stars?
    for (let t = 0; t < 20000; t++) { const n = 5, p = spread(n, 4, r), b = blank(); b[p[0]] = v; const kinds = [[1, 3, 5], [1, 4, 5], [1, 2, 4], [2, 4, 5], [1, 3, 4]][r() * 5 | 0]; p.slice(1).forEach((s, i) => { b[s] = -kinds[i]; }); const hit = foes(b, n, p[0]).filter(x => alone(b, n, p[0], x)); if (hit.length < 2 || foes(b, n, p[0]).length !== hit.length) continue; const top = Math.max(...hit.map(x => WORTH[-b[x]])); return { n, b, s: p[0], goal: hit.filter(x => WORTH[-b[x]] === top) }; } return null;
  }
  function swapping(yes, r = Math.random, open = false) { // hers can take, and a blue friend would take back
    for (let t = 0; t < 40000; t++) { const n = 5, p = spread(n, 3, r), b = blank(), v = some([2, 3, 4, 5], r), w = some([1, 2, 3, 4, 5], r); if (yes ? WORTH[w] <= WORTH[v] : WORTH[w] >= WORTH[v]) continue; b[p[0]] = v; b[p[1]] = -w; b[p[2]] = -some([1, 2, 3, 4], r); if (b[p[2]] === -1 && p[2] > 19) continue; if (!reach(b, n, p[0]).includes(p[1]) || eyes(b, n, -1).has(p[0])) continue; const g = back(put(b, p[0], p[1]), n, p[1], -1); if (open ? g < 0 : g === p[2]) return { n, b, s: p[0], t: p[1], g, yes }; } return null;
  }
  function rescuing(kind, r = Math.random) { // check, and the king has nowhere to run: a friend stands in the way, or catches the one who is looking
    for (let t = 0; t < 200000; t++) { const n = 5, p = spread(n, 5, r), b = blank(); if (p[0] < 20) continue; b[p[0]] = 6; b[p[1]] = some([2, 3, 4, 5], r); b[p[2]] = some([1, 2, 3, 4], r); b[p[3]] = -some([3, 4, 5], r); b[p[4]] = -some([3, 4, 5], r); if ((b[p[2]] === 1 && p[2] < 5) || !checked(b, n, 1)) continue; const goal = legal(b, n, 1); if (!goal.length || goal.length > 3 || goal.some(([f]) => f === p[0])) continue; const takes = goal.filter(([, x]) => b[x] < 0).length; if (kind === 'take' ? takes !== goal.length : takes) continue; const from = back(b, n, p[0], -1); return { n, b, goal, k: p[0], from }; } return null;
  }
  function backing(r = Math.random) { // the king is stuck behind his own pawns
    for (let t = 0; t < 40000; t++) { const n = 5, b = blank(), c = some([0, 1, 2, 3, 4], r); b[c] = -6; for (const d of [-1, 0, 1]) if (c + d >= 0 && c + d < n) b[n + c + d] = -1; const free = spread(n, 3, r), v = some([4, 4, 5], r); if (free.some(s => b[s])) continue; b[free[0]] = v; b[free[1]] = some([2, 3, 1], r); b[free[2]] = -some([1, 3], r); if ((b[free[1]] === 1 && free[1] < 10) || (b[free[2]] === -1 && free[2] > 14) || checked(b, n, -1) || (free[0] / n | 0) === 0) continue; const goal = legal(b, n, 1).filter(([f, to]) => mated(put(b, f, to), n, -1)); if (goal.length && goal.length < 3) return { n, b, goal }; } return null;
  }
  function helping(r = Math.random) { // the queen gives checkmate with a friend behind her
    for (let t = 0; t < 200000; t++) { const n = 5, p = spread(n, 4, r), b = blank(), c = some([0, 1, 2, 3, 4], r); if (p.some(x => x === c)) continue; b[c] = -6; b[p[0]] = 5; b[p[1]] = some([1, 2, 3, 4], r); b[p[2]] = -some([1, 2, 3], r); if ((b[p[1]] === 1 && p[1] < 5) || near(p[0], c, n) || checked(b, n, -1)) continue; const goal = legal(b, n, 1).filter(([f, to]) => mated(put(b, f, to), n, -1)); if (goal.length !== 1 || goal[0][0] !== p[0]) continue; const q = put(b, p[0], goal[0][1]); q[p[1]] = 0; if (mated(q, n, -1)) continue; return { n, b, goal }; } return null;
  }
  function counting(v, r = Math.random) { // some blue friends can be caught, others are blocked or out of reach
    const want = [1, 2, 2, 3, 3, 0][r() * 6 | 0]; for (let t = 0; t < 40000; t++) { const p = spread(5, 7, r), b = blank(); if (v === 1 && p[0] < 5) continue; b[p[0]] = v; p.slice(1, 6).forEach(s => { b[s] = -some([1, 2, 3, 4], r); }); b[p[6]] = some([1, 2], r); if (foes(b, 5, p[0]).length === (v === 1 ? Math.min(want, 2) : want)) return { b, s: p[0] }; } return null;
  }
  function painting(v, r = Math.random) { // a blue friend with others in the way
    for (let t = 0; t < 40000; t++) { const p = spread(5, 4, r), b = blank(); if (v === 1 && p[0] > 19) continue; b[p[0]] = -v; p.slice(1).forEach(s => { b[s] = some([1, 2, 3, 4], r); }); const want = v === 1 ? [...eyes(b.map((x, s) => s === p[0] ? x : 0), 5, -1)] : reach(b, 5, p[0]); if (want.length >= (v === 1 ? 2 : 4) && want.length <= 9 && (v < 3 || want.some(s => b[s]))) return { b, s: p[0], want }; } return null;
  }
  function planning(v, k, r = Math.random) { // one star, exactly k moves away
    for (let t = 0; t < 60000; t++) { const cl = 2 + (r() * 5 | 0) + (k > 2 ? 2 : 0), p = spread(5, 2 + cl, r), L = { n: 5, s: p[0], stars: [p[1]], clouds: p.slice(2) }, q = solve(v, L); if (q && q.length === k) return L; } return null;
  }
  return { counting, painting, planning, WORTH, back, alone, foes, lonely, running, forking, biggest, swapping, rescuing, backing, helping, moves, solve, safe, path, reach, eyes, put, king, checked, legal, mated, catching, tiptoe, checking, saving, mating, near };
})();
if (typeof module !== 'undefined') module.exports = Rules;
