import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Volume2,
  BookOpenText,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import type { GrammarTopic } from '../types';
import { speakGerman } from '../utils/speech';
import { SessionSetBar, buildSessionSlices } from './SessionSetBar';

interface GrammatikLabViewProps {
  topics: GrammarTopic[];
  solvedIds: string[];
  sessionSize: number;
  unlockAll: boolean;
  onChangeSessionSize: (size: number) => void;
  onToggleUnlockAll: () => void;
  onSolveQuestion: (questionId: string) => void;
  onResetProgress: () => void;
}

export function GrammatikLabView({
  topics,
  solvedIds,
  sessionSize,
  unlockAll,
  onChangeSessionSize,
  onToggleUnlockAll,
  onSolveQuestion,
  onResetProgress,
}: GrammatikLabViewProps) {
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    topics[0]?.id || ''
  );
  const [activeSetIndex, setActiveSetIndex] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const activeTopic =
    topics.find((t) => t.id === selectedTopicId) || topics[0];

  const allQuestions = topics.flatMap((t) => t.questions);
  const totalSolved = allQuestions.filter((q) => solvedIds.includes(q.id)).length;
  const totalPercent =
    allQuestions.length > 0
      ? Math.round((totalSolved / allQuestions.length) * 100)
      : 0;

  const quizSize = Math.min(sessionSize, 15);
  const questionSlices = useMemo(
    () =>
      buildSessionSlices(
        activeTopic ? activeTopic.questions : [],
        solvedIds,
        quizSize,
        unlockAll
      ),
    [activeTopic, solvedIds, quizSize, unlockAll]
  );

  if (!activeTopic) {
    return (
      <div className="rounded-3xl bg-white border-2 border-slate-200 p-8 text-center">
        No grammar topics available yet.
      </div>
    );
  }

  const safeSetIdx =
    questionSlices.length > 0
      ? Math.min(activeSetIndex, questionSlices.length - 1)
      : 0;
  const currentSetQuestions = questionSlices[safeSetIdx]?.items || [];

  const safeQIndex =
    currentSetQuestions.length > 0
      ? Math.min(questionIndex, currentSetQuestions.length - 1)
      : 0;
  const activeQuestion = currentSetQuestions[safeQIndex];

  const handleSelectTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    setActiveSetIndex(0);
    setQuestionIndex(0);
    setSelectedOption(null);
  };

  const handleSelectOption = (optionIdx: number) => {
    if (selectedOption !== null || !activeQuestion) return;
    setSelectedOption(optionIdx);
    if (optionIdx === activeQuestion.correctIndex) {
      onSolveQuestion(activeQuestion.id);
    }
  };

  const handleNextQuestion = () => {
    if (currentSetQuestions.length === 0) return;
    setSelectedOption(null);
    setQuestionIndex((prev) => (prev + 1) % currentSetQuestions.length);
  };

  const isCorrect =
    selectedOption !== null &&
    activeQuestion &&
    selectedOption === activeQuestion.correctIndex;

  return (
    <div className="space-y-5 pb-8">
      {/* Header & Topic Selector */}
      <section className="rounded-3xl bg-white border-2 border-violet-400 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Grammatik-Lab
            </h1>
            <p className="text-sm text-slate-600">
              {totalSolved} / {allQuestions.length} quiz questions solved ({totalPercent}%)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onResetProgress();
              setSelectedOption(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-violet-500 transition-all duration-300"
            style={{ width: `${totalPercent}%` }}
          />
        </div>

        {/* Topic Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {topics.map((topic) => {
            const topicSolved = topic.questions.filter((q) =>
              solvedIds.includes(q.id)
            ).length;
            const isActive = topic.id === activeTopic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => handleSelectTopic(topic.id)}
                className={`px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold border-2 transition-all flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-violet-300'
                }`}
              >
                <span>{topic.title}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[11px] font-extrabold ${
                    isActive
                      ? 'bg-violet-500 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {topicSolved}/{topic.questions.length}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Explanation Card */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 shadow-xs space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-violet-700 uppercase tracking-wider">
              <BookOpenText className="w-4 h-4" />
              {activeTopic.levelTag} · Kurzübersicht
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
              {activeTopic.title}
            </h2>
            <p className="text-sm font-semibold text-slate-500">
              {activeTopic.germanSubtitle}
            </p>
          </div>
        </div>

        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
          {activeTopic.explanationEn}
        </p>

        {activeTopic.formula && (
          <div className="rounded-2xl bg-violet-50 border border-violet-200 px-4 py-3 font-mono text-xs sm:text-sm font-bold text-violet-950">
            {activeTopic.formula}
          </div>
        )}

        {activeTopic.examples.length > 0 && (
          <div className="space-y-2 pt-1">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Examples
            </div>
            {activeTopic.examples.map((ex, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex items-start justify-between gap-3"
              >
                <div>
                  <p className="text-sm sm:text-base font-bold text-slate-900">
                    {ex.de}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    {ex.en}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => speakGerman(ex.de)}
                  className="p-2 rounded-xl bg-white border border-slate-200 text-blue-700 hover:bg-blue-50 shrink-0 cursor-pointer"
                  aria-label="Listen to example"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Progressive Session Sets for Quiz */}
      <SessionSetBar
        slices={questionSlices}
        activeSetIndex={safeSetIdx}
        sessionSize={quizSize}
        sizeOptions={[3, 5, 6, 10]}
        unlockAll={unlockAll}
        accentColor="violet"
        onSelectSet={(idx) => {
          setActiveSetIndex(idx);
          setQuestionIndex(0);
          setSelectedOption(null);
        }}
        onChangeSessionSize={(sz) => {
          onChangeSessionSize(sz);
          setActiveSetIndex(0);
          setQuestionIndex(0);
          setSelectedOption(null);
        }}
        onToggleUnlockAll={onToggleUnlockAll}
      />

      {/* Interactive Quiz Card */}
      {activeQuestion && (
        <section className="rounded-3xl bg-white border-2 border-violet-300 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-violet-700">
              Set {safeSetIdx + 1} · Question {safeQIndex + 1} /{' '}
              {currentSetQuestions.length}
            </span>
            {solvedIds.includes(activeQuestion.id) && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                ✓ Solved
              </span>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
              {activeQuestion.prompt}
            </h3>
            {/* English translation underneath every quiz question */}
            <p className="text-sm sm:text-base text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 italic">
              EN: {activeQuestion.translationEn}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeQuestion.options.map((opt, idx) => {
              const isPicked = selectedOption === idx;
              const isAnswer = idx === activeQuestion.correctIndex;
              let btnStyle =
                'bg-white border-slate-200 text-slate-900 hover:border-violet-400 hover:bg-violet-50/40';

              if (selectedOption !== null) {
                if (isAnswer) {
                  btnStyle =
                    'bg-emerald-50 border-emerald-500 text-emerald-950';
                } else if (isPicked && !isAnswer) {
                  btnStyle = 'bg-rose-50 border-rose-500 text-rose-950';
                } else {
                  btnStyle = 'bg-slate-50 border-slate-200 text-slate-400';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => handleSelectOption(idx)}
                  className={`min-h-[54px] px-4 py-3 rounded-2xl border-2 font-bold text-left text-base flex items-center justify-between gap-2 transition-all cursor-pointer ${btnStyle}`}
                >
                  <span>{opt}</span>
                  {selectedOption !== null && isAnswer && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  )}
                  {selectedOption !== null && isPicked && !isAnswer && (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <div
              className={`rounded-2xl p-4 border-2 space-y-2 ${
                isCorrect
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-rose-50 border-rose-300 text-rose-950'
              }`}
            >
              <div className="font-extrabold text-sm sm:text-base flex items-center justify-between gap-2">
                <span>
                  {isCorrect
                    ? 'Richtig! Great job.'
                    : `Nicht ganz — correct answer: "${activeQuestion.options[activeQuestion.correctIndex]}"`}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    speakGerman(
                      activeQuestion.prompt.replace(
                        '___',
                        activeQuestion.options[activeQuestion.correctIndex]
                      )
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-blue-700 text-xs font-bold cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Hören
                </button>
              </div>
              <p className="text-sm leading-relaxed">
                {activeQuestion.explanationEn}
              </p>

              <div className="pt-2 flex items-center gap-2">
                {!isCorrect && (
                  <button
                    type="button"
                    onClick={() => setSelectedOption(null)}
                    className="px-4 py-2.5 rounded-xl bg-white border border-rose-300 text-rose-800 font-bold text-sm cursor-pointer"
                  >
                    Try Again
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Next Question
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
