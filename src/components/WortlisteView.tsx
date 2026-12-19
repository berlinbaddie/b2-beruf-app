import { useMemo, useState } from 'react';
import {
  FileDown,
  Search,
  Volume2,
  FolderArchive,
  Sparkles,
  Check,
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
}

export function WortlisteView({
  vocabulary,
  allVocabulary,
  selectedChapters,
  masteredIds,
}: WortlisteViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBatch, setSelectedBatch] = useState<string>('ALL');
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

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
      isStarter: batchId.toLowerCase() === 'starter',
    }));
  }, [vocabulary]);

  const activeChaptersLabel = formatSelectedChaptersLabel(selectedChapters);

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
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.example.toLowerCase().includes(q) ||
        item.batchId.toLowerCase().includes(q)
      );
    });
  }, [vocabulary, searchQuery, selectedBatch]);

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
      {/* Header & .docx Export Hub */}
      <section className="rounded-3xl bg-white border-2 border-blue-400 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Wortliste &amp; .docx Export
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Export clean Word tables (<strong>Wort | Bedeutung | Beispiel</strong>)
              for all words or separate batches.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-xs font-extrabold">
            {vocabulary.length} Total Words
          </span>
        </div>

        {/* Primary Export Actions */}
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
              : `All Chapters (${allVocabulary.length})`}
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

      {/* Search & Batch Filter */}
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
          <option value="ALL">All Batches ({vocabulary.length})</option>
          {batchGroups.map((g) => (
            <option key={g.batchId} value={g.batchId}>
              {g.batchId} ({g.items.length})
            </option>
          ))}
        </select>
      </div>

      {/* Desktop 3-Column Table Preview + Mobile Cards */}
      <div className="hidden sm:block rounded-3xl bg-white border-2 border-slate-200 overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-blue-600 text-white text-sm">
              <th className="py-3.5 px-4 font-extrabold w-[28%]">Wort</th>
              <th className="py-3.5 px-4 font-extrabold w-[26%]">Bedeutung</th>
              <th className="py-3.5 px-4 font-extrabold w-[46%]">Beispiel</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {filteredWords.map((item) => {
              const isMastered = masteredIds.includes(item.id);
              return (
                <tr key={item.id} className="hover:bg-slate-50 align-top">
                  <td className="py-3.5 px-4 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <ArticleWord
                        article={item.article}
                        word={item.word}
                        size="sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          speakGerman(
                            item.article
                              ? `${item.article.replace(' (Pl.)', '')} ${item.word}`
                              : item.word
                          )
                        }
                        className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 shrink-0 cursor-pointer"
                        title="Listen"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1 text-[11px] font-semibold">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {item.batchId}
                      </span>
                      {isMastered && (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          ✓ Mastered
                        </span>
                      )}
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
        {filteredWords.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl bg-white border-2 border-slate-200 p-4 space-y-2 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <ArticleWord article={item.article} word={item.word} size="md" />
                <div className="text-sm font-bold text-slate-800 mt-1">
                  {item.meaning}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  speakGerman(
                    item.article
                      ? `${item.article.replace(' (Pl.)', '')} ${item.word}`
                      : item.word
                  )
                }
                className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-200 shrink-0 cursor-pointer"
                aria-label={`Listen to ${item.word}`}
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
              {item.example}
            </p>
            <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800">
                {item.batchId}
              </span>
              {item.prepositionCase && (
                <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-800">
                  {item.prepositionCase}
                </span>
              )}
              {masteredIds.includes(item.id) && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                  ✓ Mastered
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredWords.length === 0 && (
        <div className="rounded-3xl bg-white border-2 border-slate-200 p-8 text-center text-slate-600 text-sm font-semibold">
          No matching words found. Try clearing your search filter.
        </div>
      )}
    </div>
  );
}
