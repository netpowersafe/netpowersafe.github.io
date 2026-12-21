// Zeitgutschrift (Zuschlag) verständlich beschreiben, z. B. „+0:10 Gutschrift: 0:41 Nachtarbeit × 25 %“
import { CONFIG } from '../config.js';
import { fmtMin } from './time.js';

const TXT = {
  de: { credit: 'Gutschrift', night: 'Nachtarbeit', sat: 'Samstag', sun: 'Sonntag/Feiertag' },
  fr: { credit: 'crédit', night: 'travail de nuit', sat: 'samedi', sun: 'dimanche/férié' },
};
const pct = (r) => `${Math.round(r * 100)} %`;

/** null, wenn kein Zuschlag; sonst { head: '+0:10 Gutschrift', why: '0:41 Nachtarbeit × 25 %' } */
export function bonusParts(d, lang = 'de') {
  if (!d?.bonus) return null;
  const x = TXT[lang === 'fr' ? 'fr' : 'de'], s = CONFIG.surcharge;
  const why = [
    d.nightMin ? `${fmtMin(d.nightMin)} ${x.night} × ${pct(s.night)}` : null,
    d.saturdayMin ? `${fmtMin(d.saturdayMin)} ${x.sat} × ${pct(s.saturday)}` : null,
    d.sundayMin ? `${fmtMin(d.sundayMin)} ${x.sun} × ${pct(s.sunday)}` : null,
  ].filter(Boolean).join(' + ');
  return { head: `+${fmtMin(d.bonus)} ${x.credit}`, why };
}

/** eine Zeile, Teile ohne Umbruch in sich (für PDFs) */
export function bonusLine(d, lang = 'de') {
  const b = bonusParts(d, lang);
  if (!b) return null;
  return (b.why ? `${b.head}: ${b.why}` : b.head).replace(/ /g, '\u00a0');
}
