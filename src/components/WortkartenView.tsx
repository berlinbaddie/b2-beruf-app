import { useMemo, useState } from 'react';
import {
  Volume2,
  CheckCircle2,
  XCircle,
  RotateCw,
  List,
  Layers,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import type { VocabularyItem } from '../types';
import { ArticleWord, getArticleStyles } from './ArticleBadge';
import { speakGerman } from '../utils/speech';
import { SessionSetBar, buildSessionSlices } from './SessionSetBar';

interface WortkartenViewProps {
  vocabulary: VocabularyItem[];
  masteredIds: string[];
  needsReviewIds: string[];
  sessionSize: number;
  unlockAll: boolean;
  onChangeSessionSize: (size: number) => void;
  onToggleUnlockAll: () => void;
  onMarkKnown: (id: string) => void;
  onMarkUnknown: (id: string) => void;
  onResetProgress: () => void;
}

export function WortkartenView({
  vocabulary,
  masteredIds,
  needsReviewIds,
  sessionSize,
  unlockAll,
  onChangeSessionSize,
  onToggleUnlockAll,
  onMarkKnown,
  onMarkUnknown,
  onResetProgress,
}: WortkartenViewProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');
  const [statusFilter, setStatusFilter] = useState<'all' | 'practice' | 'mastered'>('all');
  const [batchFilter, setBatchFilter] = useState<string>('ALL');
  const [activeSetIndex, setActiveSetIndex] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const batches = useMemo(
    () => Array.from(new Set(vocabulary.map((v) => v.batchId))),
    [vocabulary]
  );

  const batchScopedWords = useMemo(() => {
    return vocabulary.filter((item) =>
      batchFilter === 'ALL' ? true : item.batchId === batchFilter
    );
  }, [vocabulary, batchFilter]);

  const sessionSlices = useMemo(
    () => buildSessionSlices(batchScopedWords, masteredIds, sessionSize, unlockAll),
    [batchScopedWords, masteredIds, sessionSize, unlockAll]
  );

  const safeSetIndex =
    sessionSlices.length > 0
      ? Math.min(activeSetIndex, sessionSlices.length - 1)
      : 0;
  const activeSetItems = sessionSlices[safeSetIndex]?.items || [];

  const filteredWords = useMemo(() => {
    return activeSetItems.filter((item) => {
      if (statusFilter === 'mastered') return masteredIds.includes(item.id);
      if (statusFilter === 'practice') return !masteredIds.includes(item.id);
      return true;
    });
  }, [activeSetItems, statusFilter, masteredIds]);

  const safeIndex =
    filteredWords.length > 0 ? Math.min(currentIndex, filteredWords.length - 1) : 0;
  const activeCard = filteredWords[safeIndex];

  const masteredCount = vocabulary.filter((v) => masteredIds.includes(v.id)).length;
  const percentMastered =
    vocabulary.length > 0 ? Math.round((masteredCount / vocabulary.length) * 100) : 0;

  const goNext = () => {
    if (filteredWords.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % filteredWords.length);
  };

  const goPrev = () => {
    if (filteredWords.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) =>
      prev - 1 < 0 ? filteredWords.length - 1 : prev - 1
    );
  };

  const handleDecision = (known: boolean) => {
    if (!activeCard) return;
    if (known) {
      onMarkKnown(activeCard.id);
    } else {
      onMarkUnknown(activeCard.id);
    }
    setIsFlipped(false);
    if (filteredWords.length > 1) {
      setCurrentIndex((prev) => (prev + 1) % filteredWords.length);
    }
  };

  const speakWord = (item: VocabularyItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const spoken = item.article
      ? `${item.article.replace(' (Pl.)', '')} ${item.word}`
      : item.word;
    speakGerman(spoken);
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Header Stats & Mode Toggle */}
      <div className="rounded-3xl bg-white border-2 border-emerald-400 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Wortkarten</h1>
            <p className="text-sm text-slate-600">
              {masteredCount} of {vocabulary.length} mastered ({percentMastered}%)
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-2xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-4 h-4" />
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-4 h-4" />
                List View
              </button>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${percentMastered}%` }}
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'all', label: `Set Words (${activeSetItems.length})` },
                {
                  key: 'practice',
                  label: `To Practice (${activeSetItems.filter((w) => !masteredIds.includes(w.id)).length})`,
                },
                {
                  key: 'mastered',
                  label: `Mastered (${activeSetItems.filter((w) => masteredIds.includes(w.id)).length})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setStatusFilter(f.key);
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  statusFilter === f.key
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by batch"
              value={batchFilter}
              onChange={(e) => {
                setBatchFilter(e.target.value);
                setActiveSetIndex(0);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Batches</option>
              {batches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onResetProgress}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              title="Reset Wortkarten progress"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Progressive Session Sets Bar */}
      <SessionSetBar
        slices={sessionSlices}
        activeSetIndex={safeSetIndex}
        sessionSize={sessionSize}
        sizeOptions={[5, 10, 15, 20]}
        unlockAll={unlockAll}
        accentColor="emerald"
        onSelectSet={(idx) => {
          setActiveSetIndex(idx);
          setCurrentIndex(0);
          setIsFlipped(false);
          setStatusFilter('all');
        }}
        onChangeSessionSize={(sz) => {
          onChangeSessionSize(sz);
          setActiveSetIndex(0);
          setCurrentIndex(0);
          setIsFlipped(false);
        }}
        onToggleUnlockAll={onToggleUnlockAll}
      />

      {/* Article Color Legend */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold px-1">
        <span className="text-slate-500">Artikel:</span>
        <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 border border-blue-200">
          der (maskulin)
        </span>
        <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200">
          die (feminin)
        </span>
        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200">
          das (neutral)
        </span>
      </div>

      {filteredWords.length === 0 ? (
        <div className="rounded-3xl bg-white border-2 border-slate-200 p-8 text-center space-y-3">
          <p className="text-lg font-bold text-slate-800">
            No words match this filter!
          </p>
          <p className="text-sm text-slate-500">
            {statusFilter === 'practice'
              ? 'Great job — you have mastered all words in this batch!'
              : 'Try switching back to "All" or another batch.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setBatchFilter('ALL');
            }}
            className="px-5 py-2.5 rounded-2xl bg-emerald-600 text-white font-bold text-sm cursor-pointer"
          >
            Show All Words
          </button>
        </div>
      ) : viewMode === 'cards' && activeCard ? (
        <div className="space-y-4">
          {/* Card Counter + Prev/Next */}
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={goPrev}
              className="w-11 h-11 rounded-2xl bg-white border-2 border-slate-200 hover:border-slate-300 flex items-center justify-center text-slate-700 active:scale-95 cursor-pointer"
              aria-label="Previous card"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="text-center">
              <span className="text-sm font-extrabold text-slate-800">
                Card {safeIndex + 1} / {filteredWords.length}
              </span>
              <div className="text-xs text-slate-500 font-medium">
                {activeCard.batchId}
              </div>
            </div>
            <button
              type="button"
              onClick={goNext}
              className="w-11 h-11 rounded-2xl bg-white border-2 border-slate-200 hover:border-slate-300 flex items-center justify-center text-slate-700 active:scale-95 cursor-pointer"
              aria-label="Next card"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Interactive Flashcard */}
          <div
            onClick={() => setIsFlipped((prev) => !prev)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsFlipped((prev) => !prev);
              }
            }}
            className={`min-h-[320px] rounded-3xl bg-white border-2 ${
              isFlipped
                ? 'border-emerald-500'
                : activeCard.article
                  ? getArticleStyles(activeCard.article).border
                  : 'border-slate-300'
            } p-6 sm:p-8 shadow-md transition-all cursor-pointer flex flex-col justify-between`}
          >
            {/* Card Top Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                {activeCard.chapter && (
                  <span className="px-2 py-1 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 text-xs font-extrabold">
                    K{activeCard.chapter}
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">
                  {activeCard.partOfSpeech}
                </span>
                {masteredIds.includes(activeCard.id) && (
                  <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                    ✓ Mastered
                  </span>
                )}
                {!masteredIds.includes(activeCard.id) &&
                  needsReviewIds.includes(activeCard.id) && (
                    <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-800 text-xs font-bold">
                      Review again
                    </span>
                  )}
              </div>

              <button
                type="button"
                onClick={(e) => speakWord(activeCard, e)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs sm:text-sm border border-blue-200 active:scale-95 transition-all cursor-pointer"
                title="Listen in German (de-DE)"
              >
                <Volume2 className="w-4 h-4" />
                Anhören
              </button>
            </div>

            {/* Front or Back Content */}
            {!isFlipped ? (
              <div className="my-8 text-center space-y-4">
                <ArticleWord
                  article={activeCard.article}
                  word={activeCard.word}
                  size="lg"
                />
                {activeCard.plural && (
                  <p className="text-sm font-semibold text-slate-500">
                    Plural: {activeCard.plural}
                  </p>
                )}
              </div>
            ) : (
              <div className="my-5 space-y-4">
                <div className="pb-3 border-b border-slate-100">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    English Meaning
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900">
                    {activeCard.meaning}
                  </div>
                  <div className="mt-1 text-sm text-slate-500 font-semibold">
                    {activeCard.article ? `${activeCard.article} ` : ''}
                    {activeCard.word}
                    {activeCard.plural ? ` · Pl.: ${activeCard.plural}` : ''}
                  </div>
                </div>

                {/* Example Sentence */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Beispiel (B1–B2)
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakGerman(activeCard.example);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-blue-700 text-xs font-bold hover:bg-blue-50 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Satz hören
                    </button>
                  </div>
                  <p className="text-base font-semibold text-slate-900 leading-relaxed">
                    „{activeCard.example}“
                  </p>
                  {activeCard.exampleTranslation && (
                    <p className="text-sm text-slate-600 italic">
                      {activeCard.exampleTranslation}
                    </p>
                  )}
                </div>

                {/* Grammar Extras */}
                {(activeCard.praeteritum ||
                  activeCard.perfekt ||
                  activeCard.prepositionCase) && (
                  <div className="flex flex-wrap gap-2">
                    {activeCard.praeteritum && (
                      <span className="px-3 py-1.5 rounded-xl bg-violet-50 border border-violet-200 text-violet-900 text-xs sm:text-sm font-bold">
                        Präteritum: {activeCard.praeteritum}
                      </span>
                    )}
                    {activeCard.perfekt && (
                      <span className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs sm:text-sm font-bold">
                        Perfekt: {activeCard.perfekt}
                      </span>
                    )}
                    {activeCard.prepositionCase && (
                      <span className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs sm:text-sm font-bold">
                        Präposition: {activeCard.prepositionCase}
                      </span>
                    )}
                  </div>
                )}

                {/* Tricky Phrase Tip */}
                {activeCard.tip && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-sm text-amber-950">
                    <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold">B2 Tip: </span>
                      {activeCard.tip}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Flip hint */}
            <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-400 pt-2 border-t border-slate-100">
              <RotateCw className="w-3.5 h-3.5" />
              {isFlipped
                ? 'Tap card to flip back to German word'
                : 'Tap card to reveal meaning, example & grammar'}
            </div>
          </div>

          {/* Big Tap-Friendly Action Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleDecision(false)}
              className="min-h-[56px] px-4 py-3.5 rounded-2xl bg-white border-2 border-rose-400 hover:bg-rose-50 text-rose-700 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] transition-all cursor-pointer"
            >
              <XCircle className="w-5 h-5 shrink-0" />
              Ich weiß es nicht
            </button>
            <button
              type="button"
              onClick={() => handleDecision(true)}
              className="min-h-[56px] px-4 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              Ich weiß es
            </button>
          </div>
        </div>
      ) : (
        /* Toggleable List View */
        <div className="space-y-3">
          {filteredWords.map((item) => {
            const isMastered = masteredIds.includes(item.id);
            return (
              <div
                key={item.id}
                className={`rounded-2xl bg-white border-2 p-4 shadow-xs space-y-2.5 ${
                  isMastered ? 'border-emerald-300' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <ArticleWord
                      article={item.article}
                      word={item.word}
                      size="md"
                    />
                    <div className="text-sm font-bold text-slate-700 mt-1">
                      {item.meaning}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => speakWord(item, e)}
                      className="w-10 h-10 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 flex items-center justify-center border border-blue-200 cursor-pointer"
                      aria-label={`Read ${item.word} aloud`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        isMastered
                          ? onMarkUnknown(item.id)
                          : onMarkKnown(item.id)
                      }
                      className={`px-3 h-10 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        isMastered
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {isMastered ? '✓ Bekannt' : 'Markieren'}
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                  {item.example}
                </p>

                <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                    {item.batchId}
                  </span>
                  {item.plural && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      Pl.: {item.plural}
                    </span>
                  )}
                  {item.praeteritum && (
                    <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-800">
                      Prät.: {item.praeteritum}
                    </span>
                  )}
                  {item.perfekt && (
                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800">
                      Perf.: {item.perfekt}
                    </span>
                  )}
                  {item.prepositionCase && (
                    <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-800">
                      {item.prepositionCase}
                    </span>
                  )}
                </div>

                {item.tip && (
                  <p className="text-xs text-amber-900 bg-amber-50 rounded-xl px-3 py-2 border border-amber-200">
                    <strong>Tip:</strong> {item.tip}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
