// Dessins, animations et sons.
(function (root) {
  const TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hsh = (s, i) => { let x = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
  const SILK = [['#e2492f', '#fff'], ['#f3b61f', '#2b0f26'], ['#2c6fd1', '#fff'], ['#fff6e3', '#2b0f26'], ['#8d3fb4', '#fff'], ['#1c1b22', '#fff']];
  const COAT = [['#7a4526', '#3b1f12'], ['#4a2c1c', '#1d100a'], ['#a8683a', '#e8cf9f'], ['#c9c3ba', '#8d857a'], ['#2f2523', '#120d0c'], ['#93552b', '#4c2814']];

  /* ---------- chevaux ---------- */
  function horse(g, x, y, s, ph, i, run) {
    const [c, m] = COAT[i], [silk, ink] = SILK[i], b = run ? Math.sin(ph) * 3 : 0; g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(20,40,10,.28)'; g.beginPath(); g.ellipse(2 * s, 1 * s, 34 * s, 4 * s, 0, 0, TAU); g.fill(); g.scale(s, s); g.translate(0, -b - (run ? 3 : 0)); g.lineCap = g.lineJoin = 'round';
    const leg = (hx, hy, o, back, dark) => {
      const a = run ? Math.sin(ph + o) * .95 : back ? .08 : -.04, k = run ? Math.max(0, Math.cos(ph + o)) * 1.25 : 0, x1 = hx + Math.sin(a) * 15, y1 = hy + Math.cos(a) * 15, a2 = a - k * (back ? .9 : 1) + (back && run ? .1 : 0), x2 = x1 + Math.sin(a2) * 15, y2 = y1 + Math.cos(a2) * 15;
      g.strokeStyle = dark ? m : c; g.lineWidth = 6.5; g.beginPath(); g.moveTo(hx, hy); g.lineTo(x1, y1); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = '#17100d'; g.lineWidth = 4.6; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 + 2, y2 + .4); g.stroke();
    };
    leg(-17, -29, .5, 1, 1); leg(16, -29, 2.7, 0, 1);
    const w = run ? Math.sin(ph * .9) * 4 : 0; g.strokeStyle = m; g.lineWidth = 6; g.beginPath(); g.moveTo(-25, -41); g.bezierCurveTo(-36, run ? -48 : -44, -40, -38 + w, run ? -52 : -34, (run ? -36 : -18) + w); g.stroke();
    g.fillStyle = c; g.beginPath(); g.moveTo(-27, -37); g.bezierCurveTo(-28, -50, -12, -49, 0, -46); g.bezierCurveTo(10, -46, 15, -50, 21, -58); g.lineTo(30, -68); g.bezierCurveTo(34, -72, 38, -69, 41, -64); g.lineTo(50, -55); g.bezierCurveTo(52, -51, 48, -48, 44, -50); g.lineTo(36, -53); g.bezierCurveTo(31, -47, 29, -40, 25, -33); g.bezierCurveTo(20, -24, 10, -25, 0, -26); g.bezierCurveTo(-12, -24, -26, -24, -27, -37); g.fill();
    g.beginPath(); g.moveTo(31, -67); g.lineTo(31, -76); g.lineTo(36, -69); g.fill();
    g.strokeStyle = m; g.lineWidth = 4.5; g.beginPath(); g.moveTo(31, -70); g.quadraticCurveTo(20, -64, 13, -50); g.stroke(); g.fillStyle = '#120c0a'; g.beginPath(); g.arc(38, -62, 1.5, 0, TAU); g.fill();
    leg(-20, -29, 0, 1); leg(19, -29, 2.1, 0);
    g.fillStyle = silk; g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.beginPath(); g.roundRect(-11, -46, 17, 16, 3); g.fill(); g.stroke(); g.fillStyle = ink; g.font = '800 13px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, -2.5, -37.5);
    const j = run ? Math.sin(ph + 1) * 1.6 : 0; g.translate(0, j); g.strokeStyle = '#fbf4e6'; g.lineWidth = 6; g.beginPath(); g.moveTo(-3, -53); g.lineTo(7, -49); g.lineTo(4, -41); g.stroke(); g.strokeStyle = silk; g.lineWidth = 10; g.beginPath(); g.moveTo(-3, -56); g.lineTo(run ? 9 : 2, run ? -64 : -69); g.stroke(); g.lineWidth = 4.5; g.beginPath(); g.moveTo(run ? 8 : 2, -62); g.lineTo(20, -57); g.stroke();
    const hx = run ? 15 : 4, hy = run ? -71 : -79; g.fillStyle = '#d9a37c'; g.beginPath(); g.arc(hx, hy, 4.6, 0, TAU); g.fill(); g.fillStyle = silk; g.beginPath(); g.arc(hx, hy - 1.5, 5.4, Math.PI, 0); g.lineTo(hx + 9, hy - 1); g.fill(); g.restore();
  }
  // Position de chaque cheval (0 départ, 1 arrivée). L'ordre d'arrivée vient de l'hôte.
  function racePos(t, i) {
    const r = t.order.indexOf(i), T = 10.3 + r * .27 + hsh(t.seed, r) * .2;
    return e => { if (e <= 0) return 0; const u = e / T; if (u >= 1) return 1 + (u - 1) * .8; const a = k => hsh(t.seed, 10 + i * 5 + k) * 2 - 1; return u + a(1) * .055 * Math.sin(Math.PI * u) + a(2) * .036 * Math.sin(2 * Math.PI * u) + a(3) * .024 * Math.sin(3 * Math.PI * u); };
  }
  function race(g, W, H, t, el) {
    const run = t.ph === 'race' || t.ph === 'res', e = t.ph === 'race' ? el / 1000 : t.ph === 'res' ? 13 + el / 1000 : 0, now = performance.now() / 1000, s = clamp(H / 330, .62, 1.15), D = 4200 * s;
    const p = SILK.map((_, i) => run ? racePos(t, i)(e) : 0), lead = Math.max(...p), pack = p.reduce((a, b) => a + b) / 6, cam = clamp((lead * .65 + pack * .35) * D, 0, D * 1.02) - W * (run ? .5 : .3), X = q => q * D - cam;
    const hz = H * .4; g.fillStyle = '#f6cf8b'; g.fillRect(0, 0, W, hz); g.fillStyle = '#fbe3b0'; g.beginPath(); g.arc(W * .78, hz * .5, hz * .24, 0, TAU); g.fill();
    // tribunes et public
    const tw = 420 * s, off = ((cam * .45) % tw + tw) % tw; for (let k = -1; k < W / tw + 1; k++) {
      const x = k * tw - off; g.fillStyle = '#7d2b3f'; g.beginPath(); g.moveTo(x + 20 * s, hz); g.lineTo(x + 20 * s, hz - 62 * s); g.lineTo(x + 300 * s, hz - 62 * s); g.lineTo(x + 300 * s, hz); g.fill(); g.fillStyle = '#fff1d6'; g.beginPath(); g.moveTo(x + 5 * s, hz - 60 * s); g.lineTo(x + 40 * s, hz - 84 * s); g.lineTo(x + 280 * s, hz - 84 * s); g.lineTo(x + 315 * s, hz - 60 * s); g.fill();
      for (let q = 0; q < 54; q++) { g.fillStyle = ['#f3b61f', '#fff1d6', '#e2492f', '#8fc7c0', '#2b0f26'][q * 7 % 5]; const jump = run && t.ph === 'race' ? Math.abs(Math.sin(now * 7 + q)) * 4 * s : 0; g.beginPath(); g.arc(x + (34 + q % 18 * 15) * s, hz - (12 + (q / 18 | 0) * 16) * s - jump, 4.4 * s, 0, TAU); g.fill(); }
      g.fillStyle = '#3f6b35'; g.beginPath(); g.arc(x + 350 * s, hz - 16 * s, 24 * s, 0, TAU); g.arc(x + 385 * s, hz - 10 * s, 18 * s, 0, TAU); g.fill();
    }
    g.fillStyle = '#4f8a3d'; g.fillRect(0, hz, W, H - hz); g.fillStyle = '#5a9946'; const st = 130 * s, so = ((cam % (st * 2)) + st * 2) % (st * 2); for (let x = -so; x < W; x += st * 2) { g.beginPath(); g.moveTo(x + 14 * s, hz); g.lineTo(x + 14 * s + st, hz); g.lineTo(x + st - 10 * s, H); g.lineTo(x - 10 * s, H); g.fill(); }
    const rail = (y, k) => { const d = 64 * s * k, o = ((cam * k) % d + d) % d; g.strokeStyle = '#fffaf0'; g.lineWidth = 4 * s * k; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); for (let x = -o; x < W + d; x += d) { g.moveTo(x, y); g.lineTo(x, y + 15 * s * k); } g.stroke(); }; rail(hz + 2, .9);
    const post = (q, lab) => { const x = X(q); if (x < -80 || x > W + 80) return; const cs = 9 * s; for (let y = hz + 14 * s, r = 0; y < H; y += cs, r++) for (let c = 0; c < 2; c++) { g.fillStyle = (r + c) % 2 ? '#fff' : '#1c1b22'; g.fillRect(x + c * cs, y, cs, cs); } g.fillStyle = '#e2492f'; g.fillRect(x - 2 * s, hz - 70 * s, 5 * s, 86 * s); g.beginPath(); g.roundRect(x - 48 * s, hz - 92 * s, 100 * s, 28 * s, 5 * s); g.fill(); g.fillStyle = '#fff1d6'; g.font = `${17 * s}px Shrikhand,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lab, x + 2 * s, hz - 77 * s); }; post(1, 'Arrivée');
    const ln = (H - hz) / 6.6; p.map((q, i) => i).forEach(i => { const y = hz + ln * (i + 1.05), sp = run && !(t.ph === 'res' && el > 5000); horse(g, X(p[i]) - 40 * s, y, s * (.72 + i * .045), now * 15 + i * 1.3, i, sp && !calm); if (sp) for (let k = 0; k < 3; k++) { const a = (now * 3 + k / 3 + i * .2) % 1; g.fillStyle = `rgba(230,222,180,${.5 * (1 - a)})`; g.beginPath(); g.arc(X(p[i]) - (66 + a * 34) * s, y - a * 10 * s, (2 + a * 5) * s, 0, TAU); g.fill(); } });
    if (run) { const o = t.ph === 'res' ? t.order : p.map((q, i) => i).sort((a, b) => p[b] - p[a]); g.fillStyle = 'rgba(43,15,38,.86)'; g.beginPath(); g.roundRect(8, 8, 6 * 25 + 11, 32, 16); g.fill(); o.forEach((i, r) => { const x = 26 + r * 25; g.fillStyle = SILK[i][0]; g.beginPath(); g.arc(x, 24, r ? 10 : 12, 0, TAU); g.fill(); g.fillStyle = SILK[i][1]; g.font = '800 12px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, x, 24.5); }); }
  }

  /* ---------- roulette ---------- */
  const WH = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26], REDS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
  let wc, wr;
  function wheelImg(R) {
    if (wc && wr === R) return wc; wr = R; const d = devicePixelRatio || 1; wc = document.createElement('canvas'); wc.width = wc.height = R * 2 * d; const g = wc.getContext('2d'); g.scale(d, d); g.translate(R, R);
    WH.forEach((n, i) => { const a = (i - .5) / 37 * TAU - Math.PI / 2, b = a + TAU / 37; g.fillStyle = !n ? '#2f8f5b' : REDS.includes(n) ? '#d63a2a' : '#1c1b22'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * .84, a, b); g.fill(); g.save(); g.rotate(i / 37 * TAU); g.fillStyle = '#fff6e3'; g.font = `800 ${R * .085}px Figtree,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 0, -R * .765); g.restore(); });
    g.strokeStyle = '#e8c06a'; g.lineWidth = R * .012; for (let i = 0; i < 37; i++) { const a = (i - .5) / 37 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * R * .5, Math.sin(a) * R * .5); g.lineTo(Math.cos(a) * R * .84, Math.sin(a) * R * .84); g.stroke(); } g.beginPath(); g.arc(0, 0, R * .69, 0, TAU); g.stroke();
    g.fillStyle = '#6d3417'; g.beginPath(); g.arc(0, 0, R * .5, 0, TAU); g.fill(); g.fillStyle = '#87451f'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * .48, i / 8 * TAU, (i + .5) / 8 * TAU); g.fill(); }
    g.strokeStyle = '#e8c06a'; g.lineWidth = R * .05; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R * .26, Math.sin(a) * R * .26); g.stroke(); g.fillStyle = '#f6dc9c'; g.beginPath(); g.arc(Math.cos(a) * R * .27, Math.sin(a) * R * .27, R * .05, 0, TAU); g.fill(); } g.beginPath(); g.arc(0, 0, R * .1, 0, TAU); g.fill(); return wc;
  }
  let lastP = -1;
  function wheel(g, W, H, t, el) {
    const R = Math.min(W, H) / 2 - 6, now = performance.now() / 1000, cx = W / 2, cy = H / 2, w = now * .35; g.save(); g.translate(cx, cy);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(0, 6, R, 0, TAU); g.fill(); g.fillStyle = '#4b2110'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.fillStyle = '#7b3d1b'; g.beginPath(); g.arc(0, 0, R * .97, 0, TAU); g.fill(); g.fillStyle = '#5a2912'; g.beginPath(); g.arc(0, 0, R * .88, 0, TAU); g.fill();
    g.fillStyle = '#e8c06a'; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * TAU + .2); g.translate(0, -R * .925); g.rotate(i % 2 ? .8 : 0); g.beginPath(); g.moveTo(0, -R * .035); g.lineTo(R * .014, 0); g.lineTo(0, R * .035); g.lineTo(-R * .014, 0); g.fill(); g.restore(); }
    g.save(); g.rotate(w); g.drawImage(wheelImg(Math.round(R)), -R, -R, R * 2, R * 2); g.restore();
    if (t.n != null) {
      const u = t.ph === 'spin' ? clamp(el / 7000, 0, 1) : 1, left = (1 - u) ** 2.1, a = w + WH.indexOf(t.n) / 37 * TAU - Math.PI / 2 - left * TAU * 7, dr = clamp((u - .62) / .38, 0, 1), bn = dr < 1 ? Math.abs(Math.sin(dr * Math.PI * 3.5)) * .09 * (1 - dr) : 0, r = R * (.92 - .33 * dr * dr * (3 - 2 * dr) + bn), px = Math.floor(left * 7 * 12);
      if (px !== lastP && u < 1) { lastP = px; Snd.play('tick'); } g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(Math.cos(a) * r + 2, Math.sin(a) * r + 3, R * .036, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, R * .036, 0, TAU); g.fill();
      if (t.ph === 'res') { g.fillStyle = !t.n ? '#2f8f5b' : REDS.includes(t.n) ? '#d63a2a' : '#1c1b22'; g.strokeStyle = '#fff1d6'; g.lineWidth = R * .03; g.beginPath(); g.arc(0, 0, R * .36, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fff1d6'; g.font = `${R * .4}px Shrikhand,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t.n, 0, R * .02); }
    }
    g.restore();
  }

  /* ---------- fusée ---------- */
  function crash(g, W, H, t, el, S, names) {
    const now = performance.now() / 1000, fly = t.ph === 'fly', end = t.ph === 'res', e = fly ? el / 1000 : end ? Math.log(t.x) / S : 0, m = Math.exp(S * e); g.fillStyle = '#101a4a'; g.fillRect(0, 0, W, H); g.fillStyle = '#1b2a6b'; g.beginPath(); g.ellipse(W * .5, H * 1.25, W * .9, H * .6, 0, 0, TAU); g.fill();
    for (let i = 0; i < 70; i++) { const sp = fly ? now * (14 + hsh(3, i) * 40) : now * 2, x = ((hsh(1, i) * W - sp) % W + W) % W, y = (hsh(2, i) * H + sp * .6) % H; g.fillStyle = `rgba(255,241,214,${.25 + hsh(4, i) * .6})`; g.fillRect(x, y, 1 + hsh(5, i) * 2, 1 + hsh(5, i) * 2); }
    const px = 34, py = H - 28, mw = W - px - Math.min(90, W * .2), mh = H - 28 - Math.min(80, H * .3), TX = Math.max(7, e), MY = Math.max(2, m), at = q => [px + q / TX * mw, py - (Math.exp(S * q) - 1) / (MY - 1) * mh];
    if (!fly && !end) { rocket(g, px + 26, py - 10, -Math.PI / 2, 1, 0, now); return; }
    g.beginPath(); g.moveTo(px, py); for (let i = 1; i <= 50; i++) g.lineTo(...at(e * i / 50)); const [x, y] = at(e); g.strokeStyle = end ? '#e2492f' : '#f3b61f'; g.lineWidth = 5; g.lineCap = 'round'; g.stroke(); g.lineTo(x, py); g.closePath(); g.fillStyle = end ? 'rgba(226,73,47,.22)' : 'rgba(243,182,31,.2)'; g.fill();
    let k = 0; for (const i in t.out || {}) { const [a, b] = at(Math.log(t.out[i]) / S); g.fillStyle = '#8ce0b0'; g.beginPath(); g.arc(a, b, 6, 0, TAU); g.fill(); g.font = '700 12px Figtree,sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(names(i), a - 9, b - 8 - (k++ % 2) * 13); }
    if (end) { const q = Math.min(1, el / 900); for (let i = 0; i < 26; i++) { const a = hsh(8, i) * TAU, d = q * (30 + hsh(9, i) * 80); g.fillStyle = ['#e2492f', '#f3b61f', '#fff1d6'][i % 3]; g.globalAlpha = 1 - q; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 9 * (1 - q) + 1, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    else { const [x0, y0] = at(Math.max(0, e - .25)), sh = calm ? 0 : Math.min(2.5, m / 4); rocket(g, x + (Math.random() - .5) * sh, y + (Math.random() - .5) * sh, e < .1 ? -Math.PI / 2 : Math.atan2(y - y0, x - x0), 1, 1, now); }
  }
  function rocket(g, x, y, a, s, on, now) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); if (on) { const f = 20 + Math.sin(now * 50) * 6; g.fillStyle = '#f3b61f'; g.beginPath(); g.moveTo(-15, -7); g.lineTo(-15 - f, 0); g.lineTo(-15, 7); g.fill(); g.fillStyle = '#fff1d6'; g.beginPath(); g.moveTo(-15, -4); g.lineTo(-15 - f * .5, 0); g.lineTo(-15, 4); g.fill(); }
    g.fillStyle = '#e2492f'; g.beginPath(); g.moveTo(-15, -8); g.lineTo(-22, -17); g.lineTo(-2, -9); g.moveTo(-15, 8); g.lineTo(-22, 17); g.lineTo(-2, 9); g.fill(); g.fillStyle = '#fff1d6'; g.beginPath(); g.moveTo(-16, -8); g.quadraticCurveTo(12, -15, 27, 0); g.quadraticCurveTo(12, 15, -16, 8); g.fill(); g.fillStyle = '#e2492f'; g.beginPath(); g.moveTo(14, -7.6); g.quadraticCurveTo(22, -4, 27, 0); g.quadraticCurveTo(22, 4, 14, 7.6); g.fill(); g.fillStyle = '#2c6fd1'; g.beginPath(); g.arc(3, 0, 4.6, 0, TAU); g.fill(); g.restore();
  }

  /* ---------- tables vues de dessus ---------- */
  const seat = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#e0a530"/><circle cx="${x}" cy="${y}" r="6.5" fill="#b87a1d"/>`, crd = (x, y, r, c = '#fff6e3') => `<rect x="${x}" y="${y}" width="13" height="18" rx="2" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`, chip = (x, y, c) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}"/><circle cx="${x}" cy="${y}" r="5" fill="none" stroke="#fff6e3" stroke-width="2.4" stroke-dasharray="2.6 2.6"/>`;
  const svg = (w, h, b) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${b}</svg>`;
  const pok = c => svg(220, 150, [[60, 14], [110, 10], [160, 14], [205, 75], [160, 136], [110, 140], [60, 136], [15, 75]].map(p => seat(...p)).join('') + `<rect x="22" y="22" width="176" height="106" rx="53" fill="#54270f"/><rect x="31" y="31" width="158" height="88" rx="44" fill="${c}"/><rect x="42" y="42" width="136" height="66" rx="33" fill="none" stroke="#fff1d6" stroke-opacity=".35" stroke-width="2"/>${[74, 89, 104, 119, 134].map((x, i) => crd(x, 62, 0, i < 3 ? '#fff6e3' : '#e2492f')).join('')}${chip(98, 96, '#e2492f')}${chip(110, 98, '#f3b61f')}${chip(122, 95, '#2c6fd1')}`);
  const ART = {
    horses: svg(460, 150, `<rect x="10" y="12" width="440" height="126" rx="63" fill="#c98f4a"/><rect x="14" y="16" width="432" height="118" rx="59" fill="none" stroke="#fffaf0" stroke-width="4"/><rect x="60" y="52" width="340" height="46" rx="23" fill="#4f8a3d" stroke="#fffaf0" stroke-width="4"/><path d="M230 98v36" stroke="#fff" stroke-width="7" stroke-dasharray="5 5"/>${SILK.map((c, i) => `<g><ellipse rx="13" ry="5.5" fill="${COAT[i][0]}"/><circle cx="2" r="5" fill="${c[0]}"/><animateMotion dur="${9 + i * .8}s" begin="-${i * 1.4}s" repeatCount="indefinite" rotate="auto" path="M73 ${25 + i * 3.6}H387A${50 - i * 3.6} ${50 - i * 3.6} 0 0 1 387 ${125 - i * 3.6}H73A${50 - i * 3.6} ${50 - i * 3.6} 0 0 1 73 ${25 + i * 3.6}"/></g>`).join('')}`),
    roulette: svg(220, 150, `<rect x="8" y="16" width="204" height="118" rx="22" fill="#54270f"/><rect x="16" y="24" width="188" height="102" rx="16" fill="#8f2137"/><g transform="translate(66 75)"><g class="rot"><circle r="42" fill="#6d3417"/>${WH.map((n, i) => `<path d="M0 0L${Math.cos(i / 37 * TAU) * 37} ${Math.sin(i / 37 * TAU) * 37}A37 37 0 0 1 ${Math.cos((i + 1) / 37 * TAU) * 37} ${Math.sin((i + 1) / 37 * TAU) * 37}" fill="${!n ? '#2f8f5b' : REDS.includes(n) ? '#e2492f' : '#1c1b22'}"/>`).join('')}<circle r="21" fill="#e0a530"/><circle r="6" fill="#54270f"/><circle cx="29" r="3.4" fill="#fff"/></g></g>${[0, 1, 2, 3, 4].map(i => [0, 1, 2].map(j => `<rect x="${118 + i * 16}" y="${42 + j * 22}" width="14" height="20" fill="${(i + j) % 2 ? '#1c1b22' : '#e2492f'}"/>`).join('')).join('')}${chip(142, 74, '#f3b61f')}${chip(174, 96, '#2c6fd1')}`),
    crash: svg(220, 150, `<rect x="8" y="16" width="204" height="118" rx="22" fill="#54270f"/><rect x="16" y="24" width="188" height="102" rx="16" fill="#101a4a"/>${Array.from({ length: 22 }, (_, i) => `<circle cx="${24 + hsh(1, i) * 172}" cy="${32 + hsh(2, i) * 86}" r="1.3" fill="#fff1d6"/>`).join('')}<path d="M30 114Q120 110 160 56" fill="none" stroke="#f3b61f" stroke-width="5" stroke-linecap="round"/><g transform="translate(166 47) rotate(-55)"><g class="bob"><path d="M-14-8L-21-16-2-9M-14 8L-21 16-2 9" fill="#e2492f"/><path d="M-16-8Q12-15 27 0 12 15-16 8" fill="#fff1d6"/><circle cx="3" r="4.6" fill="#2c6fd1"/><path d="M-16-5L-28 0-16 5" fill="#f3b61f"/></g></g>`),
    bj: svg(220, 150, [[34, 104], [70, 131], [110, 140], [150, 131], [186, 104]].map(p => seat(...p)).join('') + `<path d="M14 18H206A96 108 0 0 1 14 18" fill="#54270f"/><path d="M25 26H195A85 93 0 0 1 25 26" fill="#1f7a55"/><path d="M48 44Q110 104 172 44" fill="none" stroke="#fff1d6" stroke-opacity=".45" stroke-width="2"/>${crd(96, 32, 0)}${crd(112, 32, 0, '#e2492f')}${crd(66, 72, 24)}${crd(78, 72, 30)}${crd(136, 80, -26)}${crd(148, 78, -20)}${chip(110, 98, '#f3b61f')}`),
    p1: pok('#1d5f8a'), p2: pok('#5b3a94'),
    slots: svg(220, 150, [30, 90, 150].map((x, i) => `<g transform="translate(${x} 22)"><rect width="42" height="106" rx="9" fill="${['#e2492f', '#e0a530', '#1f7a55'][i]}"/><rect x="5" y="22" width="32" height="30" rx="3" fill="#fff6e3"/><text x="21" y="44" text-anchor="middle" font-family="Shrikhand" font-size="19" fill="#d63a2a">7</text><circle cx="21" cy="11" r="5" fill="#fff1d6" class="blk" style="animation-delay:-${i * .4}s"/><rect x="7" y="62" width="28" height="8" rx="2" fill="#2b0f26"/><rect x="42" y="28" width="7" height="4" fill="#c9c3ba"/><circle cx="50" cy="26" r="5" fill="#fff1d6"/></g>`).join('')),
  };
  const s40 = b => `<svg viewBox="0 0 40 40" aria-hidden="true">${b}</svg>`;
  const SYM = [
    s40('<path d="M14 26Q16 12 28 6M26 27Q28 14 28 6" stroke="#3f6b35" stroke-width="2.6" fill="none"/><path d="M28 6q8-2 9 5-7 2-9-5" fill="#4f8a3d"/><circle cx="12" cy="28" r="8" fill="#d63a2a"/><circle cx="27" cy="30" r="8" fill="#d63a2a"/><circle cx="9.500" cy="25" r="2" fill="#ffb3a3"/><circle cx="24.500" cy="27" r="2" fill="#ffb3a3"/>'),
    s40('<path d="M5 21q4-3 5-6 9-9 20 0 1 3 5 5-4 3-5 6-9 9-20 0-1-3-5-5" fill="#f6cc2b"/><path d="M13 16q5-5 11-3" stroke="#fff3b0" stroke-width="2.600" fill="none" stroke-linecap="round"/>'),
    s40('<path d="M10 34h6q-7-22 4-22t4 22h6q9-30-10-30T10 34" fill="#7d8aa0"/><g fill="#2b3243"><circle cx="11.500" cy="24" r="1.500"/><circle cx="13" cy="14.500" r="1.500"/><circle cx="20" cy="8.500" r="1.500"/><circle cx="27" cy="14.500" r="1.500"/><circle cx="28.500" cy="24" r="1.500"/></g>'),
    s40('<path d="M20 4q10 2 10 14 0 8 5 11H5q5-3 5-11Q10 6 20 4" fill="#e0a530"/><rect x="5" y="28" width="30" height="4" rx="2" fill="#b87a1d"/><circle cx="20" cy="34.500" r="3.500" fill="#8a5710"/><path d="M14 20q0-8 4-11" stroke="#ffe6a6" stroke-width="2.600" fill="none" stroke-linecap="round"/>'),
    s40('<path d="M11 7h18l8 10-17 18L3 17z" fill="#4db6d6"/><path d="M11 7l3 10 6 18 6-18 3-10-9 10zM3 17h34" fill="none" stroke="#d9f5ff" stroke-width="1.600"/>'),
    s40('<path d="M8 6h25v6Q22 20 20 35h-9q1-13 12-21H15v4H8z" fill="#d63a2a" stroke="#f6cc2b" stroke-width="2.400" stroke-linejoin="round"/>'),
  ];

  /* ---------- sons ---------- */
  let ac; const Snd = {
    mute: false, unlock() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} },
    tone(f, t, d, v = .1, ty = 'sine', f2) { const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t; o.type = ty; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d); },
    noise(t, d, v, f) { const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / c.length); const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = f; s.buffer = b; g.gain.value = v; s.connect(q).connect(g).connect(ac.destination); s.start(ac.currentTime + t); },
    play(k) {
      if (this.mute || !ac || ac.state !== 'running' || document.hidden && k !== 'turn') return; const T = (...a) => this.tone(...a), N = (...a) => this.noise(...a);
      ({ chip() { T(2300, 0, .05, .06, 'triangle'); T(3100, .04, .07, .05, 'triangle'); }, card() { N(0, .09, .25, 2600); }, tick() { T(1500, 0, .03, .035, 'square'); }, win() { [523, 659, 784, 1047].forEach((f, i) => T(f, i * .09, .28, .09, 'triangle')); }, big() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { T(f, i * .08, .4, .1, 'triangle'); T(f * 2, i * .08 + .5, .3, .04); }); }, lose() { T(330, 0, .22, .08, 'triangle', 250); T(240, .18, .4, .08, 'triangle', 150); }, turn() { T(880, 0, .16, .1); T(1175, .14, .3, .1); }, boom() { N(0, .7, .8, 160); T(120, 0, .6, .2, 'sawtooth', 35); }, hoof() { N(0, .04, .22, 320); N(.09, .04, .17, 380); N(.18, .05, .22, 300); }, horn() { [392, 523, 659, 784, 659, 784].forEach((f, i) => T(f, i * .11, .14, .07, 'square')); }, reel() { T(420, 0, .05, .06, 'square'); }, pop() { T(500, 0, .09, .07, 'sine', 900); } })[k]();
    },
  };
  root.Scene = { race, wheel, crash, ART, SYM, SILK, calm, racePos }; root.Snd = Snd;
})(this);
