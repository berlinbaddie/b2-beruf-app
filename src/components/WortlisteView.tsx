import { useMemo, useState } from 'react';
import {
  FileDown,
  Search,
  Volume2,
  FolderArchive,
  Sparkles,
  Check,
  Target,
  CheckCircle2,
} from 'lucide-react';
import type { VocabularyItem } from '../types';
import { ArticleWord } from './ArticleBadge';
import { speakGerman } from '../utils/speech';
import { formatSelectedChaptersLabel } from '../data/chapters';

interface WortlisteViewProps {
  vocabulary: VocabularyItem[];
  allVocabulary: VocabularyItem[];
  selectedChapters: number[];
  masteredIds: string[];
  dailyWordGoal: number;
  todayWordsPracticed: number;
  onChangeDailyWordGoal: (goal: number) => void;
  onToggleWordDone: (id: string, currentlyDone: boolean) => void;
}

const GOAL_PRESETS = [5, 10, 15, 20, 30];

export function WortlisteView({
  vocabulary,
  allVocabulary,
  selectedChapters,
  masteredIds,
  dailyWordGoal,
  todayWordsPracticed,
  onChangeDailyWordGoal,
  onToggleWordDone,
}: WortlisteViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBatch, setSelectedBatch] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  const activeChaptersLabel = formatSelectedChaptersLabel(selectedChapters);

  const activeDoneCount = useMemo(
    () => vocabulary.filter((v) => masteredIds.includes(v.id)).length,
    [vocabulary, masteredIds]
  );
  const allDoneCount = useMemo(
    () => allVocabulary.filter((v) => masteredIds.includes(v.id)).length,
    [allVocabulary, masteredIds]
  );
  const activeRemaining = Math.max(0, vocabulary.length - activeDoneCount);
  const allRemaining = Math.max(0, allVocabulary.length - allDoneCount);
  const activePercent =
    vocabulary.length > 0
      ? Math.round((activeDoneCount / vocabulary.length) * 100)
      : 0;
  const allPercent =
    allVocabulary.length > 0
      ? Math.round((allDoneCount / allVocabulary.length) * 100)
      : 0;

  const daysLeftActive =
    activeRemaining === 0 ? 0 : Math.ceil(activeRemaining / Math.max(1, dailyWordGoal));
  const daysLeftAll =
    allRemaining === 0 ? 0 : Math.ceil(allRemaining / Math.max(1, dailyWordGoal));

  const batchGroups = useMemo(() => {
    const map = new Map<string, VocabularyItem[]>();
    for (const item of vocabulary) {
      const key = item.batchId || 'Starter';
      const list = map.get(key) || [];
      list.push(item);
      map.set(key, list);
    }
    return Array.from(map.entries()).map(([batchId, items]) => ({
      batchId,
      items,
    }));
  }, [vocabulary]);

  const customAddedItems = useMemo(
    () => allVocabulary.filter((v) => !v.batchId.startsWith('Kapitel ')),
    [allVocabulary]
  );

  const olderBatchItems = useMemo(
    () => allVocabulary.filter((v) => v.batchId.startsWith('Kapitel ')),
    [allVocabulary]
  );

  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vocabulary.filter((item) => {
      if (selectedBatch !== 'ALL' && item.batchId !== selectedBatch) return false;
      const isDone = masteredIds.includes(item.id);
      if (statusFilter === 'done' && !isDone) return false;
      if (statusFilter === 'todo' && isDone) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.example.toLowerCase().includes(q) ||
        item.batchId.toLowerCase().includes(q)
      );
    });
  }, [vocabulary, searchQuery, selectedBatch, statusFilter, masteredIds]);

  const triggerExport = async (
    key: string,
    items: VocabularyItem[],
    title: string,
    slug: string
  ) => {
    if (items.length === 0) return;
    setExportingKey(key);
    setExportSuccess(null);
    try {
      const { exportVocabularyToDocx } = await import('../utils/docxExport');
      await exportVocabularyToDocx(items, title, slug);
      setExportSuccess(`Downloaded "${title}" (${items.length} words) as .docx`);
      setTimeout(() => setExportSuccess(null), 4000);
    } finally {
      setExportingKey(null);
    }
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Word Progress Tracker & Daily Pace Card */}
      <section className="rounded-3xl bg-white border-2 border-emerald-400 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Wortliste &amp; Progress Tracker
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Track how many words you have mastered out of your full list and plan
              your daily pace.
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold">
            Today: {todayWordsPracticed} / {dailyWordGoal} words
          </span>
        </div>

        {/* Done / Total Big Counters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Active Chapters Counter */}
          <div className="rounded-2xl bg-blue-50/70 border-2 border-blue-200 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-extrabold text-blue-800">
              <span>Active ({activeChaptersLabel})</span>
              <span>{activePercent}%</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900">
                {activeDoneCount}
                <span className="text-slate-400 font-bold"> / </span>
                {vocabulary.length}
              </span>
              <span className="text-xs font-bold text-slate-600">words done</span>
            </div>
            <div className="h-2 w-full rounded-full bg-white overflow-hidden border border-blue-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${activePercent}%` }}
              />
            </div>
            <div className="text-xs font-semibold text-slate-600">
              {activeRemaining === 0
                ? 'All active chapter words mastered!'
                : `${activeRemaining} left · ~${daysLeftActive} ${daysLeftActive === 1 ? 'day' : 'days'} at ${dailyWordGoal}/day`}
            </div>
          </div>

          {/* Total Library Counter (e.g. 10 / 1400) */}
          <div className="rounded-2xl bg-emerald-50/70 border-2 border-emerald-200 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-extrabold text-emerald-800">
              <span>Total Wordlist (All Chapters + Imports)</span>
              <span>{allPercent}%</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900">
                {allDoneCount}
                <span className="text-slate-400 font-bold"> / </span>
                {allVocabulary.length}
              </span>
              <span className="text-xs font-bold text-slate-600">words done</span>
            </div>
            <div className="h-2 w-full rounded-full bg-white overflow-hidden border border-emerald-100">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${allPercent}%` }}
              />
            </div>
            <div className="text-xs font-semibold text-slate-600">
              {allRemaining === 0
                ? 'Every word in your entire library is mastered!'
                : `${allRemaining} left · ~${daysLeftAll} ${daysLeftAll === 1 ? 'day' : 'days'} at ${dailyWordGoal}/day`}
            </div>
          </div>
        </div>

        {/* Daily Word Goal Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
            <Target className="w-4 h-4 text-emerald-600" />
            Daily word goal:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {GOAL_PRESETS.map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => onChangeDailyWordGoal(goal)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                  dailyWordGoal === goal
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-300'
                }`}
              >
                {goal}/day
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* .docx Export Hub */}
      <section className="rounded-3xl bg-white border-2 border-blue-400 p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Word (.docx) Export
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Download clean 3-column tables (<strong>Wort | Bedeutung | Beispiel</strong>)
            for your active chapters, full list, or separate batches.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            disabled={vocabulary.length === 0 || exportingKey !== null}
            onClick={() =>
              triggerExport(
                'active',
                vocabulary,
                activeChaptersLabel,
                activeChaptersLabel
              )
            }
            className="min-h-[50px] px-4 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
          >
            <FileDown className="w-4 h-4 shrink-0" />
            {exportingKey === 'active'
              ? 'Generating...'
              : `${activeChaptersLabel} (${vocabulary.length})`}
          </button>

          <button
            type="button"
            disabled={allVocabulary.length === 0 || exportingKey !== null}
            onClick={() =>
              triggerExport(
                'all',
                allVocabulary,
                'Alle Kapitel (Gesamt)',
                'all-chapters'
              )
            }
            className="min-h-[50px] px-4 py-3 rounded-2xl bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-800 font-bold text-sm border-2 border-slate-300 flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
          >
            <FolderArchive className="w-4 h-4 text-slate-600 shrink-0" />
            {exportingKey === 'all'
              ? 'Generating...'
              : `All Words (${allVocabulary.length})`}
          </button>

          <button
            type="button"
            disabled={
              (customAddedItems.length === 0 && olderBatchItems.length === 0) ||
              exportingKey !== null
            }
            onClick={() =>
              customAddedItems.length > 0
                ? triggerExport(
                    'custom',
                    customAddedItems,
                    'Newly Imported Batches',
                    'imported-batches'
                  )
                : triggerExport(
                    'book',
                    olderBatchItems,
                    'Aspekte Beruf Buch-Kapitel',
                    'aspekte-chapters'
                  )
            }
            className="min-h-[50px] px-4 py-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 text-emerald-900 font-bold text-sm border-2 border-emerald-300 flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
            {exportingKey === 'custom' || exportingKey === 'book'
              ? 'Generating...'
              : customAddedItems.length > 0
                ? `Newly Added (${customAddedItems.length})`
                : `Book Words (${olderBatchItems.length})`}
          </button>
        </div>

        {/* Individual Batch Export Pills */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Export Individual Batches as Separate .docx Files
          </div>
          <div className="flex flex-wrap gap-2">
            {batchGroups.map((group) => (
              <button
                key={group.batchId}
                type="button"
                disabled={exportingKey !== null}
                onClick={() =>
                  triggerExport(
                    `batch-${group.batchId}`,
                    group.items,
                    group.batchId,
                    group.batchId
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-800 hover:text-blue-800 border border-slate-200 hover:border-blue-300 text-xs font-bold transition-all cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-blue-600" />
                <span>{group.batchId}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] text-slate-600">
                  {group.items.length}
                </span>
              </button>
            ))}
          </div>
        </div>

        {exportSuccess && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-300 px-4 py-2.5 text-sm font-bold text-emerald-800 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            {exportSuccess}
          </div>
        )}
      </section>

      {/* Search, Status & Batch Filters */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search German word, English meaning, or example..."
              className="w-full pl-10 pr-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none text-sm font-medium bg-white"
            />
          </div>
          <select
            aria-label="Filter wordlist by batch"
            value={selectedBatch}
            onChange={(e) => setSelectedBatch(e.target.value)}
            className="px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none text-sm font-bold text-slate-700 bg-white"
          >
            <option value="ALL">All Active Batches ({vocabulary.length})</option>
            {batchGroups.map((g) => (
              <option key={g.batchId} value={g.batchId}>
                {g.batchId} ({g.items.length})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: 'all', label: `All (${vocabulary.length})` },
              { key: 'todo', label: `To Learn (${activeRemaining})` },
              { key: 'done', label: `Done (${activeDoneCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                statusFilter === f.key
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop 3-Column Table Preview */}
      <div className="hidden sm:block rounded-3xl bg-white border-2 border-slate-200 overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-blue-600 text-white text-sm">
              <th className="py-3.5 px-4 font-extrabold w-[30%]">Wort</th>
              <th className="py-3.5 px-4 font-extrabold w-[26%]">Bedeutung</th>
              <th className="py-3.5 px-4 font-extrabold w-[44%]">Beispiel</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {filteredWords.map((item) => {
              const isMastered = masteredIds.includes(item.id);
              return (
                <tr key={item.id} className="hover:bg-slate-50 align-top">
                  <td className="py-3.5 px-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <ArticleWord
                        article={item.article}
                        word={item.word}
                        size="sm"
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            speakGerman(
                              item.article
                                ? `${item.article.replace(' (Pl.)', '')} ${item.word}`
                                : item.word
                            )
                          }
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                          title="Listen"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleWordDone(item.id, isMastered)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
                            isMastered
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-600 border-slate-300 hover:bg-emerald-50 hover:text-emerald-700'
                          }`}
                          title="Toggle done"
                        >
                          {isMastered ? '✓ Done' : 'Mark'}
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 text-[11px] font-semibold">
                      {item.chapter && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-extrabold">
                          K{item.chapter}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {item.batchId}
                      </span>
                    </div>
                    {(item.plural || item.praeteritum || item.perfekt) && (
                      <div className="text-xs text-slate-500">
                        {[
                          item.plural ? `Pl.: ${item.plural}` : null,
                          item.praeteritum,
                          item.perfekt,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{item.meaning}</div>
                    {item.prepositionCase && (
                      <div className="text-xs font-bold text-rose-700 mt-1">
                        {item.prepositionCase}
                      </div>
                    )}
                    {item.tip && (
                      <div className="text-xs text-amber-800 mt-1.5">
                        Tip: {item.tip}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 space-y-1">
                    <p className="text-slate-800 leading-relaxed">{item.example}</p>
                    {item.exampleTranslation && (
                      <p className="text-xs text-slate-500 italic">
                        {item.exampleTranslation}
                      </p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="sm:hidden space-y-3">
        {filteredWords.map((item) => {
          const isMastered = masteredIds.includes(item.id);
          return (
            <div
              key={item.id}
              className={`rounded-2xl bg-white border-2 p-4 space-y-2 shadow-xs ${
                isMastered ? 'border-emerald-300' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <ArticleWord article={item.article} word={item.word} size="md" />
                  <div className="text-sm font-bold text-slate-800 mt-1">
                    {item.meaning}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      speakGerman(
                        item.article
                          ? `${item.article.replace(' (Pl.)', '')} ${item.word}`
                          : item.word
                      )
                    }
                    className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-200 cursor-pointer"
                    aria-label={`Listen to ${item.word}`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleWordDone(item.id, isMastered)}
                    className={`h-10 px-3 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1 cursor-pointer ${
                      isMastered
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isMastered ? 'Done' : 'Mark'}
                  </button>
                </div>
              </div>
              <p className="text-sm text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                {item.example}
              </p>
              <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                {item.chapter && (
                  <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-extrabold">
                    K{item.chapter}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800">
                  {item.batchId}
                </span>
                {item.prepositionCase && (
                  <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-800">
                    {item.prepositionCase}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredWords.length === 0 && (
        <div className="rounded-3xl bg-white border-2 border-slate-200 p-8 text-center text-slate-600 text-sm font-semibold">
          No matching words found. Try clearing your search or status filter.
        </div>
      )}
    </div>
  );
}
