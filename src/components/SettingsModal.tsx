import { useState, useRef } from 'react';
import {
  X,
  Upload,
  Download,
  Copy,
  Check,
  AlertCircle,
  Sparkles,
  RefreshCw,
  Trash2,
  Camera,
  FileText,
} from 'lucide-react';
import type {
  HabitData,
  ImportSummary,
  StudyContent,
  StudyProgress,
} from '../types';
import {
  GEMINI_JSON_TEMPLATE,
  GEMINI_PHOTO_PROMPT,
  createBackupPayload,
  importBulkPlainTextWords,
  importJsonBatch,
  parseBackupPayload,
} from '../utils/storage';
import { ASPEKTE_CHAPTERS } from '../data/chapters';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  seedContent: StudyContent;
  customContent: StudyContent;
  progress: StudyProgress;
  selectedChapters: number[];
  habit: HabitData;
  onApplyCustomContent: (nextCustom: StudyContent) => void;
  onRestoreBackup: (
    nextProgress: StudyProgress,
    nextCustom: StudyContent,
    nextChapters?: number[],
    nextHabit?: HabitData
  ) => void;
  onClearCustomContent: () => void;
  onResetAllProgress: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  seedContent,
  customContent,
  progress,
  selectedChapters,
  habit,
  onApplyCustomContent,
  onRestoreBackup,
  onClearCustomContent,
  onResetAllProgress,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'import' | 'bulk' | 'backup'>('import');
  const today = new Date().toISOString().slice(0, 10);
  const [defaultBatchId, setDefaultBatchId] = useState(`Meine Notizen - ${today}`);
  const [jsonInput, setJsonInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [copiedPhotoPrompt, setCopiedPhotoPrompt] = useState(false);

  const [bulkText, setBulkText] = useState('');
  const [bulkChapter, setBulkChapter] = useState<string>('');
  const [bulkResult, setBulkResult] = useState<{ added: number; skipped: number } | null>(
    null
  );

  const [backupPaste, setBackupPaste] = useState('');
  const [backupMessage, setBackupMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmDanger, setConfirmDanger] = useState<'progress' | 'custom' | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleImport = () => {
    setImportError(null);
    setImportSummary(null);
    if (!jsonInput.trim()) {
      setImportError('Please paste a JSON object or vocabulary array first.');
      return;
    }

    try {
      const { nextCustom, summary } = importJsonBatch(
        jsonInput,
        seedContent,
        customContent,
        defaultBatchId.trim() || `Batch - ${today}`
      );
      onApplyCustomContent(nextCustom);
      setImportSummary(summary);
      setJsonInput('');
    } catch (err) {
      setImportError(
        err instanceof Error
          ? `Invalid JSON: ${err.message}`
          : 'Could not parse JSON. Please check formatting.'
      );
    }
  };

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(GEMINI_JSON_TEMPLATE);
      setCopiedTemplate(true);
      setTimeout(() => setCopiedTemplate(false), 2000);
    } catch {
      setJsonInput(GEMINI_JSON_TEMPLATE);
    }
  };

  const handleBulkImport = () => {
    if (!bulkText.trim()) return;
    const chNum = bulkChapter ? Number(bulkChapter) : undefined;
    const batchLabel =
      chNum !== undefined
        ? `Kapitel ${chNum}: ${ASPEKTE_CHAPTERS.find((c) => c.number === chNum)?.title || 'Notizen'}`
        : defaultBatchId.trim() || `Meine Notizen - ${today}`;
    const { nextCustom, added, skipped } = importBulkPlainTextWords(
      bulkText,
      seedContent,
      customContent,
      batchLabel,
      chNum
    );
    onApplyCustomContent(nextCustom);
    setBulkResult({ added, skipped });
    setBulkText('');
  };

  const handleCopyPhotoPrompt = async () => {
    try {
      await navigator.clipboard.writeText(GEMINI_PHOTO_PROMPT);
      setCopiedPhotoPrompt(true);
      setTimeout(() => setCopiedPhotoPrompt(false), 2500);
    } catch {
      setJsonInput(GEMINI_PHOTO_PROMPT);
    }
  };

  const handleDownloadBackup = () => {
    const payload = createBackupPayload(
      progress,
      customContent,
      selectedChapters,
      habit
    );
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `b2-beruf-backup-${today}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBackupMessage({
      type: 'success',
      text: 'Backup JSON downloaded! Transfer this file to any other device to restore your progress and custom batches.',
    });
  };

  const handleRestoreFromText = (text: string) => {
    setBackupMessage(null);
    try {
      const parsed = parseBackupPayload(text);
      onRestoreBackup(
        parsed.progress,
        parsed.customContent,
        parsed.selectedChapters,
        parsed.habit
      );
      setBackupPaste('');
      setBackupMessage({
        type: 'success',
        text: `Backup restored successfully (exported ${parsed.exportedAt.slice(0, 10)}).`,
      });
    } catch (err) {
      setBackupMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Invalid backup JSON.',
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleRestoreFromText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const totalAdded = importSummary
    ? importSummary.vocabularyAdded +
      importSummary.grammarAdded +
      importSummary.redemittelAdded +
      importSummary.verbsAdded +
      importSummary.synonymsAdded +
      importSummary.nvvAdded
    : 0;
  const totalSkipped = importSummary
    ? importSummary.vocabularySkipped +
      importSummary.grammarSkipped +
      importSummary.redemittelSkipped +
      importSummary.verbsSkipped +
      importSummary.synonymsSkipped +
      importSummary.nvvSkipped
    : 0;

  const customCounts = {
    vocab: customContent.vocabulary.length,
    grammar: customContent.grammar.reduce((acc, g) => acc + g.questions.length, 0),
    redemittel: customContent.redemittel.reduce(
      (acc, r) => acc + r.exercises.length + r.dialogues.length,
      0
    ),
    verbs: customContent.verbsPrepositions.length,
    syn: customContent.synonymsAntonyms.length,
    nvv: customContent.nomenVerbVerbindungen.length,
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[92vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border-2 border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Settings, Import &amp; Backup
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Merge Gemini JSON batches or transfer progress across devices
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`py-2.5 px-2 sm:px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'import'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>JSON Batch</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bulk')}
            className={`py-2.5 px-2 sm:px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'bulk'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Bulk Words</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`py-2.5 px-2 sm:px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'backup'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>Backup</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-4">
          {activeTab === 'import' ? (
            <>
              <div className="rounded-2xl bg-indigo-50 border-2 border-indigo-200 p-4 space-y-2.5 text-sm text-indigo-950">
                <div className="font-extrabold flex items-center gap-2 text-indigo-900">
                  <Camera className="w-4 h-4 text-indigo-600" />
                  Importing from a Photo of Your Notes / Worksheet?
                </div>
                <ol className="text-xs sm:text-sm space-y-1 list-decimal list-inside text-indigo-900">
                  <li>Tap <strong>Copy Photo-to-JSON Prompt</strong> below.</li>
                  <li>Open the free <strong>Gemini</strong> app, attach your photo, and paste the prompt.</li>
                  <li>Copy Gemini&apos;s JSON reply and paste it into the box below!</li>
                </ol>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyPhotoPrompt}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer"
                  >
                    {copiedPhotoPrompt ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Copied Photo Prompt!
                      </>
                    ) : (
                      <>
                        <Camera className="w-3.5 h-3.5" />
                        Copy Photo-to-JSON Prompt
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-indigo-300 text-indigo-800 font-bold text-xs hover:bg-indigo-100 cursor-pointer"
                  >
                    {copiedTemplate ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied Schema!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy JSON Schema
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Default Batch ID (used if words don&apos;t specify <code>batchId</code>)
                </label>
                <input
                  type="text"
                  value={defaultBatchId}
                  onChange={(e) => setDefaultBatchId(e.target.value)}
                  placeholder={`Kapitel 2 - ${today}`}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none text-sm font-medium"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-bold text-slate-800">
                    Paste Gemini JSON Batch
                  </label>
                  <button
                    type="button"
                    onClick={() => setJsonInput(GEMINI_JSON_TEMPLATE)}
                    className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    Load Example JSON
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  placeholder='{"vocabulary": [{"word": "Überstunde", "article": "die", "partOfSpeech": "Nomen", "meaning": "overtime hour", "example": "..."}]}'
                  className="w-full p-3.5 rounded-2xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none font-mono text-xs sm:text-sm bg-slate-50"
                />
              </div>

              {importError && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-sm text-rose-800 flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{importError}</span>
                </div>
              )}

              {importSummary && (
                <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-4 text-sm text-emerald-950 space-y-2">
                  <div className="font-extrabold text-base flex items-center gap-2 text-emerald-800">
                    <Check className="w-5 h-5" />
                    Import Complete: {totalAdded} new{' '}
                    {totalAdded === 1 ? 'item' : 'items'} added
                    {totalSkipped > 0
                      ? ` (${totalSkipped} duplicate${totalSkipped === 1 ? '' : 's'} skipped)`
                      : ''}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-semibold">
                    <div className="bg-white rounded-xl p-2 border border-emerald-200">
                      Wortkarten: +{importSummary.vocabularyAdded}{' '}
                      {importSummary.vocabularySkipped > 0 &&
                        `(${importSummary.vocabularySkipped} dup)`}
                    </div>
                    <div className="bg-white rounded-xl p-2 border border-emerald-200">
                      Grammatik: +{importSummary.grammarAdded}{' '}
                      {importSummary.grammarSkipped > 0 &&
                        `(${importSummary.grammarSkipped} dup)`}
                    </div>
                    <div className="bg-white rounded-xl p-2 border border-emerald-200">
                      Redemittel: +{importSummary.redemittelAdded}{' '}
                      {importSummary.redemittelSkipped > 0 &&
                        `(${importSummary.redemittelSkipped} dup)`}
                    </div>
                    <div className="bg-white rounded-xl p-2 border border-emerald-200">
                      Verben: +{importSummary.verbsAdded}{' '}
                      {importSummary.verbsSkipped > 0 &&
                        `(${importSummary.verbsSkipped} dup)`}
                    </div>
                    <div className="bg-white rounded-xl p-2 border border-emerald-200">
                      Syn/Ant: +{importSummary.synonymsAdded}{' '}
                      {importSummary.synonymsSkipped > 0 &&
                        `(${importSummary.synonymsSkipped} dup)`}
                    </div>
                    <div className="bg-white rounded-xl p-2 border border-emerald-200">
                      Nomen-Verb: +{importSummary.nvvAdded}{' '}
                      {importSummary.nvvSkipped > 0 &&
                        `(${importSummary.nvvSkipped} dup)`}
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleImport}
                className="w-full py-3.5 px-5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all cursor-pointer"
              >
                <Upload className="w-5 h-5" />
                Merge Batch Into App
              </button>
            </>
          ) : activeTab === 'bulk' ? (
            <>
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs sm:text-sm text-emerald-950 space-y-1.5">
                <div className="font-extrabold text-emerald-900">
                  Unlimited Bulk Word Import (No Caps — Paste 50 or 1,400+ Words)
                </div>
                <p>
                  Paste one word per line in any of these formats (articles{' '}
                  <code>der/die/das</code> are automatically color-coded and
                  duplicates skipped):
                </p>
                <div className="font-mono text-xs bg-white rounded-xl p-2.5 border border-emerald-200 text-slate-800 space-y-0.5">
                  <div>der Lebenslauf | CV, résumé | Mein Lebenslauf ist aktuell.</div>
                  <div>die Frist - deadline</div>
                  <div>beantragen | to apply for</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Assign to Chapter (optional)
                  </label>
                  <select
                    value={bulkChapter}
                    onChange={(e) => setBulkChapter(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 text-sm font-bold bg-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">All chapters (always visible)</option>
                    {ASPEKTE_CHAPTERS.map((c) => (
                      <option key={c.number} value={c.number}>
                        Kapitel {c.number}: {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Custom Batch Name (if no chapter selected)
                  </label>
                  <input
                    type="text"
                    value={defaultBatchId}
                    onChange={(e) => setDefaultBatchId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 text-sm font-medium focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <textarea
                rows={8}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'der Bescheid | official notice | Ich habe den Bescheid erhalten.\ndie Überstunde | overtime hour'}
                className="w-full p-3.5 rounded-2xl border-2 border-slate-200 focus:border-emerald-500 focus:outline-none font-mono text-xs sm:text-sm bg-slate-50"
              />

              {bulkResult && (
                <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-3.5 text-sm font-extrabold text-emerald-900 flex items-center gap-2">
                  <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                  Added {bulkResult.added} new{' '}
                  {bulkResult.added === 1 ? 'word' : 'words'}
                  {bulkResult.skipped > 0
                    ? ` (${bulkResult.skipped} duplicate${bulkResult.skipped === 1 ? '' : 's'} skipped)`
                    : ''}
                  !
                </div>
              )}

              <button
                type="button"
                disabled={!bulkText.trim()}
                onClick={handleBulkImport}
                className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <Upload className="w-5 h-5" />
                Import Bulk Word List
              </button>
            </>
          ) : (
            <>
              {/* Export Backup */}
              <div className="rounded-2xl border-2 border-slate-200 p-4 space-y-3">
                <h3 className="font-extrabold text-slate-900 text-base">
                  1. Export Full Backup
                </h3>
                <p className="text-sm text-slate-600">
                  Downloads a single <code>.json</code> file containing all your
                  study progress plus{' '}
                  <strong>
                    {customCounts.vocab} custom words, {customCounts.grammar}{' '}
                    grammar Qs, {customCounts.redemittel} Redemittel,{' '}
                    {customCounts.verbs} verbs, {customCounts.syn} pairs, and{' '}
                    {customCounts.nvv} Nomen-Verb items (plus your habit streak)
                  </strong>
                  .
                </p>
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Backup (.json)
                </button>
              </div>

              {/* Restore Backup */}
              <div className="rounded-2xl border-2 border-slate-200 p-4 space-y-3">
                <h3 className="font-extrabold text-slate-900 text-base">
                  2. Restore From Another Device
                </h3>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center justify-center gap-2 border border-slate-300 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Choose Backup .json File
                </button>

                <div className="pt-1">
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Or paste backup JSON text:
                  </label>
                  <textarea
                    rows={4}
                    value={backupPaste}
                    onChange={(e) => setBackupPaste(e.target.value)}
                    placeholder='{"version": 1, "progress": {...}, "customContent": {...}}'
                    className="w-full p-3 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none font-mono text-xs bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={() => handleRestoreFromText(backupPaste)}
                    disabled={!backupPaste.trim()}
                    className="mt-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-sm cursor-pointer"
                  >
                    Restore Pasted Backup
                  </button>
                </div>
              </div>

              {backupMessage && (
                <div
                  className={`rounded-2xl p-3.5 text-sm font-medium border ${
                    backupMessage.type === 'success'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-rose-50 border-rose-300 text-rose-900'
                  }`}
                >
                  {backupMessage.text}
                </div>
              )}

              {/* Danger Zone */}
              <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/40 p-4 space-y-3">
                <h3 className="font-extrabold text-rose-900 text-sm">
                  Reset Options
                </h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmDanger === 'progress') {
                        onResetAllProgress();
                        setConfirmDanger(null);
                        setBackupMessage({
                          type: 'success',
                          text: 'All study progress has been reset.',
                        });
                      } else {
                        setConfirmDanger('progress');
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl bg-white border border-rose-300 text-rose-700 font-bold text-xs flex items-center gap-1.5 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {confirmDanger === 'progress'
                      ? 'Tap again to confirm Reset Progress'
                      : 'Reset All Progress'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmDanger === 'custom') {
                        onClearCustomContent();
                        setConfirmDanger(null);
                        setBackupMessage({
                          type: 'success',
                          text: 'All imported custom batches have been removed (starter items remain).',
                        });
                      } else {
                        setConfirmDanger('custom');
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl bg-white border border-rose-300 text-rose-700 font-bold text-xs flex items-center gap-1.5 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {confirmDanger === 'custom'
                      ? 'Tap again to confirm Clear Imports'
                      : 'Clear Imported Content'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
