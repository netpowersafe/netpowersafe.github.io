// Lager: Artikel im Regal mit Barcode/QR, Entnahme/Zugang per Scan, Bestandsliste, Excel-Export, Etiketten.
// Bestand ändert sich nur über die Datenbank-Funktion lager_buchen() (sperrt, verhindert Bestand < 0, schreibt Protokoll).
// Fenster (Scanner, Buchen, Artikel) liegen ausserhalb von #app, damit das Neuzeichnen der App sie nicht stört.
import { dayKey, hhmm, fmtDate } from './time.js';
import { code128 } from './code128.js';

const TXT = {
  de: {
    tab: 'Lager', count: (n) => (n === 1 ? '1 Artikel' : `${n} Artikel`), scan: 'Scannen', codePh: 'Code eintippen oder Scanner', search: 'Artikel suchen',
    stock: 'Bestand', low: 'unter Minimum', lowN: (n) => (n === 1 ? '1 Artikel unter Mindestbestand' : `${n} Artikel unter Mindestbestand`), empty: 'Noch keine Artikel. Als Admin oben "Neuer Artikel" wählen.',
    emptyEmp: 'Noch keine Artikel im Lager.', noHit: 'Kein Artikel gefunden.',
    mine: 'Meine letzten Buchungen', all: 'Letzte Buchungen (alle)',
    newArt: 'Neuer Artikel', labels: 'Etiketten (PDF)', excel: 'Excel-Export', inactive: 'inaktiv',
    unknown: (c) => `Unbekannter Code: ${c}`, camHint: 'Barcode oder QR-Code ins Bild halten',
    camErr: 'Kamera nicht verfügbar. Bitte Kamerazugriff erlauben oder den Code eintippen.',
    take: 'Entnehmen', add: 'Hinzufügen', qty: 'Menge', note: 'Notiz (freiwillig)', notePh: 'z. B. Baustelle',
    proj: 'Projekt- oder Incident-Nr.', projTake: 'Projekt- oder Incident-Nr. (nur bei Entnahme nötig)', projPh: 'z. B. P-2026-114 oder INC-778', needProj: 'Bitte Projekt- oder Incident-Nummer eingeben',
    alarm: 'Push-Nachricht an Admin bei Mindestbestand',
    took: (n, u, s) => `${n} ${u} entnommen · Bestand ${s}`, added: (n, u, s) => `${n} ${u} hinzugefügt · Bestand ${s}`,
    badQty: 'Bitte eine Menge ab 1 eingeben', edit: 'Artikel bearbeiten', place: 'Regalplatz',
    code: 'Code (Barcode/QR)', codeHint: 'Leer lassen = neue NPS-Nummer. Oder vorhandenen Hersteller-Barcode scannen.',
    name: 'Bezeichnung', unit: 'Einheit', min: 'Mindestbestand', start: 'Anfangsbestand', active: 'Aktiv (in der Liste sichtbar)',
    save: 'Speichern', saved: 'Artikel gespeichert', needName: 'Bitte eine Bezeichnung eingeben',
    dupCode: 'Diesen Code gibt es schon', label1: 'Etikett dieses Artikels (PDF)', startNote: 'Anfangsbestand',
    offline: 'Lager geht nur mit Internet', error: 'Fehler: ', who: 'Mitarbeiter',
    xBestand: 'Bestand', xBuch: 'Buchungen', xCols: ['Code', 'Artikel', 'Einheit', 'Regalplatz', 'Bestand', 'Mindestbestand', 'Unter Minimum'],
    xMoves: ['Datum/Zeit', 'Mitarbeiter', 'Code', 'Artikel', 'Menge', 'Einheit', 'Bestand danach', 'Projekt/Incident', 'Notiz'],
    yes: 'ja', file: 'Lager', fileLabels: 'Etiketten', noActive: 'Keine aktiven Artikel', loading: 'Wird geladen …',
  },
  fr: {
    tab: 'Stock', count: (n) => (n === 1 ? '1 article' : `${n} articles`), scan: 'Scanner', codePh: 'Saisir le code ou scanner', search: 'Chercher un article',
    stock: 'Stock', low: 'sous le minimum', lowN: (n) => (n === 1 ? '1 article sous le stock minimum' : `${n} articles sous le stock minimum`), empty: 'Aucun article. En tant qu\'admin, choisir "Nouvel article".',
    emptyEmp: 'Aucun article en stock.', noHit: 'Aucun article trouvé.',
    mine: 'Mes derniers mouvements', all: 'Derniers mouvements (tous)',
    newArt: 'Nouvel article', labels: 'Étiquettes (PDF)', excel: 'Export Excel', inactive: 'inactif',
    unknown: (c) => `Code inconnu : ${c}`, camHint: 'Placer le code-barres ou QR dans l\'image',
    camErr: 'Caméra non disponible. Autoriser l\'accès ou saisir le code.',
    take: 'Retirer', add: 'Ajouter', qty: 'Quantité', note: 'Remarque (facultatif)', notePh: 'p. ex. chantier',
    proj: 'N° de projet ou d\'incident', projTake: 'N° de projet ou d\'incident (seulement pour un retrait)', projPh: 'p. ex. P-2026-114 ou INC-778', needProj: 'Saisir le n° de projet ou d\'incident',
    alarm: 'Notification push à l\'admin au stock minimum',
    took: (n, u, s) => `${n} ${u} retiré(s) · stock ${s}`, added: (n, u, s) => `${n} ${u} ajouté(s) · stock ${s}`,
    badQty: 'Saisir une quantité d\'au moins 1', edit: 'Modifier l\'article', place: 'Emplacement',
    code: 'Code (code-barres/QR)', codeHint: 'Laisser vide = nouveau numéro NPS. Ou scanner le code-barres du fabricant.',
    name: 'Désignation', unit: 'Unité', min: 'Stock minimum', start: 'Stock initial', active: 'Actif (visible dans la liste)',
    save: 'Enregistrer', saved: 'Article enregistré', needName: 'Saisir une désignation',
    dupCode: 'Ce code existe déjà', label1: 'Étiquette de cet article (PDF)', startNote: 'Stock initial',
    offline: 'Le stock nécessite Internet', error: 'Erreur : ', who: 'Collaborateur',
    xBestand: 'Stock', xBuch: 'Mouvements', xCols: ['Code', 'Article', 'Unité', 'Emplacement', 'Stock', 'Stock minimum', 'Sous le minimum'],
    xMoves: ['Date/heure', 'Collaborateur', 'Code', 'Article', 'Quantité', 'Unité', 'Stock après', 'Projet/incident', 'Remarque'],
    yes: 'oui', file: 'Stock', fileLabels: 'Etiquettes', noActive: 'Aucun article actif', loading: 'Chargement …',
  },
};

