export type ArticleType = 'der' | 'die' | 'das' | 'die (Pl.)' | null;

export type PartOfSpeech =
  | 'Nomen'
  | 'Verb'
  | 'Adjektiv'
  | 'Redewendung'
  | 'Adverb'
  | 'Sonstiges';

export interface VocabularyItem {
  id: string;
  word: string;
  article?: ArticleType;
  plural?: string;
  partOfSpeech: PartOfSpeech;
  meaning: string;
  example: string;
  exampleTranslation?: string;
  praeteritum?: string;
  perfekt?: string;
  prepositionCase?: string;
  tip?: string;
  batchId: string;
  chapter?: number;
}

export interface GrammarExample {
  de: string;
  en: string;
}

export interface GrammarQuestion {
  id: string;
  prompt: string;
  translationEn: string;
  options: string[];
  correctIndex: number;
  explanationEn: string;
  chapter?: number;
}

export interface GrammarTopic {
  id: string;
  title: string;
  germanSubtitle: string;
  levelTag: string;
  chapter?: number;
  explanationEn: string;
  formula?: string;
  examples: GrammarExample[];
  questions: GrammarQuestion[];
}

export interface RedemittelExercise {
  id: string;
  situationEn: string;
  promptDe: string;
  options: string[];
  correctIndex: number;
  tipEn: string;
  chapter?: number;
}

export interface RedemittelDialogueLine {
  speaker: string;
  de: string;
  en: string;
  highlightPhrase?: string;
}

export interface RedemittelDialogue {
  id: string;
  title: string;
  contextEn: string;
  chapter?: number;
  lines: RedemittelDialogueLine[];
}

export interface RedemittelCategory {
  id: string;
  title: string;
  germanTitle: string;
  descriptionEn: string;
  exercises: RedemittelExercise[];
  dialogues: RedemittelDialogue[];
}

export interface VerbPrepositionItem {
  id: string;
  verb: string;
  meaningEn: string;
  preposition: string;
  grammaticalCase: 'Akkusativ' | 'Dativ';
  distractorPrepositions?: string[];
  sentenceWithBlank: string;
  fullSentence: string;
  translationEn: string;
  tipEn?: string;
  chapter?: number;
}

export interface SynonymAntonymPair {
  id: string;
  mode: 'synonym' | 'antonym';
  wordA: string;
  wordB: string;
  meaningEn: string;
  exampleDe?: string;
  chapter?: number;
}

export interface NvvExample {
  de: string;
  en: string;
}

export interface NomenVerbItem {
  id: string;
  phrase: string;
  nounPart: string;
  verbPart: string;
  distractorVerbs?: string[];
  simpleEquivalent: string;
  meaningEn: string;
  examples: NvvExample[];
  tipEn?: string;
  chapter?: number;
}

export interface StudyContent {
  vocabulary: VocabularyItem[];
  grammar: GrammarTopic[];
  redemittel: RedemittelCategory[];
  verbsPrepositions: VerbPrepositionItem[];
  synonymsAntonyms: SynonymAntonymPair[];
  nomenVerbVerbindungen: NomenVerbItem[];
}

export interface StudyProgress {
  vocabMastered: string[];
  vocabNeedsReview: string[];
  grammarSolved: string[];
  redemittelSolved: string[];
  verbsSolved: string[];
  synonymsSolved: string[];
  antonymsSolved: string[];
  nvvSolved: string[];
}

export interface DailyHabitEntry {
  opened: boolean;
  actions: number;
  wordsPracticed: number;
}

export interface HabitData {
  days: Record<string, DailyHabitEntry>;
  dailyWordGoal: number;
}

export type AppView =
  | 'home'
  | 'wortkarten'
  | 'wortliste'
  | 'grammatik'
  | 'redemittel'
  | 'verben'
  | 'synonyme'
  | 'nvv';

export interface ImportSummary {
  vocabularyAdded: number;
  vocabularySkipped: number;
  grammarAdded: number;
  grammarSkipped: number;
  redemittelAdded: number;
  redemittelSkipped: number;
  verbsAdded: number;
  verbsSkipped: number;
  synonymsAdded: number;
  synonymsSkipped: number;
  nvvAdded: number;
  nvvSkipped: number;
}
