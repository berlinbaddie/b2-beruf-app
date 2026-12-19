import seedVocabulary from '../data/vocabulary.json';
import seedGrammar from '../data/grammar.json';
import seedRedemittel from '../data/redemittel.json';
import seedVerbsPrepositions from '../data/verbsPrepositions.json';
import seedSynonymsAntonyms from '../data/synonymsAntonyms.json';
import { ALL_CHAPTER_NUMBERS } from '../data/chapters';
import type {
  ArticleType,
  GrammarTopic,
  ImportSummary,
  PartOfSpeech,
  RedemittelCategory,
  StudyContent,
  StudyProgress,
  SynonymAntonymPair,
  VerbPrepositionItem,
  VocabularyItem,
} from '../types';

const CUSTOM_CONTENT_KEY = 'b2_beruf_custom_content_v1';
const PROGRESS_KEY = 'b2_beruf_progress_v1';
const SELECTED_CHAPTERS_KEY = 'b2_beruf_selected_chapters_v1';

export const DEFAULT_SELECTED_CHAPTERS: number[] = [1, 2, 3];

export const EMPTY_CONTENT: StudyContent = {
  vocabulary: [],
  grammar: [],
  redemittel: [],
  verbsPrepositions: [],
  synonymsAntonyms: [],
};

export const EMPTY_PROGRESS: StudyProgress = {
  vocabMastered: [],
  vocabNeedsReview: [],
  grammarSolved: [],
  redemittelSolved: [],
  verbsSolved: [],
  synonymsSolved: [],
  antonymsSolved: [],
};

export function getSeedContent(): StudyContent {
  return {
    vocabulary: seedVocabulary as VocabularyItem[],
    grammar: seedGrammar as GrammarTopic[],
    redemittel: seedRedemittel as RedemittelCategory[],
    verbsPrepositions: seedVerbsPrepositions as VerbPrepositionItem[],
    synonymsAntonyms: seedSynonymsAntonyms as SynonymAntonymPair[],
  };
}

export function loadSelectedChapters(): number[] {
  try {
    const raw = localStorage.getItem(SELECTED_CHAPTERS_KEY);
    if (!raw) return [...DEFAULT_SELECTED_CHAPTERS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_SELECTED_CHAPTERS];
    const valid = parsed
      .filter((n): n is number => typeof n === 'number' && ALL_CHAPTER_NUMBERS.includes(n))
      .sort((a, b) => a - b);
    return valid.length > 0 ? Array.from(new Set(valid)) : [...DEFAULT_SELECTED_CHAPTERS];
  } catch {
    return [...DEFAULT_SELECTED_CHAPTERS];
  }
}

export function saveSelectedChapters(chapters: number[]): void {
  localStorage.setItem(SELECTED_CHAPTERS_KEY, JSON.stringify(chapters));
}

export function filterContentByChapters(
  content: StudyContent,
  selectedChapters: number[]
): StudyContent {
  const allowed = new Set(selectedChapters);
  const matchesChapter = (chapter?: number) =>
    chapter === undefined || chapter === null || allowed.has(chapter);

  return {
    vocabulary: content.vocabulary.filter((v) => matchesChapter(v.chapter)),
    grammar: content.grammar
      .filter((t) => matchesChapter(t.chapter))
      .map((t) => ({
        ...t,
        questions: t.questions.filter((q) =>
          matchesChapter(q.chapter ?? t.chapter)
        ),
      }))
      .filter((t) => t.questions.length > 0),
    redemittel: content.redemittel
      .map((c) => ({
        ...c,
        exercises: c.exercises.filter((e) => matchesChapter(e.chapter)),
        dialogues: c.dialogues.filter((d) => matchesChapter(d.chapter)),
      }))
      .filter((c) => c.exercises.length > 0 || c.dialogues.length > 0),
    verbsPrepositions: content.verbsPrepositions.filter((v) =>
      matchesChapter(v.chapter)
    ),
    synonymsAntonyms: content.synonymsAntonyms.filter((p) =>
      matchesChapter(p.chapter)
    ),
  };
}

