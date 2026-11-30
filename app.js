const $ = (id) => document.getElementById(id);
// categorical order checked for colour-vision deficiency on the card surface; a colour stays with its aperture
const COLORS = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#008300', '#9085e9', '#e66767'];
const BETAS = [[2.5, 'strong wings'], [3.0, 'default'], [3.5, 'Mayall'], [4.765, 'Kolmogorov']];

const S = {};
function initial() {
  S.site = SITES[0]; S.profile = 'moffat'; S.fwhm = S.site.fwhm; S.beta = S.site.beta;
  S.conv = 'd'; S.mode = 'abs'; S.nom = 0; S.next = 2;
  S.aps = [{ id: 0, d: 2.2, name: '', c: 0 }, { id: 1, d: 2.0, name: '', c: 1 }];
}
const siteBeta = (s) => s.beta ?? BETA_DEFAULT;
const psf = (fwhm = S.fwhm) => ({ profile: S.profile, fwhm, beta: S.beta });
const eeD = (d, p = psf()) => PSF.ee(d / 2, p);
const nominal = () => S.aps.find((a) => a.id === S.nom);
const k = () => (S.conv === 'd' ? 1 : 0.5);            // shown size = k * diameter
const num = (x, n = 2) => String(+x.toFixed(n));
const signed = (x, n) => (x.toFixed(n) === (0).toFixed(n) || x.toFixed(n) === '-' + (0).toFixed(n) ? (0).toFixed(n) : (x > 0 ? '+' : '') + x.toFixed(n));
const pct = (x) => (100 * x).toFixed(2) + ' %';
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const link = (t, u) => (u ? `<a href="${u}" target="_blank">${esc(t)}</a>` : esc(t));
const apName = (a) => `${num(k() * a.d, 3)}″${a.name ? ' ' + a.name : ''}`;

/* ---------- controls ---------- */
function buildStatic() {
  const groups = [...new Set(SITES.map((s) => s.group))];
  $('site').innerHTML = groups.map((g) => `<optgroup label="${g}">` + SITES.filter((s) => s.group === g)
    .map((s) => `<option value="${s.id}">${esc(s.name)} (${s.fwhm}″)</option>`).join('') + '</optgroup>').join('');
  $('betaChips').innerHTML = BETAS.map(([b, t]) => `<button data-b="${b}">${b} ${t}</button>`).join('');
  $('srcTab').tBodies[0].innerHTML = SITES.map((s) => `<tr><td class="l">${esc(s.name)}</td><td>${s.fwhm.toFixed(2)}</td><td>${s.kind}</td><td class="l">${link(s.src, s.url)}</td>` +
    `<td>${siteBeta(s)}</td><td class="l">${s.beta === null ? 'tool default' : link(s.betaSrc, s.betaUrl)}</td>` +
    `<td class="l">${s.fibres.map((f) => `${esc(f.n)} ${f.d} (${link(f.src, f.url)})`).join('; ')}</td></tr>`).join('');
}
function syncControls() {
  $('site').value = S.site.id; $('fwhm').value = S.fwhm; $('profile').value = S.profile; $('beta').value = S.beta;
  for (const i of ['fwhm', 'beta']) $(i).classList.remove('bad');
  $('err').textContent = '';
}
function setSite(id) {
  S.site = SITES.find((s) => s.id === id); S.fwhm = S.site.fwhm; S.beta = siteBeta(S.site);
  syncControls(); update();
}
function readNumber(id, key, ok, msg) {
  const v = parseFloat($(id).value), good = Number.isFinite(v) && ok(v);
  $(id).classList.toggle('bad', !good); $('err').textContent = good ? '' : msg;
  if (good) { S[key] = v; update(); }
}
function addAp(d, name = '') {
  if (!(d > 0) || S.aps.length >= COLORS.length) return false;
  const used = new Set(S.aps.map((a) => a.c));
  S.aps.push({ id: S.next++, d, name, c: COLORS.findIndex((_, i) => !used.has(i)) });
  renderRows(); update(); return true;
}