let ctx = null;         // { sb, S, esc, ICON, toast, render, saveFile, lang }
const LS = { articles: null, mine: [], all: [], q: '', loaded: false };
const L = () => TXT[ctx.lang()] || TXT.de;
const isAdmin = () => !!ctx.S.profile?.is_admin;
const esc = (s) => ctx.esc(s);

export const lagerTab = () => L().tab;

export function initLager(c) {
  ctx = c;
  document.addEventListener('keydown', hidKey, true);
}

export function resetLager() { Object.assign(LS, { articles: null, mine: [], all: [], q: '', loaded: false }); closeOverlay(); }

// ---------------- Daten ----------------
export async function loadLager() {
  const { sb, S } = ctx;
  const [a, m] = await Promise.all([
    sb.from('articles').select('*').order('name'),
    sb.from('stock_moves').select('delta,stock_after,project,note,ts,articles(name,unit)').eq('user_id', S.user.id).order('ts', { ascending: false }).limit(10),
  ]);
  if (a.error) throw a.error;
  LS.articles = a.data;
  LS.mine = m.data || [];
  if (isAdmin()) {
    const r = await sb.rpc('lager_protokoll').limit(15);
    LS.all = r.data || [];
  }
  LS.loaded = true;
  ctx.render();
}

const recentProjects = () => [...new Set(LS.mine.map((m) => m.project).filter(Boolean))].slice(0, 6);
const find = (code) => LS.articles?.find((x) => x.code.toLowerCase() === String(code).trim().toLowerCase());