export function loadCustomContent(): StudyContent {
  try {
    const raw = localStorage.getItem(CUSTOM_CONTENT_KEY);
    if (!raw) return { ...EMPTY_CONTENT };
    const parsed = JSON.parse(raw) as Partial<StudyContent>;
    return {
      vocabulary: Array.isArray(parsed.vocabulary) ? parsed.vocabulary : [],
      grammar: Array.isArray(parsed.grammar) ? parsed.grammar : [],
      redemittel: Array.isArray(parsed.redemittel) ? parsed.redemittel : [],
      verbsPrepositions: Array.isArray(parsed.verbsPrepositions)
        ? parsed.verbsPrepositions
        : [],
      synonymsAntonyms: Array.isArray(parsed.synonymsAntonyms)
        ? parsed.synonymsAntonyms
        : [],
    };
  } catch {
    return { ...EMPTY_CONTENT };
  }
}

export function saveCustomContent(custom: StudyContent): void {
  localStorage.setItem(CUSTOM_CONTENT_KEY, JSON.stringify(custom));
}

export function loadProgress(): StudyProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...EMPTY_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<StudyProgress>;
    return {
      vocabMastered: Array.isArray(parsed.vocabMastered) ? parsed.vocabMastered : [],
      vocabNeedsReview: Array.isArray(parsed.vocabNeedsReview)
        ? parsed.vocabNeedsReview
        : [],
      grammarSolved: Array.isArray(parsed.grammarSolved) ? parsed.grammarSolved : [],
      redemittelSolved: Array.isArray(parsed.redemittelSolved)
        ? parsed.redemittelSolved
        : [],
      verbsSolved: Array.isArray(parsed.verbsSolved) ? parsed.verbsSolved : [],
      synonymsSolved: Array.isArray(parsed.synonymsSolved) ? parsed.synonymsSolved : [],
      antonymsSolved: Array.isArray(parsed.antonymsSolved) ? parsed.antonymsSolved : [],
    };
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function saveProgress(progress: StudyProgress): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

export function normalizeGermanKey(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/^(der|die|das)\s+/i, '')
    .replace(/\s+/g, ' ');
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseChapterNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && value >= 1 && value <= 10) {
    return Math.floor(value);
  }
  return undefined;
}

function normalizeVocabularyInput(
  raw: Record<string, unknown>,
  defaultBatchId: string
): VocabularyItem | null {
  const rawWord = typeof raw.word === 'string' ? raw.word.trim() : '';
  const meaning = typeof raw.meaning === 'string' ? raw.meaning.trim() : '';
  if (!rawWord || !meaning) return null;

  let word = rawWord;
  let article: ArticleType = null;

  if (
    raw.article === 'der' ||
    raw.article === 'die' ||
    raw.article === 'das' ||
    raw.article === 'die (Pl.)'
  ) {
    article = raw.article;
  } else {
    const match = rawWord.match(/^(der|die|das)\s+(.+)$/i);
    if (match) {
      const art = match[1].toLowerCase() as 'der' | 'die' | 'das';
      article = art;
      word = match[2].trim();
    }
  }

  const validPos: PartOfSpeech[] = [
    'Nomen',
    'Verb',
    'Adjektiv',
    'Redewendung',
    'Adverb',
    'Sonstiges',
  ];
  const partOfSpeech: PartOfSpeech = validPos.includes(raw.partOfSpeech as PartOfSpeech)
    ? (raw.partOfSpeech as PartOfSpeech)
    : article
      ? 'Nomen'
      : 'Sonstiges';

  const batchId =
    typeof raw.batchId === 'string' && raw.batchId.trim()
      ? raw.batchId.trim()
      : defaultBatchId;

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : makeId('vocab'),
    word,
    article,
    plural: typeof raw.plural === 'string' ? raw.plural.trim() : undefined,
    partOfSpeech,
    meaning,
    example:
      typeof raw.example === 'string' && raw.example.trim()
        ? raw.example.trim()
        : `${article ? `${article} ` : ''}${word}.`,
    exampleTranslation:
      typeof raw.exampleTranslation === 'string'
        ? raw.exampleTranslation.trim()
        : undefined,
    praeteritum:
      typeof raw.praeteritum === 'string' ? raw.praeteritum.trim() : undefined,
    perfekt: typeof raw.perfekt === 'string' ? raw.perfekt.trim() : undefined,
    prepositionCase:
      typeof raw.prepositionCase === 'string' ? raw.prepositionCase.trim() : undefined,
    tip: typeof raw.tip === 'string' ? raw.tip.trim() : undefined,
    batchId,
    chapter: parseChapterNumber(raw.chapter),
  };
}

