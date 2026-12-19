import { useMemo, useState } from 'react';
import {
  RotateCcw,
  Shuffle,
  CheckCircle2,
  Volume2,
  Trophy,
  Sparkles,
} from 'lucide-react';
import type { SynonymAntonymPair } from '../types';
import { speakGerman } from '../utils/speech';
import { SessionSetBar, buildSessionSlices } from './SessionSetBar';

interface SynonymeAntonymeViewProps {
  pairs: SynonymAntonymPair[];
  solvedSynonymIds: string[];
  solvedAntonymIds: string[];
  sessionSize: number;
  unlockAll: boolean;
  onChangeSessionSize: (size: number) => void;
  onToggleUnlockAll: () => void;
  onSolvePair: (mode: 'synonym' | 'antonym', pairId: string) => void;
  onResetProgress: (mode?: 'synonym' | 'antonym') => void;
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed + 137;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function SynonymeAntonymeView({
  pairs,
  solvedSynonymIds,
  solvedAntonymIds,
  sessionSize,
  unlockAll,
  onChangeSessionSize,
  onToggleUnlockAll,
  onSolvePair,
  onResetProgress,
}: SynonymeAntonymeViewProps) {
  const [mode, setMode] = useState<'synonym' | 'antonym'>('synonym');
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [roundIndex, setRoundIndex] = useState(0);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [wrongPair, setWrongPair] = useState<{ left: string; right: string } | null>(
    null
  );
  const [attempts, setAttempts] = useState(0);
  const [hits, setHits] = useState(0);
  const [lastMatched, setLastMatched] = useState<SynonymAntonymPair | null>(null);

  const modePairs = useMemo(
    () => pairs.filter((p) => p.mode === mode),
    [pairs, mode]
  );

  const solvedIds = mode === 'synonym' ? solvedSynonymIds : solvedAntonymIds;
  const solvedCount = modePairs.filter((p) => solvedIds.includes(p.id)).length;
  const masteryPercent =
    modePairs.length > 0 ? Math.round((solvedCount / modePairs.length) * 100) : 0;
  const accuracyPercent =
    attempts > 0 ? Math.round((hits / attempts) * 100) : 100;

  const boardSize = Math.min(sessionSize, 10);
  const pairSlices = useMemo(
    () => buildSessionSlices(modePairs, solvedIds, boardSize, unlockAll),
    [modePairs, solvedIds, boardSize, unlockAll]
  );
  const safeRound =
    pairSlices.length > 0 ? Math.min(roundIndex, pairSlices.length - 1) : 0;
  const currentRoundPairs = pairSlices[safeRound]?.items || [];

  const leftItems = useMemo(
    () => deterministicShuffle(currentRoundPairs, shuffleSeed),
    [currentRoundPairs, shuffleSeed]
  );
  const rightItems = useMemo(
    () => deterministicShuffle(currentRoundPairs, shuffleSeed + 41),
    [currentRoundPairs, shuffleSeed]
  );

  const evaluateSelection = (leftId: string, rightId: string) => {
    setAttempts((a) => a + 1);
    if (leftId === rightId) {
      const matched = modePairs.find((p) => p.id === leftId) || null;
      setHits((h) => h + 1);
      onSolvePair(mode, leftId);
      setLastMatched(matched);
      setSelectedLeftId(null);
      setSelectedRightId(null);
      setWrongPair(null);
    } else {
      setWrongPair({ left: leftId, right: rightId });
      setTimeout(() => {
        setWrongPair(null);
        setSelectedLeftId(null);
        setSelectedRightId(null);
      }, 520);
    }
  };

  const handleTapLeft = (id: string) => {
    if (solvedIds.includes(id) || wrongPair) return;
    if (selectedRightId) {
      setSelectedLeftId(id);
      evaluateSelection(id, selectedRightId);
    } else {
      setSelectedLeftId((prev) => (prev === id ? null : id));
    }
  };

  const handleTapRight = (id: string) => {
    if (solvedIds.includes(id) || wrongPair) return;
    if (selectedLeftId) {
      setSelectedRightId(id);
      evaluateSelection(selectedLeftId, id);
    } else {
      setSelectedRightId((prev) => (prev === id ? null : id));
    }
  };

  const handleModeSwitch = (nextMode: 'synonym' | 'antonym') => {
    setMode(nextMode);
    setRoundIndex(0);
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setWrongPair(null);
    setLastMatched(null);
  };

  const handleReset = () => {
    onResetProgress(mode);
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setWrongPair(null);
    setLastMatched(null);
    setAttempts(0);
    setHits(0);
    setShuffleSeed((s) => s + 1);
  };

  const allSolved = modePairs.length > 0 && solvedCount === modePairs.length;

  return (
    <div className="space-y-5 pb-8">
      {/* Header & Mode Switcher */}
      <section className="rounded-3xl bg-white border-2 border-cyan-400 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Synonyme &amp; Antonyme
            </h1>
            <p className="text-sm text-slate-600">
              V1 Matching Game · Tap a word on the left and its{' '}
              {mode === 'synonym' ? 'synonym (≈)' : 'antonym (≠)'} on the right
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShuffleSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 text-xs font-bold cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Shuffle
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Progress
            </button>
          </div>
        </div>

        {/* Toggle Synonym Mode / Antonym Mode */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleModeSwitch('synonym')}
            className={`min-h-[48px] py-2.5 px-4 rounded-2xl font-extrabold text-sm border-2 transition-all cursor-pointer ${
              mode === 'synonym'
                ? 'bg-cyan-600 text-white border-cyan-600 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-cyan-300'
            }`}
          >
            ≈ Synonym Mode
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('antonym')}
            className={`min-h-[48px] py-2.5 px-4 rounded-2xl font-extrabold text-sm border-2 transition-all cursor-pointer ${
              mode === 'antonym'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
            }`}
          >
            ≠ Antonym Mode
          </button>
        </div>

        {/* Live Score Strip */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 text-center">
            <div className="text-xs font-bold text-slate-500">Solved</div>
            <div className="text-lg font-extrabold text-slate-900">
              {solvedCount} / {modePairs.length}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 text-center">
            <div className="text-xs font-bold text-slate-500">Progress</div>
            <div className="text-lg font-extrabold text-cyan-700">
              {masteryPercent}%
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 text-center">
            <div className="text-xs font-bold text-slate-500">Accuracy</div>
            <div className="text-lg font-extrabold text-emerald-700">
              {accuracyPercent}%
            </div>
          </div>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              mode === 'synonym' ? 'bg-cyan-500' : 'bg-indigo-500'
            }`}
            style={{ width: `${masteryPercent}%` }}
          />
        </div>
      </section>

      {/* Instant Match Feedback Banner */}
      {lastMatched && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-4 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-sm sm:text-base font-extrabold text-emerald-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              {lastMatched.wordA} {mode === 'synonym' ? '≈' : '≠'}{' '}
              {lastMatched.wordB}
            </div>
            <p className="text-xs sm:text-sm font-semibold text-emerald-800">
              EN: {lastMatched.meaningEn}
            </p>
            {lastMatched.exampleDe && (
              <p className="text-xs text-slate-700">{lastMatched.exampleDe}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              speakGerman(`${lastMatched.wordA}. ${lastMatched.wordB}`)
            }
            className="p-2 rounded-xl bg-white border border-emerald-200 text-blue-700 hover:bg-blue-50 shrink-0 cursor-pointer"
            aria-label="Listen to matched pair"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Completion Trophy */}
      {allSolved && (
        <div className="rounded-3xl bg-gradient-to-r from-cyan-50 to-emerald-50 border-2 border-emerald-300 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-extrabold text-slate-900 text-lg">
                Alle {mode === 'synonym' ? 'Synonyme' : 'Antonyme'} gemeistert!
              </h2>
              <p className="text-sm text-slate-600">
                100% solved ({solvedCount}/{modePairs.length}) · Accuracy:{' '}
                {accuracyPercent}%
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer shrink-0"
          >
            Play Again
          </button>
        </div>
      )}

      {/* Progressive Session Sets Bar */}
      <SessionSetBar
        slices={pairSlices}
        activeSetIndex={safeRound}
        sessionSize={boardSize}
        sizeOptions={[5, 6, 8, 10]}
        unlockAll={unlockAll}
        accentColor="cyan"
        onSelectSet={(idx) => {
          setRoundIndex(idx);
          setSelectedLeftId(null);
          setSelectedRightId(null);
          setWrongPair(null);
        }}
        onChangeSessionSize={(sz) => {
          onChangeSessionSize(sz);
          setRoundIndex(0);
          setSelectedLeftId(null);
          setSelectedRightId(null);
          setWrongPair(null);
        }}
        onToggleUnlockAll={onToggleUnlockAll}
      />

      {/* Pair-Matching Board */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {/* Left Column */}
          <div className="space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 text-center pb-1">
              Wort A
            </div>
            {leftItems.map((pair) => {
              const isSolved = solvedIds.includes(pair.id);
              const isSelected = selectedLeftId === pair.id;
              const isWrong = wrongPair?.left === pair.id;

              let cls =
                'bg-white border-slate-200 text-slate-900 hover:border-cyan-400';
              if (isSolved) {
                cls = 'bg-emerald-50 border-emerald-400 text-emerald-900 opacity-85';
              } else if (isWrong) {
                cls = 'bg-rose-50 border-rose-500 text-rose-900 animate-shake';
              } else if (isSelected) {
                cls =
                  mode === 'synonym'
                    ? 'bg-cyan-600 border-cyan-600 text-white shadow-sm'
                    : 'bg-indigo-600 border-indigo-600 text-white shadow-sm';
              }

              return (
                <button
                  key={`left-${pair.id}`}
                  type="button"
                  disabled={isSolved}
                  onClick={() => handleTapLeft(pair.id)}
                  className={`w-full min-h-[58px] px-3 py-3 rounded-2xl border-2 font-extrabold text-sm sm:text-base flex items-center justify-center gap-1.5 text-center transition-all cursor-pointer ${cls}`}
                >
                  {isSolved && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  <span>{pair.wordA}</span>
                  {pair.chapter && (
                    <span
                      className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      K{pair.chapter}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Column */}
          <div className="space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 text-center pb-1">
              {mode === 'synonym' ? 'Synonym (≈)' : 'Antonym (≠)'}
            </div>
            {rightItems.map((pair) => {
              const isSolved = solvedIds.includes(pair.id);
              const isSelected = selectedRightId === pair.id;
              const isWrong = wrongPair?.right === pair.id;

              let cls =
                'bg-white border-slate-200 text-slate-900 hover:border-cyan-400';
              if (isSolved) {
                cls = 'bg-emerald-50 border-emerald-400 text-emerald-900 opacity-85';
              } else if (isWrong) {
                cls = 'bg-rose-50 border-rose-500 text-rose-900 animate-shake';
              } else if (isSelected) {
                cls =
                  mode === 'synonym'
                    ? 'bg-cyan-600 border-cyan-600 text-white shadow-sm'
                    : 'bg-indigo-600 border-indigo-600 text-white shadow-sm';
              }

              return (
                <button
                  key={`right-${pair.id}`}
                  type="button"
                  disabled={isSolved}
                  onClick={() => handleTapRight(pair.id)}
                  className={`w-full min-h-[58px] px-3 py-3 rounded-2xl border-2 font-extrabold text-sm sm:text-base flex items-center justify-center gap-1.5 text-center transition-all cursor-pointer ${cls}`}
                >
                  {isSolved && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  <span>{pair.wordB}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Matched Pairs Review List */}
      {solvedCount > 0 && (
        <section className="rounded-3xl bg-white border-2 border-slate-200 p-4 sm:p-5 space-y-2.5">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
            Solved Pairs ({solvedCount})
          </h3>
          <div className="space-y-2">
            {modePairs
              .filter((p) => solvedIds.includes(p.id))
              .map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-extrabold text-sm text-slate-900">
                      {p.wordA} {mode === 'synonym' ? '≈' : '≠'} {p.wordB}
                    </div>
                    <div className="text-xs text-slate-600">{p.meaningEn}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakGerman(`${p.wordA}. ${p.wordB}`)}
                    className="p-2 rounded-xl bg-white border border-slate-200 text-blue-700 hover:bg-blue-50 shrink-0 cursor-pointer"
                    aria-label={`Listen to ${p.wordA} and ${p.wordB}`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
