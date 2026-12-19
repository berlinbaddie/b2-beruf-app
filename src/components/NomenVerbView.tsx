import { useMemo, useState } from 'react';
import {
  Volume2,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Gamepad2,
  Lightbulb,
  Search,
} from 'lucide-react';
import type { NomenVerbItem } from '../types';
import { speakGerman } from '../utils/speech';
import { formatSelectedChaptersLabel } from '../data/chapters';
import { SessionSetBar, buildSessionSlices } from './SessionSetBar';

const FALLBACK_VERBS = [
  'stellen',
  'treffen',
  'nehmen',
  'geben',
  'führen',
  'bringen',
  'kommen',
  'stehen',
  'machen',
  'ergreifen',
];

interface NomenVerbViewProps {
  items: NomenVerbItem[];
  allItems: NomenVerbItem[];
  selectedChapters: number[];
  solvedIds: string[];
  sessionSize: number;
  unlockAll: boolean;
  onChangeSessionSize: (size: number) => void;
  onToggleUnlockAll: () => void;
  onSolveItem: (id: string) => void;
  onUnsolveItem: (id: string) => void;
  onResetProgress: () => void;
}

export function NomenVerbView({
  items,
  allItems,
  selectedChapters,
  solvedIds,
  sessionSize,
  unlockAll,
  onChangeSessionSize,
  onToggleUnlockAll,
  onSolveItem,
  onUnsolveItem,
  onResetProgress,
}: NomenVerbViewProps) {
  const [mode, setMode] = useState<'study' | 'quiz'>('study');
  const [scope, setScope] = useState<'active' | 'all'>('active');
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSetIndex, setActiveSetIndex] = useState(0);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedVerb, setSelectedVerb] = useState<string | null>(null);

  const scopedItems = scope === 'all' ? allItems : items;
  const activeLabel = formatSelectedChaptersLabel(selectedChapters);

  const nvvSlices = useMemo(
    () => buildSessionSlices(scopedItems, solvedIds, sessionSize, unlockAll),
    [scopedItems, solvedIds, sessionSize, unlockAll]
  );
  const safeSetIdx =
    nvvSlices.length > 0 ? Math.min(activeSetIndex, nvvSlices.length - 1) : 0;
  const currentSetItems = nvvSlices[safeSetIdx]?.items || [];

  // When searching, search across the entire scoped list; otherwise show the active Session Set!
  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = q ? scopedItems : currentSetItems;
    return base.filter((item) => {
      const done = solvedIds.includes(item.id);
      if (statusFilter === 'done' && !done) return false;
      if (statusFilter === 'todo' && done) return false;
      if (!q) return true;
      return (
        item.phrase.toLowerCase().includes(q) ||
        item.meaningEn.toLowerCase().includes(q) ||
        item.simpleEquivalent.toLowerCase().includes(q)
      );
    });
  }, [scopedItems, currentSetItems, statusFilter, searchQuery, solvedIds]);

  const solvedCount = scopedItems.filter((i) => solvedIds.includes(i.id)).length;
  const percent =
    scopedItems.length > 0 ? Math.round((solvedCount / scopedItems.length) * 100) : 0;

  const quizPool = currentSetItems.length > 0 ? currentSetItems : scopedItems;
  const safeQuizIdx =
    quizPool.length > 0 ? Math.min(quizIndex, quizPool.length - 1) : 0;
  const activeQuizItem = quizPool[safeQuizIdx];

  const verbOptions = useMemo(() => {
    if (!activeQuizItem) return [];
    const set = new Set<string>([activeQuizItem.verbPart]);
    for (const d of activeQuizItem.distractorVerbs || []) {
      if (set.size < 4) set.add(d);
    }
    for (const fb of FALLBACK_VERBS) {
      if (set.size < 4) set.add(fb);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'de'));
  }, [activeQuizItem]);

  const handlePickVerb = (verb: string) => {
    if (selectedVerb !== null || !activeQuizItem) return;
    setSelectedVerb(verb);
    if (verb === activeQuizItem.verbPart) {
      onSolveItem(activeQuizItem.id);
    }
  };

  const isCorrect =
    selectedVerb !== null &&
    activeQuizItem &&
    selectedVerb === activeQuizItem.verbPart;

  return (
    <div className="space-y-5 pb-8">
      {/* Header */}
      <section className="rounded-3xl bg-white border-2 border-teal-400 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Nomen-Verb-Verbindungen
            </h1>
            <p className="text-sm text-slate-600">
              {solvedCount} / {scopedItems.length} mastered ({percent}%) · 3 workplace
              examples per combination
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onResetProgress();
              setSelectedVerb(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-teal-500 transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* Scope Toggle: Active Chapters vs Full Anhang List */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setScope('active');
                setQuizIndex(0);
                setSelectedVerb(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                scope === 'active'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {activeLabel} ({items.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setScope('all');
                setQuizIndex(0);
                setSelectedVerb(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                scope === 'all'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All NVV ({allItems.length})
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'all', label: `All (${scopedItems.length})` },
                { key: 'todo', label: `To Learn (${scopedItems.length - solvedCount})` },
                { key: 'done', label: `Learned (${solvedCount})` },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setStatusFilter(f.key);
                  setQuizIndex(0);
                  setSelectedVerb(null);
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  statusFilter === f.key
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setMode('study')}
            className={`min-h-[48px] py-2.5 px-4 rounded-2xl font-extrabold text-sm border-2 flex items-center justify-center gap-2 transition-all cursor-pointer ${
              mode === 'study'
                ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Study All ({visibleItems.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('quiz');
              setSelectedVerb(null);
            }}
            className={`min-h-[48px] py-2.5 px-4 rounded-2xl font-extrabold text-sm border-2 flex items-center justify-center gap-2 transition-all cursor-pointer ${
              mode === 'quiz'
                ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            Verb Quiz ({quizPool.length})
          </button>
        </div>
      </section>

      {/* Progressive Session Sets Bar */}
      <SessionSetBar
        slices={nvvSlices}
        activeSetIndex={safeSetIdx}
        sessionSize={sessionSize}
        sizeOptions={[5, 10, 15, 20]}
        unlockAll={unlockAll}
        accentColor="teal"
        onSelectSet={(idx) => {
          setActiveSetIndex(idx);
          setQuizIndex(0);
          setSelectedVerb(null);
        }}
        onChangeSessionSize={(sz) => {
          onChangeSessionSize(sz);
          setActiveSetIndex(0);
          setQuizIndex(0);
          setSelectedVerb(null);
        }}
        onToggleUnlockAll={onToggleUnlockAll}
      />

      {/* Search bar */}
      {mode === 'study' && (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Nomen-Verb-Verbindungen (e.g. Antrag, treffen, decision)..."
            className="w-full pl-10 pr-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-teal-500 focus:outline-none text-sm font-medium bg-white"
          />
        </div>
      )}

      {visibleItems.length === 0 && mode === 'study' ? (
        <div className="rounded-3xl bg-white border-2 border-slate-200 p-8 text-center text-sm font-semibold text-slate-600">
          No Nomen-Verb-Verbindungen match your filter. Try clearing search or switching to All NVV.
        </div>
      ) : mode === 'study' ? (
        /* Study Cards — each with 3 rich examples */
        <div className="space-y-4">
          {visibleItems.map((item) => {
            const isSolved = solvedIds.includes(item.id);
            return (
              <article
                key={item.id}
                className={`rounded-3xl bg-white border-2 p-5 shadow-xs space-y-4 ${
                  isSolved ? 'border-emerald-400' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.chapter && (
                        <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-xs font-extrabold">
                          K{item.chapter}
                        </span>
                      )}
                      {item.simpleEquivalent && (
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-bold">
                          = {item.simpleEquivalent}
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      <span>{item.nounPart} </span>
                      <span className="text-teal-700 underline decoration-teal-300 decoration-2 underline-offset-4">
                        {item.verbPart}
                      </span>
                    </h2>
                    <p className="text-sm sm:text-base font-semibold text-slate-600">
                      {item.meaningEn}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakGerman(item.phrase)}
                      className="w-10 h-10 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 flex items-center justify-center cursor-pointer"
                      aria-label={`Listen to ${item.phrase}`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        isSolved ? onUnsolveItem(item.id) : onSolveItem(item.id)
                      }
                      className={`px-3.5 h-10 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                        isSolved
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {isSolved ? '✓ Learned' : 'Mark Done'}
                    </button>
                  </div>
                </div>

                {/* 3 Examples */}
                <div className="space-y-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    3 Beispiele im Berufsalltag
                  </div>
                  {item.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-teal-100 text-teal-800 text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                            {ex.de}
                          </p>
                          <p className="text-xs sm:text-sm text-slate-600 italic mt-0.5">
                            {ex.en}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakGerman(ex.de)}
                        className="p-2 rounded-xl bg-white border border-slate-200 text-blue-700 hover:bg-blue-50 shrink-0 cursor-pointer"
                        aria-label={`Listen to example ${idx + 1}`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {item.tipEn && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2 text-xs sm:text-sm text-amber-950">
                    <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Tip:</strong> {item.tipEn}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        /* Interactive Verb-Matching Quiz */
        activeQuizItem && (
          <section className="rounded-3xl bg-white border-2 border-teal-300 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
                  Set {safeSetIdx + 1} · Item {safeQuizIdx + 1} / {quizPool.length}
                </span>
                {activeQuizItem.chapter && (
                  <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-xs font-extrabold">
                    K{activeQuizItem.chapter}
                  </span>
                )}
              </div>
              {solvedIds.includes(activeQuizItem.id) && (
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                  ✓ Solved
                </span>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Which verb completes this Nomen-Verb-Verbindung?
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {activeQuizItem.nounPart}{' '}
                <span className="text-teal-700">
                  {selectedVerb ? activeQuizItem.verbPart : '________'}
                </span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
                <strong>EN:</strong> {activeQuizItem.meaningEn}
                {activeQuizItem.simpleEquivalent && (
                  <span className="text-slate-500">
                    {' '}
                    · (= {activeQuizItem.simpleEquivalent})
                  </span>
                )}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {verbOptions.map((verb) => {
                const isPicked = selectedVerb === verb;
                const isAnswer = verb === activeQuizItem.verbPart;
                let cls =
                  'bg-white border-slate-200 text-slate-900 hover:border-teal-400 hover:bg-teal-50/40';
                if (selectedVerb !== null) {
                  if (isAnswer) {
                    cls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                  } else if (isPicked && !isAnswer) {
                    cls = 'bg-rose-50 border-rose-500 text-rose-950';
                  } else {
                    cls = 'bg-slate-50 border-slate-200 text-slate-400';
                  }
                }
                return (
                  <button
                    key={verb}
                    type="button"
                    disabled={selectedVerb !== null}
                    onClick={() => handlePickVerb(verb)}
                    className={`min-h-[54px] px-4 py-3 rounded-2xl border-2 font-extrabold text-base flex items-center justify-between gap-2 transition-all cursor-pointer ${cls}`}
                  >
                    <span>{verb}</span>
                    {selectedVerb !== null && isAnswer && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    )}
                    {selectedVerb !== null && isPicked && !isAnswer && (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedVerb !== null && (
              <div
                className={`rounded-2xl p-4 border-2 space-y-3 ${
                  isCorrect
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-rose-50 border-rose-300 text-rose-950'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-extrabold text-base">
                  <span>
                    {isCorrect
                      ? `Richtig! "${activeQuizItem.phrase}"`
                      : `Correct combination: "${activeQuizItem.phrase}"`}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakGerman(activeQuizItem.phrase)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-blue-700 text-xs font-bold shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Hören
                  </button>
                </div>

                {/* Show all 3 examples as reinforcement */}
                <div className="space-y-2">
                  {activeQuizItem.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-white/90 border border-slate-200 p-3 text-sm"
                    >
                      <div className="font-bold text-slate-900">
                        {idx + 1}. {ex.de}
                      </div>
                      <div className="text-xs text-slate-600 italic mt-0.5">
                        {ex.en}
                      </div>
                    </div>
                  ))}
                </div>

                {activeQuizItem.tipEn && (
                  <p className="text-xs sm:text-sm font-medium">
                    <strong>Tip:</strong> {activeQuizItem.tipEn}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  {!isCorrect && (
                    <button
                      type="button"
                      onClick={() => setSelectedVerb(null)}
                      className="px-4 py-2.5 rounded-xl bg-white border border-rose-300 text-rose-800 font-bold text-sm cursor-pointer"
                    >
                      Try Again
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVerb(null);
                      setQuizIndex((prev) => (prev + 1) % quizPool.length);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Next Combination
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </section>
        )
      )}
    </div>
  );
}
