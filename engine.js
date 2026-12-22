// Règles du casino. Ne tourne que chez l'hôte. Jetons fictifs, aucun argent réel.
(function (root) {
  const G = { horses: 'aux chevaux', roulette: 'à la roulette', crash: 'à la fusée', bj: 'au blackjack', p1: 'au poker', p2: 'au poker', slots: 'à la machine', dice: 'aux dés', pot: 'à la cagnotte', duel: 'en duel', plinko: 'au plinko', mines: 'aux mines', hilo: 'à plus ou moins' };
  const HOUSE = ['horses', 'roulette', 'crash', 'bj', 'dice', 'pot'], SOLO = ['slots', 'plinko', 'mines', 'hilo'], POKER = ['p1', 'p2'], MAX = 16, SEATS = 8, MIN_BET = 10, LOAN = 500;
  const TIME = { horses: [25, 13, 7], roulette: [25, 8, 6], crash: [12, 0, 5], bj: [18, 30, 6], dice: [20, 4, 6], pot: [20, 8, 6] };
  const REDS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
  const HORSES = ['Tonnerre', 'Moussaillon', 'Gros Sabot', 'Dette d’honneur', 'Carotte', 'Mistral', 'Pas Pressé', 'Boulet', 'Sirocco', 'Jackpot', 'Tartine', 'Fantôme', 'Turbo', 'Mamie', 'Zigzag', 'Capitaine', 'Biscuit', 'Éclair', 'Patate', 'Pégase', 'Crinière', 'Bolide', 'Chaussette', 'Ouragan'];
  const REEL = [['cerise', 6, 5], ['citron', 5, 8], ['fer', 4, 20], ['cloche', 3, 40], ['diamant', 2, 100], ['sept', 1, 500]];
  const SPIN = 1900, SPEED = .12;
  const PLINKO = [50, 15, 4.5, 2, 1, .5, .3, .5, 1, 2, 4.5, 15, 50], FALL = 3000, FLIP = 3000, CAP = 1000;
  const TOT = { 4: 68, 5: 34, 6: 20, 7: 14, 8: 10, 9: 8, 10: 7.5 };
  // Dés : ce que rapporte une case, mise comprise.
  function dicePay(k, d) {
    const t = d[0] + d[1] + d[2], tr = d[0] === d[1] && d[1] === d[2]; if (k === 'low') return !tr && t < 11 ? 2 : 0; if (k === 'high') return !tr && t > 10 ? 2 : 0; if (k === 'trip') return tr ? 34 : 0;
    const v = +k.slice(1); if (k[0] === 's') { const n = d.filter(x => x === v).length; return n ? n + 1 : 0; } return t === v ? TOT[v > 10 ? 21 - v : v] : 0;
  }
  const DICE = /^(low|high|trip|s[1-6]|t([4-9]|1[0-7]))$/;
  const mineX = (n, k) => { let x = .97; for (let i = 0; i < k; i++) x *= (25 - i) / (25 - n - i); return Math.min(CAP, Math.floor(x * 100) / 100); };
  const hiloX = (x, r, up) => Math.min(CAP, Math.floor(x * .98 * 13 / (up ? 13 - r : r + 1) * 100) / 100);
  const mult = ms => Math.floor(Math.exp(SPEED * Math.max(0, ms) / 1000) * 100) / 100;

  // Roulette : ce que rapporte une case (mise comprise), 0 si la case n'existe pas.
  function rouPay(k, n) {
    if (/^n([0-9]|[12][0-9]|3[0-6])$/.test(k)) return +k.slice(1) === n ? 36 : 0;
    if (!n) return 0; const red = REDS.includes(n);
    return { red: red ? 2 : 0, black: red ? 0 : 2, even: n % 2 ? 0 : 2, odd: n % 2 ? 2 : 0, low: n < 19 ? 2 : 0, high: n > 18 ? 2 : 0, d1: n < 13 ? 3 : 0, d2: n > 12 && n < 25 ? 3 : 0, d3: n > 24 ? 3 : 0, c1: n % 3 === 1 ? 3 : 0, c2: n % 3 === 2 ? 3 : 0, c3: n % 3 === 0 ? 3 : 0 }[k] || 0;
  }
  const ROU = /^(n([0-9]|[12][0-9]|3[0-6])|red|black|even|odd|low|high|[dc][123])$/;

  // Cartes : 0 à 51, valeur = c % 13 (0 = deux, 12 = as), couleur = c / 13.
  function bjVal(cards) { let v = 0, a = 0; for (const c of cards) { const r = c % 13; if (r === 12) { a++; v += 11; } else v += Math.min(10, r + 2); } while (v > 21 && a) { v -= 10; a--; } return { v, soft: a > 0 }; }
  const isBJ = c => c.length === 2 && bjVal(c).v === 21;
  const NAMES = ['Carte haute', 'Paire', 'Double paire', 'Brelan', 'Quinte', 'Couleur', 'Full', 'Carré', 'Quinte flush'];
  function best(cards) {
    const n = Array(13).fill(0), su = [[], [], [], []]; cards.forEach(c => { n[c % 13]++; su[c / 13 | 0].push(c % 13); });
    const str = has => { for (let h = 12; h >= 4; h--) if ([0, 1, 2, 3, 4].every(i => has(h - i))) return h; return [12, 0, 1, 2, 3].every(has) ? 3 : -1; };
    const sc = (t, k) => { let s = t; for (let i = 0; i < 5; i++) s = s * 14 + (k[i] == null ? 0 : k[i] + 1); return { s, n: NAMES[t] }; };
    const fl = su.find(x => x.length >= 5);
    if (fl) { const h = str(r => fl.includes(r)); if (h >= 0) return sc(8, [h]); }
    const by = k => n.map((x, r) => x === k ? r : -1).filter(r => r >= 0).reverse(), rest = (ex, k) => n.map((x, r) => x && !ex.includes(r) ? r : -1).filter(r => r >= 0).reverse().slice(0, k);
    const q = by(4), t = by(3), p = by(2);
    if (q.length) return sc(7, [q[0], ...rest([q[0]], 1)]);
    if (t.length && (t.length > 1 || p.length)) return sc(6, [t[0], Math.max(t[1] == null ? -1 : t[1], p[0] == null ? -1 : p[0])]);
    if (fl) return sc(5, fl.sort((a, b) => b - a).slice(0, 5));
    const h = str(r => n[r] > 0); if (h >= 0) return sc(4, [h]);
    if (t.length) return sc(3, [t[0], ...rest([t[0]], 2)]);
    if (p.length > 1) return sc(2, [p[0], p[1], ...rest(p.slice(0, 2), 1)]);
    if (p.length) return sc(1, [p[0], ...rest([p[0]], 3)]);
    return sc(0, rest([], 5));
  }
  const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');

  class Engine {
    constructor({ saved, onchange, rnd, now } = {}) {
      this.on = onchange || (() => {}); this.now = now || (() => Date.now());
      this.rnd = rnd || (() => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296);
      this.s = saved || { seq: 0, phase: 'lobby', game: 0, nid: 1, fid: 0, players: [], feed: [], T: {}, cfg: { time: 30, start: 1000 }, endAt: null, closing: false };
      if (!saved) this.tables(); else { HOUSE.forEach(g => { if (!this.s.T[g]) { this.s.T[g] = { round: 0, hist: [] }; this.reset(g); } }); this.s.T.duel = this.s.T.duel || this.duel(); }
    }
    int(n) { return Math.floor(this.rnd() * n); }
    shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    tables() { const T = this.s.T = { duel: this.duel() }; HOUSE.forEach(g => { T[g] = { round: 0, hist: [] }; this.reset(g); }); POKER.forEach(g => T[g] = { ph: 'wait', at: this.now(), end: null, seats: [], order: [], h: {}, board: [], round: 0, btn: null }); }
    duel() { return { n: 0, offers: [], live: [], old: [] }; }
    reset(g) {
      const t = this.s.T[g], hist = t.hist; this.s.T[g] = { ph: 'bet', at: this.now(), end: null, b: {}, rdy: [], win: {}, hist, round: t.round + 1 };
      if (g === 'horses') this.stable(this.s.T[g]);
      if (g === 'crash') this.s.T[g].auto = {};
    }
    stable(t) {
      const names = this.shuffle(HORSES.slice()).slice(0, 6), w = names.map(() => .35 + this.rnd() * this.rnd() * 3), W = w.reduce((a, b) => a + b);
      const p = w.map(x => x / W), odd = q => Math.max(1.1, Math.floor(.95 / q * 10) / 10);
      t.horses = names.map((name, i) => ({ name, win: odd(p[i]), top: odd(p[i] + p.reduce((a, q, j) => j === i ? a : a + q * p[i] / (1 - q), 0)) }));
      t.p = p;
    }
    get(id) { return this.s.players.find(p => p.id === +id); }
    byTok(t) { return this.s.players.find(p => p.tok === t); }
    changed() { this.s.seq++; this.on(); }

    join(tok, name, host) {
      name = String(name || '').trim().slice(0, 14) || 'Joueur'; const now = this.now(), mine = this.byTok(tok); if (mine) { mine.seen = now; this.changed(); return mine; } const same = this.s.players.find(p => p.name.toLowerCase() === name.toLowerCase());
      if (same && !this.isOn(same)) { same.tok = tok; same.seen = now; same.host = !!host; this.changed(); return same; }
      if (this.s.players.length >= MAX) return null;
      if (same) { let i = 2; while (this.s.players.some(p => p.name === name + ' ' + i)) i++; name += ' ' + i; }
      const p = { id: this.s.nid++, tok, name, host: !!host, seen: now }; this.fresh(p); this.s.players.push(p); this.changed(); return p;
    }
    fresh(p) { Object.assign(p, { chips: this.s.cfg.start, debt: 0, at: null, spin: null, idle: 0, balls: [], mines: null, hilo: null, lm: null, lh: null, last: null, big: null, flop: null, loans: 0, plays: 0 }); }
    isOn(p) { return p.host || this.now() - p.seen < 12000; }

    staked(p) {
      const D = this.s.T.duel; let n = (p.spin ? p.spin.b : 0) + (p.balls || []).reduce((a, b) => a + b.b, 0) + (p.mines ? p.mines.b : 0) + (p.hilo ? p.hilo.b : 0); D.offers.forEach(o => { if (o.by === p.id) n += o.v; }); D.live.forEach(o => { if (o.a === p.id || o.b === p.id) n += o.v; }); HOUSE.forEach(g => { const t = this.s.T[g]; if (t.ph !== 'res') n += sum(t.b[p.id]); });
      POKER.forEach(g => { const t = this.s.T[g], h = t.h[p.id]; if (h && t.ph !== 'show' && t.ph !== 'wait') n += h.st + (h.fold ? 0 : h.tot); }); return n;
    }
    net(p) { return p.chips + this.staked(p) - p.debt; }
    say(p, m, hot) { this.s.feed.push({ i: ++this.s.fid, id: p.id, n: p.name, m, hot: !!hot }); if (this.s.feed.length > 8) this.s.feed.shift(); }
    result(p, g, stake, net) {
      p.plays++; if (net > 0 && (!p.big || net > p.big.v)) p.big = { v: net, g: G[g] }; if (net < 0 && (!p.flop || -net > p.flop.v)) p.flop = { v: -net, g: G[g] };
      if (net >= Math.max(400, stake * 2) || net >= 2000) this.say(p, `gagne ${fmt(net)} ${G[g]}`, net >= 2000 || net >= stake * 9);
      else if (net <= -800) this.say(p, `perd ${fmt(-net)} ${G[g]}`);
      else if (net < 0 && !p.chips && !this.staked(p)) this.say(p, `est à sec ${G[g]}`);
    }

    act(tok, m) {
      const p = this.byTok(tok); if (!p || !m) return false; const s = this.s, now = this.now(), was = this.isOn(p); p.seen = now;
      if (m.a === 'ping') { if (!was) this.changed(); return true; }
      const ok = this.do(p, m, now); if (ok || !was) this.changed(); return !!ok;
    }
    do(p, m, now) {
      const s = this.s;
      if (p.host) {
        if (m.a === 'cfg' && s.phase === 'lobby') { if (m.k === 'time' && [0, 15, 30, 45, 60].includes(m.v)) s.cfg.time = m.v; else if (m.k === 'start' && [500, 1000, 5000].includes(m.v)) s.cfg.start = m.v; else return false; return true; }
        if (m.a === 'start' && s.phase === 'lobby') { s.phase = 'hall'; s.game++; s.feed = []; s.closing = false; this.tables(); s.players.forEach(q => this.fresh(q)); s.endAt = s.cfg.time ? now + s.cfg.time * 60000 : null; return true; }
        if (m.a === 'finish' && s.phase === 'hall') { if (s.closing) this.finish(); else this.close(); return true; }
        if (m.a === 'lobby' && s.phase === 'end') { s.phase = 'lobby'; s.players = s.players.filter(q => this.isOn(q)); return true; }
        if (m.a === 'give' && s.phase === 'hall') { const q = this.get(m.v); if (!q || !Number.isInteger(m.k) || m.k < 1 || m.k > 1e6) return false; q.chips += m.k; this.say(q, `reçoit ${fmt(m.k)} jetons du patron`, true); return true; }
        if (m.a === 'kick') { const q = this.get(m.v); if (!q || q.host) return false; this.leave(q); s.players = s.players.filter(x => x !== q); return true; }
      }
      if (s.phase !== 'hall') return false;
      if (m.a === 'go') {
        const g = m.v || null; if (g === p.at || g && !G[g]) return false; if (POKER.includes(g) && s.T[g].seats.length >= SEATS) return false;
        this.leave(p); p.at = g; p.idle = 0; if (POKER.includes(g)) s.T[g].seats.push(p.id); return true;
      }
      if (m.a === 'loan') { if (s.closing || p.chips + this.staked(p) >= MIN_BET) return false; p.chips += LOAN; p.debt += LOAN; p.loans++; this.say(p, p.loans > 1 ? `emprunte encore 500 au patron (dette : ${fmt(p.debt)})` : 'emprunte 500 au patron'); return true; }
      const g = p.at; if (!g) return false;
      if (POKER.includes(g)) return ['fold', 'call', 'raise'].includes(m.a) && this.move(g, p.id, m.a, m.v);
      if (g === 'slots') return m.a === 'spin' && this.spin(p, m.v, now); if (g === 'duel') return this.duelAct(p, m, now); if (SOLO.includes(g)) return this.solo(p, g, m, now);
      const t = s.T[g];
      if (m.a === 'bet') {
        let v = m.v === 'all' ? p.chips : m.v; if (s.closing || t.ph !== 'bet' || !Number.isInteger(v) || v <= 0 || v > p.chips || v < MIN_BET && v !== p.chips) return false;
        if (typeof m.k !== 'string' || !(g === 'horses' ? /^[wt][0-5]$/ : g === 'roulette' ? ROU : g === 'dice' ? DICE : /^m$/).test(m.k)) return false;
        const b = t.b[p.id] = t.b[p.id] || {}; b[m.k] = (b[m.k] || 0) + v; p.chips -= v; t.rdy = t.rdy.filter(i => i !== p.id); if (!t.end && (g !== 'pot' || Object.keys(t.b).length > 1)) t.end = now + TIME[g][0] * 1000; return true;
      }
      if (m.a === 'clear') { if (t.ph !== 'bet' || !t.b[p.id]) return false; p.chips += sum(t.b[p.id]); delete t.b[p.id]; t.rdy = t.rdy.filter(i => i !== p.id); if (Object.keys(t.b).length < (g === 'pot' ? 2 : 1)) t.end = null; else this.allReady(g); return true; }
      if (m.a === 'ready') { if (t.ph !== 'bet' || !t.b[p.id] || t.rdy.includes(p.id)) return false; t.rdy.push(p.id); this.allReady(g); return true; }
      if (g === 'crash') {
        if (m.a === 'auto' && t.ph === 'bet') { const v = +m.v; if (v >= 1.1 && v <= 100) t.auto[p.id] = Math.round(v * 100) / 100; else delete t.auto[p.id]; return true; }
        if (m.a === 'cash' && t.ph === 'fly' && t.b[p.id] && !t.out[p.id]) { const x = mult(now - t.at); if (x >= t.x) return false; t.out[p.id] = Math.max(1, x); return true; }
      }
      if (g === 'bj' && t.ph === 'play') {
        const h = t.h[p.id]; if (!h || h.done) return false;
        if (m.a === 'hit') h.c.push(t.shoe.pop()); else if (m.a === 'stand') h.done = true;
        else if (m.a === 'double' && h.c.length === 2 && p.chips >= t.b[p.id].m) { p.chips -= t.b[p.id].m; t.b[p.id].m *= 2; h.dbl = true; h.done = true; h.c.push(t.shoe.pop()); } else return false;
        if (bjVal(h.c).v >= 21) h.done = true; this.bjDone(); return true;
      }
      return false;
    }
    allReady(g) { const t = this.s.T[g], here = Object.keys(t.b).map(i => this.get(i)).filter(p => p && this.isOn(p) && p.at === g); if (g === 'pot' && Object.keys(t.b).length < 2) return; if (here.length && here.every(p => t.rdy.includes(p.id))) this.start(g); }
    leave(p) {
      const g = p.at; p.at = null; if (g === 'duel') this.pull(p); if (!POKER.includes(g)) return; const t = this.s.T[g], h = t.h[p.id];
      if (h && ['hand', 'run'].includes(t.ph)) { if (t.ph === 'hand' || !h.all && !h.fold) this.quit(g, p); }
      t.seats = t.seats.filter(i => i !== p.id);
    }

    /* ---------- tables contre la maison ---------- */
    start(g) {
      const t = this.s.T[g], now = this.now(); t.at = now; t.rdy = [];
      if (g === 'horses') { t.ph = 'race'; t.end = now + TIME.horses[1] * 1000; t.seed = this.int(1e6); const left = t.p.map((w, i) => [i, w]); t.order = []; while (left.length) { let r = this.rnd() * left.reduce((a, x) => a + x[1], 0), j = 0; while (j < left.length - 1 && (r -= left[j][1]) > 0) j++; t.order.push(left.splice(j, 1)[0][0]); } }
      if (g === 'roulette') { t.ph = 'spin'; t.end = now + TIME.roulette[1] * 1000; t.n = this.int(37); }
      if (g === 'dice') { t.ph = 'roll'; t.end = now + TIME.dice[1] * 1000; t.d = [1 + this.int(6), 1 + this.int(6), 1 + this.int(6)]; }
      if (g === 'pot') { t.ph = 'spin'; t.end = now + TIME.pot[1] * 1000; const ids = Object.keys(t.b), all = sum(ids.map(i => t.b[i].m)); let x = this.int(all), k = 0; while (x >= t.b[ids[k]].m) x -= t.b[ids[k++]].m; t.w = +ids[k]; t.f = .08 + this.rnd() * .84; }
      if (g === 'crash') { t.ph = 'fly'; t.out = {}; t.x = Math.min(100, Math.max(1, Math.floor(97 / (1 - this.rnd())) / 100)); t.end = now + Math.log(t.x) / SPEED * 1000; }
      if (g === 'bj') {
        t.ph = 'play'; t.end = now + TIME.bj[1] * 1000; t.shoe = this.shuffle(Array.from({ length: 312 }, (_, i) => i % 52)); t.h = {}; t.d = [t.shoe.pop(), t.shoe.pop()];
        for (const i in t.b) { const c = [t.shoe.pop(), t.shoe.pop()]; t.h[i] = { c, done: isBJ(c) }; } this.bjDone();
      }
    }
    bjDone() {
      const t = this.s.T.bj; if (Object.values(t.h).some(h => !h.done)) return; const now = this.now(); t.ph = 'dealer'; t.at = now;
      if (Object.values(t.h).some(h => bjVal(h.c).v <= 21 && !isBJ(h.c))) while (bjVal(t.d).v < 17) t.d.push(t.shoe.pop());
      t.end = now + 1300 + 750 * (t.d.length - 2);
    }
    settle(g) {
      const t = this.s.T[g], now = this.now(), dv = g === 'bj' && bjVal(t.d).v, db = g === 'bj' && isBJ(t.d); t.ph = 'res'; t.at = now; t.end = now + TIME[g][2] * 1000;
      for (const i in t.b) {
        const b = t.b[i], stake = sum(b); let pay = 0;
        if (g === 'horses') for (const k in b) { const h = +k[1], r = t.order.indexOf(h); if (k[0] === 'w' ? r === 0 : r < 2) pay += b[k] * t.horses[h][k[0] === 'w' ? 'win' : 'top']; }
        if (g === 'roulette') for (const k in b) pay += b[k] * rouPay(k, t.n);
        if (g === 'dice') for (const k in b) pay += b[k] * dicePay(k, t.d);
        if (g === 'pot') pay = +i === t.w ? sum(Object.values(t.b).map(x => x.m)) : 0;
        if (g === 'crash') pay = t.out[i] ? b.m * t.out[i] : 0;
        if (g === 'bj') { const h = t.h[i], v = bjVal(h.c).v; if (v <= 21) pay = isBJ(h.c) ? (db ? stake : stake * 2.5) : db ? 0 : dv > 21 || v > dv ? stake * 2 : v === dv ? stake : 0; }
        pay = Math.floor(pay + 1e-6); t.win[i] = pay - stake; const p = this.get(i); if (p) { p.chips += pay; this.result(p, g, stake, pay - stake); }
      }
      if (g === 'horses') t.hist.unshift({ n: t.horses[t.order[0]].name, i: t.order[0], o: t.horses[t.order[0]].win }); if (g === 'roulette') t.hist.unshift(t.n); if (g === 'crash') t.hist.unshift(t.x); if (g === 'dice') t.hist.unshift(sum(t.d)); if (g === 'pot') { const p = this.get(t.w); t.hist.unshift({ id: t.w, n: p ? p.name : '?', v: sum(Object.values(t.b).map(x => x.m)) }); } t.hist.length = Math.min(t.hist.length, 10);
    }
    // Mise valide, ou 0.
    amt(p, v) { if (v === 'all') v = p.chips; return this.s.closing || !Number.isInteger(v) || v <= 0 || v > p.chips || v < MIN_BET && v !== p.chips ? 0 : v; }
    solo(p, g, m, now) {
      if (g === 'plinko') {
        const v = m.a === 'drop' && p.balls.length < 6 && this.amt(p, m.v); if (!v) return false; const w = Array.from({ length: 12 }, () => this.int(2)), k = w.reduce((a, b) => a + b, 0);
        p.chips -= v; p.sn = (p.sn || 0) + 1; p.balls.push({ i: p.sn, b: v, w, x: PLINKO[k], at: now, end: now + FALL }); return true;
      }
      const o = p[g];
      if (m.a === 'cash') { if (!o || !o.k) return false; this.cashSolo(p, g); return true; }
      if (m.a === 'deal') {
        const v = !o && this.amt(p, m.v); if (!v) return false;
        if (g === 'mines') { if (![3, 5, 10].includes(m.k)) return false; p.mines = { b: v, n: m.k, k: 0, x: 1, open: [], set: this.shuffle(Array.from({ length: 25 }, (_, i) => i)).slice(0, m.k) }; p.lm = null; }
        else { p.hilo = { b: v, k: 0, x: 1, c: [this.int(52)] }; p.lh = null; }
        p.chips -= v; return true;
      }
      if (!o) return false;
      if (g === 'mines' && m.a === 'dig') {
        if (!Number.isInteger(m.v) || m.v < 0 || m.v > 24 || o.open.includes(m.v)) return false; o.open.push(m.v); if (o.set.includes(m.v)) { this.endSolo(p, g, 0); return true; }
        o.k++; o.x = mineX(o.n, o.k); if (o.x >= CAP || o.k === 25 - o.n) this.cashSolo(p, g); return true;
      }
      if (g === 'hilo' && (m.a === 'up' || m.a === 'down')) {
        const up = m.a === 'up', a = o.c[o.c.length - 1] % 13; if (a === (up ? 0 : 12)) return false; const c = this.int(52), b = c % 13; o.c.push(c); if (o.c.length > 7) o.c.shift();
        if (up ? b < a : b > a) { this.endSolo(p, g, 0); return true; } o.k++; o.x = hiloX(o.x, a, up); if (o.x >= CAP) this.cashSolo(p, g); return true;
      }
      return false;
    }
    cashSolo(p, g) { const o = p[g]; this.endSolo(p, g, Math.floor(o.b * o.x + 1e-6)); }
    endSolo(p, g, w) { const o = p[g]; p[g] = null; p[g === 'mines' ? 'lm' : 'lh'] = Object.assign(o, { w }); p.chips += w; p.sn = (p.sn || 0) + 1; o.i = p.sn; this.result(p, g, o.b, w - o.b); }

    pull(p) { const D = this.s.T.duel, o = D.offers.find(x => x.by === p.id); if (!o) return false; D.offers = D.offers.filter(x => x !== o); p.chips += o.v; return true; }
    duelAct(p, m, now) {
      const D = this.s.T.duel; if (m.a === 'pull') return this.pull(p);
      if (m.a === 'offer') { const v = !D.offers.some(o => o.by === p.id) && ['pile', 'face'].includes(m.k) && this.amt(p, m.v); if (!v) return false; p.chips -= v; D.offers.push({ i: ++D.n, by: p.id, v, k: m.k }); return true; }
      if (m.a === 'take') { const o = D.offers.find(x => x.i === m.v); if (!o || o.by === p.id || o.v > p.chips || this.s.closing) return false; p.chips -= o.v; D.offers = D.offers.filter(x => x !== o); const r = this.int(2) ? 'pile' : 'face'; D.live.push({ i: o.i, a: o.by, b: p.id, v: o.v, k: o.k, r, at: now, end: now + FLIP }); return true; }
      return false;
    }
    spin(p, v, now) {
      v = !p.spin && this.amt(p, v); if (!v) return false;
      const one = () => { let r = this.int(21); return REEL.findIndex(x => (r -= x[1]) < 0); }, r = [one(), one(), one()];
      const w = r[0] === r[1] && r[1] === r[2] ? REEL[r[0]][2] : r.filter(x => x === 0).length === 2 ? 2 : 0;
      p.chips -= v; p.sn = (p.sn || 0) + 1; p.spin = { b: v, w: v * w, end: now + SPIN }; p.last = { n: p.sn, r, b: v, w: v * w }; return true;
    }

    /* ---------- poker ---------- */
    deal(g) {
      const t = this.s.T[g], now = this.now(), can = t.seats.map(i => this.get(i)).filter(p => p && this.isOn(p) && p.chips > 0); Object.assign(t, { h: {}, board: [], order: [], turn: null, pots: null, show: null, at: now });
      if (can.length < 2 || this.s.closing) { t.ph = 'wait'; t.end = null; return; }
      const ids = can.map(p => p.id), bi = t.seats.indexOf(t.btn), nx = [...t.seats.slice(bi + 1), ...t.seats.slice(0, bi + 1)].find(i => ids.includes(i)), k = ids.indexOf(nx);
      t.btn = nx; t.order = [...ids.slice(k), ...ids.slice(0, k)]; const n = ids.length;
      const med = can.map(p => p.chips).sort((a, b) => a - b)[n - 1 >> 1], raw = med / 50, e = 10 ** Math.floor(Math.log10(Math.max(raw, 1))); t.bb = Math.max(20, [5, 2, 1].map(x => x * e).find(x => x <= raw) || 20); t.bb = Math.max(20, Math.round(t.bb / 10) * 10); t.sb = t.bb / 2;
      t.deck = this.shuffle(Array.from({ length: 52 }, (_, i) => i)); t.round++; t.ph = 'hand';
      can.forEach(p => { t.h[p.id] = { c: [t.deck.pop(), t.deck.pop()], st: p.chips, bet: 0, tot: 0, fold: false, all: false, acted: false, did: '' }; p.chips = 0; });
      const hu = n === 2, sb = t.order[hu ? 0 : 1], bb = t.order[hu ? 1 : 2]; this.put(t.h[sb], t.sb); this.put(t.h[bb], t.bb); t.h[sb].did = 'Petite blinde'; t.h[bb].did = 'Grosse blinde'; t.cur = t.bb; t.minr = t.bb;
      this.next(g, bb);
    }
    put(h, n) { n = Math.min(n, h.st); h.st -= n; h.bet += n; h.tot += n; if (!h.st) h.all = true; return n; }
    move(g, id, a, v) {
      const t = this.s.T[g], h = t.h[id]; if (t.ph !== 'hand' || t.turn !== id || !h) return false;
      if (a === 'fold') { h.fold = true; h.did = 'Couché'; }
      else if (a === 'call') { const n = this.put(h, Math.max(0, t.cur - h.bet)); h.did = h.all ? 'Tapis' : n ? 'Suit' : 'Parole'; }
      else {
        const max = h.bet + h.st; v = v === 'all' ? max : v; if (!Number.isInteger(v) || v > max || v <= t.cur || v < t.cur + t.minr && v !== max) return false;
        if (v - t.cur >= t.minr) t.minr = v - t.cur; const first = !t.cur; this.put(h, v - h.bet); t.cur = v; t.order.forEach(i => { if (i !== id) t.h[i].acted = false; }); h.did = h.all ? 'Tapis' : first ? 'Mise' : 'Relance';
        const p = this.get(id); if (h.all && p && h.tot >= 500) this.say(p, `fait tapis à ${fmt(h.tot)}`, true);
      }
      h.acted = true; const p = this.get(id); if (p) p.idle = 0; this.next(g, id); return true;
    }
    next(g, from) {
      const t = this.s.T[g], now = this.now(), live = t.order.filter(i => !t.h[i].fold); if (live.length === 1) return this.pay(g);
      const able = live.filter(i => !t.h[i].all), k = t.order.indexOf(from), top = Math.max(...live.map(i => t.h[i].bet));
      for (let j = 1; j <= t.order.length; j++) {
        const i = t.order[(k + j) % t.order.length], h = t.h[i]; if (h.fold || h.all || h.acted && h.bet >= t.cur) continue;
        if (able.length === 1 && h.bet >= Math.max(0, ...live.filter(x => x !== i).map(x => t.h[x].bet))) continue;
        t.turn = i; const p = this.get(i); t.at = now; t.end = now + (p && this.isOn(p) ? 30000 : 5000); return;
      }
      t.turn = null; t.order.forEach(i => { t.h[i].acted = false; }); t.cur = 0; t.minr = t.bb;
      if (able.length <= 1 || t.board.length === 5) { if (t.board.length === 5) return this.pay(g); t.ph = 'run'; t.at = now; t.end = now + 1500; return; }
      t.order.forEach(i => { t.h[i].bet = 0; if (!t.h[i].fold) t.h[i].did = ''; }); this.street(t); this.next(g, t.order[0]);
    }
    street(t) { const n = t.board.length ? 1 : 3; for (let i = 0; i < n; i++) t.board.push(t.deck.pop()); }
    quit(g, p) {
      const t = this.s.T[g], h = t.h[p.id]; p.chips += h.st; h.st = 0; if (h.fold) return; h.fold = true; h.did = 'Parti';
      const live = t.order.filter(i => !t.h[i].fold); if (live.length === 1) this.pay(g); else if (t.turn === p.id) this.next(g, p.id);
    }
    pay(g) {
      const t = this.s.T[g], now = this.now(), live = t.order.filter(i => !t.h[i].fold), show = live.length > 1; t.turn = null; t.show = {}; const won = {}; t.order.forEach(i => won[i] = 0);
      const score = {}; if (show) live.forEach(i => { score[i] = best([...t.h[i].c, ...t.board]); });
      const lv = [...new Set(live.map(i => t.h[i].tot))].sort((a, b) => a - b); let prev = 0;
      lv.forEach((l, x) => {
        const cap = x === lv.length - 1 ? Infinity : l, pot = t.order.reduce((a, i) => a + Math.max(0, Math.min(t.h[i].tot, cap) - prev), 0), el = live.filter(i => t.h[i].tot >= l), mx = show ? Math.max(...el.map(i => score[i].s)) : 0, w = el.filter(i => !show || score[i].s === mx);
        const q = Math.floor(pot / w.length); w.forEach((i, z) => won[i] += q + (z < pot - q * w.length ? 1 : 0)); prev = l;
      });
      t.ph = 'show'; t.at = now; t.end = now + (show ? 7500 : 3500);
      t.order.forEach(i => { const h = t.h[i], p = this.get(i), net = won[i] - h.tot; t.show[i] = { net, w: won[i], n: score[i] ? score[i].n : '' }; if (p) { p.chips += h.st + won[i]; this.result(p, g, h.tot, net); } h.st = p ? p.chips : 0; });
    }

    /* ---------- fin de partie ---------- */
    close() {
      const s = this.s; s.closing = true; s.endAt = null; this.calm();
      HOUSE.forEach(g => { const t = s.T[g]; if (t.ph === 'bet') { for (const i in t.b) { const p = this.get(i); if (p) p.chips += sum(t.b[i]); } t.b = {}; t.end = null; t.rdy = []; } });
    }
    // Rend les offres de duel et arrête les parties en solo : encaissées si elles ont commencé, remboursées sinon.
    calm() { this.s.players.forEach(p => { this.pull(p); ['mines', 'hilo'].forEach(g => { if (p[g]) { if (p[g].k) this.cashSolo(p, g); else { p.chips += p[g].b; p[g] = null; } } }); }); }
    finish() {
      const s = this.s; this.calm(); s.T.duel.live.forEach(o => [o.a, o.b].forEach(i => { const p = this.get(i); if (p) p.chips += o.v; })); s.T.duel = this.duel(); // arrêt forcé : les mises en cours sont rendues
      HOUSE.forEach(g => { const t = s.T[g]; if (t.ph !== 'res') for (const i in t.b) { const p = this.get(i); if (p) p.chips += sum(t.b[i]); } t.b = {}; });
      POKER.forEach(g => { const t = s.T[g]; if (['hand', 'run'].includes(t.ph)) t.order.forEach(i => { const p = this.get(i); if (p) p.chips += t.h[i].st + t.h[i].tot; }); t.h = {}; t.order = []; t.ph = 'wait'; t.end = null; t.seats = []; });
      s.players.forEach(p => { if (p.spin) { p.chips += p.spin.b; p.spin = null; } p.balls.forEach(b => p.chips += b.b); p.balls = []; p.at = null; }); s.phase = 'end';
    }
    tick() {
      const s = this.s, now = this.now(); let ch = false; const on = s.players.map(p => this.isOn(p) ? 1 : 0).join(''); if (on !== s.on) { s.on = on; ch = true; }
      if (s.phase === 'hall') {
        if (s.endAt && now >= s.endAt) { this.close(); ch = true; }
        s.players.forEach(p => { if (p.spin && now >= p.spin.end) { const x = p.spin; p.spin = null; p.chips += x.w; this.result(p, 'slots', x.b, x.w - x.b); ch = true; } });
        s.players.forEach(p => { if (!p.balls) p.balls = []; const f = p.balls.filter(b => now >= b.end); if (f.length) { p.balls = p.balls.filter(b => now < b.end); f.forEach(b => { const w = Math.floor(b.b * b.x + 1e-6); p.chips += w; this.result(p, 'plinko', b.b, w - b.b); }); ch = true; } });
        const D = s.T.duel; D.live.filter(o => now >= o.end).forEach(o => {
          D.live = D.live.filter(x => x !== o); const w = this.get(o.r === o.k ? o.a : o.b), l = this.get(o.r === o.k ? o.b : o.a); D.old.unshift({ i: o.i, w: w ? w.id : 0, l: l ? l.id : 0, v: o.v, r: o.r }); D.old.length = Math.min(5, D.old.length);
          if (w) { w.chips += o.v * 2; w.plays++; if (!w.big || o.v > w.big.v) w.big = { v: o.v, g: G.duel }; if (l && o.v >= 100) this.say(w, `prend ${fmt(o.v)} à ${l.name} en duel`, o.v >= 1000); } if (l) { l.plays++; if (!l.flop || o.v > l.flop.v) l.flop = { v: o.v, g: G.duel }; } ch = true;
        });
        HOUSE.forEach(g => {
          const t = s.T[g];
          if (g === 'crash' && t.ph === 'fly') { const x = Math.min(t.x, mult(now - t.at)); for (const i in t.b) if (!t.out[i] && t.auto[i] && t.auto[i] <= x && t.auto[i] < t.x) { t.out[i] = t.auto[i]; ch = true; } }
          if (!t.end || now < t.end) return; ch = true;
          if (t.ph === 'bet') this.start(g); else if (t.ph === 'play') { Object.values(t.h).forEach(h => h.done = true); this.bjDone(); } else if (t.ph === 'res') this.reset(g); else this.settle(g);
        });
        POKER.forEach(g => {
          const t = s.T[g];
          if (t.ph === 'wait') { const n = t.seats.filter(i => { const p = this.get(i); return p && this.isOn(p) && p.chips > 0; }).length; if (n >= 2 && !s.closing) { if (!t.end) { t.at = now; t.end = now + 4000; ch = true; } } else if (t.end) { t.end = null; ch = true; } }
          if (!t.end || now < t.end) return; ch = true;
          if (t.ph === 'wait' || t.ph === 'show') this.deal(g);
          else if (t.ph === 'run') { if (t.board.length === 5) this.pay(g); else { this.street(t); t.at = now; t.end = now + (t.board.length === 5 ? 1900 : 1500); } }
          else { const id = t.turn, p = this.get(id); const idle = p ? p.idle + 1 : 0; this.move(g, id, t.h[id].bet >= t.cur ? 'call' : 'fold'); if (p) { p.idle = idle; if (idle >= 2) this.leave(p); } }
        });
        if (s.closing && !s.T.duel.live.length && !s.players.some(p => p.spin || p.balls.length) && HOUSE.every(g => ['bet', 'res'].includes(s.T[g].ph)) && POKER.every(g => ['wait', 'show'].includes(s.T[g].ph)) && ![...HOUSE, ...POKER].some(g => ['res', 'show'].includes(s.T[g].ph) && now - s.T[g].at < 3500)) { this.finish(); ch = true; }
      }
      if (ch) this.changed();
    }

    /* ---------- ce que voient les joueurs ---------- */
    view() {
      const s = this.s, now = this.now(), T = {};
      for (const g in s.T) {
        if (g === 'duel') { const D = s.T.duel; T.duel = { offers: D.offers, live: D.live.map(o => ({ i: o.i, a: o.a, b: o.b, v: o.v, k: o.k, r: o.r, el: now - o.at })), old: D.old }; continue; }
        const t = s.T[g], o = T[g] = { ph: t.ph, round: t.round, el: now - t.at, left: t.end && !(g === 'crash' && t.ph === 'fly') ? Math.max(0, t.end - now) : null };
        if (POKER.includes(g)) {
          Object.assign(o, { seats: t.seats, order: t.order, btn: t.btn, board: t.board, turn: t.turn, cur: t.cur, minr: t.minr, bb: t.bb, show: t.show, pot: t.order.reduce((a, i) => a + t.h[i].tot, 0), h: {} });
          const open = t.ph === 'run' || t.ph === 'show' && t.order.filter(i => !t.h[i].fold).length > 1;
          for (const i of t.order) { const h = t.h[i]; o.h[i] = { st: h.st, bet: h.bet, tot: h.tot, fold: h.fold, all: h.all, did: h.did }; if (open && !h.fold) o.h[i].c = h.c; }
          continue;
        }
        Object.assign(o, { b: t.b, rdy: t.rdy, win: t.win, hist: t.hist });
        if (g === 'horses') { o.horses = t.horses; if (t.ph !== 'bet') { o.order = t.order; o.seed = t.seed; } }
        if (g === 'roulette' && t.ph !== 'bet') o.n = t.n;
        if (g === 'dice' && t.ph !== 'bet') o.d = t.d; if (g === 'pot' && t.ph !== 'bet') { o.w = t.w; o.f = t.f; }
        if (g === 'crash') { o.out = t.out; o.auto = t.auto; if (t.ph === 'res') o.x = t.x; }
        if (g === 'bj' && t.ph !== 'bet') { o.h = t.h; o.d = t.ph === 'play' ? [t.d[0], null] : t.d; }
      }
      return { seq: s.seq, phase: s.phase, game: s.game, cfg: s.cfg, closing: s.closing, left: s.endAt ? Math.max(0, s.endAt - now) : null, feed: s.feed, T, players: s.players.map(p => ({ id: p.id, name: p.name, host: p.host, on: this.isOn(p), chips: p.chips, net: this.net(p), debt: p.debt, at: p.at, ...this.extra(p, now), big: p.big, flop: p.flop, loans: p.loans, plays: p.plays })) };
    }
    extra(p, now) {
      if (p.at === 'slots') return { last: p.last }; if (p.at === 'plinko') return { balls: p.balls.map(b => ({ i: b.i, w: b.w, x: b.x, b: b.b, el: now - b.at })) };
      if (p.at === 'mines') { const o = p.mines; return { mines: o && { b: o.b, n: o.n, k: o.k, x: o.x, open: o.open }, lm: p.lm }; } if (p.at === 'hilo') return { hilo: p.hilo, lh: p.lh }; return {};
    }
    card(tok) { const p = this.byTok(tok); if (!p) return null; const c = { id: p.id }; POKER.forEach(g => { const h = this.s.T[g].h[p.id]; if (h) c[g] = { r: this.s.T[g].round, c: h.c }; }); return c; }
  }
  Object.assign(root, { Engine, Rules: { REDS, REEL, rouPay, bjVal, isBJ, best, mult, sum, SPEED, SPIN, SEATS, MIN_BET, TIME, PLINKO, FALL, FLIP, dicePay, TOT, mineX, hiloX } });
})(typeof module !== 'undefined' ? module.exports : this);
