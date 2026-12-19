import { useState } from 'react';
import { BookMarked, Check, ChevronDown, ChevronUp, X } from 'lucide-react';
import {
  ALL_CHAPTER_NUMBERS,
  ASPEKTE_CHAPTERS,
  formatSelectedChaptersLabel,
} from '../data/chapters';

interface ChapterPickerCardProps {
  selectedChapters: number[];
  onChangeChapters: (next: number[]) => void;
}

export function ChapterPickerCard({
  selectedChapters,
  onChangeChapters,
}: ChapterPickerCardProps) {
  const [expanded, setExpanded] = useState(false);

  const label = formatSelectedChaptersLabel(selectedChapters);
  const hiddenCount = ALL_CHAPTER_NUMBERS.length - selectedChapters.length;

  const setUpTo = (maxChapter: number) => {
    const range = ALL_CHAPTER_NUMBERS.filter((n) => n <= maxChapter);
    onChangeChapters(range);
  };

  const toggleChapter = (chapterNum: number) => {
    if (selectedChapters.includes(chapterNum)) {
      if (selectedChapters.length === 1) return; // Always keep at least 1 chapter active
      onChangeChapters(selectedChapters.filter((n) => n !== chapterNum));
    } else {
      onChangeChapters([...selectedChapters, chapterNum].sort((a, b) => a - b));
    }
  };

  return (
    <section className="rounded-3xl bg-white border-2 border-blue-300 p-4 sm:p-5 shadow-sm space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
            <BookMarked className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                My Study Chapters
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-xs font-extrabold">
                {label}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {hiddenCount > 0
                ? `Focus mode: hiding ${hiddenCount} later ${hiddenCount === 1 ? 'chapter' : 'chapters'} so you only practice what you've covered in class.`
                : 'Showing all 10 chapters of Aspekte Beruf B2. Pick fewer anytime to stay focused.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          {expanded ? 'Hide list' : 'Pick chapters'}
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Quick 1-Tap "Up to my current class" bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-bold text-slate-500 mr-1">
          Up to class:
        </span>
        {[1, 2, 3, 4, 5, 6, 8, 10].map((maxCh) => {
          const isExactRange =
            selectedChapters.length === maxCh &&
            selectedChapters.every((n, i) => n === i + 1);
          const btnText =
            maxCh === 1 ? 'K1 only' : maxCh === 10 ? 'All 10' : `K1–K${maxCh}`;
          return (
            <button
              key={maxCh}
              type="button"
              onClick={() => setUpTo(maxCh)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                isExactRange
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/60'
              }`}
            >
              {btnText}
            </button>
          );
        })}
      </div>

      {/* Expandable Full 10-Chapter Toggle Grid */}
      {expanded && (
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="text-xs font-bold text-slate-500">
            Tap any individual chapter to include or hide it (at least 1 stays active):
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ASPEKTE_CHAPTERS.map((ch) => {
              const active = selectedChapters.includes(ch.number);
              return (
                <button
                  key={ch.number}
                  type="button"
                  onClick={() => toggleChapter(ch.number)}
                  className={`p-3 rounded-2xl border-2 text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-blue-50/70 border-blue-500 text-slate-900'
                      : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 text-xs font-extrabold border ${
                      active
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-slate-100 border-slate-200 text-slate-500'
                    }`}
                  >
                    {active ? <Check className="w-3.5 h-3.5" /> : ch.number}
                  </div>
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm leading-tight text-slate-900">
                      Kapitel {ch.number}: {ch.title}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 mt-0.5 leading-snug">
                      {ch.grammarFocus}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

interface ChapterPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedChapters: number[];
  onChangeChapters: (next: number[]) => void;
}

export function ChapterPickerModal({
  isOpen,
  onClose,
  selectedChapters,
  onChangeChapters,
}: ChapterPickerModalProps) {
  if (!isOpen) return null;

  const setUpTo = (maxChapter: number) => {
    onChangeChapters(ALL_CHAPTER_NUMBERS.filter((n) => n <= maxChapter));
  };

  const toggleChapter = (chapterNum: number) => {
    if (selectedChapters.includes(chapterNum)) {
      if (selectedChapters.length === 1) return;
      onChangeChapters(selectedChapters.filter((n) => n !== chapterNum));
    } else {
      onChangeChapters([...selectedChapters, chapterNum].sort((a, b) => a - b));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border-2 border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Choose Active Chapters (Aspekte Beruf B2)
            </h2>
            <p className="text-xs text-slate-500">
              Currently studying: <strong>{formatSelectedChaptersLabel(selectedChapters)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
            aria-label="Close chapter selector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          <div className="space-y-1.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Quick Select (Kapitel 1 up to my current chapter)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_CHAPTER_NUMBERS.map((maxCh) => {
                const isExactRange =
                  selectedChapters.length === maxCh &&
                  selectedChapters.every((n, i) => n === i + 1);
                return (
                  <button
                    key={maxCh}
                    type="button"
                    onClick={() => setUpTo(maxCh)}
                    className={`px-3 py-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                      isExactRange
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    {maxCh === 1 ? 'K1 only' : maxCh === 10 ? 'All 10' : `K1–K${maxCh}`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Or Toggle Specific Chapters
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ASPEKTE_CHAPTERS.map((ch) => {
                const active = selectedChapters.includes(ch.number);
                return (
                  <button
                    key={ch.number}
                    type="button"
                    onClick={() => toggleChapter(ch.number)}
                    className={`p-3 rounded-2xl border-2 text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-blue-50/70 border-blue-500 text-slate-900'
                        : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 text-xs font-extrabold border ${
                        active
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-slate-100 border-slate-200 text-slate-500'
                      }`}
                    >
                      {active ? <Check className="w-3.5 h-3.5" /> : ch.number}
                    </div>
                    <div className="min-w-0">
                      <div className="font-extrabold text-sm leading-tight text-slate-900">
                        K{ch.number}: {ch.title}
                      </div>
                      <div className="text-[11px] font-medium text-slate-500 mt-0.5 leading-snug">
                        {ch.topicsEn}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm cursor-pointer"
          >
            Done — Study {formatSelectedChaptersLabel(selectedChapters)}
          </button>
        </div>
      </div>
    </div>
  );
}
