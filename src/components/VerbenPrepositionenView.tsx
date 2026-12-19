import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Volume2,
  ArrowRight,
  RotateCcw,
  Lightbulb,
} from 'lucide-react';
import type { VerbPrepositionItem } from '../types';
import { speakGerman } from '../utils/speech';
import { SessionSetBar, buildSessionSlices } from './SessionSetBar';

const FALLBACK_PREPOSITIONS = [
  'um',
  'an',
  'auf',
  'über',
  'für',
  'mit',
  'von',
  'zu',
  'bei',
  'nach',
];

interface VerbenPrepositionenViewProps {
  items: VerbPrepositionItem[];
  solvedIds: string[];
  sessionSize: number;
  unlockAll: boolean;
  onChangeSessionSize: (size: number) => void;
  onToggleUnlockAll: () => void;
  onSolveItem: (id: string) => void;
  onResetProgress: () => void;
}

export function VerbenPrepositionenView({
  items,
  solvedIds,
  sessionSize,
  unlockAll,
  onChangeSessionSize,
  onToggleUnlockAll,
  onSolveItem,
  onResetProgress,
}: VerbenPrepositionenViewProps) {
  const [activeSetIndex, setActiveSetIndex] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedPrep, setSelectedPrep] = useState<string | null>(null);
  const [selectedCase, setSelectedCase] = useState<'Akkusativ' | 'Dativ' | null>(
    null
  );
  const [checked, setChecked] = useState(false);

  const slices = useMemo(
    () => buildSessionSlices(items, solvedIds, sessionSize, unlockAll),
    [items, solvedIds, sessionSize, unlockAll]
  );

  const safeSetIdx =
    slices.length > 0 ? Math.min(activeSetIndex, slices.length - 1) : 0;
  const currentSetItems = slices[safeSetIdx]?.items || [];

  const safeIndex =
    currentSetItems.length > 0
      ? Math.min(currentIndex, currentSetItems.length - 1)
      : 0;
  const activeItem = currentSetItems[safeIndex];

  const solvedCount = items.filter((i) => solvedIds.includes(i.id)).length;
  const percent =
    items.length > 0 ? Math.round((solvedCount / items.length) * 100) : 0;

  // Deterministic sorted/varied preposition choices per item so options don't jump on re-render
  const prepOptions = useMemo(() => {
    if (!activeItem) return [];
    const set = new Set<string>([activeItem.preposition]);
    for (const d of activeItem.distractorPrepositions || []) {
      if (set.size < 4) set.add(d);
    }
    for (const fb of FALLBACK_PREPOSITIONS) {
      if (set.size < 4) set.add(fb);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'de'));
  }, [activeItem]);

  if (!activeItem) {
    return (
      <div className="rounded-3xl bg-white border-2 border-slate-200 p-8 text-center">
        No verbs &amp; prepositions loaded yet.
      </div>
    );
  }

  const isPrepCorrect = selectedPrep === activeItem.preposition;
  const isCaseCorrect = selectedCase === activeItem.grammaticalCase;
  const isAllCorrect = checked && isPrepCorrect && isCaseCorrect;

  const handleCheck = () => {
    if (!selectedPrep || !selectedCase || checked) return;
    setChecked(true);
    if (
      selectedPrep === activeItem.preposition &&
      selectedCase === activeItem.grammaticalCase
    ) {
      onSolveItem(activeItem.id);
    }
  };

  const handleNext = () => {
    setSelectedPrep(null);
    setSelectedCase(null);
    setChecked(false);
    setCurrentIndex((prev) => (prev + 1) % currentSetItems.length);
  };

  const handleRetry = () => {
    setSelectedPrep(null);
    setSelectedCase(null);
    setChecked(false);
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Header */}
      <section className="rounded-3xl bg-white border-2 border-rose-400 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Verben &amp; Präpositionen
            </h1>
            <p className="text-sm text-slate-600">
              {solvedCount} / {items.length} mastered ({percent}%) · Match preposition +
              case
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onResetProgress();
              handleRetry();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-rose-500 transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* Quick Verb Selector Dots / Pills for current set */}
        <div className="flex flex-wrap gap-1.5">
          {currentSetItems.map((item, idx) => {
            const solved = solvedIds.includes(item.id);
            const active = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCurrentIndex(idx);
                  handleRetry();
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-rose-600 text-white border-rose-600'
                    : solved
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
                }`}
              >
                {solved ? '✓ ' : ''}
                {item.verb}
              </button>
            );
          })}
        </div>
      </section>

      {/* Progressive Session Sets Bar */}
      <SessionSetBar
        slices={slices}
        activeSetIndex={safeSetIdx}
        sessionSize={sessionSize}
        sizeOptions={[5, 10, 15, 20]}
        unlockAll={unlockAll}
        accentColor="rose"
        onSelectSet={(idx) => {
          setActiveSetIndex(idx);
          setCurrentIndex(0);
          handleRetry();
        }}
        onChangeSessionSize={(sz) => {
          onChangeSessionSize(sz);
          setActiveSetIndex(0);
          setCurrentIndex(0);
          handleRetry();
        }}
        onToggleUnlockAll={onToggleUnlockAll}
      />

      {/* Interactive Mini-Game Card */}
      <section className="rounded-3xl bg-white border-2 border-rose-300 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-rose-700">
              Set {safeSetIdx + 1} · Verb {safeIndex + 1} /{' '}
              {currentSetItems.length}
            </span>
            {activeItem.chapter && (
              <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200 text-xs font-extrabold">
                K{activeItem.chapter}
              </span>
            )}
          </div>
          {solvedIds.includes(activeItem.id) && (
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
              ✓ Solved
            </span>
          )}
        </div>

        {/* Target Verb & Context Sentence */}
        <div className="space-y-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {activeItem.verb}
            </h2>
            <p className="text-sm sm:text-base font-semibold text-slate-500">
              {activeItem.meaningEn}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
            <p className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">
              {checked ? activeItem.fullSentence : activeItem.sentenceWithBlank}
            </p>
            <p className="text-sm text-slate-600 italic">
              EN: {activeItem.translationEn}
            </p>
          </div>
        </div>

        {/* Step 1: Choose Preposition */}
        <div className="space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            1. Choose the right preposition
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {prepOptions.map((prep) => {
              const isPicked = selectedPrep === prep;
              const isAnswer = prep === activeItem.preposition;
              let cls =
                'bg-white border-slate-200 text-slate-900 hover:border-rose-400';

              if (checked) {
                if (isAnswer) {
                  cls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                } else if (isPicked) {
                  cls = 'bg-rose-50 border-rose-500 text-rose-950';
                } else {
                  cls = 'bg-slate-50 border-slate-200 text-slate-400';
                }
              } else if (isPicked) {
                cls = 'bg-rose-600 border-rose-600 text-white shadow-xs';
              }

              return (
                <button
                  key={prep}
                  type="button"
                  disabled={checked}
                  onClick={() => setSelectedPrep(prep)}
                  className={`min-h-[52px] rounded-2xl border-2 font-extrabold text-base transition-all cursor-pointer ${cls}`}
                >
                  {prep}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Choose Case */}
        <div className="space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            2. Choose the right case (Kasus)
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(['Akkusativ', 'Dativ'] as const).map((gramCase) => {
              const isPicked = selectedCase === gramCase;
              const isAnswer = gramCase === activeItem.grammaticalCase;
              let cls =
                'bg-white border-slate-200 text-slate-900 hover:border-rose-400';

              if (checked) {
                if (isAnswer) {
                  cls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                } else if (isPicked) {
                  cls = 'bg-rose-50 border-rose-500 text-rose-950';
                } else {
                  cls = 'bg-slate-50 border-slate-200 text-slate-400';
                }
              } else if (isPicked) {
                cls = 'bg-rose-600 border-rose-600 text-white shadow-xs';
              }

              return (
                <button
                  key={gramCase}
                  type="button"
                  disabled={checked}
                  onClick={() => setSelectedCase(gramCase)}
                  className={`min-h-[54px] rounded-2xl border-2 font-extrabold text-base transition-all cursor-pointer ${cls}`}
                >
                  + {gramCase}
                </button>
              );
            })}
          </div>
        </div>

        {/* Check Button or Feedback */}
        {!checked ? (
          <button
            type="button"
            disabled={!selectedPrep || !selectedCase}
            onClick={handleCheck}
            className="w-full min-h-[54px] rounded-2xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white font-extrabold text-base shadow-sm active:scale-[0.99] transition-all cursor-pointer"
          >
            Prüfen ({selectedPrep || '___'} + {selectedCase || '___'})
          </button>
        ) : (
          <div
            className={`rounded-2xl p-4 border-2 space-y-3 ${
              isAllCorrect
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-rose-50 border-rose-300 text-rose-950'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 font-extrabold text-base">
                {isAllCorrect ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>
                      Richtig! {activeItem.verb} {activeItem.preposition} +{' '}
                      {activeItem.grammaticalCase}
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    <span>
                      Correct: {activeItem.verb} {activeItem.preposition} +{' '}
                      {activeItem.grammaticalCase}
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => speakGerman(activeItem.fullSentence)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-blue-700 text-xs font-bold shrink-0 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Hören
              </button>
            </div>

            {activeItem.tipEn && (
              <div className="flex items-start gap-2 text-sm">
                <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{activeItem.tipEn}</span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              {!isAllCorrect && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="px-4 py-2.5 rounded-xl bg-white border border-rose-300 text-rose-800 font-bold text-sm cursor-pointer"
                >
                  Try Again
                </button>
              )}
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                Next Verb
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
