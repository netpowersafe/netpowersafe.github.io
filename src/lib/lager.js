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
    mine: 'Meine letzten Buchungen', all: 'Letzte Buchungen (alle)', vStock: 'Bestand', vMoves: 'Buchungen', more: 'Mehr anzeigen', noMoves: 'Noch keine Buchungen.', searchMoves: 'Buchungen suchen', cat: 'Kategorie', catPh: 'z. B. Klemmen & Zubehör', noCat: 'Ohne Kategorie', noMaker: 'Ohne Hersteller', descPh: 'z. B. Verteilerblock blau 6 mm²', allOpen: 'Alle aufklappen', allClose: 'Alle zuklappen',
    vPlaces: 'Plätze', placeEmpty: 'leer', pickPlace: 'Platz antippen, um zu sehen, was dort liegt.', placeHead: (p) => `Platz ${p}`, placeLabels: 'Platz-Etiketten (PDF)', sheet: 'Palettenschein (PDF)', plan: 'Regalplan (PDF)', planHere: 'Diese Palette', planLegend: 'A = Boden · B = 1. Traverse · C = 2. Traverse · Nummer von links nach rechts', filePlan: 'Regalplan', sheetCols: ['Lager-Code', 'Artikel', 'Hersteller', 'Bestand'], fileSheet: 'Palettenschein', rack: 'Palettenregal', filePlaces: 'Platz-Etiketten',
    newArt: 'Neuer Artikel', labels: 'Etiketten (PDF)', excel: 'Excel-Export', inactive: 'inaktiv',
    unknown: (c) => `Unbekannter Code: ${c}`, camHint: 'Strichcode quer ins Feld halten',
    camErr: 'Kamera nicht verfügbar. Bitte Kamerazugriff erlauben oder den Code eintippen.',
    take: 'Entnehmen', add: 'Hinzufügen', qty: 'Menge', note: 'Notiz (freiwillig)', notePh: 'z. B. Baustelle',
    proj: 'Projekt- oder Incident-Nr.', projTake: 'Projekt- oder Incident-Nr. (nur bei Entnahme nötig)', projPh: 'z. B. P-2026-114 oder INC-778', needProj: 'Bitte Projekt- oder Incident-Nummer eingeben',
    alarm: 'Push-Nachricht an Admin bei Mindestbestand',
    took: (n, u, s) => `${n} ${u} entnommen · Bestand ${s}`, added: (n, u, s) => `${n} ${u} hinzugefügt · Bestand ${s}`,
    badQty: 'Bitte eine Menge ab 1 eingeben', edit: 'Artikel bearbeiten', place: 'Regalplatz',
    code: 'Lager-Code (Strichcode)', codeHint: 'Leer lassen = neue NPS-Nummer. Oder vorhandenen Hersteller-Barcode scannen.',
    name: 'Bezeichnung', maker: 'Hersteller', makerNo: 'Hersteller-Art.-Nr.', eldas: 'ELDAS-Nr.', photo: 'Foto', photoAdd: 'Foto aufnehmen oder wählen', photoDel: 'Foto entfernen', desc: 'Beschreibung', title: 'Lager · Artikelliste', standAt: (d) => `Stand ${d}`, xStock: 'Bestand', xCode: 'Lager-Code', xBar: 'Barcode (Code 128)', unit: 'Einheit', min: 'Mindestbestand', start: 'Anfangsbestand', active: 'Aktiv (in der Liste sichtbar)',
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
    mine: 'Mes derniers mouvements', all: 'Derniers mouvements (tous)', vStock: 'Stock', vMoves: 'Mouvements', more: 'Afficher plus', noMoves: 'Aucun mouvement.', searchMoves: 'Chercher un mouvement', cat: 'Catégorie', catPh: 'p. ex. Bornes & accessoires', noCat: 'Sans catégorie', noMaker: 'Sans fabricant', descPh: 'p. ex. bloc de distribution bleu 6 mm²', allOpen: 'Tout ouvrir', allClose: 'Tout fermer',
    vPlaces: 'Emplacements', placeEmpty: 'vide', pickPlace: 'Toucher un emplacement pour voir son contenu.', placeHead: (p) => `Emplacement ${p}`, placeLabels: 'Étiquettes emplacements (PDF)', sheet: 'Fiche palette (PDF)', plan: 'Plan du rayonnage (PDF)', planHere: 'Cette palette', planLegend: 'A = sol · B = 1re lisse · C = 2e lisse · numéro de gauche à droite', filePlan: 'Plan_rayonnage', sheetCols: ['Code stock', 'Article', 'Fabricant', 'Stock'], fileSheet: 'Fiche_palette', rack: 'Rayonnage à palettes', filePlaces: 'Etiquettes_emplacements',
    newArt: 'Nouvel article', labels: 'Étiquettes (PDF)', excel: 'Export Excel', inactive: 'inactif',
    unknown: (c) => `Code inconnu : ${c}`, camHint: 'Tenir le code-barres à l\'horizontale dans le cadre',
    camErr: 'Caméra non disponible. Autoriser l\'accès ou saisir le code.',
    take: 'Retirer', add: 'Ajouter', qty: 'Quantité', note: 'Remarque (facultatif)', notePh: 'p. ex. chantier',
    proj: 'N° de projet ou d\'incident', projTake: 'N° de projet ou d\'incident (seulement pour un retrait)', projPh: 'p. ex. P-2026-114 ou INC-778', needProj: 'Saisir le n° de projet ou d\'incident',
    alarm: 'Notification push à l\'admin au stock minimum',
    took: (n, u, s) => `${n} ${u} retiré(s) · stock ${s}`, added: (n, u, s) => `${n} ${u} ajouté(s) · stock ${s}`,
    badQty: 'Saisir une quantité d\'au moins 1', edit: 'Modifier l\'article', place: 'Emplacement',
    code: 'Code stock (code-barres)', codeHint: 'Laisser vide = nouveau numéro NPS. Ou scanner le code-barres du fabricant.',
    name: 'Désignation', maker: 'Fabricant', makerNo: 'N° art. fabricant', eldas: 'N° ELDAS', photo: 'Photo', photoAdd: 'Prendre ou choisir une photo', photoDel: 'Supprimer la photo', desc: 'Description', title: 'Stock · Liste des articles', standAt: (d) => `État au ${d}`, xStock: 'Stock', xCode: 'Code stock', xBar: 'Code-barres (Code 128)', unit: 'Unité', min: 'Stock minimum', start: 'Stock initial', active: 'Actif (visible dans la liste)',
    save: 'Enregistrer', saved: 'Article enregistré', needName: 'Saisir une désignation',
    dupCode: 'Ce code existe déjà', label1: 'Étiquette de cet article (PDF)', startNote: 'Stock initial',
    offline: 'Le stock nécessite Internet', error: 'Erreur : ', who: 'Collaborateur',
    xBestand: 'Stock', xBuch: 'Mouvements', xCols: ['Code', 'Article', 'Unité', 'Emplacement', 'Stock', 'Stock minimum', 'Sous le minimum'],
    xMoves: ['Date/heure', 'Collaborateur', 'Code', 'Article', 'Quantité', 'Unité', 'Stock après', 'Projet/incident', 'Remarque'],
    yes: 'oui', file: 'Stock', fileLabels: 'Etiquettes', noActive: 'Aucun article actif', loading: 'Chargement …',
  },
};