// ---------------- Ansicht im Reiter ----------------
const when = (ts) => { const d = new Date(ts); return `${fmtDate(dayKey(d))} ${hhmm(d)}`; };
const qtyTxt = (n) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);

export function viewLager() {
  const t = L(), { ICON } = ctx;
  if (!LS.loaded) return `<p class="hint center-t"><i class="spin"></i></p>`;
  const adm = isAdmin();
  const q = LS.q.trim().toLowerCase();
  const list = (LS.articles || []).filter((x) => (adm || x.active)
    && (!q || `${x.name} ${x.code} ${x.location}`.toLowerCase().includes(q)));
  const lowN = (LS.articles || []).filter((x) => x.active && x.min_stock > 0 && x.stock <= x.min_stock).length;
  const move = (m, who) => `<li><div><b>${esc(m.articles?.name || m.article || '')}</b><small>${when(m.ts)}${who ? ` · ${esc(who)}` : ''}${m.project ? ` · ${esc(m.project)}` : ''}${m.note ? ` · ${esc(m.note)}` : ''}</small></div>
    <div class="r"><b class="${m.delta < 0 ? 'neg' : 'pos'}">${qtyTxt(m.delta)}</b><small>${t.stock} ${m.stock_after}</small></div></li>`;
  const nAct = (LS.articles || []).filter((x) => x.active).length;
  return `
  <div class="bandhead"><div class="weeknav"><span class="lg-sp"></span><div><b>${t.tab}</b><small>${t.count(nAct)}</small></div><span class="lg-sp"></span></div></div>
  <section class="card lg-top">
    <button class="big go cam lg-scanbtn" data-act="lgscan">${ICON.camera}<span>${t.scan}</span></button>
    <form class="lg-code" data-lgform="code"><input name="code" autocomplete="off" autocapitalize="characters" enterkeyhint="go" placeholder="${t.codePh}" /></form>
  </section>
  ${adm ? `<div class="exp-alt lg-adm">
    <button class="link exp-pick" data-act="lgnew">${ICON.pen}<span>${t.newArt}</span></button>
    <button class="link exp-pick" data-act="lglabels">${ICON.image}<span>${t.labels}</span></button>
    <button class="link exp-pick" data-act="lgexcel">${ICON.download}<span>${t.excel}</span></button></div>` : ''}
  ${(LS.articles || []).length > 6 ? `<input class="lg-search" type="search" data-lgsearch value="${esc(LS.q)}" placeholder="${t.search}" />` : ''}
  ${lowN ? `<div class="warn">${ICON.warn}<span>${t.lowN(lowN)}</span></div>` : ''}
  ${list.length ? `<section class="card pad0"><ul class="list lg-list">${list.map((x) => {
    const low = x.active && x.min_stock > 0 && x.stock <= x.min_stock;
    return `<li data-act="lgopen" data-id="${x.id}" class="${x.active ? '' : 'off'}">
      <div><b>${esc(x.name)}</b><small>${esc(x.code)}${x.location ? ` · ${esc(x.location)}` : ''}${x.active ? '' : ` · ${t.inactive}`}</small></div>
      <div class="r"><b class="${low ? 'neg' : ''}">${x.stock}</b><small>${esc(x.unit)}${x.min_stock > 0 ? ` · min. ${x.min_stock}` : ''}${adm && x.alarm && x.min_stock > 0 ? ' · Push' : ''}</small></div></li>`; }).join('')}</ul></section>`
    : `<p class="hint center-t">${(LS.articles || []).length ? t.noHit : adm ? t.empty : t.emptyEmp}</p>`}
  ${adm && LS.all.length ? `<h3 class="exp-h">${t.all}</h3><section class="card pad0"><ul class="list lg-list">${LS.all.map((m) => move(m, m.who)).join('')}</ul></section>`
    : LS.mine.length ? `<h3 class="exp-h">${t.mine}</h3><section class="card pad0"><ul class="list lg-list">${LS.mine.map((m) => move(m)).join('')}</ul></section>` : ''}`;
}

