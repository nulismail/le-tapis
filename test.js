// node test.js [parties] : joue des soirées au hasard et vérifie qu'aucun jeton n'apparaît ni ne disparaît.
const { Engine, Rules: R } = require('./engine.js'), A = require('assert');
let seed = 7; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ri = n => Math.floor(rnd() * n), pick = a => a[ri(a.length)];
const C = s => s.split(' ').map(x => '23456789TJQKA'.indexOf(x[0]) + 13 * 'phct'.indexOf(x[1])), n = s => R.best(C(s)).n, sc = s => R.best(C(s)).s;
// mains de poker
[['Ap Kp Qp Jp Tp 2h 3h', 'Quinte flush'], ['Ap 2p 3p 4p 5p Kh Kc', 'Quinte flush'], ['9p 9h 9c 9t Kp Kh Kc', 'Carré'], ['9p 9h 9c Kt Kp Kh 2c', 'Full'], ['2p 9p 5p Kp Jp Ah Ac', 'Couleur'], ['Ap 2h 3c 4t 5p 9h 9c', 'Quinte'], ['9p 9h 9c Kt 2p 4h 7c', 'Brelan'], ['9p 9h Kc Kt 2p 2h 7c', 'Double paire'], ['9p 9h Kc Qt 2p 3h 7c', 'Paire'], ['9p Jh Kc Qt 2p 3h 7c', 'Carte haute']].forEach(([a, b]) => A.equal(n(a), b, a));
A(sc('6p 2h 3c 4t 5p 9h Kc') > sc('Ap 2h 3c 4t 5p 9h Kc')); A(sc('Ap Ah Kc 9t 5p 3h 2c') > sc('Ac At Qc 9p 5h 3p 2h')); A(sc('Kp Kh 5c 5t 4p 4h Ac') > sc('Kc Kt 5p 5h Qc 2h 3c')); A.equal(sc('Kp Kh Qc Jt 9p 2h 3c'), sc('Kc Kt Qp Jh 9c 4h 5t'));
A(R.isBJ(C('Ap Kh')) && !R.isBJ(C('Ap 5h 5c')) && R.bjVal(C('Ap Ah 9c')).v === 21 && R.bjVal(C('Kp Ah 9c Jt')).v === 30);
// roulette : toutes les cases ont le même avantage maison (1/37)
for (const k of ['n0', 'n17', 'red', 'black', 'even', 'odd', 'low', 'high', 'd1', 'd2', 'd3', 'c1', 'c2', 'c3']) { let t = 0; for (let i = 0; i < 37; i++) t += R.rouPay(k, i); A.equal(t, 36, k); }
let tot = 0; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) { const w = R.REEL[a][1] * R.REEL[b][1] * R.REEL[c][1], z = [a, b, c].filter(x => !x).length; tot += w * (a === b && b === c ? R.REEL[a][2] : z === 2 ? 2 : 0); }
// dés, plinko, mines, plus ou moins : retour exact
{ const al = []; for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) for (let c = 1; c < 7; c++) al.push([a, b, c]); for (const k of ['low', 'high', 'trip', 's1', 's6', 't4', 't5', 't6', 't7', 't8', 't9', 't10', 't11', 't12', 't17']) { const q = al.reduce((x, d) => x + R.dicePay(k, d), 0) / 216; A(q > .9 && q < 1, k + q); }
  const bin = [1, 12, 66, 220, 495, 792, 924, 792, 495, 220, 66, 12, 1], q = bin.reduce((a, b, i) => a + b * R.PLINKO[i], 0) / 4096; A(q > .95 && q < 1, 'plinko ' + q);
  for (const n of [3, 5, 10]) for (let k = 1; k < 9; k++) { let p = 1; for (let i = 0; i < k; i++) p *= (25 - n - i) / (25 - i); A(p * R.mineX(n, k) <= .9701 && p * R.mineX(n, k) > .9, n + '/' + k); }
  for (let r = 1; r < 13; r++) { const q = R.hiloX(1, r, true) * (13 - r) / 13; A(q > .94 && q <= .981); } }
const ret = { slots: [9261, tot] };