let ctx = null;         // { sb, S, esc, ICON, toast, render, saveFile, lang }
const LS = { articles: null, mine: [], all: [], q: '', mq: '', loaded: false, photos: {}, view: 'stock', open: {}, shown: 30, place: null };
// Palettenregal: 3 Ebenen (A = Boden, B = 1. Traverse, C = 2. Traverse), je 6 Plätze von links (2 Felder à 3 Paletten)
const RACK = { levels: ['A', 'B', 'C'], per: 6, bay: 3 };
const PLACES = RACK.levels.flatMap((l) => Array.from({ length: RACK.per }, (_, i) => `${l}${i + 1}`));
const asPlace = (c) => { const u = String(c || '').trim().toUpperCase(); return PLACES.includes(u) ? u : ''; };
const L = () => TXT[ctx.lang()] || TXT.de;
const isAdmin = () => !!ctx.S.profile?.is_admin;
const esc = (s) => ctx.esc(s);

export const lagerTab = () => L().tab;

export function initLager(c) {
  ctx = c;
  document.addEventListener('keydown', hidKey, true);
}

export function resetLager() { Object.assign(LS, { articles: null, mine: [], all: [], q: '', mq: '', loaded: false, photos: {}, view: 'stock', open: {}, shown: 30 }); closeOverlay(); }

