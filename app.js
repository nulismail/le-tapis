(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], R = Rules, sum = R.sum;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), ss = sessionStorage, ls = localStorage;
  const fmt = n => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, '\u00a0'), sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
  const app = $('#app'), side = $('#side'), top = $('#top'), fx = $('#fx');
  let net, eng, V, C, code, tok, isHost = false, last = 0, stopped = false, busy = false, sheet = false, asked = 0;
  let coin = 10, auto = '', rv = 0, rkey = '', prev = {}, start = {}, ends = {}, endAt = 0, seen = {}, reels = 0, fid = 0;
  Snd.mute = ls.getItem('lt-mute') === '1';
  const NAME = { horses: 'Hippodrome', roulette: 'Roulette', crash: 'La Fusée', bj: 'Blackjack', p1: 'Poker bleu', p2: 'Poker violet', slots: 'Machines', dice: 'Les Dés', pot: 'La Cagnotte', duel: 'Duel', plinko: 'Plinko', mines: 'Mines', hilo: 'Plus ou Moins' }, ORDER = ['horses', 'roulette', 'crash', 'bj', 'p1', 'p2', 'pot', 'dice', 'duel', 'plinko', 'mines', 'hilo', 'slots'], HOUSE = ['horses', 'roulette', 'crash', 'bj', 'dice', 'pot'], PK = g => g === 'p1' || g === 'p2';
  const RULE = {
    horses: 'Gagnant : ton cheval finit premier. Placé : il finit dans les deux premiers. La cote multiplie ta mise.',
    roulette: 'Un numéro rapporte 36 fois la mise, une douzaine ou une colonne 3 fois, rouge, noir, pair ou impair 2 fois.',
    crash: 'La fusée monte, le multiplicateur aussi. Encaisse avant qu’elle explose, sinon tu perds ta mise.',
    bj: 'Approche 21 sans dépasser et bats la banque, qui tire jusqu’à 17. Un blackjack paie 2,5 fois la mise.',
    p1: 'Texas Hold’em sans limite, de 2 à 8 joueurs. Tu joues avec tous tes jetons. Quitter la table en pleine main te couche.',
    dice: 'Trois dés sont lancés. Petit : total de 4 à 10. Grand : de 11 à 17. Un triple fait perdre les deux. Un chiffre seul paie selon le nombre de dés qui le montrent.',
    pot: 'Tout le monde met au pot, puis la roue tourne et un seul joueur rafle tout. Plus tu mets, plus ta part de la roue est grande. La maison ne prend rien.',
    duel: 'Propose une mise et choisis pile ou face. Un autre joueur met la même somme, la pièce tranche. La maison ne prend rien.',
    plinko: 'La bille rebondit au hasard et tombe dans une case qui multiplie ta mise. Les bords paient gros. Tu peux lancer jusqu’à 6 billes à la fois.',
    mines: 'Retourne les cases une par une. Chaque diamant fait monter ton gain, une bombe te fait tout perdre. Encaisse quand tu veux.',
    hilo: 'La prochaine carte sera-t-elle plus haute ou plus basse ? Une carte égale compte comme juste. Encaisse avant de te tromper.',
    slots: 'Trois symboles pareils et tu gagnes. Deux cerises doublent la mise.',
  }; RULE.p2 = RULE.p1;
  const COL = ['#e2492f', '#2c6fd1', '#f3b61f', '#1f8a5f', '#8d3fb4', '#e87fa3', '#17a2a2', '#6b4a2b', '#1c1b22', '#f08a24', '#5c7f1c', '#4a53b8', '#b3245a', '#7c8594', '#0f5a6e', '#a3753c'];
  const P = id => V.players.find(p => p.id === +id) || { id: 0, name: '?', chips: 0 }, me = () => P(C.id), nm = id => esc(P(id).name), T = g => V.T[g], el = g => Date.now() - (start[g] || 0), staked = p => p.net + p.debt - p.chips;
  const tk = (p, c = '', x = '') => `<span class="tk ${c} ${p.on === false ? 'off' : ''}" style="--c:${COL[p.id % 16]}" title="${esc(p.name)}" ${x}><b>${esc([...p.name].slice(0, 2).join(''))}</b></span>`;
  const B = (a, t, c = '', x = '') => `<button type="button" class="btn ${c}" data-a="${a}" ${x}>${t}</button>`;
  let tt; const toast = (m, ms = 2600) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); };

  /* ---------- mise à jour du DOM sans tout reconstruire : les animations en cours continuent ---------- */
  function patch(a, b) {
    for (let i = 0; i < b.childNodes.length; i++) {
      const y = b.childNodes[i], x = a.childNodes[i];
      if (!x) { a.append(y.cloneNode(true)); continue; }
      if (x.nodeName !== y.nodeName || x.nodeType === 1 && (x.dataset.k || '') !== (y.dataset.k || '')) { x.replaceWith(y.cloneNode(true)); continue; }
      if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
      if (x.hasAttribute('data-keep')) continue;
      for (const { name } of [...x.attributes]) if (!y.hasAttribute(name) && !(x.nodeName === 'DETAILS' && name === 'open')) x.removeAttribute(name);
      for (const { name, value } of y.attributes) if (x.getAttribute(name) !== value) { x.setAttribute(name, value); if (name === 'value' && x !== document.activeElement) x.value = value; }
      if (x.nodeName === 'INPUT' && x.type === 'radio') x.checked = y.hasAttribute('checked'); patch(x, y);
    }
    while (a.childNodes.length > b.childNodes.length) a.lastChild.remove();
  }
  const memo = new Map(); function put(n, h) { if (memo.get(n) === h) return; memo.set(n, h); const t = document.createElement('template'); t.innerHTML = h; patch(n, t.content); }

  /* ---------- morceaux communs ---------- */
  const SU = '♠♥♣♦', RK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R', 'A'];
  const cd = (c, k, cl = '') => c == null ? `<i class="cd bk ${cl}" data-k="${k}b"></i>` : `<i class="cd ${(c / 13 | 0) % 2 ? 'red' : ''} ${cl}" data-k="${k}${c}" aria-label="${RK[c % 13]} ${SU[c / 13 | 0]}"><b>${RK[c % 13]}</b><s>${SU[c / 13 | 0]}\ufe0e</s></i>`;
  const timer = g => T(g).left == null ? '' : `<span class="tm" data-t="${g}"></span>`;
  const coins = () => { const c = me().chips, l = [10, 50, 100, 500, 1000, 5000, 20000, 100000].filter(v => v === 10 || v <= c), s = l.slice(-5); if (coin !== 'all' && !s.includes(coin)) coin = s.filter(v => v <= coin).pop() || s[0]; return `<div class="coins" role="group" aria-label="Valeur du jeton">${s.map(v => `<button type="button" class="coin c${[10, 50, 100, 500, 1000].includes(v) ? v : 'x'}" data-a="coin" data-v="${v}" aria-pressed="${coin === v}"><b>${v >= 1000 ? v / 1000 + 'k' : v}</b></button>`).join('')}<button type="button" class="coin all" data-a="coin" data-v="all" aria-pressed="${coin === 'all'}"><b>Tapis</b></button></div>`; };
  const broke = () => me().chips < 10 && staked(me()) < 10 && !V.closing ? `<div class="broke"><p><b>Tu es à sec.</b> Le patron te prête 500, comptés en moins à la fin.</p>${B('loan', 'Emprunter 500', 'red')}</div>` : '';
  const pile = (id, g, k) => { const b = T(g).b[id]; return b && b[k] || 0; };
  const others = (g, k) => Object.keys(T(g).b).filter(i => +i !== C.id && T(g).b[i][k]).slice(0, 4).map(i => tk(P(i), 'xs')).join('');
  const mine = (g, k) => { const v = pile(C.id, g, k); return v ? `<em class="stk">${v >= 10000 ? Math.floor(v / 1000) + 'k' : fmt(v)}</em>` : ''; };
  function betBar(g) {
    const t = T(g), b = sum(t.b[C.id]), r = t.rdy.includes(C.id), pr = prev[g];
    if (V.closing) return '<p class="note">Le casino ferme, plus de nouvelles mises.</p>';
    return `${coins()}<div class="row">${b ? `<span class="tot">Misé <b>${fmt(b)}</b></span>${B('clear', 'Reprendre', 'line')}${B('ready', r ? 'On attend les autres' : 'Prêt', 'gold', r ? 'disabled' : '')}` : pr && g !== 'horses' ? B('again', `Remiser ${fmt(sum(pr))}`, 'line', sum(pr) > me().chips ? 'disabled' : '') : ''}</div>`;
  }
  const xf = x => '×' + x.toFixed(2).replace('.', ','), closed = '<p class="note">Le casino ferme, plus de nouvelles mises.</p>', stake = () => coin === 'all' ? 'tapis' : fmt(coin);
  const seen2 = {}, soloEnd = (g, o) => { if (o && seen2[g] !== undefined && seen2[g] !== o.i) { won(o.w - o.b, o.b); if (!o.w && g === 'mines') Snd.play('boom'); } seen2[g] = o ? o.i : 0; };
  const outcome = g => { const w = T(g).win[C.id]; return w == null ? '' : `<span class="out ${w > 0 ? 'up' : w < 0 ? 'dn' : ''}" data-k="${T(g).round}">${w ? sg(w) : 'Mise rendue'}</span>`; };
  const waitBet = g => T(g).left != null ? 'Faites vos jeux' : 'La partie démarre à la première mise';

  /* ---------- tables ---------- */
  const VIEW = {
    horses() {
      const t = T('horses'), bet = t.ph === 'bet';
      const msg = bet ? waitBet('horses') : t.ph === 'race' ? 'Allez, allez, allez !' : `${esc(t.horses[t.order[0]].name)} l’emporte !`;
      return `<div class="stage race"><canvas id="cv" data-keep></canvas></div><div class="msg"><h2>${msg}</h2>${bet ? timer('horses') : t.ph === 'res' ? outcome('horses') : ''}</div>
        <div class="runners">${t.horses.map((h, i) => { const r = t.ph === 'res' ? t.order.indexOf(i) : -1; return `<div class="run ${r === 0 ? 'first' : r === 1 ? 'second' : ''}"><span class="num" style="--c:${Scene.SILK[i][0]};--i:${Scene.SILK[i][1]}">${i + 1}</span><b class="hn">${esc(h.name)}</b>${['w', 't'].map(k => `<button type="button" class="odd" data-a="bet" data-v="${k}${i}" ${bet ? '' : 'disabled'} aria-label="${esc(h.name)} ${k === 'w' ? 'gagnant' : 'placé'}, cote ${h[k === 'w' ? 'win' : 'top']}"><small>${k === 'w' ? 'Gagnant' : 'Placé'}</small><b>×${String(h[k === 'w' ? 'win' : 'top']).replace('.', ',')}</b>${mine('horses', k + i)}<span class="ot">${others('horses', k + i)}</span></button>`).join('')}</div>`; }).join('')}</div>${bet ? betBar('horses') : ''}`;
    },
    roulette() {
      const t = T('roulette'), bet = t.ph === 'bet', c = (k, l, cl, st = '') => `<button type="button" style="${st}" class="${cl} ${t.ph === 'res' && R.rouPay(k, t.n) ? 'hit' : ''}" data-a="bet" data-v="${k}" ${bet ? '' : 'disabled'}><span>${l}</span>${mine('roulette', k)}<span class="ot">${others('roulette', k)}</span></button>`;
      let n = c('n0', 0, 'z'); for (let i = 1; i < 37; i++) n += c('n' + i, i, 'n ' + (R.REDS.includes(i) ? 'r' : 'b'), `--r:${Math.ceil(i / 3)};--c:${(i - 1) % 3 + 1}`);
      return `<div class="split"><div class="stage wheel"><canvas id="cv" data-keep></canvas></div><div class="bd"><div class="msg"><h2>${bet ? waitBet('roulette') : t.ph === 'spin' ? 'Rien ne va plus' : `Le ${t.n}, ${!t.n ? 'vert' : R.REDS.includes(t.n) ? 'rouge' : 'noir'}`}</h2>${bet ? timer('roulette') : t.ph === 'res' ? outcome('roulette') : ''}</div>
        <div class="rou">${n}${[1, 2, 3].map(i => c('c' + i, 'Col.', `x col c${i}`)).join('')}${c('d1', '1 à 12', 'x dz d1')}${c('d2', '13 à 24', 'x dz d2')}${c('d3', '25 à 36', 'x dz d3')}${c('low', '1 à 18', 'x ev e1')}${c('even', 'Pair', 'x ev e2')}${c('red', 'Rouge', 'x ev e3 r')}${c('black', 'Noir', 'x ev e4 b')}${c('odd', 'Impair', 'x ev e5')}${c('high', '19 à 36', 'x ev e6')}</div>
        <div class="hist">${t.hist.map(x => `<span class="${!x ? 'g' : R.REDS.includes(x) ? 'r' : 'b'}">${x}</span>`).join('')}</div>${bet ? betBar('roulette') : ''}</div></div>`;
    },
    crash() {
      const t = T('crash'), bet = t.ph === 'bet', b = pile(C.id, 'crash', 'm'), o = t.out && t.out[C.id];
      return `<div class="stage sky"><canvas id="cv" data-keep></canvas><div class="mul ${t.ph}">${bet ? '' : t.ph === 'fly' ? '<b id="mx" data-keep></b>' : `<b>×${t.x.toFixed(2).replace('.', ',')}</b><small>Explosée</small>`}</div></div><div class="msg"><h2>${bet ? waitBet('crash') : t.ph === 'fly' ? o ? `Encaissé à ×${o.toFixed(2).replace('.', ',')}` : b ? 'Tiens bon…' : 'La fusée est partie' : 'Boum !'}</h2>${bet ? timer('crash') : t.ph === 'res' ? outcome('crash') : ''}</div>
        ${t.ph === 'fly' && b && !o ? `<button type="button" class="cash" data-a="cash">Encaisser <b id="cx" data-keep></b></button>` : ''}
        <div class="row">${Object.keys(t.b).map(i => `<span class="who ${t.out && t.out[i] ? 'ok' : t.ph === 'res' ? 'ko' : ''}">${tk(P(i), 'sm')}${nm(i)} <b>${fmt(t.b[i].m)}</b>${t.out && t.out[i] ? ` ×${t.out[i].toFixed(2).replace('.', ',')}` : ''}</span>`).join('')}</div>
        ${bet ? `${V.closing ? '' : `<div class="row">${B('bet', `Miser ${coin === 'all' ? 'tapis' : fmt(coin)}`, 'red', `data-v="m" ${me().chips ? '' : 'disabled'}`)}<label class="auto">Encaisser tout seul à ×<input id="auto" inputmode="decimal" value="${esc(auto)}" placeholder="2" maxlength="5"></label></div>`}${betBar('crash')}` : ''}<div class="hist wide">${t.hist.map(x => `<span class="${x < 2 ? 'r' : x < 10 ? 'b' : 'g'}">×${x.toFixed(2).replace('.', ',')}</span>`).join('')}</div>`;
    },
    bj() {
      const t = T('bj'), bet = t.ph === 'bet', h = t.h && t.h[C.id], n = t.ph === 'dealer' ? Math.min(t.d.length, 2 + Math.floor(Math.max(0, el('bj') - 400) / 750)) : 9, d = (t.d || []).slice(0, n), dv = d.length && d[1] != null ? R.bjVal(d).v : '', val = c => R.isBJ(c) ? 'Blackjack' : R.bjVal(c).v > 21 ? `${R.bjVal(c).v}, sauté` : R.bjVal(c).v;
      const hand = (c, k) => `<span class="cards">${c.map((x, i) => cd(x, k + i + '-')).join('')}</span>`, ids = Object.keys(t.b).filter(i => +i !== C.id);
      return `<div class="felt"><div class="dealer"><h3>Banque ${dv ? `<b>${dv > 21 ? dv + ', sauté' : dv}</b>` : ''}</h3>${d.length ? hand(d, 'd' + t.round) : '<span class="cards"><i class="cd ghost"></i><i class="cd ghost"></i></span>'}</div>
        <div class="msg"><h2>${bet ? waitBet('bj') : t.ph === 'play' ? h && !h.done ? 'À toi de jouer' : 'On attend les autres' : t.ph === 'dealer' ? 'La banque joue' : dv > 21 ? 'La banque saute !' : 'Résultat'}</h2>${bet || t.ph === 'play' ? timer('bj') : t.ph === 'res' ? outcome('bj') : ''}</div>
        <div class="mybj">${h ? `${hand(h.c, 'm' + t.round)}<h3>Toi <b>${val(h.c)}</b> · mise ${fmt(t.b[C.id].m)}</h3>` : `<button type="button" class="spot" data-a="bet" data-v="m" ${bet && !V.closing && me().chips ? '' : 'disabled'}>${pile(C.id, 'bj', 'm') ? `<b>${fmt(pile(C.id, 'bj', 'm'))}</b><small>ta mise</small>` : bet ? '<b>Miser</b><small>pose tes jetons ici</small>' : '<small>prochain tour</small>'}</button>`}</div>
        ${h && !h.done && t.ph === 'play' ? `<div class="row big">${B('hit', 'Tirer', 'red')}${B('stand', 'Rester', 'gold')}${h.c.length === 2 && me().chips >= t.b[C.id].m ? B('double', 'Doubler', 'line') : ''}</div>` : ''}
        <div class="oth">${ids.map(i => `<div class="ob ${t.ph === 'res' ? t.win[i] > 0 ? 'ok' : t.win[i] < 0 ? 'ko' : '' : ''}" data-k="${i}"><span>${tk(P(i), 'sm')} ${nm(i)}</span>${t.h ? `${hand(t.h[i].c, 'o' + t.round)}<b>${val(t.h[i].c)}</b>` : `<b>${fmt(t.b[i].m)}</b>`}</div>`).join('')}</div></div>${bet ? betBar('bj') : ''}`;
    },
    p1: () => poker('p1'), p2: () => poker('p2'),
    dice() {
      const t = T('dice'), bet = t.ph === 'bet', res = t.ph === 'res', c = (k, l, p, cl = '') => `<button type="button" class="dc ${cl} ${res && R.dicePay(k, t.d) ? 'hit' : ''}" data-a="bet" data-v="${k}" ${bet ? '' : 'disabled'}><b>${l}</b><small>${p}</small>${mine('dice', k)}<span class="ot">${others('dice', k)}</span></button>`, s = t.d ? t.d[0] + t.d[1] + t.d[2] : 0;
      return `<div class="dicebox" id="dice" data-keep></div><div class="msg"><h2>${bet ? waitBet('dice') : res ? t.d[0] === t.d[1] && t.d[1] === t.d[2] ? `Triple ${t.d[0]} !` : `Total ${s}` : 'Les dés roulent…'}</h2>${bet ? timer('dice') : res ? outcome('dice') : ''}</div>
        <div class="dg d3c">${c('low', 'Petit, 4 à 10', '×2', 'xl2')}${c('trip', 'N’importe quel triple', '×34', 'xl2')}${c('high', 'Grand, 11 à 17', '×2', 'xl2')}</div><div class="dg d7c">${[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map(v => c('t' + v, v, '×' + String(R.TOT[v > 10 ? 21 - v : v]).replace('.', ','))).join('')}</div><div class="dg d6c">${[1, 2, 3, 4, 5, 6].map(v => c('s' + v, Scene.die(v), '×2 à 4')).join('')}</div>
        <div class="hist">${t.hist.map(x => `<span class="${x > 10 ? 'r' : 'b'}">${x}</span>`).join('')}</div>${bet ? betBar('dice') : ''}`;
    },
    pot() {
      const t = T('pot'), bet = t.ph === 'bet', ids = Object.keys(t.b).sort((a, b) => t.b[b].m - t.b[a].m), all = ids.reduce((a, i) => a + t.b[i].m, 0);
      return `<div class="split"><div class="stage wheel"><canvas id="cv" data-keep></canvas></div><div class="bd"><div class="msg"><h2>${bet ? ids.length < 2 ? ids.length ? 'Il manque un adversaire' : 'Mets le premier au pot' : 'Le pot monte' : t.ph === 'spin' ? 'Pour qui ?' : `${nm(t.w)} rafle tout !`}</h2>${bet ? timer('pot') : t.ph === 'res' ? outcome('pot') : ''}</div>
        <ul class="shares">${ids.map(i => `<li data-k="${i}" class="${t.ph === 'res' ? +i === t.w ? 'ok' : 'ko' : ''}">${tk(P(i), 'sm')}<b>${nm(i)}</b><span>${fmt(t.b[i].m)}</span><em>${Math.round(t.b[i].m / all * 100)} %</em></li>`).join('')}</ul>
        ${bet ? `${V.closing ? '' : `<div class="row">${B('bet', `Mettre ${stake()} au pot`, 'red xl', `data-v="m" ${me().chips ? '' : 'disabled'}`)}</div>`}${betBar('pot')}` : ''}${t.hist.length ? `<p class="note">Derniers gagnants : ${t.hist.slice(0, 4).map(x => `${esc(x.n)} (${fmt(x.v)})`).join(', ')}</p>` : ''}</div></div>`;
    },
    duel() {
      const D = T('duel'), my = D.offers.find(o => o.by === C.id), opp = k => k === 'pile' ? 'face' : 'pile';
      return `<div class="live">${D.live.map(o => `<div class="fight" data-k="f${o.i}"><div class="side">${tk(P(o.a), 'lg')}<b>${nm(o.a)}</b><small>${o.k}</small></div><div class="coin3 to-${o.r}"><span class="cf">${Scene.coin('face')}</span><span class="cp">${Scene.coin('pile')}</span></div><div class="side">${tk(P(o.b), 'lg')}<b>${nm(o.b)}</b><small>${opp(o.k)}</small></div><p>${fmt(o.v * 2)} en jeu</p></div>`).join('')}</div>
        <div class="msg"><h2>${D.offers.length ? 'Qui relève le défi ?' : 'Lance un défi'}</h2></div><div class="offers">${D.offers.map(o => `<div class="offer" data-k="o${o.i}">${tk(P(o.by))}<span><b>${nm(o.by)}</b> mise ${fmt(o.v)} sur ${o.k}</span>${o.by === C.id ? B('pull', 'Annuler', 'line') : B('take', me().chips < o.v ? 'Trop cher' : `Prendre ${opp(o.k)}`, 'gold', `data-v="${o.i}" ${me().chips < o.v || V.closing ? 'disabled' : ''}`)}</div>`).join('')}</div>
        ${V.closing ? closed : my ? '<p class="note">Ton défi est lancé. Dis-le dans la voc !</p>' : `${coins()}<div class="row">${['pile', 'face'].map(k => `<button type="button" class="btn red cb" data-a="offer" data-v="${k}" ${me().chips ? '' : 'disabled'}>${Scene.coin(k)}${stake()[0].toUpperCase() + stake().slice(1)} sur ${k}</button>`).join('')}</div>`}
        ${D.old.length ? `<ul class="old">${D.old.map(o => `<li data-k="${o.i}">${Scene.coin(o.r)}<b>${nm(o.w)}</b> a pris ${fmt(o.v)} à ${nm(o.l)}</li>`).join('')}</ul>` : ''}`;
    },
    plinko: () => `<div class="stage plk"><canvas id="cv" data-keep></canvas></div><div class="msg"><h2 id="pres" data-keep>Lâche une bille</h2></div>${V.closing ? closed : `${coins()}<div class="row">${B('drop', `Lâcher pour ${stake()}`, 'red xl', me().chips && (me().balls || []).length < 6 ? '' : 'disabled')}</div>`}`,
    mines() {
      const p = me(), o = p.mines, l = !o && p.lm; soloEnd('mines', p.lm);
      const cells = Array.from({ length: 25 }, (_, i) => { const op = o ? o.open.includes(i) : l && l.open.includes(i), bomb = l && l.set.includes(i), show = op || l; return `<button type="button" class="mc ${show ? 'op' : ''} ${show && !op ? 'dim' : ''} ${bomb && op ? 'bad' : ''}" data-a="dig" data-v="${i}" aria-label="Case ${i + 1}" ${o && !op ? '' : 'disabled'}>${show ? bomb ? Scene.bomb : Scene.SYM[4] : ''}</button>`; }).join('');
      return `<div class="split mn"><div class="mgrid">${cells}</div><div class="bd"><div class="msg"><h2>${o ? o.k ? `${xf(o.x)}, on continue ?` : 'Choisis une case' : l ? l.w ? `Encaissé à ${xf(l.x)}` : 'Boum !' : 'Trouve les diamants'}</h2>${l ? `<span class="out ${l.w ? 'up' : 'dn'}" data-k="${l.i}">${sg(l.w - l.b)}</span>` : ''}</div>
        ${o ? `<p class="note">Mise ${fmt(o.b)}, ${o.n} bombes. Prochain diamant : ${xf(R.mineX(o.n, o.k + 1))}</p><button type="button" class="cash" data-a="cash" ${o.k ? '' : 'disabled'}>Encaisser <b>${o.k ? fmt(Math.floor(o.b * o.x + 1e-6)) : ''}</b></button>` : V.closing ? closed : `<div class="opts dk" role="group" aria-label="Nombre de bombes">${[3, 5, 10].map(n => `<button type="button" class="btn sm ${bombs === n ? 'gold' : 'line'}" data-a="bombs" data-v="${n}" aria-pressed="${bombs === n}">${n} bombes</button>`).join('')}</div>${coins()}<div class="row">${B('deal', `Jouer ${stake()}`, 'red xl', p.chips ? '' : 'disabled')}</div>`}${watchers('mines')}</div></div>`;
    },
    hilo() {
      const p = me(), o = p.hilo, l = !o && p.lh, s = o || l, c = s ? s.c : [], r = o ? c[c.length - 1] % 13 : 0; soloEnd('hilo', p.lh); const pc = q => Math.round(q / 13 * 100);
      return `<div class="hl"><span class="cards old2">${c.slice(0, -1).map((x, i) => cd(x, 'h' + i + '-')).join('')}</span><span class="cards now">${s ? cd(c[c.length - 1], 'n' + (s.i || '') + s.k + c.length + '-' + c.slice(-2)[0] + '-') : '<i class="cd bk" data-k="x"></i>'}</span></div><div class="msg"><h2>${o ? o.k ? `${xf(o.x)}, on continue ?` : 'La suivante ?' : l ? l.w ? `Encaissé à ${xf(l.x)}` : 'Raté !' : 'Plus haut ou plus bas ?'}</h2>${l ? `<span class="out ${l.w ? 'up' : 'dn'}" data-k="${l.i}">${sg(l.w - l.b)}</span>` : ''}</div>
        ${o ? `<div class="updn"><button type="button" class="btn gold" data-a="up" ${r === 0 ? 'disabled' : ''}>▲ Plus haut<small>${r === 0 ? 'trop facile' : `${pc(13 - r)} %, ${xf(R.hiloX(o.x, r, true))}`}</small></button><button type="button" class="btn red" data-a="down" ${r === 12 ? 'disabled' : ''}>▼ Plus bas<small>${r === 12 ? 'trop facile' : `${pc(r + 1)} %, ${xf(R.hiloX(o.x, r, false))}`}</small></button></div><button type="button" class="cash" data-a="cash" ${o.k ? '' : 'disabled'}>Encaisser <b>${o.k ? fmt(Math.floor(o.b * o.x + 1e-6)) : ''}</b></button>` : V.closing ? closed : `${coins()}<div class="row">${B('deal', `Jouer ${stake()}`, 'red xl', p.chips ? '' : 'disabled')}</div>`}${watchers('hilo')}`;
    },
    slots() {
      const p = me(), pay = R.REEL;
      return `<div class="machine"><div class="reels" id="reels" data-keep></div><div class="msg"><h2 id="sres" data-keep>Tente ta chance</h2></div></div>${V.closing ? '<p class="note">Le casino ferme, plus de nouvelles mises.</p>' : `${coins()}<div class="row">${B('spin', `Lancer pour ${coin === 'all' ? 'tapis' : fmt(coin)}`, 'red xl', p.chips ? '' : 'disabled')}</div>`}
        <div class="pays">${pay.map((x, i) => `<span>${Scene.SYM[i].repeat(3)}<b>×${x[2]}</b></span>`).reverse().join('')}<span>${Scene.SYM[0].repeat(2)}<b>×2</b></span></div>
        <div class="oth">${V.players.filter(q => q.at === 'slots' && q.id !== C.id).map(q => `<div class="ob" data-k="${q.id}"><span>${tk(q, 'sm')} ${esc(q.name)}</span>${q.last ? `<span class="mini">${q.last.r.map(i => Scene.SYM[i]).join('')}</span>` : ''}</div>`).join('')}</div>`;
    },
  };
  let bombs = 3;
  const watchers = g => `<div class="oth">${V.players.filter(q => q.at === g && q.id !== C.id).map(q => { const o = q[g], l = q[g === 'mines' ? 'lm' : 'lh']; return `<div class="ob ${!o && l ? l.w ? 'ok' : 'ko' : ''}" data-k="${q.id}"><span>${tk(q, 'sm')} ${esc(q.name)}</span><b>${o ? `${xf(o.x)} · mise ${fmt(o.b)}` : l ? sg(l.w - l.b) : 'regarde'}</b></div>`; }).join('')}</div>`;
  function poker(g) {
    const t = T(g), hand = ['hand', 'run', 'show'].includes(t.ph), mob = innerWidth < 700, S = t.seats.slice(); t.order.forEach(i => { if (!S.includes(i)) S.push(i); }); const k = Math.max(0, S.indexOf(C.id)), seats = [...S.slice(k), ...S.slice(0, k)], n = Math.max(seats.length, 2);
    const hole = C[g] && C[g].r === t.round ? C[g].c : null, h = t.h[C.id], my = t.ph === 'hand' && t.turn === C.id && h, bets = hand ? t.order.reduce((a, i) => a + (t.ph === 'hand' ? t.h[i].bet : 0), 0) : 0;
    const spots = seats.map((id, j) => {
      const a = Math.PI / 2 + j / n * Math.PI * 2, rx = mob ? 39 : 43, ry = mob ? 41 : 39, x = 50 + Math.cos(a) * rx, y = 50 + Math.sin(a) * ry, p = P(id), q = t.h[id], sh = t.show && t.show[id], cs = q && hand ? id === C.id && hole ? hole : q.c || (q.fold ? null : [null, null]) : null, w = sh && sh.net > 0;
      return `<div class="ps ${id === C.id ? 'me' : ''} ${t.turn === id ? 'turn' : ''} ${q && q.fold ? 'fold' : ''} ${w ? 'win' : ''}" data-k="${id}" style="left:${x}%;top:${y}%"><span class="cards">${cs ? cs.map((c, i) => cd(c, t.round + '-' + i)).join('') : ''}</span><span class="pl">${tk(p, 'sm')}<span><b>${esc(p.name)}</b><small>${q && hand ? q.all && !q.st ? 'Tapis' : fmt(q.st) : fmt(p.chips)}</small></span>${t.btn === id && hand ? '<i class="btnd" title="Donneur">D</i>' : ''}</span><em class="did">${w ? `${sg(sh.net)}${sh.n ? ' · ' + sh.n : ''}` : sh && sh.n ? sh.n : q ? q.did : 'Attend'}</em>${t.turn === id ? '<span class="tb" data-tb="' + g + '"></span>' : ''}</div>${q && q.bet && t.ph === 'hand' ? `<span class="pb" data-k="b${id}" style="left:${50 + Math.cos(a) * rx * .52}%;top:${50 + Math.sin(a) * ry * (mob ? .58 : .5) + (mob ? Math.abs(Math.cos(a)) * 13 : 0)}%">${fmt(q.bet)}</span>` : `<span class="pb no" data-k="n${id}"></span>`}`;
    }).join('');
    let ctl = '';
    if (my) {
      const call = Math.min(h.st, t.cur - h.bet), max = h.bet + h.st, min = Math.min(max, t.cur + t.minr), key = t.round + '/' + t.board.length + '/' + t.cur; if (rkey !== key) { rkey = key; rv = min; } rv = Math.max(min, Math.min(max, rv));
      const others = t.order.some(i => i !== C.id && !t.h[i].fold && !t.h[i].all), can = max > t.cur && others, pot = t.pot, pre = [['Mini', min], ['½ pot', t.cur + Math.round((pot + call) / 2)], ['Pot', t.cur + pot + call], ['Tapis', max]];
      ctl = `<div class="row big">${B('fold', 'Se coucher', 'line')}${B('call', call > 0 ? `Suivre ${fmt(call)}${call === h.st ? ' (tapis)' : ''}` : 'Parole', 'gold')}${can ? B('raise', rv === max ? `Tapis ${fmt(max)}` : `${t.cur ? 'Relancer à' : 'Miser'} ${fmt(rv)}`, 'red') : ''}</div>${can && min < max ? `<div class="row rs"><input type="range" id="rng" aria-label="Montant de la relance" min="${min}" max="${max}" step="1" value="${rv}">${pre.map(([l, v]) => B('rv', l, 'line sm', `data-v="${Math.max(min, Math.min(max, v))}"`)).join('')}</div>` : ''}`;
    }
    const on = t.seats.filter(i => P(i).on && P(i).chips > 0).length, best = hole && h && !h.fold && t.board.length ? R.best([...hole, ...t.board]).n : '';
    const msg = t.ph === 'wait' ? on < 2 ? 'Il faut au moins 2 joueurs assis' : 'Nouvelle main dans un instant' : t.ph === 'show' ? Object.keys(t.show).filter(i => t.show[i].net > 0).map(nm).join(' et ') + (Object.values(t.show).filter(x => x.net > 0).length > 1 ? ' gagnent' : ' gagne') : t.ph === 'run' ? 'Tapis ! On déroule les cartes' : my ? 'À toi de parler' : `${nm(t.turn)} réfléchit`;
    return `<div class="ptable ${g}"><div class="oval"></div><div class="mid"><span class="cards board">${[0, 1, 2, 3, 4].map(i => t.board[i] == null ? '<i class="cd ghost" data-k="g' + i + '"></i>' : cd(t.board[i], t.round + 'b')).join('')}</span><span class="pot">${hand ? `Pot ${fmt(t.pot)}<small>Blindes ${fmt(t.bb / 2)} / ${fmt(t.bb)}</small>` : ''}</span></div>${spots}</div><div class="msg"><h2>${t.ph === 'show' && !Object.values(t.show).some(x => x.net > 0) ? 'Égalité, pot partagé' : msg}</h2>${best && t.ph !== 'show' ? `<span class="tot">Tu as : <b>${best}</b></span>` : ''}</div>${ctl}${!h && hand ? '<p class="note">Tu joues à la prochaine main.</p>' : ''}`;
  }

  /* ---------- salle ---------- */
  const status = g => {
    if (['slots', 'plinko', 'mines', 'hilo'].includes(g)) return 'Joue quand tu veux'; const t = T(g); if (!t) return ''; if (g === 'duel') return t.live.length ? 'Duel en cours !' : t.offers.length ? `${nm(t.offers[0].by)} défie pour ${fmt(t.offers[0].v)}` : 'Défie quelqu’un';
    if (g === 'pot' && t.ph === 'bet') { const n = Object.values(t.b).reduce((a, x) => a + x.m, 0); if (n) return `${fmt(n)} au pot${t.left != null ? ', <span class="tm in" data-t="pot"></span>' : ''}`; }
    if (PK(g)) return t.ph === 'wait' ? t.seats.length ? `${t.seats.length} assis, il manque du monde` : 'Table libre' : `Main en cours, pot ${fmt(t.pot)}`;
    if (t.ph === 'bet') return t.left != null ? `Mises ouvertes, <span class="tm in" data-t="${g}"></span>` : 'Fais la première mise';
    return { horses: { race: 'Course en cours', res: 'Arrivée !' }, roulette: { spin: 'Rien ne va plus', res: `Le ${t.n} est sorti` }, crash: { fly: 'Elle monte…', res: 'Elle a explosé' }, bj: { play: 'Ça joue', dealer: 'La banque joue', res: 'Résultats' }, dice: { roll: 'Les dés roulent', res: 'Résultat' }, pot: { spin: 'La roue tourne', res: `${t.w ? nm(t.w) : ''} rafle tout` } }[g][t.ph];
  };
  const hall = () => `${broke()}<div class="hall">${ORDER.map(g => { const l = V.players.filter(p => p.at === g), b = T(g) && T(g).b && T(g).ph !== 'res' ? sum(T(g).b[C.id]) : 0; return `<button type="button" class="tile t-${g}" data-a="go" data-v="${g}"><span class="art">${Scene.ART[g]}</span><span class="pq"><b>${NAME[g]}</b><small>${status(g)}</small></span><span class="ppl">${l.slice(0, 8).map(p => tk(p, 'sm')).join('')}</span>${b ? `<em class="stk">${fmt(b)}</em>` : ''}</button>`; }).join('')}</div>`;
  const opt = (k, v, t, on) => `<label><input type="radio" name="${k}" value="${v}" ${on ? 'checked' : ''} ${isHost ? '' : 'disabled'}><span>${t}</span></label>`;
  const lobby = () => { const on = V.players.filter(p => p.on), c = V.cfg; return `<section class="paper"><h1>Le Tapis</h1><p>${on.length < 2 ? 'Envoie le lien dans la voc pour faire venir tes potes.' : isHost ? 'Ouvre quand vous êtes prêts. On peut aussi arriver en cours de soirée.' : 'L’hôte va ouvrir le casino.'}</p><div class="guests">${V.players.map(p => `<span data-k="${p.id}">${tk(p)}<b>${esc(p.name)}</b></span>`).join('')}</div>
    <fieldset><legend>Durée de la soirée</legend><div class="opts">${[[15, '15 min'], [30, '30 min'], [45, '45 min'], [60, '1 h'], [0, 'Sans fin']].map(([v, l]) => opt('time', v, l, c.time === v)).join('')}</div></fieldset><fieldset><legend>Jetons de départ</legend><div class="opts">${[500, 1000, 5000].map(v => opt('start', v, fmt(v), c.start === v)).join('')}</div></fieldset>
    <div class="row">${isHost ? B('start', 'Ouvrir le casino', 'red xl') : ''}${B('copy', 'Copier le lien', isHost ? 'ink' : 'red')}</div><p class="note">Faux jetons, aucun argent réel. Le plus riche à la fermeture gagne.</p></section>`; };
  const rank = () => V.players.slice().sort((a, b) => b.net - a.net);
  function end() {
    const l = rank(), mx = (f) => l.filter(p => f(p)).sort((a, b) => f(b) - f(a))[0], big = mx(p => p.big && p.big.v), flop = mx(p => p.flop && p.flop.v), debt = mx(p => p.loans), play = mx(p => p.plays), aw = (t, p, d) => p ? `<li>${tk(p)}<span><b>${t}</b>${esc(p.name)}, ${d}</span></li>` : '';
    return `<section class="finale"><h1>${esc(l[0].name)} fait sauter la banque</h1><div class="podium">${[1, 0, 2].map(i => l[i] ? `<div class="pd p${i}">${tk(l[i], 'lg')}<b>${esc(l[i].name)}</b><span>${fmt(l[i].net)}</span><i>${i + 1}</i></div>` : '').join('')}</div><div class="paper"><ul class="aw">${aw('Le gros coup', big, big && `+${fmt(big.big.v)} ${big.big.g}`)}${aw('La grosse claque', flop, flop && `−${fmt(flop.flop.v)} ${flop.flop.g}`)}${aw('Le chouchou du patron', debt, debt && `${debt.loans} emprunt${debt.loans > 1 ? 's' : ''}`)}${aw('L’accro', play, play && `${play.plays} parties`)}</ul><ol class="rk">${l.map(p => `<li>${tk(p, 'sm')}<b>${esc(p.name)}</b><span>${fmt(p.net)}</span></li>`).join('')}</ol><div class="row">${isHost ? B('lobby', 'Refaire une soirée', 'red xl') : '<p>L’hôte peut relancer une soirée.</p>'}</div></div></section>`;
  }

  const stack = () => ['p1', 'p2'].reduce((a, g) => { const h = T(g).h[C.id]; return a + (h && ['hand', 'run'].includes(T(g).ph) ? h.st : 0); }, 0);
  const EMO = ['😂', '🔥', '😭', '🤡', '💸', '🙏'];
  function draw() {
    if (!net || stopped) return;
    if (!V || !C) { document.body.className = 'out'; put(app, `<section class="paper"><h1>Le Tapis</h1><p id="wt">On cherche l’hôte de la table ${esc(code)}…</p></section>`); return; }
    const g = me().at, inn = V.phase === 'hall'; document.body.className = `ph-${V.phase} ${g ? 'at g-' + g : ''} ${sheet ? 'sheet' : ''}`;
    put(app, V.phase === 'lobby' ? lobby() : V.phase === 'end' ? end() : g ? `<section class="tbl" data-k="${g}"><div class="th">${B('hall', 'Salle', 'line bk')}<h1>${NAME[g]}</h1><span class="ppl">${V.players.filter(p => p.at === g).slice(0, 8).map(p => tk(p, 'sm')).join('')}</span></div><div data-k="br">${broke()}</div>${VIEW[g]()}<details data-k="r"><summary>Règles</summary><p>${RULE[g]}</p></details></section>` : hall());
    put(top, `<span class="logo">Le Tapis</span>${inn ? `<span class="pill">${V.closing ? 'Fermeture' : V.left != null ? '<b id="cl"></b>' : 'Ouvert'}</span>` : ''}<span class="sp"></span>${inn ? `<span class="wal" title="Tes jetons"><b>${fmt(me().chips + stack())}</b>${me().debt ? `<small>dette ${fmt(me().debt)}</small>` : ''}</span>` : ''}${inn ? `<button type="button" class="pill mob" data-a="sheet" aria-expanded="${sheet}">Scores</button>` : ''}<button type="button" class="pill" data-a="copy" title="Copier le lien"><span class="lb">Code</span><b>${code}</b></button><button type="button" class="pill" data-a="mute" aria-pressed="${!Snd.mute}">Son ${Snd.mute ? 'off' : 'on'}</button>`);
    put(side, !inn ? '' : `<h2>Classement</h2><ol class="rk">${rank().map(p => `<li class="${p.id === C.id ? 'me' : ''} ${p.on ? '' : 'off'}">${tk(p, 'sm')}<b>${esc(p.name)}<small>${p.on ? p.at ? NAME[p.at] : 'Dans la salle' : 'Déconnecté'}</small></b><span>${fmt(p.net)}</span></li>`).join('')}</ol><h2>Ça se raconte</h2><ul class="feed">${V.feed.slice().reverse().map(f => `<li data-k="${f.i}" class="${f.hot ? 'hot' : ''}"><b>${esc(f.n)}</b> ${esc(f.m)}</li>`).join('') || '<li>Rien pour l’instant.</li>'}</ul><div class="emo" role="group" aria-label="Réactions">${EMO.map(e => `<button type="button" data-a="emo" data-v="${e}">${e}</button>`).join('')}</div>${isHost ? `<details data-k="h"><summary>Options de l’hôte</summary><div class="row">${B('finish', V.closing ? 'Arrêter net' : 'Fermer le casino', 'line sm')}</div><label class="gv">Jetons à donner<input type="text" id="gift" inputmode="numeric" maxlength="9" value="100000"></label><div class="row">${V.players.map(p => B('give', `Donner à ${esc(p.name)}`, 'gold sm', `data-v="${p.id}"`)).join('')}</div><div class="row">${V.players.filter(p => !p.host).map(p => B('kick', `Retirer ${esc(p.name)}`, 'line sm', `data-v="${p.id}"`)).join('')}</div></details>` : ''}`);
    if (g === 'slots') reel(); if (g === 'dice') dice(); if (g !== 'mines') delete seen2.mines; if (g !== 'hilo') delete seen2.hilo; clock();
  }

  /* ---------- effets ---------- */
  function burst(n, big) { if (Scene.calm || document.hidden) return; for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.className = 'fchip'; e.style.setProperty('--c', COL[i % 6]); fx.append(e); const x = innerWidth * (.5 + (Math.random() - .5) * .3), y = innerHeight * .55, dx = (Math.random() - .5) * innerWidth * (big ? 1 : .6), up = 120 + Math.random() * (big ? 420 : 240); e.animate([{ transform: `translate(${x}px,${y}px) scale(.4)` }, { transform: `translate(${x + dx * .5}px,${y - up}px) rotate(300deg)`, offset: .4, easing: 'ease-in' }, { transform: `translate(${x + dx}px,${innerHeight + 40}px) rotate(900deg)` }], { duration: 1300 + Math.random() * 900, easing: 'ease-out', delay: Math.random() * 200, fill: 'backwards' }).onfinish = () => e.remove(); } }
  function emoFx({ f, k }) { if (!EMO.includes(k) || !P(f).id || document.hidden || !V) return; const e = document.createElement('span'); e.className = 'femo'; e.innerHTML = `${k}<small>${nm(f)}</small>`; e.style.left = 6 + Math.random() * 70 + '%'; fx.append(e); Snd.play('pop'); setTimeout(() => e.remove(), 2600); }
  function won(n, stake) { if (n > 0) { const b = n >= Math.max(500, stake * 5); Snd.play(b ? 'big' : 'win'); burst(b ? 46 : 14, b); } else if (n < 0) Snd.play('lose'); }
  let spinning = false;
  function reel() {
    const box = $('#reels'), l = me().last; if (!box) return; if (!box.firstChild) { reels = l ? l.n : 0; box.innerHTML = [0, 1, 2].map(i => `<div class="reel"><div class="strip"><span>${Scene.SYM[l ? l.r[i] : 5]}</span></div></div>`).join(''); }
    if (!l || l.n === reels) return; reels = l.n; spinning = true; $('#sres').textContent = 'Ça tourne…'; $('#sres').className = '';
    const done = $$('.strip').map((s, i) => { const N = 14 + i * 6, old = s.lastElementChild.innerHTML; s.innerHTML = `<span>${old}</span>` + Array.from({ length: N }, (_, j) => `<span>${Scene.SYM[j === N - 1 ? l.r[i] : Math.floor(Math.random() * 6)]}</span>`).join(''); const a = s.animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${N / (N + 1) * 100}%)` }], { duration: Scene.calm ? 1 : 800 + i * 420, easing: 'cubic-bezier(.2,.7,.25,1.04)', fill: 'forwards' }); return a.finished.then(() => { s.innerHTML = `<span>${Scene.SYM[l.r[i]]}</span>`; a.cancel(); Snd.play('reel'); }); });
    Promise.all(done).then(() => { spinning = false; const r = $('#sres'); if (!r) return; const n = l.w - l.b; r.textContent = l.w ? `Gagné ! ${sg(n)}` : `Perdu, ${sg(n)}`; r.className = l.w ? 'up' : 'dn'; won(n, l.b); draw(); }).catch(() => { spinning = false; });
  }
  // Dés en 3D : chaque face a son orientation.
  const DR = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] }; let turns = 0;
  function dice() {
    const box = $('#dice'), t = T('dice'); if (!box) return; const fresh = !box.firstChild; if (fresh) box.innerHTML = [0, 1, 2].map(() => `<div class="die"><div class="cube">${[1, 2, 3, 4, 5, 6].map(n => `<span class="f${n}">${Scene.die(n)}</span>`).join('')}</div></div>`).join('');
    const d = t.d || [5, 3, 6], k = t.round + (t.d ? 'd' : ''); if (!fresh && (box.dataset.r === k || !t.d)) return; box.dataset.r = k; const roll = t.ph === 'roll' && !Scene.calm; if (roll) turns += 3;
    $$('.cube').forEach((c, i) => { const [x, y] = DR[d[i]]; c.style.transition = roll ? `transform ${2.4 + i * .5}s cubic-bezier(.15,.6,.25,1)` : 'none'; if (roll) c.offsetWidth; c.style.transform = `rotateX(${x + turns * 360}deg) rotateY(${y + turns * (i % 2 ? -360 : 360)}deg)`; if (roll) setTimeout(() => Snd.play('hoof'), 2100 + i * 480); });
  }
  const balls = new Map();
  function drops(c, w, h) {
    const now = Date.now(); V.players.forEach(p => (p.balls || []).forEach(b => { if (!balls.has(b.i + '/' + p.id)) balls.set(b.i + '/' + p.id, { w: b.w, x: b.x, b: b.b, p: p.id, s: last - b.el }); }));
    const l = []; balls.forEach((b, k) => { b.e = now - b.s; if (b.e > 6000) return balls.delete(k); if (b.e > 2750 && !b.done) { b.done = 1; if (b.p === C.id && b.e < 4000) { const n = Math.floor(b.b * b.x + 1e-6) - b.b, r = $('#pres'); if (r) { r.textContent = `×${String(b.x).replace('.', ',')} : ${n ? sg(n) : 'mise rendue'}`; r.className = n > 0 ? 'up' : n < 0 ? 'dn' : ''; } if (b.x >= 2) won(n, b.b); else Snd.play('pop'); } } const q = Math.floor(b.e / 229); if (q !== b.q && b.e < 2750) { b.q = q; if (b.p === C.id) Snd.play('tick'); } if (b.e < 3200) l.push(b); });
    Scene.plinko(c, w, h, l, R.PLINKO, i => COL[i % 16]);
  }
  let cv0 = '';
  function frame() {
    requestAnimationFrame(frame); if (!V || !C || V.phase !== 'hall' || document.hidden) return; const g = me().at, c = $('#cv');
    if (g === 'crash') { const m = T('crash').ph === 'fly' ? '×' + R.mult(el('crash')).toFixed(2).replace('.', ',') : ''; const x = $('#mx'), y = $('#cx'); if (x) x.textContent = m; if (y) y.textContent = fmt(pile(C.id, 'crash', 'm') * R.mult(el('crash'))); }
    if (!c || !['horses', 'roulette', 'crash', 'pot', 'plinko'].includes(g)) return; const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); if (g === 'plinko') return drops(x, w, h); const t = T(g), e = el(g); if (g === 'pot') return Scene.pot(x, w, h, t, e, i => COL[i % 16], i => P(i).name);
    if (g === 'horses') { Scene.race(x, w, h, t, e); const q = Math.floor(e / 300); if (t.ph === 'race' && q !== cv0) { cv0 = q; Snd.play('hoof'); } } else if (g === 'roulette') Scene.wheel(x, w, h, t, e); else Scene.crash(x, w, h, t, e, R.SPEED, i => P(i).name);
  }

  /* ---------- réseau ---------- */
  function ticker(fn) { try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),250)']))); w.onmessage = fn; } catch (e) { setInterval(fn, 250); } }
  const hash = o => { const s = JSON.stringify(o); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
  const kicked = new Set(), emoAt = {}, sent = {};
  async function host(name, o) {
    isHost = true; tok = o ? o.tok : Net.token(); net = await Net.connect(o && o.code, ['h'], (t, m) => onHost(m)); code = net.code;
    eng = new Engine({ saved: o && o.s, onchange: push }); eng.join(tok, name, true); enter(name); push();
  }
  async function join(name, c, t) {
    code = c; tok = t || Net.token(); net = await Net.connect(code, ['s', 'p/' + tok], (tp, m) => tp !== 's' ? onCard(m) : m.fx ? V && C && emoFx(m.fx) : onState(m)); enter(name); last = Date.now(); hello();
  }
  function enter(name) {
    ls.setItem('lt-name', name); ss.setItem('lt', JSON.stringify({ code, tok, name, host: isHost })); history.replaceState(null, '', '#' + code); let n = 0;
    ticker(() => { if (stopped) return; n++; if (isHost) { eng.tick(); if (n % 12 === 0) net.send('s', eng.view()); } else if (n % (V && C && !PK(me().at) ? 12 : 5) === 0) hello(); if (V && C && V.phase === 'hall' && me().at === 'bj' && T('bj').ph === 'dealer') draw(); clock(); }); draw();
  }
  const hello = () => net.send('h', { t: tok, a: 'ping', n: ls.getItem('lt-name'), c: C ? hash(C) : 0 });
  let q = 0, qt = 0;
  function push() { if (q) return; q = 1; queueMicrotask(() => { ss.setItem('lt-eng', JSON.stringify(eng.s)); C = eng.card(tok); onState(eng.view()); q = 0; }); if (!qt) qt = setTimeout(flush, 110); }
  function flush() { qt = 0; if (stopped) return; net.send('s', eng.view()); eng.s.players.forEach(p => { if (p.host) return; const c = eng.card(p.tok), h = hash(c); if (sent[p.tok] !== h) { sent[p.tok] = h; net.send('p/' + p.tok, c); } }); }
  function emo(t, k) { const p = eng.byTok(t), now = Date.now(); if (!p || !EMO.includes(k) || now - (emoAt[t] || 0) < 500) return; emoAt[t] = now; const f = { f: p.id, k }; net.send('s', { fx: f }); emoFx(f); }
  function onHost(m) {
    if (!m || typeof m.t !== 'string' || m.t === tok || kicked.has(m.t)) return;
    if (!eng.byTok(m.t)) { if (m.a !== 'ping') return; if (!eng.join(m.t, m.n, false)) { net.send('p/' + m.t, { full: true }); return; } }
    if (m.a === 'emo') return emo(m.t, m.k); eng.act(m.t, m); if (m.a === 'ping') { const c = eng.card(m.t); if (c && m.c !== hash(c)) net.send('p/' + m.t, c); }
  }
  function send(a, v, k) {
    if (!isHost) return net.send('h', { t: tok, a, v, k }); if (a === 'emo') return emo(tok, k);
    if (a === 'kick') { const p = eng.get(v); if (p) { kicked.add(p.tok); net.send('p/' + p.tok, { kicked: true }); } } eng.act(tok, { a, v, k });
  }
  function onState(s) {
    if (V && s.seq < V.seq && last > Date.now() - 9000) return; last = Date.now(); const old = V; V = s; endAt = s.left == null ? 0 : last + s.left;
    const od = (s.T.duel || {}).old || [], o0 = old && old.T.duel && old.T.duel.old[0]; if (C && old && old.phase === 'hall') od.filter(o => o.i !== (o0 && o0.i) && !old.T.duel.old.some(x => x.i === o.i)).forEach(o => { if (o.w === C.id || o.l === C.id) { const n = o.w === C.id ? o.v : -o.v; won(n, o.v); toast(`Duel : ${sg(n)}`); } });
    for (const g in s.T) { if (g === 'duel') continue; const t = s.T[g], k = t.round + t.ph + (t.turn || '') + (t.board ? t.board.length : ''), st = last - t.el; if (seen[g] !== k || Math.abs(st - start[g]) > 900) start[g] = st; ends[g] = t.left == null ? 0 : last + t.left; if (old && C && seen[g] !== k && old.phase === 'hall') event(g, t, old.T[g]); seen[g] = k; }
    if (old && C && s.phase === 'hall') { const a = (old.players.find(p => p.id === C.id) || {}).at, b = me().at; if (a && !b && last - asked > 2500) toast('Trop longtemps sans jouer : tu as quitté la table.', 4000); const f = s.feed[s.feed.length - 1]; if (f && f.i > fid) { if (fid && f.hot && f.id !== C.id) toast(`${f.n} ${f.m}`, 3600); fid = f.i; } }
    if (old && old.phase !== s.phase) { sheet = false; scrollTo(0, 0); if (s.phase === 'end') { Snd.play('big'); setTimeout(() => burst(60, true), 900); } if (s.phase === 'hall') { fid = 0; Snd.play('horn'); } }
    draw();
  }
  // Sons et résultats au changement d'étape d'une table.
  function event(g, t, o) {
    const at = me().at === g, w = t.win && t.win[C.id];
    if (HOUSE.includes(g) && t.ph === 'res' && w != null) { const st = sum(t.b[C.id]); prev[g] = Object.assign({}, t.b[C.id]); if (at) won(w, st); else { toast(`${NAME[g]} : ${sg(w)}`); if (w > 0) Snd.play('win'); } }
    if (PK(g)) { if (t.turn === C.id && (!o || o.turn !== C.id)) { Snd.play('turn'); if (!at) return; } if (at && t.ph === 'show' && t.show[C.id]) { const n = t.show[C.id].net; if (n) won(n, t.h[C.id].tot); } else if (at && (!o || o.board.length !== t.board.length || o.round !== t.round)) Snd.play('card'); }
    if (!at) return; if (g === 'horses' && t.ph === 'race') Snd.play('horn'); if (g === 'dice' && t.ph === 'roll') Snd.play('reel'); if (g === 'crash' && t.ph === 'res') Snd.play('boom'); if (g === 'bj' && ['play', 'dealer'].includes(t.ph)) Snd.play('card');
  }
  function onCard(c) {
    if (!c) return; if (c.kicked || c.full) { stopped = true; net.close(); ss.removeItem('lt'); document.body.className = 'out'; put(side, ''); put(top, ''); put(app, `<section class="paper"><h1>${c.full ? 'C’est complet' : 'Dehors !'}</h1><p>${c.full ? 'Il y a déjà 16 joueurs.' : 'L’hôte t’a retiré de la partie.'}</p></section>`); return; }
    C = c; if (V) draw();
  }
  let beep;
  function clock() {
    const now = Date.now(); $$('[data-t]').forEach(e => { const l = Math.max(0, Math.ceil((ends[e.dataset.t] - now) / 1000)), s = l + ' s'; if (e.textContent !== s) e.textContent = s; e.classList.toggle('hot', l <= 5); if (e.dataset.t === (V && C && me().at) && l <= 3 && l && beep !== l) Snd.play('tick'); beep = l; });
    $$('[data-tb]').forEach(e => { e.style.transform = `scaleX(${Math.max(0, Math.min(1, (ends[e.dataset.tb] - now) / 30000))})`; });
    if ($('#cl') && endAt) { const l = Math.max(0, Math.ceil((endAt - now) / 1000)); $('#cl').textContent = `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`; }
    const gone = now - last > 12000; if ($('#wt') && gone) $('#wt').textContent = 'Pas de réponse. Vérifie le code, ou demande à l’hôte de garder sa page ouverte.'; else if (V && net && !stopped) { const m = !net.client.connected ? 'Connexion perdue, on réessaie…' : !isHost && gone ? 'L’hôte ne répond plus. On attend son retour.' : ''; if (m) toast(m); }
  }

  function home(err = '') {
    const c = location.hash.slice(1).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5), has = c.length === 5; document.body.className = 'out'; memo.clear();
    const J = `<div class="row nw"><input type="text" id="code" maxlength="5" placeholder="CODE" aria-label="Code du casino" value="${c}" autocomplete="off"><button class="btn ${has ? 'red' : 'ink'}" name="j">Rejoindre</button></div>`, H = `<button class="btn ${has ? 'ink' : 'red'} xl" name="h">Ouvrir un casino</button>`;
    app.innerHTML = `<section class="paper"><h1>Le Tapis</h1><p>Chevaux, poker, roulette, cagnotte, duels, plinko… 12 jeux dans un casino entre potes, à jouer en vocal.</p><form id="hf"><label for="name">Ton pseudo</label><input type="text" id="name" maxlength="14" value="${esc(ls.getItem('lt-name') || '')}" autocomplete="off">${has ? J + H : H + J}<p id="err" role="alert">${esc(err)}</p></form><p class="note">Faux jetons, aucun argent réel.</p></section>`;
    $('#hf').onsubmit = async e => {
      e.preventDefault(); if (busy) return; Snd.unlock(); const name = $('#name').value.trim(), b = e.submitter && e.submitter.name || (has ? 'j' : 'h'), cc = $('#code').value.toUpperCase().trim(), say = m => $('#err').textContent = m;
      if (!name) { say('Mets un pseudo.'); return $('#name').focus(); } if (b === 'j' && !(cc.length === 5 && [...cc].every(x => Net.AB.includes(x)))) return say('Le code fait 5 lettres (jamais de I, L ou O).');
      busy = true; say('Connexion…'); ls.setItem('lt-name', name); try { b === 'j' ? await join(name, cc) : await host(name); } catch (x) { isHost = false; net = null; say('Impossible de joindre le relais. Vérifie ta connexion et réessaie.'); } busy = false;
    };
  }

  /* ---------- actions ---------- */
  addEventListener('pointerdown', () => Snd.unlock());
  const setAuto = () => { const v = parseFloat(String(auto).replace(',', '.')); send('auto', v || 0); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a, v = b.dataset.v;
    if (a === 'copy') { const u = location.origin + location.pathname + '#' + code; navigator.clipboard.writeText(u).then(() => toast('Lien copié, colle-le dans Discord'), () => prompt('Copie ce lien :', u)); }
    else if (a === 'mute') { Snd.mute = !Snd.mute; ls.setItem('lt-mute', Snd.mute ? 1 : 0); draw(); }
    else if (a === 'sheet') { sheet = !sheet; draw(); }
    else if (a === 'go' || a === 'hall') { const g = a === 'go' ? v : null, h = me().at && T(me().at) && T(me().at).h && T(me().at).h[C.id]; if (!g && PK(me().at) && T(me().at).ph === 'hand' && h && !h.fold && !confirm('Quitter la table te couche. Tu pars quand même ?')) return; asked = Date.now(); send('go', g); scrollTo(0, 0); }
    else if (a === 'coin') { coin = v === 'all' ? v : +v; Snd.play('chip'); draw(); }
    else if (a === 'bet') { const x = coin === 'all' ? 'all' : Math.min(coin, me().chips); if (!me().chips) return toast('Tu n’as plus de jetons.'); if (me().at === 'crash') setAuto(); Snd.play('chip'); send('bet', x, v); }
    else if (a === 'again') { const g = me().at; for (const k in prev[g]) send('bet', prev[g][k], k); if (g === 'crash') setAuto(); Snd.play('chip'); }
    else if (a === 'spin') { if (!spinning) send('spin', coin === 'all' ? 'all' : Math.min(coin, me().chips)); }
    else if (a === 'bombs') { bombs = +v; draw(); }
    else if (a === 'deal' || a === 'drop') { Snd.play('chip'); send(a, coin === 'all' ? 'all' : Math.min(coin, me().chips), a === 'deal' && me().at === 'mines' ? bombs : undefined); }
    else if (a === 'dig') { Snd.play('pop'); send('dig', +v); }
    else if (a === 'offer') { Snd.play('chip'); send('offer', coin === 'all' ? 'all' : Math.min(coin, me().chips), v); }
    else if (a === 'take') { Snd.play('chip'); send('take', +v); }
    else if (a === 'rv') { rv = +v; const r = $('#rng'); if (r) r.value = rv; draw(); }
    else if (a === 'raise') { send('raise', rv); Snd.play('chip'); }
    else if (a === 'emo') send('emo', null, v);
    else if (a === 'kick') { if (confirm(`Retirer ${P(v).name} ?`)) send('kick', +v); }
    else if (a === 'give') { const n = parseInt($('#gift').value.replace(/\D/g, ''), 10); if (!(n >= 1 && n <= 1e6)) return toast('Mets un montant entre 1 et 1 000 000.'); Snd.play('chip'); send('give', +v, n); }
    else if (a === 'finish') { if (confirm(V.closing ? 'Arrêter tout de suite ? Les mises en cours sont rendues.' : 'Fermer le casino et passer au podium ?')) send('finish'); }
    else { if (['hit', 'fold', 'double', 'up', 'down'].includes(a)) Snd.play('card'); if (['call', 'cash', 'loan'].includes(a)) Snd.play('chip'); send(a); }
  });
  document.addEventListener('input', e => { if (e.target.id === 'rng') { rv = +e.target.value; draw(); } if (e.target.id === 'auto') auto = e.target.value; });
  document.addEventListener('change', e => { const i = e.target; if (i.id === 'auto') setAuto(); if (isHost && i.closest('.opts')) send('cfg', +i.value, i.name); });
  addEventListener('resize', () => draw());
  addEventListener('beforeunload', e => { if (isHost && V && !stopped && V.players.length > 1) e.preventDefault(); });
  requestAnimationFrame(frame);
  (async () => {
    let o = null; try { o = JSON.parse(ss.getItem('lt')); } catch (e) {}
    if (o && (!location.hash || location.hash === '#' + o.code)) { document.body.className = 'out'; app.innerHTML = '<section class="paper"><h1>Le Tapis</h1><p>Retour au casino…</p></section>'; try { if (o.host) await host(o.name, { code: o.code, tok: o.tok, s: JSON.parse(ss.getItem('lt-eng')) }); else await join(o.name, o.code, o.tok); return; } catch (e) { isHost = false; net = null; return home('La reconnexion a échoué. Réessaie.'); } }
    home();
  })();
})();
