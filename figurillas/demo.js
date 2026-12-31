/* Interactive demo of "Explainable Visual Similarity Retrieval of Mesoamerican Archaeological Figurines
   Using Self-Supervised Vision Transformers". Plain scripts, no dependencies: it also works from file://. */
(function () {
  'use strict';
  const D = window.FIG, R = window.PAPER, N = D.w.length, K = D.k, G = 37, P2 = G * G, U = D.threshold, PER_FILE = 10;
  const html = document.documentElement, $ = s => document.querySelector(s), all = (s, e) => Array.from((e || document).querySelectorAll(s));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', VAL = {};
  for (let i = 0; i < 64; i++) VAL[AB[i]] = i;

  /* ------------------------------------------------------------ text */
  const STYLE = {
    smiling: ['Smiling faces', 'Caritas sonrientes'], remojadas: ['Remojadas', 'Remojadas'], chupicuaro: ['Chupícuaro', 'Chupícuaro'],
    colima: ['Colima', 'Colima'], jaina: ['Jaina', 'Jaina'], teotihuacan: ['Teotihuacan', 'Teotihuacan'], tlatilco: ['Tlatilco', 'Tlatilco'],
    xochitecatl: ['Xochitécatl', 'Xochitécatl'], mezcala: ['Mezcala', 'Mezcala']
  };
  const T = {
    en: {
      query: i => `<b>Query</b>, piece ${i}`, result: (k, i) => `<b>Result ${k} of ${K}</b>, piece ${i}`, piece: i => `Piece ${i}`, alt: i => `Photograph of piece ${i}, segmented`,
      cosine: 'cosine', share: (n, p) => `${n} <small>${p} %</small>`, frac: (f, p) => `f = ${f}, higher than in ${p} % of the reference pairs`,
      above: 'Above the threshold: a pair to examine more closely. It does not prove a common origin.', below: 'Below the threshold: two pieces can look alike without sharing their arrangement.',
      few: 'With fewer than 30 correspondences the fraction is unstable.', curve: `The curve shows the reference pairs; the dashed line marks ${U}, which only 5 % of them exceed.`, refs: 'reference pairs', all: 'All', central: 'Selection', paper: 'Examples of the paper', more: n => `Show more (${n} left)`,
      fail: 'The correspondences could not be loaded.', copied: 'Copied', chance: 'chance', seg: ['Unsegmented', 'U²-Netp', 'IS-Net', 'BiRefNet'], queries: n => `${n} queries`, times: 'times the share expected by chance',
      neigh: 'neighbors in the index', axisf: 'fraction of spatially consistent correspondences, f', det: 'detection', sgm: 'segmentation', input: l => `input of ${l} px`, ms: 'median inference time (ms)', examples: 'Examples', lines: 'Lines', play: 'Play the video abstract', title: 'Explainable retrieval of Mesoamerican figurines'
    },
    es: {
      query: i => `<b>Consulta</b>, pieza ${i}`, result: (k, i) => `<b>Resultado ${k} de ${K}</b>, pieza ${i}`, piece: i => `Pieza ${i}`, alt: i => `Fotografía de la pieza ${i}, segmentada`,
      cosine: 'coseno', share: (n, p) => `${n} <small>${p} %</small>`, frac: (f, p) => `f = ${f}, mayor que en el ${p} % de los pares de referencia`,
      above: 'Por encima del umbral: un par que conviene examinar más de cerca. No prueba un origen común.', below: 'Por debajo del umbral: dos piezas pueden parecerse sin compartir la disposición.',
      few: 'Con menos de 30 correspondencias, la fracción es inestable.', curve: `La curva muestra los pares de referencia; la línea discontinua marca ${U}, que solo supera el 5 % de ellos.`, refs: 'pares de referencia', all: 'Todas', central: 'Selección', paper: 'Ejemplos del artículo', more: n => `Mostrar más (quedan ${n})`,
      fail: 'No se pudieron cargar las correspondencias.', copied: 'Copiado', chance: 'azar', seg: ['Sin segmentar', 'U²-Netp', 'IS-Net', 'BiRefNet'], queries: n => `${n} consultas`, times: 'veces la proporción esperada por azar',
      neigh: 'vecinos del índice', axisf: 'fracción de correspondencias consistentes, f', det: 'detección', sgm: 'segmentación', input: l => `entrada de ${l} px`, ms: 'mediana del tiempo de inferencia (ms)', examples: 'Ejemplos', lines: 'Líneas', play: 'Reproducir el resumen en video', title: 'Recuperación explicable de figurillas mesoamericanas'
    }
  };
  const L = () => (html.lang === 'es' ? 1 : 0), t = (k, ...a) => { const v = T[html.lang === 'es' ? 'es' : 'en'][k]; return typeof v === 'function' ? v(...a) : v; };
  const styles = i => D.styles.filter((_, k) => D.style[i - 1] >> k & 1).map(k => STYLE[k][L()]);
  const src = i => `img/pieces/${String(i).padStart(4, '0')}.webp`, name = i => [t('piece', i)].concat(styles(i)).join(', ');
  const thumb = i => { const s = D.sheet[i - 1], c = D.cell[i - 1]; return `background-image:url(img/thumbs/${s}.webp);background-position:${(c % 10) / 9 * 100}% ${Math.floor(c / 10) / 12 * 100}%`; };

  /* ------------------------------------------------------------ correspondences, ten queries per file */
  const loaded = {}, pending = {};
  D.load = o => { for (const i in o) loaded[i] = o[i]; };
  function pairs(q) {
    if (loaded[q]) return Promise.resolve(loaded[q]);
    const f = Math.floor((q - 1) / PER_FILE);
    if (!pending[f]) pending[f] = new Promise((ok, bad) => { const s = document.createElement('script'); s.src = `data/pairs-${String(f).padStart(2, '0')}.js`; s.onload = ok; s.onerror = () => { delete pending[f]; bad(new Error(s.src)); }; document.head.append(s); });
    return pending[f].then(() => loaded[q]);
  }
  function decode(q, k) {
    const n = D.n[q - 1], s = loaded[q], out = []; let o = 0;
    for (let j = 0; j < k; j++) o += 4 * n[j];
    for (let e = o + 4 * n[k]; o < e; o += 4) {
      const a = VAL[s[o]] * 64 + VAL[s[o + 1]], b = VAL[s[o + 2]] * 64 + VAL[s[o + 3]], p = a % P2;
      out.push({ x1: (p % G + .5) / G, y1: (Math.floor(p / G) + .5) / G, x2: (b % G + .5) / G, y2: (Math.floor(b / G) + .5) / G, fits: a >= P2 });
    }
    return out;
  }

  /* ------------------------------------------------------------ drawing */
  function canvas(c) {
    const b = c.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1), w = Math.round(b.width * d), h = Math.round(b.height * d);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, b.width, b.height); return [g, b];
  }
  /* boxes: rectangles of the two squares relative to the canvas; grow: 0..1, how far the lines have advanced */
  function draw(c, list, A, B, o) {
    const [g] = canvas(c), grow = o.grow, near = o.near, P = list.map(p => [A.x + p.x1 * A.s, A.y + p.y1 * A.s, B.x + p.x2 * B.s, B.y + p.y2 * B.s, p.fits]);
    const line = p => { g.moveTo(p[0], p[1]); g.lineTo(p[0] + (p[2] - p[0]) * grow, p[1] + (p[3] - p[1]) * grow); };
    const group = (sel, color, width) => { g.beginPath(); sel.forEach(line); g.strokeStyle = color; g.lineWidth = width; g.stroke(); };
    const ends = (sel, color, r) => { g.fillStyle = color; sel.forEach(p => { g.beginPath(); g.arc(p[0], p[1], r, 0, 7); if (grow === 1) { g.moveTo(p[2] + r, p[3]); g.arc(p[2], p[3], r, 0, 7); } g.fill(); }); };
    const yes = P.filter(p => p[4]), no = P.filter(p => !p[4]), k = A.s / 420, fade = near ? .2 : 1, r = Math.max(1.2, 2 * Math.min(1, k + .15));
    /* the lines are strong between the pieces and faint over them, so that the pieces stay visible */
    const size = c.getBoundingClientRect(), x = o.down ? 1 : 0, long = x ? size.height : size.width, u = Math.max(0, ...P.map(p => p[x])) / long, v = Math.min(long, ...P.map(p => p[x + 2])) / long, e = Math.min(.05, Math.max(0, (v - u) / 2));
    const ink = (rgb, over, mid) => { const q = x ? g.createLinearGradient(0, 0, 0, long) : g.createLinearGradient(0, 0, long, 0), w = u < v ? mid : (over + mid) / 2; q.addColorStop(0, `rgba(${rgb},${over})`); q.addColorStop(Math.max(0, Math.min(u, v) - e), `rgba(${rgb},${over})`); q.addColorStop((u + v) / 2, `rgba(${rgb},${w})`); if (u < v) { q.addColorStop(u + e, `rgba(${rgb},${mid})`); q.addColorStop(v - e, `rgba(${rgb},${mid})`); } q.addColorStop(Math.min(1, Math.max(u, v) + e), `rgba(${rgb},${over})`); q.addColorStop(1, `rgba(${rgb},${over})`); return q; };
    g.lineCap = 'round';
    if (!o.only) { g.globalAlpha = fade; group(no, ink('20,18,18', .12, .45), .9); g.globalAlpha = .75 * fade; ends(no, '#141212', r * .8); }
    g.globalAlpha = fade; group(yes, ink('0,0,0', .06, .3), 2.4); group(yes, ink('255,255,255', .26, .85), 1.1); ends(yes, '#000', r + .8); ends(yes, '#fff', r);
    if (near) {
      const s = near.map(i => P[i]), h = A.s / G; g.globalAlpha = 1; group(s, '#000', 4.4); group(s, '#ffd54a', 2.4);
      s.forEach(p => { [[p[0], p[1]], [p[2], p[3]]].forEach(e => { g.lineWidth = 3.4; g.strokeStyle = '#000'; g.strokeRect(e[0] - h / 2, e[1] - h / 2, h, h); g.lineWidth = 1.8; g.strokeStyle = '#ffd54a'; g.strokeRect(e[0] - h / 2, e[1] - h / 2, h, h); }); });
    }
  }
  const boxOf = (e, b) => { const r = e.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, s: r.width }; };

  /* ------------------------------------------------------------ comparison */
  const S = { q: 0, k: 0, only: false, list: null, near: null, grow: 1 }; let turn = 0, frame = 0;
  function paint() {
    const c = $('#lines'); if (!S.list) { canvas(c); return; }
    const b = c.getBoundingClientRect(); draw(c, S.list, boxOf($('#sq'), b), boxOf($('#sr'), b), S);
  }
  function animate() {
    cancelAnimationFrame(frame); if (calm.matches) { S.grow = 1; paint(); return; }
    const t0 = performance.now(), step = now => { const x = Math.min(1, (now - t0) / 550); S.grow = 1 - Math.pow(1 - x, 3); paint(); if (x < 1) frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
  }
  const setImage = (e, i) => { e.alt = t('alt', i); if (e.dataset.i === String(i)) return Promise.resolve(); e.dataset.i = i; e.src = src(i); return e.decode ? e.decode().catch(() => {}) : Promise.resolve(); };
  function numbers() {
    const q = S.q, k = S.k, r = D.v[q - 1][k], n = D.n[q - 1][k], c = D.c[q - 1][k], f = n < 4 ? 0 : c / n, i = Math.floor(f * 1000), below = D.below[i] + (D.below[Math.min(1000, i + 1)] - D.below[i]) * (f * 1000 - i), pct = Math.min(99, Math.floor(below / 100));
    const cap = (e, h, p) => { e.innerHTML = h; const s = styles(p); if (s.length) e.append(' · ' + s.join(', ')); };
    cap($('#cq'), t('query', q), q); cap($('#cr'), t('result', k + 1, r), r); $('#iq').alt = t('alt', q); $('#ir').alt = t('alt', r);
    $('#n-cos').textContent = (D.s[q - 1][k] / 1000).toFixed(3); $('#n-all').textContent = n; $('#n-in').innerHTML = t('share', c, Math.round(100 * f));
    $('#f-line').textContent = t('frac', f.toFixed(2), pct); $('#f-curve').textContent = t('curve'); $('#f-note').textContent = n < 30 ? t('few') : t(f > U ? 'above' : 'below'); meter(f);
  }
  function meter(f) {
    const W = 300, Y = 56, H = D.hist, m = Math.max(...H), x = v => 4 + v * (W - 8), up = H.map((v, i) => `L${x((i + .5) / 50).toFixed(1)} ${(Y - v / m * 40).toFixed(1)}`).join('');
    $('#meter').innerHTML = `<path d="M${x(0)} ${Y}${up}L${x(1)} ${Y}Z" fill="#0d0d0d" fill-opacity=".32"/><path d="M${x(0)} ${Y}H${x(1)}" stroke="#0d0d0d"/><path d="M${x(U)} 8V${Y}" stroke="#0d0d0d" stroke-width="1.5" stroke-dasharray="5 3.5"/>` +
      `<text x="${x(U)}" y="71" text-anchor="middle">${U}</text><text x="${x(0)}" y="71">0</text><text x="${x(1)}" y="71" text-anchor="end">1</text>` +
      `<path d="M${x(f)} 6V${Y}" stroke="#0d0d0d" stroke-width="5"/><path d="M${x(f)} 6V${Y}" stroke="#ffd54a" stroke-width="3"/><circle cx="${x(f)}" cy="6" r="6" fill="#ffd54a" stroke="#0d0d0d"/>`;
  }
  function strip() {
    const q = S.q; $('#strip').innerHTML = D.v[q - 1].map((r, k) => `<button type="button" data-k="${k}" aria-pressed="${k === S.k}" aria-label="${t('result', k + 1, r).replace(/<\/?b>/g, '')}, ${t('cosine')} ${(D.s[q - 1][k] / 1000).toFixed(3)}"><span><img src="${src(r)}" width="${D.w[r - 1]}" height="${D.h[r - 1]}" alt=""></span>${(D.s[q - 1][k] / 1000).toFixed(3)}</button>`).join('');
  }
  function marks() {
    all('#strip button').forEach((b, k) => b.setAttribute('aria-pressed', k === S.k)); all('#wall button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === S.q));
    all('#mode button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.m === 'in') === S.only)); const r = D.v[S.q - 1][S.k];
    all('#examples button').forEach(b => { const e = D.examples[b.dataset.ex]; b.setAttribute('aria-pressed', e[0] === S.q && e[1] === r); });
  }
  function show(q, k) {
    const me = ++turn, fresh = q !== S.q, r = D.v[q - 1][k]; S.q = q; S.k = k; S.near = null; S.list = null; cancelAnimationFrame(frame); paint(); numbers(); if (fresh) strip(); marks();
    try { const h = `#${q}-${r}`; if (location.hash !== h) (fresh && me > 1 ? history.pushState : history.replaceState).call(history, null, '', h); } catch (e) { /* some browsers refuse it on file:// */ }
    Promise.all([pairs(q), setImage($('#iq'), q), setImage($('#ir'), r)]).then(() => { if (me !== turn) return; S.list = decode(q, k); animate(); }, () => { if (me === turn) $('#f-note').textContent = t('fail'); });
  }
  function fromHash() { const m = location.hash.match(/^#(\d{1,4})(?:-(\d{1,4}))?$/); if (!m || +m[1] < 1 || +m[1] > N) return null; const k = m[2] ? D.v[m[1] - 1].indexOf(+m[2]) : 0; return [+m[1], Math.max(0, k)]; }

  /* the nearest correspondences to the pointer, in either image */
  function point(e) {
    if (!S.list) return; let near = null;
    [['#sq', 'x1', 'y1'], ['#sr', 'x2', 'y2']].forEach(([s, x, y]) => {
      const b = $(s).getBoundingClientRect(), u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height; if (u < 0 || u > 1 || v < 0 || v > 1) return;
      const d = S.list.map((p, i) => [Math.hypot(p[x] - u, p[y] - v), i]).filter(p => !S.only || S.list[p[1]].fits).sort((a, c) => a[0] - c[0]); if (d.length && d[0][0] < .06) near = d.filter(p => p[0] <= Math.max(d[0][0], .035)).map(p => p[1]);
    });
    if (String(near) !== String(S.near)) { S.near = near; if (S.grow === 1) paint(); }
  }

  /* ------------------------------------------------------------ gallery */
  const F = { set: 'central', shown: 0 };
  const sets = { central: i => D.central[i - 1], all: () => 1, paper: i => D.paper[i - 1] }; D.styles.forEach((s, k) => { sets[s] = i => D.style[i - 1] >> k & 1; });
  const ids = s => { const o = []; for (let i = 1; i <= N; i++) if (sets[s](i)) o.push(i); return o; };
  const order = ['central', 'all', 'paper'].concat(D.styles.slice().sort((a, b) => ids(b).length - ids(a).length));
  function filters() { $('#filters').innerHTML = order.map(s => `<button type="button" data-s="${s}" aria-pressed="${s === F.set}">${STYLE[s] ? STYLE[s][L()] : t(s)} (${ids(s).length.toLocaleString('en')})</button>`).join(''); }
  function wall(add) {
    const W = $('#wall'), cols = getComputedStyle(W).gridTemplateColumns.split(' ').length, list = ids(F.set), page = cols * (cols < 7 ? 6 : 5); if (!add) { W.textContent = ''; F.shown = 0; }
    const to = list.length - F.shown - page < cols ? list.length : F.shown + (add ? 2 * page : page);
    W.insertAdjacentHTML('beforeend', list.slice(F.shown, to).map(i => `<button type="button" data-i="${i}" aria-pressed="${i === S.q}" aria-label="${name(i)}" style="${thumb(i)}"></button>`).join('')); F.shown = Math.min(to, list.length); left(list.length);
  }
  function left(n) { const m = $('#more'); m.hidden = F.shown >= n; m.textContent = t('more', n - F.shown); }

  /* ------------------------------------------------------------ method and results */
  function method() {
    const f = D.examples.fig3[0], k = D.v[f - 1].indexOf(D.examples.fig3[1]), pic = $('#mini-pair'), im = all('img', pic); let list = null;
    $('#mini-index').innerHTML = ids('central').filter((_, i) => i % 6 === 0).slice(0, 20).map(i => `<i style="${thumb(i)}"></i>`).join('');
    $('#mini-search').innerHTML = [0, 1, 2].map(j => `<div><img src="${src(D.v[f - 1][j])}" loading="lazy" width="${D.w[D.v[f - 1][j] - 1]}" height="${D.h[D.v[f - 1][j] - 1]}" alt="">${(D.s[f - 1][j] / 1000).toFixed(3)}</div>`).join('');
    const go = () => { if (!list) return; const c = pic.querySelector('canvas'), b = c.getBoundingClientRect(); draw(c, list, boxOf(im[0], b), boxOf(im[1], b), { grow: 1, near: null, only: true, down: true }); };
    im[0].src = src(f); im[1].src = src(D.v[f - 1][k]); pairs(f).then(() => { list = decode(f, k); go(); }, () => {}); new ResizeObserver(go).observe(pic);
  }
  const row = (label, inner, value, cls) => `<div class="row ${cls || ''}"><b>${label}</b><div class="tr">${inner}</div><u>${value}</u></div>`, axis = (ticks, note) => `<div class="ax"><span></span><div>${ticks.map(([x, s]) => `<i style="left:${x}%">${s}</i>`).join('')}</div><span></span></div>${note ? `<div class="ax"><span></span><div>${note}</div><span></span></div>` : ''}`;
  function charts() {
    const a = .25, z = .7, px = v => ((v - a) / (z - a) * 100).toFixed(2), seg = t('seg'), d3 = v => v.toFixed(3);
    $('#c-enc').innerHTML = `<div class="ax up"><span></span><div><i style="left:${px(R.chance)}%">${t('chance')} ${d3(R.chance)}</i></div><span></span></div>` + R.encoders.map(([n, ...v], j) => row(n, `<span class="mark" style="left:${px(R.chance)}%" data-tip="${t('chance')}: ${d3(R.chance)}"></span>` + v.map((p, i) => `<span class="dot" style="left:${px(p)}%;top:${26 + 16 * i}%" data-tip="${n}, ${seg[i]}: ${d3(p)}"></span>`).join(''), `${d3(Math.min(...v))}–${d3(Math.max(...v))}`, j ? 'dim' : '')).join('') + axis([[px(.3), '0.3'], [px(.4), '0.4'], [px(.5), '0.5'], [px(.6), '0.6'], [px(.7), '0.7']], 'P@1');
    const top = Math.log10(300), lx = v => (Math.log10(v) / top * 100).toFixed(2), sty = { 'Smiling faces': 'smiling' };
    $('#c-sty').innerHTML = R.styles.map(([n, q, v]) => row(`${sty[n] ? STYLE.smiling[L()] : n} <em>(${q})</em>`, `<span class="bar" style="width:${lx(v)}%" data-tip="${v} ×, ${t('queries', q)}"></span>`, `${v < 10 ? v.toFixed(1) : Math.round(v)} ×`)).join('') + axis([[0, '1'], [lx(10), '10'], [lx(100), '100']], t('times'));
    const W = Math.max(280, $('#c-spa').clientWidth), H = 190, X = v => 6 + v * (W - 12), m = Math.max(...R.reference, ...R.neighbors), Y = v => H - v / m * (H - 24), path = v => v.map((p, i) => `${i ? 'L' : 'M'}${X((i + .5) / 50).toFixed(1)} ${Y(p).toFixed(1)}`).join('');
    $('#c-spa').innerHTML = `<p class="key"><span><i style="background:#857b76"></i>${t('refs')}</span><span><i style="background:var(--wine)"></i>${t('neigh')}</span></p><svg viewBox="0 0 ${W} ${H + 48}" role="img" aria-label="${t('axisf')}"><path d="${path(R.reference)}L${X(1)} ${H}L${X(0)} ${H}Z" fill="#857b76" fill-opacity=".28"/><path d="${path(R.reference)}" fill="none" stroke="#857b76" stroke-width="2"/><path d="${path(R.neighbors)}" fill="none" stroke="var(--wine)" stroke-width="2.5"/>` +
      `<path d="M${X(0)} ${H}H${X(1)}" stroke="#b9afa8"/><path d="M${X(U)} 12V${H}" stroke="#4a4441" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${X(U) + 8}" y="24">${U}</text>${[0, .2, .4, .6, .8, 1].map(v => `<text class="t" x="${X(v)}" y="${H + 20}" text-anchor="${v === 0 ? 'start' : v === 1 ? 'end' : 'middle'}">${v}</text>`).join('')}<text class="t" x="${W / 2}" y="${H + 42}" text-anchor="middle">${t('axisf')}</text></svg>`;
    const M = 700, w = v => (v / M * 100).toFixed(2);
    $('#c-tab').innerHTML = `<p class="key"><span><i style="background:var(--ochre)"></i>${t('det')}</span><span><i style="background:var(--wine)"></i>${t('sgm')}</span></p>` + R.tablet.map(([l, d, s], i) => row(t('input', l), `<span class="bar o s" style="width:${w(d)}%" data-tip="${t('det')}: ${d} ms"></span><span class="bar" style="left:calc(${w(d)}% + 2px);width:calc(${w(s)}% - 2px)" data-tip="${t('sgm')}: ${s} ms"></span>`, `${R.total[i]} ms`)).join('') + axis([[0, '0'], [w(200), '200'], [w(400), '400'], [w(600), '600']], t('ms'));
  }

  /* ------------------------------------------------------------ events */
  function language(l) { html.lang = l; try { localStorage.setItem('figurines-lang', l); } catch (e) {} $('#examples').setAttribute('aria-label', t('examples')); $('#mode').setAttribute('aria-label', t('lines')); if ($('#play')) $('#play').setAttribute('aria-label', t('play')); document.title = t('title'); numbers(); strip(); filters(); all('#wall button').forEach(b => b.setAttribute('aria-label', name(+b.dataset.i))); left(ids(F.set).length); charts(); marks(); }
  const click = (s, sel, f) => $(s).addEventListener('click', e => { const b = e.target.closest(sel); if (b) f(b); });
  const toStage = () => { const y = $('#examples').getBoundingClientRect(); if (y.top < 0 || y.top > innerHeight * .6) $('#examples').scrollIntoView({ block: 'start' }); };
  click('#lang', 'button', () => language(html.lang === 'es' ? 'en' : 'es'));
  click('#examples', 'button', b => { const e = D.examples[b.dataset.ex]; show(e[0], D.v[e[0] - 1].indexOf(e[1])); });
  click('#strip', 'button', b => show(S.q, +b.dataset.k));
  click('#mode', 'button', b => { S.only = b.dataset.m === 'in'; S.near = null; marks(); paint(); });
  click('#swap', 'button', () => show(D.v[S.q - 1][S.k], 0));
  click('#any', 'button', () => { let i; do i = 1 + Math.floor(Math.random() * N); while (i === S.q); show(i, 0); });
  click('#filters', 'button', b => { F.set = b.dataset.s; all('#filters button').forEach(x => x.setAttribute('aria-pressed', x === b)); wall(); });
  click('#wall', 'button', b => { show(+b.dataset.i, 0); toStage(); });
  click('#more', 'button', () => { const n = F.shown; wall(true); const b = all('#wall button')[n]; if (b) b.focus({ preventScroll: true }); });
  $('#strip').addEventListener('keydown', e => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!s) return; e.preventDefault(); const k = (S.k + s + K) % K; show(S.q, k); all('#strip button')[k].focus(); });
  $('#stage').addEventListener('pointermove', point); $('#stage').addEventListener('pointerdown', point);
  $('#stage').addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { S.near = null; paint(); } });
  addEventListener('popstate', () => { const h = fromHash(); if (h && (h[0] !== S.q || h[1] !== S.k)) show(...h); });
  addEventListener('hashchange', () => { const h = fromHash(); if (h && (h[0] !== S.q || h[1] !== S.k)) show(...h); });
  click('#play', 'button', () => {
    const v = 'aRYfSGPWBaA'; if (location.protocol === 'file:') { window.open(`https://youtu.be/${v}`, '_blank', 'noopener'); return; }
    const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${v}?autoplay=1&cc_load_policy=1&rel=0`; f.title = 'Video abstract'; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; $('#film').replaceChildren(f); f.focus();
  });
  click('#copy', 'button', () => {
    const s = $('#bib'), done = () => { $('#copied').textContent = t('copied'); setTimeout(() => { $('#copied').textContent = ''; }, 2500); };
    const old = () => { const r = document.createRange(); r.selectNodeContents(s); const g = getSelection(); g.removeAllRanges(); g.addRange(r); if (document.execCommand('copy')) done(); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s.textContent).then(done, old); else old();
  });
  const tip = $('#tip'), over = e => { const b = e.target.closest && e.target.closest('[data-tip]'); tip.hidden = !b; if (b) { tip.textContent = b.dataset.tip; const w = tip.offsetWidth; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, e.clientX - w / 2)) + 'px'; tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 14) + 'px'; } };
  $('#results').addEventListener('pointermove', over); $('#results').addEventListener('pointerdown', over); $('#results').addEventListener('pointerleave', () => { tip.hidden = true; }); addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

  /* ------------------------------------------------------------ start */
  const first = fromHash() || (e => [e[0], D.v[e[0] - 1].indexOf(e[1])])(D.examples.faces), box = $('.box'), ph = D.photo;
  if (ph) { box.style.cssText = ph; }
  show(...first); language(html.lang); wall(); method(); new ResizeObserver(() => { if (S.grow === 1) paint(); }).observe($('#stage'));
  let cols = innerWidth; addEventListener('resize', () => { if (innerWidth !== cols) charts(); if (Math.abs(innerWidth - cols) > 60) { cols = innerWidth; const n = F.shown; if (n < ids(F.set).length) wall(); } });
})();