export function mergeStudyContent(
  seed: StudyContent,
  custom: StudyContent
): StudyContent {
  const vocabMap = new Map<string, VocabularyItem>();
  for (const item of [...seed.vocabulary, ...custom.vocabulary]) {
    const key = normalizeGermanKey(item.word);
    if (!vocabMap.has(key)) {
      vocabMap.set(key, item);
    }
  }

  const grammarList: GrammarTopic[] = seed.grammar.map((t) => ({
    ...t,
    examples: [...t.examples],
    questions: [...t.questions],
  }));
  for (const incoming of custom.grammar) {
    const existing = grammarList.find(
      (t) =>
        t.id === incoming.id ||
        t.title.toLowerCase() === incoming.title.toLowerCase()
    );
    if (existing) {
      const seenQ = new Set(
        existing.questions.map((q) => q.prompt.trim().toLowerCase())
      );
      for (const q of incoming.questions) {
        const key = q.prompt.trim().toLowerCase();
        if (!seenQ.has(key)) {
          existing.questions.push(q);
          seenQ.add(key);
        }
      }
      const seenEx = new Set(existing.examples.map((e) => e.de.trim().toLowerCase()));
      for (const ex of incoming.examples || []) {
        if (!seenEx.has(ex.de.trim().toLowerCase())) {
          existing.examples.push(ex);
        }
      }
    } else {
      grammarList.push({
        ...incoming,
        examples: [...(incoming.examples || [])],
        questions: [...(incoming.questions || [])],
      });
    }
  }

  const redemittelList: RedemittelCategory[] = seed.redemittel.map((c) => ({
    ...c,
    exercises: [...c.exercises],
    dialogues: [...c.dialogues],
  }));
  for (const incoming of custom.redemittel) {
    const existing = redemittelList.find(
      (c) =>
        c.id === incoming.id ||
        c.title.toLowerCase() === incoming.title.toLowerCase()
    );
    if (existing) {
      const seenEx = new Set(
        existing.exercises.map(
          (e) => `${e.situationEn.trim().toLowerCase()}|${e.promptDe.trim().toLowerCase()}`
        )
      );
      for (const ex of incoming.exercises || []) {
        const key = `${ex.situationEn.trim().toLowerCase()}|${ex.promptDe.trim().toLowerCase()}`;
        if (!seenEx.has(key)) {
          existing.exercises.push(ex);
          seenEx.add(key);
        }
      }
      const seenDial = new Set(
        existing.dialogues.map((d) => d.title.trim().toLowerCase())
      );
      for (const d of incoming.dialogues || []) {
        if (!seenDial.has(d.title.trim().toLowerCase())) {
          existing.dialogues.push(d);
        }
      }
    } else {
      redemittelList.push({
        ...incoming,
        exercises: [...(incoming.exercises || [])],
        dialogues: [...(incoming.dialogues || [])],
      });
    }
  }

  const verbMap = new Map<string, VerbPrepositionItem>();
  for (const item of [...seed.verbsPrepositions, ...custom.verbsPrepositions]) {
    const key = `${item.verb.trim().toLowerCase()}|${item.preposition.trim().toLowerCase()}`;
    if (!verbMap.has(key)) {
      verbMap.set(key, item);
    }
  }

  const synMap = new Map<string, SynonymAntonymPair>();
  for (const pair of [...seed.synonymsAntonyms, ...custom.synonymsAntonyms]) {
    const words = [
      normalizeGermanKey(pair.wordA),
      normalizeGermanKey(pair.wordB),
    ].sort();
    const key = `${pair.mode}|${words[0]}|${words[1]}`;
    if (!synMap.has(key)) {
      synMap.set(key, pair);
    }
  }

  return {
    vocabulary: Array.from(vocabMap.values()),
    grammar: grammarList,
    redemittel: redemittelList,
    verbsPrepositions: Array.from(verbMap.values()),
    synonymsAntonyms: Array.from(synMap.values()),
  };
}