// ---------------- Daten ----------------
export async function loadLager() {
  const { sb, S } = ctx;
  const [a, m] = await Promise.all([
    sb.from('articles').select('*').order('name'),
    sb.from('stock_moves').select('delta,stock_after,project,note,ts,articles(name,unit)').eq('user_id', S.user.id).order('ts', { ascending: false }).limit(200),
  ]);
  if (a.error) throw a.error;
  LS.articles = a.data;
  LS.mine = m.data || [];
  if (isAdmin()) {
    const r = await sb.rpc('lager_protokoll').limit(500);
    LS.all = r.data || [];
  }
  LS.loaded = true;
  ctx.render();
  loadPhotos().catch(() => {});
}
// Fotos separat nachladen (nur neue/geänderte)
async function loadPhotos() {
  const { data, error } = await ctx.sb.from('article_photos').select('article_id,updated_at');
  if (error) return;
  const need = data.filter((r) => LS.photos[r.article_id]?.at !== r.updated_at).map((r) => r.article_id);
  for (const id of Object.keys(LS.photos)) if (!data.some((r) => r.article_id === id)) delete LS.photos[id];
  if (!need.length) return;
  const full = await ctx.sb.from('article_photos').select('article_id,data,updated_at').in('article_id', need);
  for (const r of full.data || []) LS.photos[r.article_id] = { src: r.data, at: r.updated_at };
  ctx.render();
}
// Sortierung nach Lager-Code (NPS-0001, NPS-0002 …), Zahlen richtig der Reihe nach
const byCode = (a, b) => a.code.localeCompare(b.code, 'de', { numeric: true });
const photoOf = (id) => LS.photos[id]?.src || '';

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
    && (!q || `${x.name} ${x.description || ''} ${x.code} ${x.location} ${x.maker} ${x.maker_no} ${x.eldas}`.toLowerCase().includes(q)));
  const lowN = (LS.articles || []).filter((x) => x.active && x.min_stock > 0 && x.stock <= x.min_stock).length;
  const move = (m, who) => `<li><div><b>${esc(m.articles?.name || m.article || '')}</b><small>${when(m.ts)}${who ? ` · ${esc(who)}` : ''}${m.project ? ` · ${esc(m.project)}` : ''}${m.note ? ` · ${esc(m.note)}` : ''}</small></div>
    <div class="r"><b class="${m.delta < 0 ? 'neg' : 'pos'}">${qtyTxt(m.delta)}</b><small>${t.stock} ${m.stock_after}</small></div></li>`;
  const nAct = (LS.articles || []).filter((x) => x.active).length;
  const vt = (v, l) => `<button type="button" class="${LS.view === v ? 'on' : ''}" data-act="lgview" data-v="${v}">${l}</button>`;
  const head = `<div class="bandhead"><div class="greet lg-greet"><h2>${t.tab}</h2><p>${t.count(nAct)}</p></div></div>
    <div class="seg seg3 lg-seg band-seg" data-seg="lager"><span class="ind"></span>${vt('stock', t.vStock)}${vt('places', t.vPlaces)}${vt('moves', t.vMoves)}</div>`;
  const row = (x) => {
    const low = x.active && x.min_stock > 0 && x.stock <= x.min_stock;
    return `<li data-act="lgopen" data-id="${x.id}" class="${x.active ? '' : 'off'}">
      <span class="lg-th">${photoOf(x.id) ? `<img src="${photoOf(x.id)}" alt="" loading="lazy" />` : ICON.image}</span>
      <div><b>${esc(x.name)}</b><small>${esc(x.code)}${x.description ? ` · ${esc(x.description)}` : ''}${x.location ? ` · ${esc(x.location)}` : ''}${x.active ? '' : ` · ${t.inactive}`}</small></div>
      <div class="r"><b class="${low ? 'neg' : ''}">${x.stock}</b><small>${esc(x.unit)}${x.min_stock > 0 ? ` · min. ${x.min_stock}` : ''}${adm && x.alarm && x.min_stock > 0 ? ' · Push' : ''}</small></div></li>`;
  };
  if (LS.view === 'places') {
    const at = (p) => (LS.articles || []).filter((x) => (adm || x.active) && asPlace(x.location) === p);
    const cell = (p) => { const n = at(p).length;
      return `<button type="button" class="lg-pl${LS.place === p ? ' on' : ''}${n ? ' full' : ''}" data-act="lgplace" data-p="${p}"><b>${p}</b><small>${n ? t.count(n) : t.placeEmpty}</small></button>`; };
    const rows = [...RACK.levels].reverse().map((l) => `<div class="lg-rrow lg-r${l}">${Array.from({ length: RACK.per }, (_, i) => `${i === RACK.bay ? '<i class="lg-post"></i>' : ''}${cell(`${l}${i + 1}`)}`).join('')}</div>`).join('');
    const sel = LS.place ? at(LS.place).sort(byCode) : null;
    return `${head}
    <section class="card lg-rack"><p class="lg-rackt">${t.rack}</p>${rows}</section>
    ${adm ? `<div class="exp-alt lg-adm"><button class="link exp-pick" data-act="lgplabels">${ICON.image}<span>${t.placeLabels}</span></button></div>` : ''}
    <div class="exp-alt lg-adm"><button class="link exp-pick" data-act="lgplan">${ICON.download}<span>${t.plan}${LS.place ? ` · ${LS.place}` : ''}</span></button></div>
    ${!sel ? `<p class="hint center-t">${t.pickPlace}</p>`
      : `<h3 class="lg-plh">${t.placeHead(LS.place)}</h3>${sel.length ? `<div class="exp-alt lg-adm"><button class="link exp-pick" data-act="lgsheet">${ICON.download}<span>${t.sheet}</span></button></div>` : ''}${sel.length ? `<section class="card pad0"><ul class="list lg-list">${sel.map(row).join('')}</ul></section>` : `<p class="hint center-t">${t.placeEmpty}</p>`}`}`;
  }
  if (LS.view === 'moves') {
    const src = adm ? LS.all : LS.mine;
    const mq = LS.mq.trim().toLowerCase();
    const hits = src.filter((m) => !mq || `${m.articles?.name || m.article || ''} ${m.code || ''} ${m.who || ''} ${m.project || ''} ${m.note || ''}`.toLowerCase().includes(mq));
    return `${head}
    <input class="lg-search" type="search" data-lgsearch="m" value="${esc(LS.mq)}" placeholder="${t.searchMoves}" />
    ${hits.length ? `<section class="card pad0"><ul class="list lg-list">${hits.slice(0, LS.shown).map((m) => move(m, adm ? m.who : '')).join('')}</ul></section>
      ${hits.length > LS.shown ? `<div class="lg-more"><button class="link exp-pick" data-act="lgmore">${t.more} (${hits.length - LS.shown})</button></div>` : ''}`
      : `<p class="hint center-t">${src.length ? t.noHit : t.noMoves}</p>`}`;
  }
  // Nach Kategorie gruppieren; beim Suchen alles offen
  const groups = new Map();
  for (const x of list) { const c = x.category || t.noCat; if (!groups.has(c)) groups.set(c, []); groups.get(c).push(x); }
  const cats = [...groups.keys()].sort((p, r) => (p === t.noCat) - (r === t.noCat) || p.localeCompare(r, 'de'));
  const grouped = cats.length > 1;
  const anyOpen = cats.some((c) => LS.open[c]);
  const body = !list.length ? `<p class="hint center-t">${(LS.articles || []).length ? t.noHit : adm ? t.empty : t.emptyEmp}</p>`
    : !grouped ? `<section class="card pad0"><ul class="list lg-list">${list.map(row).join('')}</ul></section>`
    : `${q ? '' : `<div class="lg-more lg-toggle"><button class="link" data-act="lgall">${anyOpen ? t.allClose : t.allOpen}</button></div>`}
      ${cats.map((c) => {
        const xs = groups.get(c), open = !!q || !!LS.open[c];
        const lowC = xs.filter((x) => x.active && x.min_stock > 0 && x.stock <= x.min_stock).length;
        return `<section class="card pad0 lg-cat${open ? ' open' : ''}">
          <button type="button" class="lg-cath" data-act="lgcat" data-c="${esc(c)}"><span class="lg-chev"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></span><b>${esc(c)}</b>
            ${lowC ? `<span class="lg-low">${ICON.warn}${lowC}</span>` : ''}<small>${xs.length}</small></button>
          ${open ? `<ul class="list lg-list">${xs.map(row).join('')}</ul>` : ''}</section>`; }).join('')}`;
  return `${head}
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
  ${body}`;
}

