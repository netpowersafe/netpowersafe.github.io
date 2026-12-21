// Zeitgutschrift (Zuschlag) verständlich beschreiben, z. B. „Nacht 0:41 zählt 0:51 (+0:10)“:
// die Nachtzeit ist schon voll in der Arbeitszeit, die +0:10 kommen obendrauf.
import { CONFIG } from '../config.js';
import { fmtMin } from './time.js';

const TXT = {
  de: { credit: 'Gutschrift', night: 'Nacht', sat: 'Samstag', sun: 'Sonntag/Feiertag', counts: 'zählt' },
  fr: { credit: 'crédit', night: 'Nuit', sat: 'Samedi', sun: 'Dimanche/férié', counts: 'compte' },
};

/** null, wenn kein Zuschlag; sonst { head: '+0:10 Gutschrift', why: 'Nacht 0:41 zählt 0:51 (+0:10)' } */
export function bonusParts(d, lang = 'de') {
  if (!d?.bonus) return null;
  const x = TXT[lang === 'fr' ? 'fr' : 'de'], s = CONFIG.surcharge;
  const parts = [[x.night, d.nightMin, s.night], [x.sat, d.saturdayMin, s.saturday], [x.sun, d.sundayMin, s.sunday]].filter(([, m]) => m > 0);
  // Gutschrift je Teil runden, Rest dem letzten Teil geben, damit die Summe genau stimmt
  let left = d.bonus;
  const why = parts.map(([name, min, rate], i) => {
    const plus = i === parts.length - 1 ? left : Math.round(min * rate);
    left -= plus;
    return `${name} ${fmtMin(min)} ${x.counts} ${fmtMin(min + plus)} (+${fmtMin(plus)})`;
  }).join(' · ');
  return { head: `+${fmtMin(d.bonus)} ${x.credit}`, why };
}

/** eine Zeile für PDFs; die einzelnen Teile werden nicht in sich umbrochen */
export function bonusLine(d, lang = 'de') {
  const b = bonusParts(d, lang);
  if (!b) return null;
  return b.why ? b.why.split(' · ').map((p) => p.replace(/ /g, '\u00a0')).join(' · ') : b.head.replace(/ /g, '\u00a0');
}