export function importJsonBatch(
  jsonText: string,
  currentSeed: StudyContent,
  currentCustom: StudyContent,
  defaultBatchId: string
): { nextCustom: StudyContent; summary: ImportSummary } {
  // Strip optional markdown ```json fences if pasted straight from Gemini
  const cleanedText = jsonText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed: unknown = JSON.parse(cleanedText);
  const mergedBefore = mergeStudyContent(currentSeed, currentCustom);

  const summary: ImportSummary = {
    vocabularyAdded: 0,
    vocabularySkipped: 0,
    grammarAdded: 0,
    grammarSkipped: 0,
    redemittelAdded: 0,
    redemittelSkipped: 0,
    verbsAdded: 0,
    verbsSkipped: 0,
    synonymsAdded: 0,
    synonymsSkipped: 0,
  };

  const nextCustom: StudyContent = {
    vocabulary: [...currentCustom.vocabulary],
    grammar: currentCustom.grammar.map((g) => ({
      ...g,
      examples: [...g.examples],
      questions: [...g.questions],
    })),
    redemittel: currentCustom.redemittel.map((r) => ({
      ...r,
      exercises: [...r.exercises],
      dialogues: [...r.dialogues],
    })),
    verbsPrepositions: [...currentCustom.verbsPrepositions],
    synonymsAntonyms: [...currentCustom.synonymsAntonyms],
  };

  const payload: Record<string, unknown> = Array.isArray(parsed)
    ? { vocabulary: parsed }
    : typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};

  if (Array.isArray(payload.vocabulary)) {
    const existingKeys = new Set(
      mergedBefore.vocabulary.map((v) => normalizeGermanKey(v.word))
    );
    for (const rawItem of payload.vocabulary) {
      if (typeof rawItem !== 'object' || rawItem === null) continue;
      const item = normalizeVocabularyInput(
        rawItem as Record<string, unknown>,
        defaultBatchId
      );
      if (!item) continue;
      const key = normalizeGermanKey(item.word);
      if (existingKeys.has(key)) {
        summary.vocabularySkipped += 1;
      } else {
        existingKeys.add(key);
        nextCustom.vocabulary.push(item);
        summary.vocabularyAdded += 1;
      }
    }
  }

  if (Array.isArray(payload.grammar)) {
    const existingQuestionKeys = new Set(
      mergedBefore.grammar.flatMap((t) =>
        t.questions.map((q) => q.prompt.trim().toLowerCase())
      )
    );
    for (const rawTopic of payload.grammar) {
      if (typeof rawTopic !== 'object' || rawTopic === null) continue;
      const t = rawTopic as Partial<GrammarTopic>;
      if (!t.title || !Array.isArray(t.questions)) continue;

      const freshQuestions = [];
      for (const q of t.questions) {
        if (!q || !q.prompt || !Array.isArray(q.options)) continue;
        const key = q.prompt.trim().toLowerCase();
        if (existingQuestionKeys.has(key)) {
          summary.grammarSkipped += 1;
        } else {
          existingQuestionKeys.add(key);
          freshQuestions.push({
            id: q.id || makeId('gram-q'),
            prompt: q.prompt.trim(),
            translationEn: q.translationEn?.trim() || '',
            options: q.options,
            correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
            explanationEn: q.explanationEn?.trim() || '',
            chapter: parseChapterNumber(q.chapter ?? t.chapter),
          });
          summary.grammarAdded += 1;
        }
      }

      if (freshQuestions.length > 0) {
        const existingCustomTopic = nextCustom.grammar.find(
          (gt) =>
            gt.id === t.id || gt.title.toLowerCase() === t.title!.toLowerCase()
        );
        if (existingCustomTopic) {
          existingCustomTopic.questions.push(...freshQuestions);
        } else {
          nextCustom.grammar.push({
            id: t.id || makeId('gram-topic'),
            title: t.title.trim(),
            germanSubtitle: t.germanSubtitle?.trim() || 'B2 Beruf Grammatik',
            levelTag: t.levelTag?.trim() || 'B2 Beruf',
            chapter: parseChapterNumber(t.chapter),
            explanationEn: t.explanationEn?.trim() || '',
            formula: t.formula?.trim(),
            examples: Array.isArray(t.examples) ? t.examples : [],
            questions: freshQuestions,
          });
        }
      }
    }
  }

  if (Array.isArray(payload.redemittel)) {
    const existingExKeys = new Set(
      mergedBefore.redemittel.flatMap((c) =>
        c.exercises.map(
          (e) =>
            `${e.situationEn.trim().toLowerCase()}|${e.promptDe.trim().toLowerCase()}`
        )
      )
    );
    const existingDialKeys = new Set(
      mergedBefore.redemittel.flatMap((c) =>
        c.dialogues.map((d) => d.title.trim().toLowerCase())
      )
    );

    for (const rawCat of payload.redemittel) {
      if (typeof rawCat !== 'object' || rawCat === null) continue;
      const c = rawCat as Partial<RedemittelCategory>;
      if (!c.title) continue;

      const freshExercises = [];
      for (const ex of c.exercises || []) {
        if (!ex || !ex.situationEn || !ex.promptDe || !Array.isArray(ex.options))
          continue;
        const key = `${ex.situationEn.trim().toLowerCase()}|${ex.promptDe.trim().toLowerCase()}`;
        if (existingExKeys.has(key)) {
          summary.redemittelSkipped += 1;
        } else {
          existingExKeys.add(key);
          freshExercises.push({
            id: ex.id || makeId('rede-ex'),
            situationEn: ex.situationEn.trim(),
            promptDe: ex.promptDe.trim(),
            options: ex.options,
            correctIndex: typeof ex.correctIndex === 'number' ? ex.correctIndex : 0,
            tipEn: ex.tipEn?.trim() || '',
            chapter: parseChapterNumber(ex.chapter),
          });
          summary.redemittelAdded += 1;
        }
      }

      const freshDialogues = [];
      for (const dial of c.dialogues || []) {
        if (!dial || !dial.title || !Array.isArray(dial.lines)) continue;
        const key = dial.title.trim().toLowerCase();
        if (existingDialKeys.has(key)) {
          summary.redemittelSkipped += 1;
        } else {
          existingDialKeys.add(key);
          freshDialogues.push({
            id: dial.id || makeId('rede-dial'),
            title: dial.title.trim(),
            contextEn: dial.contextEn?.trim() || '',
            chapter: parseChapterNumber(dial.chapter),
            lines: dial.lines,
          });
          summary.redemittelAdded += 1;
        }
      }

      if (freshExercises.length > 0 || freshDialogues.length > 0) {
        const existingCustomCat = nextCustom.redemittel.find(
          (rc) =>
            rc.id === c.id || rc.title.toLowerCase() === c.title!.toLowerCase()
        );
        if (existingCustomCat) {
          existingCustomCat.exercises.push(...freshExercises);
          existingCustomCat.dialogues.push(...freshDialogues);
        } else {
          nextCustom.redemittel.push({
            id: c.id || makeId('rede-cat'),
            title: c.title.trim(),
            germanTitle: c.germanTitle?.trim() || c.title.trim(),
            descriptionEn: c.descriptionEn?.trim() || '',
            exercises: freshExercises,
            dialogues: freshDialogues,
          });
        }
      }
    }
  }

  if (Array.isArray(payload.verbsPrepositions)) {
    const existingKeys = new Set(
      mergedBefore.verbsPrepositions.map(
        (v) => `${v.verb.trim().toLowerCase()}|${v.preposition.trim().toLowerCase()}`
      )
    );
    for (const rawVerb of payload.verbsPrepositions) {
      if (typeof rawVerb !== 'object' || rawVerb === null) continue;
      const v = rawVerb as Partial<VerbPrepositionItem>;
      if (!v.verb || !v.preposition || !v.grammaticalCase) continue;
      const key = `${v.verb.trim().toLowerCase()}|${v.preposition.trim().toLowerCase()}`;
      if (existingKeys.has(key)) {
        summary.verbsSkipped += 1;
      } else {
        existingKeys.add(key);
        nextCustom.verbsPrepositions.push({
          id: v.id || makeId('vp'),
          verb: v.verb.trim(),
          meaningEn: v.meaningEn?.trim() || '',
          preposition: v.preposition.trim(),
          grammaticalCase:
            v.grammaticalCase === 'Dativ' ? 'Dativ' : 'Akkusativ',
          distractorPrepositions: Array.isArray(v.distractorPrepositions)
            ? v.distractorPrepositions
            : undefined,
          sentenceWithBlank: v.sentenceWithBlank?.trim() || `${v.verb} ___ ...`,
          fullSentence: v.fullSentence?.trim() || `${v.verb} ${v.preposition} ...`,
          translationEn: v.translationEn?.trim() || '',
          tipEn: v.tipEn?.trim(),
          chapter: parseChapterNumber(v.chapter),
        });
        summary.verbsAdded += 1;
      }
    }
  }

  if (Array.isArray(payload.synonymsAntonyms)) {
    const existingKeys = new Set(
      mergedBefore.synonymsAntonyms.map((p) => {
        const words = [
          normalizeGermanKey(p.wordA),
          normalizeGermanKey(p.wordB),
        ].sort();
        return `${p.mode}|${words[0]}|${words[1]}`;
      })
    );
    for (const rawPair of payload.synonymsAntonyms) {
      if (typeof rawPair !== 'object' || rawPair === null) continue;
      const p = rawPair as Partial<SynonymAntonymPair>;
      if (!p.wordA || !p.wordB) continue;
      const mode = p.mode === 'antonym' ? 'antonym' : 'synonym';
      const words = [
        normalizeGermanKey(p.wordA),
        normalizeGermanKey(p.wordB),
      ].sort();
      const key = `${mode}|${words[0]}|${words[1]}`;
      if (existingKeys.has(key)) {
        summary.synonymsSkipped += 1;
      } else {
        existingKeys.add(key);
        nextCustom.synonymsAntonyms.push({
          id: p.id || makeId(mode === 'synonym' ? 'syn' : 'ant'),
          mode,
          wordA: p.wordA.trim(),
          wordB: p.wordB.trim(),
          meaningEn: p.meaningEn?.trim() || '',
          exampleDe: p.exampleDe?.trim(),
          chapter: parseChapterNumber(p.chapter),
        });
        summary.synonymsAdded += 1;
      }
    }
  }

  return { nextCustom, summary };
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  progress: StudyProgress;
  customContent: StudyContent;
  selectedChapters?: number[];
}