// Klicks aus dem Reiter (main.js reicht data-act="lg…" weiter)
export function lagerAct(a, el) {
  if (a === 'lgscan') openScanner();
  else if (a === 'lgopen') { const x = LS.articles.find((r) => r.id === el.dataset.id); if (x) openBook(x); }
  else if (a === 'lgnew') openArticle({ code: '' });
  else if (a === 'lglabels') labelsPdf((LS.articles || []).filter((x) => x.active));
  else if (a === 'lgexcel') excelExport();
  else return false;
  return true;
}
export function lagerInput(t) {
  if (t.dataset.lgsearch === undefined) return false;
  LS.q = t.value;
  const pos = t.selectionStart;
  ctx.render();
  const n = document.querySelector('[data-lgsearch]');
  if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* egal */ } }
  return true;
}
export function lagerSubmit(form) {
  if (form.dataset.lgform !== 'code') return false;
  const v = form.code.value.trim();
  form.code.value = '';
  if (v) handleCode(v);
  return true;
}

function handleCode(raw) {
  const code = String(raw).trim();
  if (!code) return;
  if (!navigator.onLine) { ctx.toast(L().offline, true); return; }
  const x = find(code);
  if (x && (x.active || isAdmin())) openBook(x);
  else if (isAdmin()) openArticle({ code });
  else ctx.toast(L().unknown(code), true);
}

// Bluetooth-/USB-Scanner (Tastatur): schnelle Zeichenfolge + Enter, wenn kein Eingabefeld aktiv ist
let hid = { buf: '', t: 0 };
function hidKey(e) {
  if (!ctx?.S.user || ctx.S.view !== 'lager' || ov) return;
  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  const now = performance.now();
  if (now - hid.t > 80) hid.buf = '';
  hid.t = now;
  if (e.key === 'Enter') {
    if (hid.buf.length >= 3) { e.preventDefault(); const c = hid.buf; hid.buf = ''; handleCode(c); }
    hid.buf = '';
  } else if (e.key.length === 1) hid.buf += e.key;
}

// ---------------- Fenster ----------------
let ov = null;          // { el, kind, stop? }
function overlay(kind, html) {
  closeOverlay();
  const el = document.createElement('div');
  el.className = 'modal lg-ov enter';
  el.innerHTML = html;
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('[data-lgclose]')) { closeOverlay(); return; }
  });
  document.body.appendChild(el);
  ov = { el, kind };
  return el;
}
function closeOverlay() {
  if (!ov) return;
  try { ov.stop?.(); } catch { /* egal */ }
  ov.el.remove();
  ov = null;
}
const head = (title) => `<div class="sheethead"><b>${esc(title)}</b><button type="button" class="icon" data-lgclose aria-label="x">${ctx.ICON.close}</button></div>`;

// Kamera-Scanner (ZXing, läuft auch in iOS Safari)
async function openScanner() {
  const t = L();
  if (!navigator.onLine) { ctx.toast(t.offline, true); return; }
  const el = overlay('scan', `<div class="sheet lg-scan">${head(t.scan)}
    <div class="lg-cam"><video playsinline muted autoplay></video><i class="lg-frame"></i></div>
    <p class="hint center-t">${t.camHint}</p></div>`);
  const video = el.querySelector('video');
  let done = false;
  try {
    const { BrowserMultiFormatReader } = await import('@zxing/browser');
    if (!ov || ov.el !== el) return;
    const reader = new BrowserMultiFormatReader(undefined, { delayBetweenScanAttempts: 120 });
    const controls = await reader.decodeFromConstraints(
      { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } },
      video,
      (res) => {
        if (!res || done) return;
        done = true;
        navigator.vibrate?.(60);
        closeOverlay();
        handleCode(res.getText());
      },
    );
    if (!ov || ov.el !== el) { controls.stop(); return; }
    ov.stop = () => controls.stop();
  } catch (e) {
    console.warn('Kamera', e);
    if (ov?.el === el) { closeOverlay(); ctx.toast(t.camErr, true); }
  }
}