// Klicks aus dem Reiter (main.js reicht data-act="lg…" weiter)
export function lagerAct(a, el) {
  if (a === 'lgscan') openScanner();
  else if (a === 'lgopen') { const x = LS.articles.find((r) => r.id === el.dataset.id); if (x) openBook(x); }
  else if (a === 'lgnew') openArticle({ code: '' });
  else if (a === 'lglabels') labelsPdf((LS.articles || []).filter((x) => x.active).sort(byCode));
  else if (a === 'lgexcel') excelExport();
  else if (a === 'lgview') { LS.view = el.dataset.v; LS.shown = 30; ctx.render(); }
  else if (a === 'lgmore') { LS.shown += 50; ctx.render(); }
  else if (a === 'lgplace') { const p = el.dataset.p; LS.place = LS.place === p ? null : p; ctx.render(); }
  else if (a === 'lgplabels') placeLabelsPdf();
  else if (a === 'lgplan') planPdf(LS.place);
  else if (a === 'lgsheet' && LS.place) sheetPdf(LS.place, (LS.articles || []).filter((x) => x.active && asPlace(x.location) === LS.place).sort(byCode));
  else if (a === 'lgcat') { const c = el.dataset.c; LS.open[c] = !LS.open[c]; ctx.render(); }
  else if (a === 'lgall') {
    const cats = [...new Set((LS.articles || []).map((x) => x.category || L().noCat))];
    const open = !cats.some((c) => LS.open[c]);
    LS.open = Object.fromEntries(cats.map((c) => [c, open])); ctx.render();
  }
  else return false;
  return true;
}
export function lagerInput(t) {
  if (t.dataset.lgsearch === undefined) return false;
  const m = t.dataset.lgsearch === 'm';
  if (m) { LS.mq = t.value; LS.shown = 30; } else LS.q = t.value;
  const pos = t.selectionStart;
  ctx.render();
  const n = document.querySelector(m ? '[data-lgsearch="m"]' : '[data-lgsearch]:not([data-lgsearch="m"])');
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
  else if (asPlace(code)) { LS.view = 'places'; LS.place = asPlace(code); ctx.render(); }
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
    const [{ BrowserMultiFormatReader }, { DecodeHintType, BarcodeFormat }] = await Promise.all([import('@zxing/browser'), import('@zxing/library')]);
    if (!ov || ov.el !== el) return;
    // nur Strichcodes: eigene Etiketten (Code 128) und Hersteller-Codes (EAN/Code 39) -> schneller und zuverlässiger
    const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.CODE_128, BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.CODE_39, BarcodeFormat.UPC_A]], [DecodeHintType.TRY_HARDER, true]]);
    const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 80 });
    const controls = await reader.decodeFromConstraints(
      { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } },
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
    ${photoOf(x.id) ? `<img class="lg-photo" src="${photoOf(x.id)}" alt="" />` : ''}
    ${x.description ? `<p class="lg-meta lg-desc">${esc(x.description)}</p>` : ''}
    <p class="lg-meta">${esc(x.code)}${x.location ? ` · ${t.place} ${esc(x.location)}` : ''}${x.maker ? ` · ${esc(x.maker)}${x.maker_no ? ` ${esc(x.maker_no)}` : ''}` : ''}</p>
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