export function createBackupPayload(
  progress: StudyProgress,
  customContent: StudyContent,
  selectedChapters: number[]
): BackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    progress,
    customContent,
    selectedChapters,
  };
}

export function parseBackupPayload(jsonText: string): BackupPayload {
  const parsed = JSON.parse(jsonText) as Partial<BackupPayload>;
  if (!parsed || typeof parsed !== 'object' || !parsed.progress || !parsed.customContent) {
    throw new Error(
      'Invalid backup file format. Expected an object with "progress" and "customContent".'
    );
  }
  return {
    version: 1,
    exportedAt: parsed.exportedAt || new Date().toISOString(),
    progress: {
      ...EMPTY_PROGRESS,
      ...parsed.progress,
    },
    customContent: {
      ...EMPTY_CONTENT,
      ...parsed.customContent,
    },
    selectedChapters: Array.isArray(parsed.selectedChapters)
      ? parsed.selectedChapters
      : undefined,
  };
}

export const GEMINI_JSON_TEMPLATE = `{
  "vocabulary": [
    {
      "word": "Überstunde",
      "article": "die",
      "plural": "die Überstunden",
      "partOfSpeech": "Nomen",
      "meaning": "overtime hour",
      "example": "In der Hochsaison müssen wir manchmal Überstunden abbauen oder auszahlen lassen.",
      "exampleTranslation": "During peak season we sometimes have to take time off for overtime or get paid for it.",
      "tip": "Collocations: 'Überstunden machen / leisten / abbauen'.",
      "batchId": "Kapitel 3 - Meine Notizen"
    }
  ],
  "verbsPrepositions": [
    {
      "verb": "sich einigen",
      "meaningEn": "to agree on",
      "preposition": "auf",
      "grammaticalCase": "Akkusativ",
      "distractorPrepositions": ["über", "mit", "an"],
      "sentenceWithBlank": "Wir konnten uns ___ einen neuen Liefertermin einigen.",
      "fullSentence": "Wir konnten uns auf einen neuen Liefertermin einigen.",
      "translationEn": "We were able to agree on a new delivery date."
    }
  ],
  "synonymsAntonyms": [
    {
      "mode": "synonym",
      "wordA": "erledigen",
      "wordB": "bearbeiten",
      "meaningEn": "to complete / process (a task)"
    }
  ]
}`;