// Buchen: (−) / (+), Menge, Notiz
function openBook(x) {
  const t = L(), { ICON } = ctx;
  const el = overlay('book', `<form class="sheet lg-book" data-stop="1">${head(x.name)}
    <p class="lg-meta">${esc(x.code)}${x.location ? ` · ${t.place} ${esc(x.location)}` : ''}</p>
    <div class="lg-stock"><span>${t.stock}</span><b>${x.stock}</b><span>${esc(x.unit)}</span></div>
    <div class="lg-qty"><button type="button" class="icon" data-step="-1" aria-label="-1">−</button>
      <input name="qty" type="number" inputmode="numeric" min="1" step="1" value="1" aria-label="${t.qty}" />
      <button type="button" class="icon" data-step="1" aria-label="+1">+</button></div>
    <label class="fld"><span>${t.projTake}</span><input name="project" maxlength="40" placeholder="${t.projPh}" autocomplete="off" autocapitalize="characters" list="lg-projs" /></label>
    <datalist id="lg-projs">${recentProjects().map((p) => `<option value="${esc(p)}"></option>`).join('')}</datalist>
    <label class="fld"><span>${t.note}</span><input name="note" maxlength="200" placeholder="${t.notePh}" autocomplete="off" /></label>
    <p class="lg-err" hidden></p>
    <div class="lg-dir"><button type="submit" class="big stop" value="-1" ${x.stock > 0 ? '' : 'disabled'}>− ${t.take}</button>
      <button type="submit" class="big go" value="1">+ ${t.add}</button></div>
    ${isAdmin() ? `<button type="button" class="link" data-lgedit>${t.edit}</button>` : ''}
  </form>`);
  const f = el.querySelector('form'), qty = f.qty, err = f.querySelector('.lg-err');
  el.addEventListener('click', (e) => {
    const s = e.target.closest('[data-step]');
    if (s) qty.value = Math.max(1, (parseInt(qty.value, 10) || 0) + +s.dataset.step);
    if (e.target.closest('[data-lgedit]')) openArticle(x);
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dir = +(e.submitter?.value || 0);
    if (!dir) return;
    const n = parseInt(qty.value, 10);
    if (!(n >= 1)) { err.textContent = t.badQty; err.hidden = false; return; }
    const project = f.project.value.trim();
    if (dir < 0 && !project) { err.textContent = t.needProj; err.hidden = false; f.project.focus(); return; }
    f.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    const { data, error } = await ctx.sb.rpc('lager_buchen', { p_article: x.id, p_delta: dir * n, p_project: project, p_note: f.note.value.trim() });
    if (error) {
      err.textContent = /Nicht genug|Incident/i.test(error.message) ? error.message : t.error + error.message;
      err.hidden = false;
      f.querySelectorAll('button').forEach((b) => { b.disabled = false; });
      return;
    }
    closeOverlay();
    ctx.toast(dir < 0 ? t.took(n, x.unit, data) : t.added(n, x.unit, data));
    loadLager().catch(() => {});
  });
  if (!matchMedia('(pointer: coarse)').matches) qty.select();
}