const N = +process.argv[2] || 400, seen = {}; let hands = 0, shows = 0, sides = 0;
for (let gm = 0; gm < N; gm++) {
  let now = 1e12, last = -1; const e = new Engine({ rnd, now: () => now, onchange() {} }), s = () => e.s, np = 3 + ri(13);
  for (let i = 0; i < np; i++) A(e.join('t' + i, 'J' + i, i === 0)); e.act('t0', { a: 'cfg', k: 'time', v: 15 }); A.equal(e.join('t0', 'J0', true).id, 1); A.equal(s().players.length, np); A(!e.act('t1', { a: 'start' })); A(e.act('t0', { a: 'start' }));
  const pokerOnly = gm % 3 === 0, away = new Set();
  // total = jetons des joueurs + tout ce qui est sur les tables
  const bank = () => { let x = 0; s().players.forEach(p => { x += p.chips; }); for (const g of ['p1', 'p2']) { const t = s().T[g]; if (['hand', 'run'].includes(t.ph)) t.order.forEach(i => x += t.h[i].st + t.h[i].tot); } return x; };
  let steps = 0;
  while (s().phase === 'hall' && steps++ < 20000) {
    now += 200 + ri(1500); if (rnd() < .002) { const i = 1 + ri(np - 1); away.has(i) ? away.delete(i) : away.add(i); }
    for (let i = 0; i < np; i++) {
      if (away.has(i)) continue; const t = 't' + i, p = e.byTok(t), before = bank(), gone = p.at === 'duel'; e.act(t, { a: 'ping' });
      let m; if (!p.at || rnd() < .006) m = { a: 'go', v: pick(pokerOnly ? ['p1', 'p2', 'p1', null] : ['horses', 'roulette', 'crash', 'bj', 'p1', 'p2', 'slots', 'dice', 'pot', 'duel', 'plinko', 'mines', 'hilo', null]) };
      else if (p.chips < 10 && rnd() < .3) m = { a: 'loan' };
      else if (/^p\d/.test(p.at)) { const T = s().T[p.at], h = T.h[p.id]; if (T.turn !== p.id) { if (rnd() < .02) A(!e.act(t, { a: 'call' })); continue; } m = rnd() < .2 ? { a: 'fold' } : rnd() < .7 ? { a: 'call' } : { a: 'raise', v: rnd() < .25 ? 'all' : T.cur + T.minr + ri(h.st + 50) }; }
      else if (p.at === 'slots') m = { a: 'spin', v: pick([10, 50, 'all', -5, 1.5]) };
      else if (p.at === 'plinko') m = { a: 'drop', v: pick([10, 50, 'all', -5, 1.5]) };
      else if (p.at === 'mines') m = { a: pick(['deal', 'dig', 'dig', 'dig', 'cash']), v: pick([10, 50, 'all', ri(26)]), k: pick([3, 5, 10, 4]) };
      else if (p.at === 'hilo') m = { a: pick(['deal', 'up', 'down', 'up', 'down', 'cash']), v: pick([10, 50, 'all', -1]) };
      else if (p.at === 'duel') m = { a: pick(['offer', 'take', 'take', 'pull']), k: pick(['pile', 'face', 'x']), v: 10 }, m.a === 'take' && (m.v = (pick(s().T.duel.offers) || {}).i), m.a === 'offer' && (m.v = pick([10, 100, 'all', 2.5]));
      else m = rnd() < .5 ? { a: 'bet', k: pick(p.at === 'horses' ? ['w0', 'w3', 't5', 'w9'] : p.at === 'roulette' ? ['n0', 'n36', 'n37', 'red', 'd2', 'c3', 'low'] : p.at === 'dice' ? ['low', 'trip', 's3', 't9', 't3', 't18'] : ['m']), v: pick([10, 50, 100, 'all', 0, -10, 2.5, 'x', NaN]) } : { a: pick(['ready', 'clear', 'cash', 'hit', 'stand', 'double', 'auto']), v: pick([2, 1.5, 'x']) };
      const worth = p.at === 'duel' || p.at === 'pot' ? s().players.reduce((a, q) => a + e.net(q), 0) : null, ok = e.act(t, m); if (worth !== null && m.a !== 'loan') A.equal(s().players.reduce((a, q) => a + e.net(q), 0), worth, 'duel et cagnotte conservent les jetons');
      if (p.at && /^p\d/.test(p.at) && ['call', 'raise', 'fold'].includes(m.a)) A.equal(bank(), before, 'poker conserve les jetons');
      if (m.a === 'go' && ok && !gone) A.equal(bank(), before, 'changer de table conserve les jetons');
      A(Number.isInteger(p.chips) && p.chips >= 0, JSON.stringify([m, p]));
    }
    const pre = {}; for (const g of ['horses', 'roulette', 'crash', 'bj', 'dice', 'pot']) pre[g] = s().T[g].ph; const b0 = bank(), sp = s().players.some(p => p.spin);
    e.tick();
    for (const g in pre) { const t = s().T[g]; if (pre[g] !== 'res' && t.ph === 'res') { const r = ret[g] = ret[g] || [0, 0]; for (const i in t.b) { const st = R.sum(t.b[i]); r[0] += st; r[1] += st + t.win[i]; } } }
    if (pokerOnly && !sp) A.equal(bank(), b0, 'poker conserve les jetons (tick)');
    for (const g of ['p1', 'p2']) { const t = s().T[g]; seen[t.ph] = 1; A(t.seats.length <= 8); if (t.ph === 'show' && t.round !== t.k) { t.k = t.round; hands++; A.equal(Object.values(t.show).reduce((a, x) => a + x.net, 0), 0, 'somme nulle'); if (t.board.length === 5) shows++; if (Object.values(t.show).filter(x => x.w).length > 1) sides++; } if (t.ph === 'hand') { A(t.turn && !t.h[t.turn].fold && !t.h[t.turn].all); A(new Set([...t.deck, ...t.board, ...t.order.flatMap(i => t.h[i].c)]).size === 52); } }
    // rien de secret ne sort
    const v = e.view(), js = JSON.stringify(v); A(!/"(deck|shoe|tok|seen|p)":/.test(js), js); v.players.forEach(q => { if (q.mines) A(!q.mines.set); }); if (v.T.dice.ph === 'bet') A(!v.T.dice.d); if (v.T.pot.ph === 'bet') A(!v.T.pot.w); if (v.T.crash.ph === 'fly') A(!('x' in v.T.crash) && v.T.crash.left === null); if (v.T.horses.ph === 'bet') A(!v.T.horses.order); if (v.T.bj.ph === 'play') A(v.T.bj.d[1] === null);
    for (const g of ['p1', 'p2']) if (v.T[g].ph === 'hand') for (const i in v.T[g].h) A(!v.T[g].h[i].c);
    if (e.s.seq < last) A(0); last = e.s.seq; if (js.length > 20000) A(0, 'état trop gros ' + js.length);
    if (steps % 50 === 0) e.s = JSON.parse(JSON.stringify(e.s)); // comme un rechargement de l'hôte
  }
  A.equal(s().phase, 'end', 'la soirée se termine'); s().players.forEach(p => { A.equal(e.staked(p), 0); }); A(e.act('t0', { a: 'lobby' })); A(e.act('t0', { a: 'start' }));
}
// duels et cagnotte seuls : le total des jetons ne bouge jamais
for (let gm = 0; gm < 60; gm++) { let now = 1e12; const e = new Engine({ rnd, now: () => now }), n = 3 + ri(8); for (let i = 0; i < n; i++) e.join('t' + i, 'J' + i, !i); e.act('t0', { a: 'start' }); let duels = 0;
  for (let k = 0; k < 1500; k++) { now += 300; const i = 't' + ri(n), p = e.byTok(i); e.s.players.forEach(q => q.seen = now); if (!p.at || rnd() < .02) e.act(i, { a: 'go', v: pick(['duel', 'pot']) }); else if (p.at === 'pot') e.act(i, { a: pick(['bet', 'ready', 'clear']), k: 'm', v: pick([10, 70, 'all']) }); else { const o = pick(e.s.T.duel.offers); e.act(i, o && rnd() < .6 ? { a: 'take', v: o.i } : { a: pick(['offer', 'offer', 'pull']), k: 'pile', v: pick([10, 130, 'all']) }); } e.tick(); A.equal(e.s.players.reduce((a, q) => a + e.net(q), 0), n * 1000); }
  e.act('t0', { a: 'finish' }); e.act('t0', { a: 'finish' }); A.equal(e.s.phase, 'end'); A.equal(e.s.players.reduce((a, q) => a + q.chips, 0), n * 1000); }
{ const e = new Engine({ rnd, now: () => 1e12 }); e.join('a', 'A', true); e.join('b', 'B'); e.act('a', { a: 'start' }); A(!e.act('b', { a: 'give', v: 2, k: 100000 })); A(e.act('a', { a: 'give', v: 2, k: 100000 })); A.equal(e.byTok('b').chips, 101000); A(!e.act('a', { a: 'give', v: 2, k: -5 })); A(!e.act('a', { a: 'give', v: 2, k: 1.5 })); }
// avantage de la maison, à mise fixe
{ let now = 1e12; const e = new Engine({ rnd, now: () => now }), r = { horses: [0, 0], crash: [0, 0] }; e.join('a', 'A', true); e.act('a', { a: 'cfg', k: 'time', v: 0 }); e.act('a', { a: 'start' }); const p = e.byTok('a');
  for (let i = 0; i < 15000; i++) for (const g of ['horses', 'crash']) { p.chips = 1e6; e.act('a', { a: 'go', v: g }); e.act('a', { a: 'bet', k: g === 'crash' ? 'm' : pick(['w', 't']) + ri(6), v: 100 }); if (g === 'crash') e.act('a', { a: 'auto', v: 2 }); e.act('a', { a: 'ready' }); const T = e.s.T[g]; now = T.end; e.tick(); A.equal(T.ph, 'res'); r[g][0] += 100; r[g][1] += 100 + T.win[p.id]; now = T.end; e.tick(); }
  for (const g in r) { const q = r[g][1] / r[g][0]; console.log('mise fixe', g, (q * 100).toFixed(1) + ' %'); A(q > .88 && q < 1, g); } }
console.log(`${N} soirées OK, ${hands} mains de poker (${shows} abattages, ${sides} pots partagés ou annexes)`);
for (const g in ret) console.log(g.padEnd(9), 'rend', (ret[g][1] / ret[g][0] * 100).toFixed(1) + ' %');