export const GEMINI_PHOTO_PROMPT = `Extract the key German B2 Beruf vocabulary, grammar quiz items, verbs with prepositions, and synonym/antonym pairs from the attached photo(s) of my class notes or worksheet.

Return ONLY valid JSON (no extra commentary) matching this exact schema:
{
  "vocabulary": [
    {
      "word": "Antrag",
      "article": "der",
      "plural": "die Anträge",
      "partOfSpeech": "Nomen",
      "meaning": "application, formal request",
      "example": "Simple original B1-B2 German workplace sentence.",
      "exampleTranslation": "English translation of the example sentence.",
      "praeteritum": "(for verbs only, e.g. reichte ein)",
      "perfekt": "(for verbs only, e.g. hat eingereicht)",
      "prepositionCase": "(if relevant, e.g. auf + Akkusativ)",
      "tip": "Short English tip for tricky collocations.",
      "batchId": "My Class Notes - YYYY-MM-DD"
    }
  ],
  "verbsPrepositions": [
    {
      "verb": "sich bewerben",
      "meaningEn": "to apply for",
      "preposition": "um",
      "grammaticalCase": "Akkusativ",
      "distractorPrepositions": ["für", "an", "über"],
      "sentenceWithBlank": "Ich bewerbe mich ___ eine Stelle.",
      "fullSentence": "Ich bewerbe mich um eine Stelle.",
      "translationEn": "I am applying for a position.",
      "tipEn": "Short grammar note in English."
    }
  ],
  "synonymsAntonyms": [
    {
      "mode": "synonym",
      "wordA": "einreichen",
      "wordB": "abgeben",
      "meaningEn": "to submit / hand in"
    }
  ]
}

Rules:
- For nouns, ALWAYS put the article ("der", "die", "das", or "die (Pl.)") in "article" and omit it from "word".
- Keep all meanings, tips, and translations in clear English.
- Omit any top-level array if the image has no items for that category.`;