/* ---------- table ---------- */
function renderRows() {
  const R = S.conv === 'r';
  $('thSize').textContent = (R ? 'Radius' : 'Diameter') + ' (″)';
  $('newAp').placeholder = (R ? 'radius' : 'diameter') + ' (″)';
  $('t1').textContent = `Encircled energy against aperture ${R ? 'radius' : 'diameter'}`;
  $('tab').tBodies[0].innerHTML = S.aps.map((a) => `<tr data-id="${a.id}">
    <td><input type="radio" name="nom" ${a.id === S.nom ? 'checked' : ''} aria-label="Use as nominal"></td>
    <td><span class="sw" style="background:${COLORS[a.c]}"></span></td>
    <td><input type="number" min="0.05" step="0.1" value="${num(k() * a.d, 4)}" aria-label="Aperture size"></td>
    <td class="l">${esc(a.name)}</td><td></td><td class="big"></td><td></td><td></td><td></td>
    <td><button title="Remove" aria-label="Remove" ${S.aps.length < 2 ? 'disabled' : ''}>&times;</button></td></tr>`).join('');
}
function updateTable() {
  const e0 = eeD(nominal().d);
  for (const tr of $('tab').tBodies[0].rows) {
    const a = S.aps.find((x) => x.id === +tr.dataset.id), e = eeD(a.d), c = tr.cells, isN = a.id === S.nom;
    tr.classList.toggle('nom', isN);
    c[4].textContent = (a.d / S.fwhm).toFixed(3);
    c[5].textContent = pct(e);
    c[6].textContent = isN ? 'nominal' : signed(100 * (e - e0), 2);
    c[7].textContent = (e / e0).toFixed(4);
    c[8].textContent = isN ? '' : signed(100 * (e / e0 - 1), 2) + ' %';
  }
}

/* ---------- plots ---------- */
const step = (span, n) => { const r = span / n, p = 10 ** Math.floor(Math.log10(r)); return [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= r); };
function ticks(a, b, n) { const s = step(b - a, n), o = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + 1e-9; v += s) o.push(+v.toFixed(6)); return o; }
const M = { l: 38, r: 10, t: 6, b: 30 };
function frame(box, x0, x1, y0, y1, xl, yl) {
  const W = Math.max(box.clientWidth, 200), H = Math.max(box.clientHeight, 150);
  const X = (v) => M.l + (v - x0) / (x1 - x0) * (W - M.l - M.r), Y = (v) => H - M.b - (v - y0) / (y1 - y0) * (H - M.t - M.b);
  let g = '';
  for (const v of ticks(y0, y1, Math.max(3, H / 45))) g += `<line class="grid" x1="${M.l}" x2="${W - M.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${M.l - 4}" y="${Y(v) + 3}" text-anchor="end">${v}</text>`;
  for (const v of ticks(x0, x1, Math.max(3, W / 70))) g += `<text x="${X(v)}" y="${H - M.b + 12}" text-anchor="middle">${v}</text>`;
  g += `<line class="axis" x1="${M.l}" x2="${W - M.r}" y1="${H - M.b}" y2="${H - M.b}"/>`;
  g += `<text x="${(M.l + W - M.r) / 2}" y="${H - 5}" text-anchor="middle">${xl}</text><text transform="translate(9 ${(M.t + H - M.b) / 2}) rotate(-90)" text-anchor="middle">${yl}</text>`;
  return { W, H, X, Y, g, x0, x1 };
}
const path = (pts, f) => 'M' + pts.map(([x, y]) => `${f.X(x).toFixed(1)} ${f.Y(y).toFixed(1)}`).join('L');
const range = (a, b, n = 240) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

function draw(box, f, body, tipFor) {
  box.innerHTML = `<svg width="${f.W}" height="${f.H}" role="img">${f.g}${body}<line class="axis" data-x y1="${M.t}" y2="${f.H - M.b}" visibility="hidden"/></svg>`;
  const cross = box.querySelector('[data-x]'), tip = $('tip');
  box.onpointermove = (ev) => {
    const px = ev.clientX - box.getBoundingClientRect().left, v = f.x0 + (px - M.l) / (f.W - M.l - M.r) * (f.x1 - f.x0);
    if (v < f.x0 || v > f.x1) return box.onpointerleave();
    cross.setAttribute('x1', px); cross.setAttribute('x2', px); cross.setAttribute('visibility', 'visible');
    tip.innerHTML = tipFor(v); tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = (ev.clientX + 12 + w > innerWidth ? ev.clientX - 12 - w : ev.clientX + 12) + 'px';
    tip.style.top = Math.min(ev.clientY + 10, innerHeight - h - 4) + 'px';
  };
  box.onpointerleave = () => { cross.setAttribute('visibility', 'hidden'); tip.hidden = true; };
}