// Artikel anlegen/bearbeiten (Admin)
function nextCode() {
  const n = Math.max(0, ...(LS.articles || []).map((x) => +(/^NPS-(\d+)$/i.exec(x.code)?.[1] || 0)));
  return `NPS-${String(n + 1).padStart(4, '0')}`;
}
function openArticle(x) {
  if (!isAdmin()) return;
  const t = L(), neu = !x.id;
  const el = overlay('art', `<form class="sheet lg-art exp-sheet" data-stop="1">${head(neu ? t.newArt : t.edit)}
    <label class="fld"><span>${t.name}</span><input name="name" required maxlength="120" value="${esc(x.name || '')}" /></label>
    <label class="fld"><span>${t.code}</span><input name="code" maxlength="64" value="${esc(x.code || '')}" placeholder="${nextCode()}" autocomplete="off" /></label>
    <p class="hint lg-h">${t.codeHint}</p>
    <div class="exp-grid">
      <label class="fld"><span>${t.unit}</span><input name="unit" maxlength="20" value="${esc(x.unit || 'Stk')}" /></label>
      <label class="fld"><span>${t.place}</span><input name="location" maxlength="40" value="${esc(x.location || '')}" placeholder="A1" /></label>
      <label class="fld"><span>${t.min}</span><input name="min" type="number" inputmode="numeric" min="0" value="${x.min_stock ?? 0}" /></label>
      ${neu ? `<label class="fld"><span>${t.start}</span><input name="start" type="number" inputmode="numeric" min="0" value="0" /></label>` : ''}
    </div>
    <label class="lg-chk"><input type="checkbox" name="alarm" ${x.alarm ? 'checked' : ''} /> ${t.alarm}</label>
    ${neu ? '' : `<label class="lg-chk"><input type="checkbox" name="active" ${x.active ? 'checked' : ''} /> ${t.active}</label>`}
    <p class="lg-err" hidden></p>
    <button type="submit" class="btn">${t.save}</button>
    ${neu ? '' : `<button type="button" class="link" data-lglabel>${t.label1}</button>`}
  </form>`);
  const f = el.querySelector('form'), err = f.querySelector('.lg-err');
  el.addEventListener('click', (e) => { if (e.target.closest('[data-lglabel]')) labelsPdf([x]); });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = f.name.value.trim();
    if (!name) { err.textContent = t.needName; err.hidden = false; return; }
    const row = {
      name, code: f.code.value.trim() || nextCode(), unit: f.unit.value.trim() || 'Stk',
      location: f.location.value.trim(), min_stock: Math.max(0, parseInt(f.min.value, 10) || 0),
      alarm: f.alarm.checked,
    };
    if (!neu) row.active = f.active.checked;
    f.querySelector('[type=submit]').disabled = true;
    const res = neu
      ? await ctx.sb.from('articles').insert(row).select().single()
      : await ctx.sb.from('articles').update(row).eq('id', x.id).select().single();
    if (res.error) {
      err.textContent = res.error.code === '23505' ? t.dupCode : t.error + res.error.message;
      err.hidden = false; f.querySelector('[type=submit]').disabled = false; return;
    }
    const start = neu ? Math.max(0, parseInt(f.start.value, 10) || 0) : 0;
    if (start) {
      const b = await ctx.sb.rpc('lager_buchen', { p_article: res.data.id, p_delta: start, p_project: '', p_note: t.startNote });
      if (b.error) ctx.toast(t.error + b.error.message, true);
    }
    closeOverlay();
    ctx.toast(t.saved);
    loadLager().catch(() => {});
  });
  (neu ? f.name : null)?.focus();
}

// ---------------- Etiketten (A4, 3 × 8 = 24 Stück à 70 × 37 mm, z. B. Avery Zweckform 3474) ----------------
const winAnsi = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/[^\x20-\x7E\xA0-\xFF€]/g, '?');
async function labelsPdf(items) {
  const t = L();
  if (!items.length) { ctx.toast(t.noActive, true); return; }
  try {
    const [{ PDFDocument, StandardFonts, rgb }, QR] = await Promise.all([import('pdf-lib'), import('qrcode')]);
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const mm = (v) => (v * 72) / 25.4;
    const W = 210, H = 297, cols = 3, rows = 8, lw = 70, lh = 37.125;
    let page;
    for (let i = 0; i < items.length; i++) {
      const x = items[i], k = i % (cols * rows);
      if (k === 0) page = doc.addPage([mm(W), mm(H)]);
      const cx = (k % cols) * lw, cy = H - (Math.floor(k / cols) + 1) * lh;   // linke untere Ecke des Etiketts
      // Strichcode (Code 128) unten über die Breite, mit Ruhezone links/rechts
      const bits = code128(x.code), mod = Math.min(0.45, (lw - 12) / bits.length), bw = bits.length * mod;
      const bx = cx + (lw - bw) / 2, by = cy + 2.5, bh = 9;
      for (let b = 0; b < bits.length;) {
        if (bits[b] !== '1') { b++; continue; }
        let e = b; while (bits[e] === '1') e++;
        page.drawRectangle({ x: mm(bx + b * mod), y: mm(by), width: mm((e - b) * mod), height: mm(bh), color: rgb(0, 0, 0) });
        b = e;
      }
      // QR-Code oben links
      const png = await QR.toDataURL(x.code, { errorCorrectionLevel: 'M', margin: 0, width: 300 });
      const img = await doc.embedPng(png);
      const q = 20, qy = by + bh + 2;
      page.drawImage(img, { x: mm(cx + 4), y: mm(qy), width: mm(q), height: mm(q) });
      // Text rechts vom QR: Name (max. 2 Zeilen), Code, Regalplatz
      const tx = cx + 4 + q + 3, tw = mm(lw - (4 + q + 3) - 3);
      const words = winAnsi(x.name).split(/\s+/), lines = [];
      let cur = '';
      for (const w of words) {
        const n = cur ? `${cur} ${w}` : w;
        if (bold.widthOfTextAtSize(n, 9.5) <= tw) cur = n; else { if (cur) lines.push(cur); cur = w; }
      }
      if (cur) lines.push(cur);
      let y = qy + q - 3.2;
      for (const ln of lines.slice(0, 2)) { page.drawText(ln, { x: mm(tx), y: mm(y), size: 9.5, font: bold, maxWidth: tw }); y -= 4.2; }
      y -= 0.8;
      page.drawText(winAnsi(x.code), { x: mm(tx), y: mm(y), size: 8.5, font, color: rgb(0.15, 0.15, 0.15), maxWidth: tw });
      if (x.location) page.drawText(winAnsi(`${t.place}: ${x.location}`), { x: mm(tx), y: mm(y - 4), size: 7.5, font, color: rgb(0.3, 0.3, 0.3), maxWidth: tw });
    }
    const bytes = await doc.save();
    await ctx.saveFile(bytes, items.length === 1 ? `${t.fileLabels}_${items[0].code}.pdf` : `${t.fileLabels}_${dayKey(new Date())}.pdf`);
  } catch (e) { ctx.toast(t.error + (e.message || e), true); }
}

