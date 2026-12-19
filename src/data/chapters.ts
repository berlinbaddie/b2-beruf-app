export interface ChapterMeta {
  number: number;
  shortLabel: string;
  title: string;
  grammarFocus: string;
  topicsEn: string;
}

export const ASPEKTE_CHAPTERS: ChapterMeta[] = [
  {
    number: 1,
    shortLabel: 'K1',
    title: 'Mein Beruf',
    grammarFocus: 'Wortstellung im Satz, Negation',
    topicsEn: 'Commuting, Agentur für Arbeit, qualifications & degree recognition',
  },
  {
    number: 2,
    shortLabel: 'K2',
    title: 'Mein Weg in den Beruf',
    grammarFocus: 'Zweiteilige Konnektoren, um zu / ohne zu / anstatt zu',
    topicsEn: 'Job search, CV, training paths, job interviews & appointments',
  },
  {
    number: 3,
    shortLabel: 'K3',
    title: 'Neu in der Firma',
    grammarFocus: 'Vergleichssätze (als, wie, je … desto), das Wort es',
    topicsEn: 'First workday, probation period, small talk, duzen/siezen',
  },
  {
    number: 4,
    shortLabel: 'K4',
    title: 'Zusammenarbeiten',
    grammarFocus: 'Relativsätze (inkl. wer), Nomen-Verb-Verbindungen',
    topicsEn: 'Meetings, workplace conflicts, handovers & minutes (Protokoll)',
  },
  {
    number: 5,
    shortLabel: 'K5',
    title: 'Kennen Sie schon …?',
    grammarFocus: 'Passiv & Passiversatzformen, Indefinitpronomen',
    topicsEn: 'Trade fairs, company profiles, business trips & product pitches',
  },
  {
    number: 6,
    shortLabel: 'K6',
    title: 'Kommunikation ist alles',
    grammarFocus: 'Konjunktiv II (als ob / als wenn), Zustandspassiv (sein)',
    topicsEn: 'Teamwork, business phone calls, defects & online meetings',
  },
  {
    number: 7,
    shortLabel: 'K7',
    title: 'Was kann ich für Sie tun?',
    grammarFocus: 'Textzusammenhang, Modalsätze (indem / dadurch, dass)',
    topicsEn: 'Customer contact, formal emails, offers, orders & complaints',
  },
  {
    number: 8,
    shortLabel: 'K8',
    title: 'So geht’s!',
    grammarFocus: 'Verben/Nomen/Adjektive mit Präposition, Konjunktiv I',
    topicsEn: 'Parental leave, manuals, quality assurance, shift plans & labor law',
  },
  {
    number: 9,
    shortLabel: 'K9',
    title: 'Wie fühlst du dich?',
    grammarFocus: 'Nominalisierung von Verben, Modalpartikeln',
    topicsEn: 'Workplace health, performance reviews, resignation & feedback',
  },
  {
    number: 10,
    shortLabel: 'K10',
    title: 'Wie geht’s weiter?',
    grammarFocus: 'Partizipien als Adjektive, während & Genitiv-Präpositionen',
    topicsEn: 'Future of work, self-employment, official notices & upskilling',
  },
];

export const ALL_CHAPTER_NUMBERS = ASPEKTE_CHAPTERS.map((c) => c.number);

export function formatSelectedChaptersLabel(selected: number[]): string {
  const sorted = [...selected].sort((a, b) => a - b);
  if (sorted.length === 0) return 'No chapters';
  if (sorted.length === ALL_CHAPTER_NUMBERS.length) return 'All 10 Chapters';

  // Check if contiguous range (e.g. 1..3)
  const isContiguous = sorted.every(
    (num, idx) => idx === 0 || num === sorted[idx - 1] + 1
  );
  if (isContiguous && sorted.length > 1) {
    return `Kapitel ${sorted[0]}–${sorted[sorted.length - 1]}`;
  }
  if (sorted.length === 1) {
    return `Kapitel ${sorted[0]}`;
  }
  if (sorted.length <= 4) {
    return sorted.map((n) => `K${n}`).join(', ');
  }
  return `${sorted.length} Chapters`;
}