function plot1() {
  const p = psf(), dmax = Math.max(3 * S.fwhm, 1.25 * Math.max(...S.aps.map((a) => a.d))), kk = k(), R = S.conv === 'r';
  const f = frame($('p1'), 0, kk * dmax, 0, 100, `aperture ${R ? 'radius' : 'diameter'} (″)`, 'encircled energy (%)');
  let b = `<path d="${path(range(0, dmax).map((d) => [kk * d, 100 * eeD(d, p)]), f)}" fill="none" stroke="#a8b4ca" stroke-width="2" stroke-linejoin="round"/>`;
  const last = [-1e9, -1e9];
  [...S.aps].sort((x, y) => x.d - y.d).forEach((a, i) => {
    const e = 100 * eeD(a.d, p), x = f.X(kk * a.d), y = f.Y(e), side = i % 2;
    b += `<line x1="${x}" x2="${x}" y1="${y}" y2="${f.H - M.b}" stroke="${COLORS[a.c]}" stroke-width="1" opacity=".7"/><line x1="${M.l}" x2="${x}" y1="${y}" y2="${y}" stroke="${COLORS[a.c]}" stroke-width="1" opacity=".35"/>`;
    b += `<circle cx="${x}" cy="${y}" r="${a.id === S.nom ? 5.5 : 4.5}" fill="${COLORS[a.c]}" stroke="#0e182a" stroke-width="2"/>`;
    // the curve rises: above left and below right of a point are always clear of it
    const label = `${apName(a)}: ${e.toFixed(1)} %`, w = 6.1 * label.length + 8;
    const fits = [x - w > M.l && y > M.t + 14, x + w < f.W && y < f.H - M.b - 14];
    for (const s of [side, 1 - side]) if (fits[s] && Math.abs(y - last[s]) > 12) {
      b += `<text class="v" x="${x + (s ? 8 : -8)}" y="${y + (s ? 12 : -5)}" text-anchor="${s ? 'start' : 'end'}">${esc(label)}</text>`;
      last[s] = y;
      break;
    }
  });
  draw($('p1'), f, b, (v) => `${R ? 'radius' : 'diameter'} <b>${v.toFixed(2)}″</b><br>encircled <b>${pct(eeD(v / kk, p))}</b><br>ratio to nominal <b>${(eeD(v / kk, p) / eeD(nominal().d, p)).toFixed(3)}</b>`);
}

function plot2() {
  const rel = S.mode === 'rel', xmax = Math.max(3, 2 * S.fwhm), xs = range(0.2, xmax);
  const val = (a, w) => { const p = psf(w), e = eeD(a.d, p); return 100 * (rel ? e / eeD(nominal().d, p) : e); };
  const order = [...S.aps].sort((x, y) => (x.id === S.nom) - (y.id === S.nom));
  let y0 = 0, y1 = 100;
  if (rel) {
    const all = S.aps.flatMap((a) => xs.map((w) => val(a, w))), lo = Math.min(...all), hi = Math.max(...all), pad = Math.max(1, 0.06 * (hi - lo)), s = step(hi - lo + 2 * pad, 6);
    y0 = Math.max(0, Math.floor((lo - pad) / s) * s); y1 = Math.ceil((hi + pad) / s) * s;
  }
  const f = frame($('p2'), 0, xmax, y0, y1, 'FWHM (″)', rel ? 'relative to nominal (%)' : 'encircled energy (%)');
  const x = f.X(S.fwhm);
  let b = `<line class="axis" x1="${x}" x2="${x}" y1="${M.t}" y2="${f.H - M.b}"/><text x="${x + 3}" y="${f.H - M.b - 4}">${num(S.fwhm, 3)}″</text>`;
  for (const a of order) b += `<path d="${path(xs.map((w) => [w, val(a, w)]), f)}" fill="none" stroke="${COLORS[a.c]}" stroke-width="2" stroke-linejoin="round"/>`;
  for (const a of order) b += `<circle cx="${x}" cy="${f.Y(val(a, S.fwhm))}" r="4.5" fill="${COLORS[a.c]}" stroke="#0e182a" stroke-width="2"/>`;
  draw($('p2'), f, b, (w) => w < 0.05 ? '' : `FWHM <b>${w.toFixed(2)}″</b>` + S.aps.map((a) => `<br><span class="sw" style="background:${COLORS[a.c]}"></span>${esc(apName(a))} <b>${val(a, w).toFixed(2)} %</b>`).join(''));
  $('legend').innerHTML = S.aps.map((a) => `<span><span class="sw" style="background:${COLORS[a.c]}"></span>${esc(apName(a))}${a.id === S.nom ? ' (nominal)' : ''}</span>`).join('');
}