// Foto verkleinern (max. 480 px, JPEG) -> data:-URL
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('Bild nicht lesbar')); i.src = url; });
    const k = Math.min(1, 480 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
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
    <label class="fld"><span>${t.desc}</span><input name="description" maxlength="120" value="${esc(x.description || '')}" placeholder="${t.descPh}" /></label>
    <label class="fld"><span>${t.cat}</span><input name="category" maxlength="60" list="lg-cats" value="${esc(x.category || '')}" placeholder="${t.catPh}" /></label>
    <datalist id="lg-places">${[...new Set([...PLACES, ...(LS.articles || []).map((r) => r.location).filter(Boolean)])].map((c) => `<option value="${esc(c)}"></option>`).join('')}</datalist>
    <datalist id="lg-cats">${[...new Set((LS.articles || []).map((r) => r.category).filter(Boolean))].sort().map((c) => `<option value="${esc(c)}"></option>`).join('')}</datalist>
    <div class="lg-ph">${photoOf(x.id) ? `<img src="${photoOf(x.id)}" alt="" />` : `<span>${ctx.ICON.camera}</span>`}
      <div><label class="link exp-pick">${ctx.ICON.camera}<span>${t.photoAdd}</span><input type="file" accept="image/*" name="photo" hidden /></label>
      ${photoOf(x.id) ? `<button type="button" class="link danger" data-lgphdel>${t.photoDel}</button>` : ''}</div></div>
    <div class="exp-grid">
      <label class="fld"><span>${t.maker}</span><input name="maker" maxlength="60" value="${esc(x.maker || '')}" placeholder="z. B. Phoenix Contact" /></label>
      <label class="fld"><span>${t.makerNo}</span><input name="maker_no" maxlength="40" value="${esc(x.maker_no || '')}" /></label>
      <label class="fld"><span>${t.eldas}</span><input name="eldas" maxlength="40" inputmode="numeric" value="${esc(x.eldas || '')}" /></label>
    </div>
    <label class="fld"><span>${t.code}</span><input name="code" maxlength="64" value="${esc(x.code || '')}" placeholder="${nextCode()}" autocomplete="off" /></label>
    <p class="hint lg-h">${t.codeHint}</p>
    <div class="exp-grid">
      <label class="fld"><span>${t.unit}</span><input name="unit" maxlength="20" value="${esc(x.unit || 'Stk')}" /></label>
      <label class="fld"><span>${t.place}</span><input name="location" maxlength="40" list="lg-places" value="${esc(x.location || '')}" placeholder="A1" /></label>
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
  let photo = null;   // undefined = löschen, string = neu, null = unverändert
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-lglabel]')) labelsPdf([x]);
    if (e.target.closest('[data-lgphdel]')) { photo = undefined; el.querySelector('.lg-ph img')?.remove(); e.target.closest('[data-lgphdel]').remove(); }
  });
  f.photo.addEventListener('change', async () => {
    const file = f.photo.files?.[0]; f.photo.value = '';
    if (!file) return;
    try {
      photo = await shrink(file);
      const box = el.querySelector('.lg-ph'); box.querySelector('img, span')?.remove();
      box.insertAdjacentHTML('afterbegin', `<img src="${photo}" alt="" />`);
    } catch (e2) { err.textContent = t.error + (e2.message || e2); err.hidden = false; }
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = f.name.value.trim();
    if (!name) { err.textContent = t.needName; err.hidden = false; return; }
    const row = {
      name, code: f.code.value.trim() || nextCode(), unit: f.unit.value.trim() || 'Stk',
      location: asPlace(f.location.value) || f.location.value.trim(), min_stock: Math.max(0, parseInt(f.min.value, 10) || 0),
      alarm: f.alarm.checked, maker: f.maker.value.trim(), maker_no: f.maker_no.value.trim(), eldas: f.eldas.value.trim(),
      category: f.category.value.trim(), description: f.description.value.trim(),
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
    const aid = res.data.id;
    if (photo) {
      const ph = await ctx.sb.from('article_photos').upsert({ article_id: aid, data: photo, updated_at: new Date().toISOString() });
      if (ph.error) ctx.toast(t.error + ph.error.message, true);
    } else if (photo === undefined) {
      await ctx.sb.from('article_photos').delete().eq('article_id', aid);
      delete LS.photos[aid];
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
// Nur Strichcode (Code 128), möglichst gross; darüber Name, Lager-Code und Regalplatz.
const winAnsi = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/[^\x20-\x7E\xA0-\xFF€]/g, '?');
async function labelsPdf(items) {
  const t = L();
  if (!items.length) { ctx.toast(t.noActive, true); return; }
  try {
    const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const mm = (v) => (v * 72) / 25.4;
    const W = 210, H = 297, cols = 3, rows = 8, lw = 70, lh = 37.125;
    let page;
    for (let i = 0; i < items.length; i++) {
      const x = items[i], k = i % (cols * rows);
      if (k === 0) page = doc.addPage([mm(W), mm(H)]);
      const cx = (k % cols) * lw, cy = H - (Math.floor(k / cols) + 1) * lh;   // linke untere Ecke des Etiketts
      // Strichcode unten, so breit wie möglich (mit Ruhezone links/rechts)
      const bits = code128(x.code), mod = Math.min(0.5, (lw - 10) / bits.length), bw = bits.length * mod;
      const bx = cx + (lw - bw) / 2, by = cy + 3, bh = 14;
      for (let b = 0; b < bits.length;) {
        if (bits[b] !== '1') { b++; continue; }
        let e = b; while (bits[e] === '1') e++;
        page.drawRectangle({ x: mm(bx + b * mod), y: mm(by), width: mm((e - b) * mod), height: mm(bh), color: rgb(0, 0, 0) });
        b = e;
      }
      // Text oben: Name (max. 2 Zeilen), darunter Code und Regalplatz
      const tx = cx + 4, tw = mm(lw - 8);
      const words = winAnsi(x.name).split(/\s+/), lines = [];
      let cur = '';
      for (const w of words) {
        const n = cur ? `${cur} ${w}` : w;
        if (bold.widthOfTextAtSize(n, 11) <= tw) cur = n; else { if (cur) lines.push(cur); cur = w; }
      }
      if (cur) lines.push(cur);
      let y = cy + lh - 7.5;
      for (const ln of lines.slice(0, 2)) { page.drawText(ln, { x: mm(tx), y: mm(y), size: 11, font: bold, maxWidth: tw }); y -= 4.6; }
      if (lines.length < 2 && x.description) page.drawText(winAnsi(x.description), { x: mm(tx), y: mm(y + 0.6), size: 8.5, font, maxWidth: tw });
      const sub = [x.code, x.location ? `${t.place} ${x.location}` : ''].filter(Boolean).join('   ');
      page.drawText(winAnsi(sub), { x: mm(tx), y: mm(by + bh + 2.2), size: 8.5, font, color: rgb(0.2, 0.2, 0.2), maxWidth: tw });
    }
    const bytes = await doc.save();
    await ctx.saveFile(bytes, items.length === 1 ? `${t.fileLabels}_${items[0].code}.pdf` : `${t.fileLabels}_${dayKey(new Date())}.pdf`);
  } catch (e) { ctx.toast(t.error + (e.message || e), true); }
}

// Platz-Etiketten fürs Palettenregal: A4 mit 2 × 5 Etiketten à 105 × 57 mm (z. B. Avery 3425), grosser Name + Code 128
async function placeLabelsPdf() {
  const t = L();
  try {
    const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const mm = (v) => (v * 72) / 25.4;
    const W = 210, H = 297, cols = 2, rows = 5, lw = 105, lh = 57, top = (H - rows * lh) / 2;
    let page;
    PLACES.forEach((p, i) => {
      const k = i % (cols * rows);
      if (k === 0) page = doc.addPage([mm(W), mm(H)]);
      const cx = (k % cols) * lw, cy = H - top - (Math.floor(k / cols) + 1) * lh;
      const size = 64, tw = bold.widthOfTextAtSize(p, size);
      page.drawText(p, { x: mm(cx + lw / 2) - tw / 2, y: mm(cy + 26), size, font: bold });
      const sub = winAnsi(t.rack), sw = font.widthOfTextAtSize(sub, 9);
      page.drawText(sub, { x: mm(cx + lw / 2) - sw / 2, y: mm(cy + lh - 8), size: 9, font, color: rgb(0.35, 0.35, 0.35) });
      const bits = code128(p), mod = 0.6, bw = bits.length * mod, bx = cx + (lw - bw) / 2, by = cy + 7, bh = 15;
      for (let b = 0; b < bits.length;) {
        if (bits[b] !== '1') { b++; continue; }
        let e = b; while (bits[e] === '1') e++;
        page.drawRectangle({ x: mm(bx + b * mod), y: mm(by), width: mm((e - b) * mod), height: mm(bh), color: rgb(0, 0, 0) });
        b = e;
      }
    });
    await ctx.saveFile(await doc.save(), `${t.filePlaces}.pdf`);
  } catch (e) { ctx.toast(t.error + (e.message || e), true); }
}

// Rote Kopfleiste mit weissem NPS-Logo links und Titel rechts (für Lager-PDFs)
let logoW;
async function brandBar(doc, page, W, H, title, bold, rgb) {
  const mm = (v) => (v * 72) / 25.4, bh = 16;
  page.drawRectangle({ x: 0, y: mm(H - bh), width: mm(W), height: mm(bh), color: rgb(0.784, 0.063, 0.18) });
  try {
    if (logoW === undefined) { const r = await fetch(`${import.meta.env.BASE_URL}logo-white.png`); logoW = r.ok ? new Uint8Array(await r.arrayBuffer()) : null; }
    if (logoW) { const img = await doc.embedPng(logoW), h = mm(10), w = (img.width / img.height) * h; page.drawImage(img, { x: mm(12), y: mm(H - bh / 2) - h / 2, width: w, height: h }); }
  } catch { /* ohne Logo */ }
  if (title) { const s = winAnsi(title), size = 15; page.drawText(s, { x: mm(W - 12) - bold.widthOfTextAtSize(s, size), y: mm(H - bh / 2) - size * 0.35, size, font: bold, color: rgb(1, 1, 1) }); }
  return H - bh;
}

// Palettenschein zum Aufkleben: Platzname gross mit Code 128, darunter Inhaltsliste (A4, mehrere Seiten bei Bedarf)
async function sheetPdf(place, items) {
  const t = L();
  if (!items.length) { ctx.toast(t.noActive, true); return; }
  try {
    const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const mm = (v) => (v * 72) / 25.4, RED = rgb(0.784, 0.063, 0.18), GREY = rgb(0.35, 0.35, 0.35);
    const W = 210, H = 297, M = 14;
    const cut = (txt, f, size, w) => { let s = winAnsi(txt || ''); while (s && f.widthOfTextAtSize(s, size) > mm(w)) s = s.slice(0, -4) + '...'; return s; };
    const colX = [M, M + 30, M + 120, W - M];   // Code | Artikel | Hersteller | Bestand (rechtsbündig)
    let page, y;
    const header = async (first) => {
      page = doc.addPage([mm(W), mm(H)]);
      y = (await brandBar(doc, page, W, H, t.rack, bold, rgb)) - 10;
      if (first) {
        const size = 110, tw = bold.widthOfTextAtSize(place, size);
        page.drawText(place, { x: mm(W / 2) - tw / 2, y: mm(y - 36), size, font: bold });
        const bits = code128(place), mod = 0.9, bw = bits.length * mod, bx = (W - bw) / 2, by = y - 62, bh = 20;
        for (let b = 0; b < bits.length;) {
          if (bits[b] !== '1') { b++; continue; }
          let e = b; while (bits[e] === '1') e++;
          page.drawRectangle({ x: mm(bx + b * mod), y: mm(by), width: mm((e - b) * mod), height: mm(bh), color: rgb(0, 0, 0) });
          b = e;
        }
        const sub = winAnsi(`${t.count(items.length)} · ${t.standAt(fmtDate(dayKey(new Date())))}`), sw = font.widthOfTextAtSize(sub, 11);
        page.drawText(sub, { x: mm(W / 2) - sw / 2, y: mm(by - 8), size: 11, font, color: GREY });
        y = by - 18;
      }
      if (items.length > 22) { y -= 2; return; }
      t.sheetCols.forEach((c, i) => {
        const tx = winAnsi(c), x = i === 3 ? mm(colX[3]) - bold.widthOfTextAtSize(tx, 10) : mm(colX[i]);
        page.drawText(tx, { x, y: mm(y), size: 10, font: bold, color: RED });
      });
      y -= 3; page.drawLine({ start: { x: mm(M), y: mm(y) }, end: { x: mm(W - M), y: mm(y) }, thickness: 1, color: RED }); y -= 6;
    };
    await header(true);
    if (items.length <= 22) {
      for (const x of items) {
        if (y < 18) await header(false);
        page.drawText(winAnsi(x.code), { x: mm(colX[0]), y: mm(y), size: 10, font });
        page.drawText(cut(x.name, bold, 10.5, 88), { x: mm(colX[1]), y: mm(y), size: 10.5, font: bold });
        if (x.description) page.drawText(cut(x.description, font, 8, 88), { x: mm(colX[1]), y: mm(y - 3.6), size: 8, font, color: GREY });
        page.drawText(cut(x.maker, font, 10, 50), { x: mm(colX[2]), y: mm(y), size: 10, font });
        const st = winAnsi(`${x.stock} ${x.unit}`);
        page.drawText(st, { x: mm(colX[3]) - bold.widthOfTextAtSize(st, 11), y: mm(y), size: 11, font: bold });
        y -= x.description ? 9.5 : 7;
        page.drawLine({ start: { x: mm(M), y: mm(y + 3.4) }, end: { x: mm(W - M), y: mm(y + 3.4) }, thickness: 0.4, color: rgb(0.85, 0.85, 0.85) });
      }
    } else {
      // Viele Artikel: zwei Spalten (Code · Typ + Hersteller · Bestand), damit der Schein auf eine Seite passt
      const y0 = y, half = (W - 2 * M - 8) / 2, rowH = Math.min(7, (y0 - 12) / Math.ceil(items.length / 2));
      items.forEach((x, i) => {
        const c = i < Math.ceil(items.length / 2) ? 0 : 1, r = c ? i - Math.ceil(items.length / 2) : i;
        const bx = M + c * (half + 8), yy = y0 - r * rowH;
        page.drawText(winAnsi(x.code.replace(/^NPS-/, '')), { x: mm(bx), y: mm(yy), size: 8, font, color: GREY });
        const st = winAnsi(`${x.stock}${x.unit === 'Stk' ? '' : ` ${x.unit}`}`);
        const nm = cut(`${x.name}`, bold, 9, half - 30), nw = bold.widthOfTextAtSize(nm, 9);
        page.drawText(nm, { x: mm(bx + 10), y: mm(yy), size: 9, font: bold });
        page.drawText(cut(x.maker, font, 7.5, half - 32 - nw / mm(1)), { x: mm(bx + 10) + nw + 4, y: mm(yy), size: 7.5, font, color: GREY });
        page.drawText(st, { x: mm(bx + half) - bold.widthOfTextAtSize(st, 10), y: mm(yy), size: 10, font: bold });
        page.drawLine({ start: { x: mm(bx), y: mm(yy - rowH + 4.6) }, end: { x: mm(bx + half), y: mm(yy - rowH + 4.6) }, thickness: 0.3, color: rgb(0.85, 0.85, 0.85) });
      });
    }
    await ctx.saveFile(await doc.save(), `${t.fileSheet}_${place}_${dayKey(new Date())}.pdf`);
  } catch (e) { ctx.toast(t.error + (e.message || e), true); }
}

// Regalplan zum Aufkleben (A4 quer): 3 Ebenen × 6 Plätze, gewählter Platz rot hervorgehoben
async function planPdf(here) {
  const t = L();
  try {
    const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const mm = (v) => (v * 72) / 25.4, RED = rgb(0.784, 0.063, 0.18), INK = rgb(0.16, 0.18, 0.22), SOFT = rgb(0.957, 0.961, 0.969);
    const BLUE = rgb(0.12, 0.23, 0.45), ORANGE = rgb(0.91, 0.45, 0.23);
    const W = 297, H = 210, page = doc.addPage([mm(W), mm(H)]);
    const ctr = (txt, f, size, x, y, color = INK) => { const s = winAnsi(txt); page.drawText(s, { x: mm(x) - f.widthOfTextAtSize(s, size) / 2, y: mm(y), size, font: f, color }); };
    await brandBar(doc, page, W, H, t.rack, bold, rgb);
    const L0 = 34, R0 = W - 20, post = 2.5, gap = 4, cellH = 36, rowGap = 10, base = 34;
    const cw = (R0 - L0 - 3 * post - 2 * RACK.per * gap) / RACK.per;
    const n = RACK.levels.length, topY = base + n * (cellH + rowGap);
    const posts = [L0, L0 + post + RACK.bay * (cw + 2 * gap), R0 - post];
    for (const px of posts) page.drawRectangle({ x: mm(px), y: mm(base - 6), width: mm(post), height: mm(topY - base + 4), color: BLUE });
    RACK.levels.forEach((lv, li) => {
      const y0 = base + li * (cellH + rowGap);
      ctr(lv, bold, 22, L0 - 12, y0 + cellH / 2 - 4, rgb(0.6, 0.62, 0.66));
      if (li) page.drawRectangle({ x: mm(L0), y: mm(y0 - 4), width: mm(R0 - L0), height: mm(1.6), color: ORANGE });
      for (let i = 0; i < RACK.per; i++) {
        const p = `${lv}${i + 1}`, on = p === here;
        const x = L0 + post + gap + i * (cw + 2 * gap) + (i >= RACK.bay ? post : 0);
        page.drawRectangle({ x: mm(x), y: mm(y0), width: mm(cw), height: mm(cellH - 4), color: on ? RED : SOFT });
        ctr(p, bold, 30, x + cw / 2, y0 + (on ? 14 : 11), on ? rgb(1, 1, 1) : INK);
        if (on) ctr(t.planHere, bold, 9.5, x + cw / 2, y0 + 5, rgb(1, 1, 1));
      }
    });
    page.drawRectangle({ x: mm(L0), y: mm(base - 6), width: mm(R0 - L0), height: mm(0.6), color: rgb(0.7, 0.7, 0.72) });
    page.drawRectangle({ x: mm(L0), y: mm(topY - 4), width: mm(R0 - L0), height: mm(1.6), color: ORANGE });
    ctr(t.planLegend, font, 11, (L0 + R0) / 2, 14, rgb(0.42, 0.44, 0.48));
    await ctx.saveFile(await doc.save(), `${t.filePlan}${here ? `_${here}` : ''}.pdf`);
  } catch (e) { ctx.toast(t.error + (e.message || e), true); }
}

// ---------------- Excel ----------------
// Excel kennt keine Zeitzonen: Zürcher Uhrzeit als "Wandzeit" übergeben
const wall = (ts) => { const d = new Date(ts), [y, m, dd] = dayKey(d).split('-').map(Number), [h, mi] = hhmm(d).split(':').map(Number); return new Date(Date.UTC(y, m - 1, dd, h, mi)); };
const toBlob = (c) => new Promise((ok) => c.toBlob(ok, 'image/png'));
const loadImg = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('Bild')); i.src = src; });
// Strichcode als PNG (für Excel)
async function barcodePng(code) {
  const bits = code128(code), m = 4, q = 12 * m, bh = 110, th = 52;
  const c = document.createElement('canvas');
  c.width = bits.length * m + 2 * q; c.height = bh + th + 8;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
  for (let i = 0; i < bits.length; i++) if (bits[i] === '1') g.fillRect(q + i * m, 4, m, bh);
  g.font = 'bold 44px ui-monospace, Menlo, Consolas, monospace'; g.textAlign = 'center'; g.fillText(code, c.width / 2, bh + th);
  return { blob: await toBlob(c), w: c.width, h: c.height };
}
async function excelExport() {
  const t = L();
  if (!navigator.onLine) { ctx.toast(t.offline, true); return; }
  ctx.toast(t.loading);
  try {
    await loadPhotos().catch(() => {});
    const [{ default: writeXlsxFile }, moves] = await Promise.all([
      import('write-excel-file/universal-single-thread'),
      ctx.sb.rpc('lager_protokoll', { p_from: '2000-01-01T00:00:00Z' }),
    ]);
    if (moves.error) throw moves.error;
    const RED = '#B51D2A', LINE = '#D5D8DE', DARK = '#2B2F36';
    // nach Hersteller gruppiert (A–Z, ohne Hersteller zuletzt), darin nach Lager-Code
    const mk = (x) => (x.maker || '').trim();
    const arts = (LS.articles || []).filter((x) => x.active)
      .sort((a, b) => (!mk(a)) - (!mk(b)) || mk(a).localeCompare(mk(b), 'de') || byCode(a, b));
    // Spalten: Foto | Artikel | Hersteller | Hersteller-Art.-Nr. | ELDAS | Lager-Code | Regalplatz | Bestand | Barcode
    const widths = [14, 24, 14, 17, 12, 12, 10, 10, 26];
    const colPx = (c) => Math.round(widths[c] * 7 + 5);
    const ROWPT = 96, rowPx = Math.round(ROWPT * 96 / 72);
    const cell = (value, o = {}) => ({ value, alignVertical: 'center', align: 'center', wrap: true, fontSize: 11, textColor: '#15171B', backgroundColor: '#FFFFFF', borderColor: LINE, borderStyle: 'thin', ...o });
    // reine Ziffern als Zahl speichern, sonst zeigt Excel gruene Warnecken
    const num = (v) => (/^\d{1,15}$/.test(v || '') ? cell(Number(v), { type: Number, format: '0' }) : cell(v || ''));
    const images = [];
    const place = (blob, natW, natH, dispW, dispH, row, col, cellW, cellH) => {
      // write-excel-file rechnet auch die Offsets mit 96/dpi um, darum hier zurueckskalieren
      const dpi = Math.round(96 * natW / dispW), k = dpi / 96;
      images.push({ content: blob, contentType: 'image/png', width: natW, height: natH, dpi,
        anchor: { row, column: col }, offsetX: Math.max(0, Math.round((cellW - dispW) / 2 * k)), offsetY: Math.max(0, Math.round((cellH - dispH) / 2 * k)) });
    };
    // Kopf: Logo, Titel, Datum, roter Balken
    const now = new Date();
    const head = [
      [{ value: '', height: 46 }, null, cell(t.title, { columnSpan: 4, align: 'left', fontSize: 18, fontWeight: 'bold', borderStyle: undefined, borderColor: undefined, wrap: false }), null, null, null,
        cell(`${t.standAt(fmtDate(dayKey(now)))} ${hhmm(now)}`, { columnSpan: 3, align: 'right', textColor: '#6B717C', borderStyle: undefined, borderColor: undefined }), null, null],
      widths.map(() => ({ value: '', backgroundColor: RED, height: 5 })),
      [{ value: '', height: 8 }],
      [t.photo, t.name, t.maker, t.makerNo, t.eldas, t.xCode, t.place, t.xStock, t.xBar]
        .map((v) => cell(v, { fontWeight: 'bold', textColor: '#FFFFFF', backgroundColor: DARK, fontSize: 11, height: 34 })),
    ];
    try {
      const logo = await loadImg(new URL('logo-black.png', document.baseURI).href);
      const c = document.createElement('canvas'); c.width = logo.naturalWidth; c.height = logo.naturalHeight;
      c.getContext('2d').drawImage(logo, 0, 0);
      const lw = 190, lh = Math.round(lw * c.height / c.width);
      place(await toBlob(c), c.width, c.height, lw, lh, 1, 1, lw, Math.round(46 * 96 / 72));
    } catch { /* ohne Logo */ }
    const body = [];
    let lastMk = null;
    for (let k = 0; k < arts.length; k++) {
      const x = arts[k];
      if (mk(x) !== lastMk) {   // Zwischenzeile mit dem Herstellernamen
        lastMk = mk(x);
        body.push([cell(lastMk || t.noMaker, { columnSpan: 9, align: 'left', fontWeight: 'bold', fontSize: 13, textColor: RED, backgroundColor: '#F4F5F7', height: 26 }), ...Array(8).fill(null)]);
      }
      const r = head.length + body.length + 1;
      const low = x.min_stock > 0 && x.stock <= x.min_stock;
      body.push([
        cell('', { height: ROWPT }),
        cell(x.description ? `${x.name}\n${x.description}` : x.name, { align: 'left', fontWeight: 'bold', fontSize: 13, wrap: true }),
        cell(x.maker || ''), num(x.maker_no), num(x.eldas),
        cell(x.code, { fontWeight: 'bold', fontSize: 13, textColor: RED }),
        cell(x.location || ''),
        cell(`${x.stock} ${x.unit}${x.min_stock > 0 ? `\nmin. ${x.min_stock}` : ''}`, { fontWeight: 'bold', fontSize: 13, textColor: low ? RED : '#15171B' }),
        cell(''),
      ]);
      const ph = photoOf(x.id);
      if (ph) {
        const img = await loadImg(ph), c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0);
        let dw = colPx(0) - 16, dh = Math.round(dw * c.height / c.width);
        if (dh > rowPx - 16) { dh = rowPx - 16; dw = Math.round(dh * c.width / c.height); }
        place(await toBlob(c), c.width, c.height, dw, dh, r, 1, colPx(0), rowPx);
      }
      const bc = await barcodePng(x.code), dw = colPx(8) - 20, dh = Math.round(dw * bc.h / bc.w);
      place(bc.blob, bc.w, bc.h, dw, dh, r, 9, colPx(8), rowPx);
    }
    const mh = (v) => cell(v, { fontWeight: 'bold', textColor: '#FFFFFF', backgroundColor: DARK, height: 24 });
    const s2 = [t.xMoves.map(mh), ...moves.data.map((m) => [
      cell(wall(m.ts), { type: Date, format: 'dd.mm.yyyy hh:mm' }), cell(m.who), cell(m.code), cell(m.article, { align: 'left' }),
      cell(m.delta, { type: Number, textColor: m.delta < 0 ? RED : '#1F9D55', fontWeight: 'bold' }), cell(m.unit), cell(m.stock_after, { type: Number }),
      cell(m.project || ''), cell(m.note || '', { align: 'left' }),
    ])];
    const blob = await writeXlsxFile([
      { data: [...head, ...body], sheet: t.xBestand, columns: widths.map((width) => ({ width })), images, showGridLines: false, orientation: 'landscape' },
      { data: s2, sheet: t.xBuch, columns: [17, 18, 13, 32, 9, 9, 14, 18, 30].map((width) => ({ width })), stickyRowsCount: 1, orientation: 'landscape' },
    ], { fontFamily: 'Calibri', fontSize: 10 }).toBlob();
    await ctx.saveFile(new Uint8Array(await blob.arrayBuffer()), `${t.file}_${dayKey(new Date())}.xlsx`,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  } catch (e) { console.error(e); ctx.toast(t.error + (e.message || e), true); }
}
