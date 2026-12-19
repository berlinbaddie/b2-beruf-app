import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Volume2,
  MessageCircle,
  HelpCircle,
  RotateCcw,
  ArrowRight,
  Lightbulb,
} from 'lucide-react';
import type { RedemittelCategory } from '../types';
import { speakGerman } from '../utils/speech';
import { SessionSetBar, buildSessionSlices } from './SessionSetBar';

interface RedemittelLabViewProps {
  categories: RedemittelCategory[];
  solvedIds: string[];
  sessionSize: number;
  unlockAll: boolean;
  onChangeSessionSize: (size: number) => void;
  onToggleUnlockAll: () => void;
  onSolveExercise: (exerciseId: string) => void;
  onResetProgress: () => void;
}

export function RedemittelLabView({
  categories,
  solvedIds,
  sessionSize,
  unlockAll,
  onChangeSessionSize,
  onToggleUnlockAll,
  onSolveExercise,
  onResetProgress,
}: RedemittelLabViewProps) {
  const [selectedCatId, setSelectedCatId] = useState<string>(
    categories[0]?.id || ''
  );
  const [subTab, setSubTab] = useState<'quiz' | 'dialogues'>('quiz');
  const [activeSetIndex, setActiveSetIndex] = useState(0);
  const [exerciseIdx, setExerciseIdx] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);

  const activeCategory =
    categories.find((c) => c.id === selectedCatId) || categories[0];

  const allExercises = categories.flatMap((c) => c.exercises);
  const totalSolved = allExercises.filter((e) => solvedIds.includes(e.id)).length;
  const percent =
    allExercises.length > 0
      ? Math.round((totalSolved / allExercises.length) * 100)
      : 0;

  const exSize = Math.min(sessionSize, 15);
  const exerciseSlices = useMemo(
    () =>
      buildSessionSlices(
        activeCategory ? activeCategory.exercises : [],
        solvedIds,
        exSize,
        unlockAll
      ),
    [activeCategory, solvedIds, exSize, unlockAll]
  );

  if (!activeCategory) {
    return (
      <div className="rounded-3xl bg-white border-2 border-slate-200 p-8 text-center">
        No Redemittel categories available yet.
      </div>
    );
  }

  const safeSetIdx =
    exerciseSlices.length > 0
      ? Math.min(activeSetIndex, exerciseSlices.length - 1)
      : 0;
  const currentSetExercises = exerciseSlices[safeSetIdx]?.items || [];

  const safeExIdx =
    currentSetExercises.length > 0
      ? Math.min(exerciseIdx, currentSetExercises.length - 1)
      : 0;
  const activeExercise = currentSetExercises[safeExIdx];

  const handleCategoryChange = (catId: string) => {
    setSelectedCatId(catId);
    setActiveSetIndex(0);
    setExerciseIdx(0);
    setPickedOption(null);
  };

  const handleOptionPick = (idx: number) => {
    if (pickedOption !== null || !activeExercise) return;
    setPickedOption(idx);
    if (idx === activeExercise.correctIndex) {
      onSolveExercise(activeExercise.id);
    }
  };

  const isCorrect =
    pickedOption !== null &&
    activeExercise &&
    pickedOption === activeExercise.correctIndex;

  return (
    <div className="space-y-5 pb-8">
      {/* Header & Category Selector */}
      <section className="rounded-3xl bg-white border-2 border-amber-400 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Redemittel-Lab
            </h1>
            <p className="text-sm text-slate-600">
              {totalSolved} / {allExercises.length} phrase exercises solved ({percent}%)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onResetProgress();
              setPickedOption(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-amber-500 transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* 4 Category Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {categories.map((cat) => {
            const catSolved = cat.exercises.filter((e) =>
              solvedIds.includes(e.id)
            ).length;
            const isActive = cat.id === activeCategory.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`p-3 rounded-2xl text-left border-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-amber-300'
                }`}
              >
                <div className="font-extrabold text-xs sm:text-sm leading-tight">
                  {cat.title}
                </div>
                <div
                  className={`text-[11px] font-bold mt-1 ${
                    isActive ? 'text-amber-50' : 'text-slate-500'
                  }`}
                >
                  {catSolved}/{cat.exercises.length} solved
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Category Overview + Mode Tabs */}
      <div className="rounded-3xl bg-white border-2 border-slate-200 p-4 sm:p-5 space-y-3">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
            {activeCategory.title}{' '}
            <span className="text-slate-500 font-semibold text-base">
              — {activeCategory.germanTitle}
            </span>
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {activeCategory.descriptionEn}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => setSubTab('quiz')}
            className={`py-2.5 px-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all cursor-pointer ${
              subTab === 'quiz'
                ? 'bg-amber-50 border-amber-400 text-amber-950'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            Phrase Matching ({activeCategory.exercises.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('dialogues')}
            className={`py-2.5 px-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all cursor-pointer ${
              subTab === 'dialogues'
                ? 'bg-amber-50 border-amber-400 text-amber-950'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <MessageCircle className="w-4 h-4" />
            Example Dialogues ({activeCategory.dialogues.length})
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {subTab === 'quiz' ? (
        <div className="space-y-4">
          <SessionSetBar
            slices={exerciseSlices}
            activeSetIndex={safeSetIdx}
            sessionSize={exSize}
            sizeOptions={[2, 4, 5, 10]}
            unlockAll={unlockAll}
            accentColor="amber"
            onSelectSet={(idx) => {
              setActiveSetIndex(idx);
              setExerciseIdx(0);
              setPickedOption(null);
            }}
            onChangeSessionSize={(sz) => {
              onChangeSessionSize(sz);
              setActiveSetIndex(0);
              setExerciseIdx(0);
              setPickedOption(null);
            }}
            onToggleUnlockAll={onToggleUnlockAll}
          />
          {activeExercise ? (
        <section className="rounded-3xl bg-white border-2 border-amber-300 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                Set {safeSetIdx + 1} · Exercise {safeExIdx + 1} /{' '}
                {currentSetExercises.length}
              </span>
              {activeExercise.chapter && (
                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold">
                  K{activeExercise.chapter}
                </span>
              )}
            </div>
            {solvedIds.includes(activeExercise.id) && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                ✓ Solved
              </span>
            )}
          </div>

          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
            <div className="text-xs font-extrabold uppercase tracking-wider text-amber-800 mb-1">
              Situation (English)
            </div>
            <p className="text-sm sm:text-base font-bold text-slate-900">
              {activeExercise.situationEn}
            </p>
          </div>

          <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
            {activeExercise.promptDe}
          </h3>

          <div className="space-y-2.5">
            {activeExercise.options.map((opt, idx) => {
              const isPicked = pickedOption === idx;
              const isAnswer = idx === activeExercise.correctIndex;
              let btnClass =
                'bg-white border-slate-200 text-slate-900 hover:border-amber-400 hover:bg-amber-50/40';

              if (pickedOption !== null) {
                if (isAnswer) {
                  btnClass =
                    'bg-emerald-50 border-emerald-500 text-emerald-950';
                } else if (isPicked && !isAnswer) {
                  btnClass = 'bg-rose-50 border-rose-500 text-rose-950';
                } else {
                  btnClass = 'bg-slate-50 border-slate-200 text-slate-400';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={pickedOption !== null}
                  onClick={() => handleOptionPick(idx)}
                  className={`w-full min-h-[54px] px-4 py-3.5 rounded-2xl border-2 font-semibold text-left text-sm sm:text-base flex items-center justify-between gap-3 transition-all cursor-pointer ${btnClass}`}
                >
                  <span>{opt}</span>
                  {pickedOption !== null && isAnswer && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  )}
                  {pickedOption !== null && isPicked && !isAnswer && (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {pickedOption !== null && (
            <div
              className={`rounded-2xl p-4 border-2 space-y-3 ${
                isCorrect
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-rose-50 border-rose-300 text-rose-950'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <Lightbulb className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
                  <div className="text-sm leading-relaxed">
                    <span className="font-extrabold">
                      {isCorrect ? 'Perfekt! ' : 'Exam Tip: '}
                    </span>
                    {activeExercise.tipEn}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    speakGerman(
                      activeExercise.options[activeExercise.correctIndex]
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-blue-700 text-xs font-bold shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Hören
                </button>
              </div>

              <div className="flex items-center gap-2">
                {!isCorrect && (
                  <button
                    type="button"
                    onClick={() => setPickedOption(null)}
                    className="px-4 py-2.5 rounded-xl bg-white border border-rose-300 text-rose-800 font-bold text-sm cursor-pointer"
                  >
                    Try Again
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPickedOption(null);
                    setExerciseIdx(
                      (prev) => (prev + 1) % currentSetExercises.length
                    );
                  }}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Next Exercise
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </section>
        ) : (
          <div className="rounded-3xl bg-white border-2 border-slate-200 p-6 text-center text-sm text-slate-600 font-semibold">
            No phrase-matching exercises in this category for your currently selected chapters. Switch to Example Dialogues or include more chapters!
          </div>
        )}
        </div>
      ) : activeCategory.dialogues.length === 0 ? (
        <div className="rounded-3xl bg-white border-2 border-slate-200 p-6 text-center text-sm text-slate-600 font-semibold">
          No example dialogues in this category for your currently selected chapters yet. Try Phrase Matching or include more chapters!
        </div>
      ) : (
        /* Example Dialogues / Templates */
        <div className="space-y-4">
          {activeCategory.dialogues.map((dialogue) => (
            <section
              key={dialogue.id}
              className="rounded-3xl bg-white border-2 border-amber-300 p-5 shadow-sm space-y-4"
            >
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {dialogue.title}
                </h3>
                <p className="text-sm text-slate-600 mt-0.5">
                  {dialogue.contextEn}
                </p>
              </div>

              <div className="space-y-3">
                {dialogue.lines.map((line, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-extrabold">
                        {line.speaker}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakGerman(line.de)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-blue-700 text-xs font-bold hover:bg-blue-50 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Anhören
                      </button>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
                      {line.de}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 italic">
                      {line.en}
                    </p>
                    {line.highlightPhrase && (
                      <div className="inline-block px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
                        Key Phrase: {line.highlightPhrase}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
