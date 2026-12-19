import { useState } from 'react';
import {
  BookOpen,
  FileSpreadsheet,
  GraduationCap,
  MessageSquareQuote,
  Link2,
  ArrowLeftRight,
  Layers2,
  RotateCcw,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import type { AppView, HabitData, StudyContent, StudyProgress } from '../types';
import { ChapterPickerCard } from './ChapterPicker';
import { HabitTrackerCard } from './HabitTrackerCard';
import { formatSelectedChaptersLabel } from '../data/chapters';

export type ResettableCategory =
  | 'wortkarten'
  | 'grammatik'
  | 'redemittel'
  | 'verben'
  | 'synonyme'
  | 'nvv';

interface HomeDashboardProps {
  content: StudyContent;
  allVocabularyCount: number;
  allVocabularyMasteredCount: number;
  progress: StudyProgress;
  habit: HabitData;
  selectedChapters: number[];
  onChangeChapters: (next: number[]) => void;
  onNavigate: (view: AppView) => void;
  onResetCategory: (category: ResettableCategory) => void;
  onOpenSettings: () => void;
}

interface DashboardCardConfig {
  id: AppView;
  resetKey?: ResettableCategory;
  title: string;
  subtitle: string;
  badgeText: string;
  solved: number;
  total: number;
  unitLabel: string;
  borderClass: string;
  accentBarClass: string;
  iconBgClass: string;
  progressFillClass: string;
  icon: React.ReactNode;
}

export function HomeDashboard({
  content,
  allVocabularyCount,
  allVocabularyMasteredCount,
  progress,
  habit,
  selectedChapters,
  onChangeChapters,
  onNavigate,
  onResetCategory,
  onOpenSettings,
}: HomeDashboardProps) {
  const [confirmReset, setConfirmReset] = useState<ResettableCategory | null>(null);

  const totalVocab = content.vocabulary.length;
  const vocabMasteredCount = content.vocabulary.filter((v) =>
    progress.vocabMastered.includes(v.id)
  ).length;

  const allGrammarQuestions = content.grammar.flatMap((t) => t.questions);
  const grammarSolvedCount = allGrammarQuestions.filter((q) =>
    progress.grammarSolved.includes(q.id)
  ).length;

  const allRedemittelExercises = content.redemittel.flatMap((c) => c.exercises);
  const redemittelSolvedCount = allRedemittelExercises.filter((e) =>
    progress.redemittelSolved.includes(e.id)
  ).length;

  const totalVerbs = content.verbsPrepositions.length;
  const verbsSolvedCount = content.verbsPrepositions.filter((v) =>
    progress.verbsSolved.includes(v.id)
  ).length;

  const totalSynAnt = content.synonymsAntonyms.length;
  const synAntSolvedCount = content.synonymsAntonyms.filter((p) =>
    p.mode === 'synonym'
      ? progress.synonymsSolved.includes(p.id)
      : progress.antonymsSolved.includes(p.id)
  ).length;

  const totalNvv = content.nomenVerbVerbindungen.length;
  const nvvSolvedCount = content.nomenVerbVerbindungen.filter((n) =>
    progress.nvvSolved.includes(n.id)
  ).length;

  const uniqueBatches = Array.from(new Set(content.vocabulary.map((v) => v.batchId)));

  const totalAllItems =
    totalVocab +
    allGrammarQuestions.length +
    allRedemittelExercises.length +
    totalVerbs +
    totalSynAnt +
    totalNvv;
  const totalAllSolved =
    vocabMasteredCount +
    grammarSolvedCount +
    redemittelSolvedCount +
    verbsSolvedCount +
    synAntSolvedCount +
    nvvSolvedCount;
  const overallPercent =
    totalAllItems > 0 ? Math.round((totalAllSolved / totalAllItems) * 100) : 0;

  const cards: DashboardCardConfig[] = [
    {
      id: 'wortkarten',
      resetKey: 'wortkarten',
      title: 'Wortkarten',
      subtitle: 'Color-coded flashcards, TTS audio & tips',
      badgeText: 'Flashcards',
      solved: vocabMasteredCount,
      total: totalVocab,
      unitLabel: 'mastered',
      borderClass: 'border-emerald-400 hover:border-emerald-500',
      accentBarClass: 'bg-emerald-500',
      iconBgClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      progressFillClass: 'bg-emerald-500',
      icon: <BookOpen className="w-6 h-6" />,
    },
    {
      id: 'wortliste',
      title: 'Wortliste',
      subtitle: `${allVocabularyMasteredCount}/${allVocabularyCount} total words · ${uniqueBatches.length} active ${uniqueBatches.length === 1 ? 'batch' : 'batches'} · .docx`,
      badgeText: `${allVocabularyMasteredCount}/${allVocabularyCount} Total`,
      solved: vocabMasteredCount,
      total: totalVocab,
      unitLabel: 'in active chapters',
      borderClass: 'border-blue-400 hover:border-blue-500',
      accentBarClass: 'bg-blue-500',
      iconBgClass: 'bg-blue-50 text-blue-700 border-blue-200',
      progressFillClass: 'bg-blue-500',
      icon: <FileSpreadsheet className="w-6 h-6" />,
    },
    {
      id: 'grammatik',
      resetKey: 'grammatik',
      title: 'Grammatik-Lab',
      subtitle: 'Konnektoren, Konjunktiv II, Passiv, Relativsätze',
      badgeText: `${content.grammar.length} ${content.grammar.length === 1 ? 'Topic' : 'Topics'}`,
      solved: grammarSolvedCount,
      total: allGrammarQuestions.length,
      unitLabel: 'solved',
      borderClass: 'border-violet-400 hover:border-violet-500',
      accentBarClass: 'bg-violet-500',
      iconBgClass: 'bg-violet-50 text-violet-700 border-violet-200',
      progressFillClass: 'bg-violet-500',
      icon: <GraduationCap className="w-6 h-6" />,
    },
    {
      id: 'redemittel',
      resetKey: 'redemittel',
      title: 'Redemittel-Lab',
      subtitle: 'Formal Email, Forum, Discussion & Sprechen 2/3',
      badgeText: `${content.redemittel.length} ${content.redemittel.length === 1 ? 'Area' : 'Areas'}`,
      solved: redemittelSolvedCount,
      total: allRedemittelExercises.length,
      unitLabel: 'solved',
      borderClass: 'border-amber-400 hover:border-amber-500',
      accentBarClass: 'bg-amber-500',
      iconBgClass: 'bg-amber-50 text-amber-700 border-amber-200',
      progressFillClass: 'bg-amber-500',
      icon: <MessageSquareQuote className="w-6 h-6" />,
    },
    {
      id: 'verben',
      resetKey: 'verben',
      title: 'Verben & Präpositionen',
      subtitle: 'Preposition + Akkusativ / Dativ mini-game',
      badgeText: 'Quick Drill',
      solved: verbsSolvedCount,
      total: totalVerbs,
      unitLabel: 'solved',
      borderClass: 'border-rose-400 hover:border-rose-500',
      accentBarClass: 'bg-rose-500',
      iconBgClass: 'bg-rose-50 text-rose-700 border-rose-200',
      progressFillClass: 'bg-rose-500',
      icon: <Link2 className="w-6 h-6" />,
    },
    {
      id: 'synonyme',
      resetKey: 'synonyme',
      title: 'Synonyme & Antonyme',
      subtitle: 'Interactive V1 pair-matching game',
      badgeText: 'V1 Game',
      solved: synAntSolvedCount,
      total: totalSynAnt,
      unitLabel: 'pairs matched',
      borderClass: 'border-cyan-400 hover:border-cyan-500',
      accentBarClass: 'bg-cyan-500',
      iconBgClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      progressFillClass: 'bg-cyan-500',
      icon: <ArrowLeftRight className="w-6 h-6" />,
    },
    {
      id: 'nvv',
      resetKey: 'nvv',
      title: 'Nomen-Verb-Verbindungen',
      subtitle: 'Aspekte B2 Anhang · 3 examples per combination + quiz',
      badgeText: '3 Examples Each',
      solved: nvvSolvedCount,
      total: totalNvv,
      unitLabel: 'learned',
      borderClass: 'border-teal-400 hover:border-teal-500',
      accentBarClass: 'bg-teal-500',
      iconBgClass: 'bg-teal-50 text-teal-700 border-teal-200',
      progressFillClass: 'bg-teal-500',
      icon: <Layers2 className="w-6 h-6" />,
    },
  ];

  const handleResetClick = (
    e: React.MouseEvent,
    resetKey: ResettableCategory
  ) => {
    e.stopPropagation();
    if (confirmReset === resetKey) {
      onResetCategory(resetKey);
      setConfirmReset(null);
    } else {
      setConfirmReset(resetKey);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Header Card */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <img
            src="/icon.svg"
            alt="B2 Beruf Dictionary Icon"
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-md shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200 mb-1.5">
              <span>Aspekte Beruf</span>
              <span>·</span>
              <span>Deutsch → English</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
              B2 Beruf Trainer
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Offline-ready exam prep with interactive labs &amp; Word export.
            </p>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between text-sm font-semibold mb-2">
            <span className="text-slate-700">
              Progress ({formatSelectedChaptersLabel(selectedChapters)})
            </span>
            <span className="text-blue-700 font-bold">
              {overallPercent}% ({totalAllSolved}/{totalAllItems})
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Calm Active Chapters Picker */}
      <ChapterPickerCard
        selectedChapters={selectedChapters}
        onChangeChapters={onChangeChapters}
      />

      {/* Daily Habit & Consistency Tracker */}
      <HabitTrackerCard habit={habit} />

      {/* 6 Colorful Category Navigation Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {cards.map((card) => {
          const percent =
            card.total > 0 ? Math.round((card.solved / card.total) * 100) : 0;

          return (
            <div
              key={card.id}
              onClick={() => onNavigate(card.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate(card.id);
                }
              }}
              className={`group relative overflow-hidden rounded-3xl bg-white border-2 ${card.borderClass} p-5 shadow-sm hover:shadow-md active:scale-[0.99] transition-all cursor-pointer flex flex-col justify-between`}
            >
              {/* Top Color Accent Bar */}
              <div
                className={`absolute top-0 left-0 right-0 h-1.5 ${card.accentBarClass}`}
              />

              <div>
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${card.iconBgClass}`}
                  >
                    {card.icon}
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                    {card.badgeText}
                  </span>
                </div>

                <div className="mt-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-extrabold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {card.title}
                    </h2>
                    <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-0.5 group-hover:text-slate-700 transition-all shrink-0" />
                  </div>
                  <p className="text-sm text-slate-600 mt-1 leading-snug">
                    {card.subtitle}
                  </p>
                </div>
              </div>

              {/* Live Stats + Reset */}
              <div className="mt-4 pt-3.5 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm mb-2">
                  <span className="font-extrabold text-slate-900">
                    {percent}%{' '}
                    <span className="font-medium text-slate-500">
                      ({card.solved}/{card.total} {card.unitLabel})
                    </span>
                  </span>

                  {card.resetKey && (
                    <button
                      type="button"
                      onClick={(e) => handleResetClick(e, card.resetKey!)}
                      onMouseLeave={() => {
                        if (confirmReset === card.resetKey) {
                          setConfirmReset(null);
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                        confirmReset === card.resetKey
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                      title={`Reset ${card.title} progress`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {confirmReset === card.resetKey ? 'Confirm?' : 'Reset'}
                    </button>
                  )}
                </div>

                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${card.progressFillClass} transition-all duration-300`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Quick Gemini Batch Import Banner */}
      <section className="rounded-3xl bg-white border-2 border-dashed border-blue-300 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base">
              Add new B2 Beruf batches anytime
            </h3>
            <p className="text-sm text-slate-600">
              Paste a Gemini-generated JSON batch to merge new words, grammar,
              Redemittel, verbs, or pairs without duplicates.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="px-4 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shrink-0 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
        >
          Import JSON / Backup
        </button>
      </section>
    </div>
  );
}