/* ---------- update ---------- */
function update() {
  const p = psf(), s = S.site, moffat = S.profile === 'moffat';
  $('beta').disabled = !moffat;
  for (const b of $('betaChips').children) { b.disabled = !moffat; b.classList.toggle('on', moffat && +b.dataset.b === S.beta); }
  const edited = S.fwhm !== s.fwhm || (moffat && S.beta !== siteBeta(s));
  $('siteNote').innerHTML = `<b>${s.fwhm}″</b> ${s.kind === 'site' ? 'site seeing (delivered images are larger)' : 'delivered'}: ${link(s.src, s.url)}.<br><b>&beta; ${siteBeta(s)}</b>: ${s.beta === null ? 'tool default, no published value found' : link(s.betaSrc, s.betaUrl)}.` +
    (edited ? ' <b>Values edited.</b> <a href="#" id="back">Back to nominal</a>' : '');
  const back = $('back'); if (back) back.onclick = (e) => { e.preventDefault(); setSite(s.id); };
  $('tiles').innerHTML = [0.5, 0.8, 0.9].map((q) => `<div><span>${100 * q} %, ${S.conv === 'r' ? 'radius' : 'diam.'}</span><b>${(2 * k() * PSF.radiusAt(q, p)).toFixed(2)}″</b></div>`).join('');
  const full = S.aps.length >= COLORS.length;
  $('addBtn').disabled = full; $('addBtn').title = full ? `At most ${COLORS.length} apertures` : '';
  $('fibres').innerHTML = s.fibres.length ? s.fibres.map((q, i) => `<button data-i="${i}" ${full || S.aps.some((a) => a.name === q.n) ? 'disabled' : ''} title="${esc(q.src)}; diameter ${q.d}″">+ ${esc(q.n)} ${num(k() * q.d, 3)}″</button>`).join('') : 'none listed';
  updateTable(); plot1(); plot2();
}

/* ---------- events ---------- */
$('site').onchange = (e) => setSite(e.target.value);
$('fwhm').oninput = () => readNumber('fwhm', 'fwhm', (v) => v >= 0.05 && v <= 60, 'FWHM: from 0.05 to 60 arcsec.');
$('beta').oninput = () => readNumber('beta', 'beta', (v) => v > 1 && v <= 100, 'β must be above 1 (the total flux diverges otherwise), at most 100.');
$('profile').onchange = (e) => { S.profile = e.target.value; update(); };
$('betaChips').onclick = (e) => { const b = e.target.dataset.b; if (b) { S.beta = +b; syncControls(); update(); } };
$('fibres').onclick = (e) => { const i = e.target.dataset.i; if (i !== undefined) { const q = S.site.fibres[+i]; addAp(q.d, q.n); } };
const addTyped = () => { if (addAp(parseFloat($('newAp').value) / k())) $('newAp').value = ''; else $('newAp').focus(); };
$('addBtn').onclick = addTyped;
$('newAp').onkeydown = (e) => { if (e.key === 'Enter') addTyped(); };
$('reset').onclick = () => { initial(); $('newAp').value = ''; syncControls(); segs(); renderRows(); update(); };
const rowId = (el) => +el.closest('tr').dataset.id;
$('tab').oninput = (e) => {
  if (e.target.type === 'radio') { S.nom = rowId(e.target); update(); }
  else if (e.target.type === 'number') {
    const v = parseFloat(e.target.value) / k(), ok = v > 0;
    e.target.classList.toggle('bad', !ok);
    if (ok) { const a = S.aps.find((x) => x.id === rowId(e.target)); a.d = v; if (a.name) { a.name = ''; e.target.closest('tr').cells[3].textContent = ''; } update(); }
  }
};
$('tab').onclick = (e) => {
  if (e.target.tagName !== 'BUTTON' || S.aps.length < 2) return;
  const id = rowId(e.target); S.aps = S.aps.filter((a) => a.id !== id);
  if (S.nom === id) S.nom = S.aps[0].id;
  renderRows(); update();
};
function segs() {
  for (const [box, key] of [['conv', 'conv'], ['mode', 'mode']]) for (const b of $(box).children) b.classList.toggle('on', b.dataset.v === S[key]);
}
$('conv').onclick = (e) => { if (e.target.dataset.v) { S.conv = e.target.dataset.v; segs(); renderRows(); update(); } };
$('mode').onclick = (e) => { if (e.target.dataset.v) { S.mode = e.target.dataset.v; segs(); update(); } };

buildStatic(); initial(); syncControls(); segs(); renderRows(); update();
let raf; new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { plot1(); plot2(); }); }).observe($('p1'));