// ---------------- Excel ----------------
// Excel kennt keine Zeitzonen: Zürcher Uhrzeit als "Wandzeit" übergeben
const wall = (ts) => { const d = new Date(ts), [y, m, dd] = dayKey(d).split('-').map(Number), [h, mi] = hhmm(d).split(':').map(Number); return new Date(Date.UTC(y, m - 1, dd, h, mi)); };
async function excelExport() {
  const t = L();
  if (!navigator.onLine) { ctx.toast(t.offline, true); return; }
  try {
    const [{ default: writeXlsxFile }, moves] = await Promise.all([
      import('write-excel-file/universal-single-thread'),
      ctx.sb.rpc('lager_protokoll', { p_from: '2000-01-01T00:00:00Z' }),
    ]);
    if (moves.error) throw moves.error;
    const hdr = (cols) => cols.map((v) => ({ value: v, fontWeight: 'bold' }));
    const arts = (LS.articles || []).slice().sort((a, b) => a.name.localeCompare(b.name));
    const s1 = [hdr(t.xCols), ...arts.map((x) => [
      { value: x.code }, { value: x.name }, { value: x.unit }, { value: x.location || '' },
      { value: x.stock, type: Number }, { value: x.min_stock, type: Number },
      { value: x.min_stock > 0 && x.stock <= x.min_stock ? t.yes : '' },
    ])];
    const s2 = [hdr(t.xMoves), ...moves.data.map((m) => [
      { value: wall(m.ts), type: Date, format: 'dd.mm.yyyy hh:mm' }, { value: m.who }, { value: m.code }, { value: m.article },
      { value: m.delta, type: Number }, { value: m.unit }, { value: m.stock_after, type: Number }, { value: m.project || '' }, { value: m.note || '' },
    ])];
    const blob = await writeXlsxFile([
      { data: s1, sheet: t.xBestand, columns: [{ width: 14 }, { width: 36 }, { width: 9 }, { width: 12 }, { width: 10 }, { width: 14 }, { width: 14 }] },
      { data: s2, sheet: t.xBuch, columns: [{ width: 17 }, { width: 18 }, { width: 14 }, { width: 36 }, { width: 9 }, { width: 9 }, { width: 14 }, { width: 18 }, { width: 30 }] },
    ]).toBlob();
    await ctx.saveFile(new Uint8Array(await blob.arrayBuffer()), `${t.file}_${dayKey(new Date())}.xlsx`,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  } catch (e) { ctx.toast(t.error + (e.message || e), true); }
}
