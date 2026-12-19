import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookMarked, Settings } from 'lucide-react';
import type { AppView, HabitData, StudyContent, StudyProgress } from './types';
import {
  EMPTY_CONTENT,
  EMPTY_PROGRESS,
  computeHabitStats,
  filterContentByChapters,
  getSeedContent,
  loadCustomContent,
  loadHabitData,
  loadProgress,
  loadSelectedChapters,
  loadSessionPrefs,
  mergeStudyContent,
  recordAppOpened,
  recordPracticeActivity,
  saveCustomContent,
  saveHabitData,
  saveProgress,
  saveSelectedChapters,
  saveSessionPrefs,
  type SessionPrefs,
} from './utils/storage';
import { formatSelectedChaptersLabel } from './data/chapters';
import { HomeDashboard, type ResettableCategory } from './components/HomeDashboard';
import { WortkartenView } from './components/WortkartenView';
import { WortlisteView } from './components/WortlisteView';
import { GrammatikLabView } from './components/GrammatikLabView';
import { RedemittelLabView } from './components/RedemittelLabView';
import { VerbenPrepositionenView } from './components/VerbenPrepositionenView';
import { SynonymeAntonymeView } from './components/SynonymeAntonymeView';
import { NomenVerbView } from './components/NomenVerbView';
import { SettingsModal } from './components/SettingsModal';
import { ChapterPickerModal } from './components/ChapterPicker';

const VIEW_LABELS: Record<AppView, string> = {
  home: 'B2 Beruf Trainer',
  wortkarten: 'Wortkarten',
  wortliste: 'Wortliste',
  grammatik: 'Grammatik-Lab',
  redemittel: 'Redemittel-Lab',
  verben: 'Verben & Präpositionen',
  synonyme: 'Synonyme & Antonyme',
  nvv: 'Nomen-Verb-Verbindungen',
};

export function App() {
  const seedContent = useMemo(() => getSeedContent(), []);
  const [customContent, setCustomContent] = useState<StudyContent>(() =>
    loadCustomContent()
  );
  const [progress, setProgress] = useState<StudyProgress>(() => loadProgress());
  const [selectedChapters, setSelectedChapters] = useState<number[]>(() =>
    loadSelectedChapters()
  );
  const [habit, setHabit] = useState<HabitData>(() =>
    recordAppOpened(loadHabitData())
  );
  const [sessionPrefs, setSessionPrefs] = useState<SessionPrefs>(() =>
    loadSessionPrefs()
  );
  const [view, setView] = useState<AppView>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chapterModalOpen, setChapterModalOpen] = useState(false);

  const fullContent = useMemo(
    () => mergeStudyContent(seedContent, customContent),
    [seedContent, customContent]
  );

  const activeContent = useMemo(
    () => filterContentByChapters(fullContent, selectedChapters),
    [fullContent, selectedChapters]
  );

  const habitStats = useMemo(() => computeHabitStats(habit), [habit]);

  const allVocabularyMasteredCount = useMemo(
    () =>
      fullContent.vocabulary.filter((v) =>
        progress.vocabMastered.includes(v.id)
      ).length,
    [fullContent.vocabulary, progress.vocabMastered]
  );

  useEffect(() => {
    saveCustomContent(customContent);
  }, [customContent]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveSelectedChapters(selectedChapters);
  }, [selectedChapters]);

  useEffect(() => {
    saveHabitData(habit);
  }, [habit]);

  useEffect(() => {
    saveSessionPrefs(sessionPrefs);
  }, [sessionPrefs]);

  const handleChangeSessionSize = (size: number) => {
    setSessionPrefs((prev) => ({ ...prev, sessionSize: size }));
  };

  const handleToggleUnlockAll = () => {
    setSessionPrefs((prev) => ({ ...prev, unlockAll: !prev.unlockAll }));
  };

  const logPractice = (isWordAction = false) => {
    setHabit((prev) => recordPracticeActivity(prev, isWordAction));
  };

  const navigate = (nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMarkVocabKnown = (id: string) => {
    logPractice(true);
    setProgress((prev) => ({
      ...prev,
      vocabMastered: prev.vocabMastered.includes(id)
        ? prev.vocabMastered
        : [...prev.vocabMastered, id],
      vocabNeedsReview: prev.vocabNeedsReview.filter((x) => x !== id),
    }));
  };

  const handleMarkVocabUnknown = (id: string) => {
    logPractice(true);
    setProgress((prev) => ({
      ...prev,
      vocabMastered: prev.vocabMastered.filter((x) => x !== id),
      vocabNeedsReview: prev.vocabNeedsReview.includes(id)
        ? prev.vocabNeedsReview
        : [...prev.vocabNeedsReview, id],
    }));
  };

  const handleToggleWordDone = (id: string, currentlyDone: boolean) => {
    if (currentlyDone) {
      setProgress((prev) => ({
        ...prev,
        vocabMastered: prev.vocabMastered.filter((x) => x !== id),
      }));
    } else {
      handleMarkVocabKnown(id);
    }
  };

  const handleSolveGrammar = (questionId: string) => {
    logPractice(false);
    setProgress((prev) => ({
      ...prev,
      grammarSolved: prev.grammarSolved.includes(questionId)
        ? prev.grammarSolved
        : [...prev.grammarSolved, questionId],
    }));
  };

  const handleSolveRedemittel = (exerciseId: string) => {
    logPractice(false);
    setProgress((prev) => ({
      ...prev,
      redemittelSolved: prev.redemittelSolved.includes(exerciseId)
        ? prev.redemittelSolved
        : [...prev.redemittelSolved, exerciseId],
    }));
  };

  const handleSolveVerb = (id: string) => {
    logPractice(false);
    setProgress((prev) => ({
      ...prev,
      verbsSolved: prev.verbsSolved.includes(id)
        ? prev.verbsSolved
        : [...prev.verbsSolved, id],
    }));
  };

  const handleSolveSynonymAntonym = (
    mode: 'synonym' | 'antonym',
    pairId: string
  ) => {
    logPractice(false);
    setProgress((prev) => {
      if (mode === 'synonym') {
        return {
          ...prev,
          synonymsSolved: prev.synonymsSolved.includes(pairId)
            ? prev.synonymsSolved
            : [...prev.synonymsSolved, pairId],
        };
      }
      return {
        ...prev,
        antonymsSolved: prev.antonymsSolved.includes(pairId)
          ? prev.antonymsSolved
          : [...prev.antonymsSolved, pairId],
      };
    });
  };

  const handleSolveNvv = (id: string) => {
    logPractice(false);
    setProgress((prev) => ({
      ...prev,
      nvvSolved: prev.nvvSolved.includes(id)
        ? prev.nvvSolved
        : [...prev.nvvSolved, id],
    }));
  };

  const handleUnsolveNvv = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      nvvSolved: prev.nvvSolved.filter((x) => x !== id),
    }));
  };

  const handleResetCategory = (category: ResettableCategory) => {
    setProgress((prev) => {
      switch (category) {
        case 'wortkarten':
          return { ...prev, vocabMastered: [], vocabNeedsReview: [] };
        case 'grammatik':
          return { ...prev, grammarSolved: [] };
        case 'redemittel':
          return { ...prev, redemittelSolved: [] };
        case 'verben':
          return { ...prev, verbsSolved: [] };
        case 'synonyme':
          return { ...prev, synonymsSolved: [], antonymsSolved: [] };
        case 'nvv':
          return { ...prev, nvvSolved: [] };
      }
    });
  };

  const handleResetSynAntMode = (mode?: 'synonym' | 'antonym') => {
    setProgress((prev) => {
      if (mode === 'synonym') return { ...prev, synonymsSolved: [] };
      if (mode === 'antonym') return { ...prev, antonymsSolved: [] };
      return { ...prev, synonymsSolved: [], antonymsSolved: [] };
    });
  };

  const chaptersPillLabel = formatSelectedChaptersLabel(selectedChapters);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Sticky Top App Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
          {view === 'home' ? (
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-2 text-left cursor-pointer min-w-0"
            >
              <img
                src="/icon.svg"
                alt="B2 Beruf"
                className="w-9 h-9 rounded-xl shadow-xs shrink-0"
              />
              <div className="min-w-0">
                <div className="font-extrabold text-sm sm:text-lg text-slate-900 leading-none truncate">
                  B2 Beruf Trainer
                </div>
                <div className="text-[11px] font-semibold text-slate-500 mt-0.5 truncate">
                  Aspekte Beruf · EN
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 -ml-1.5 rounded-2xl hover:bg-slate-100 text-slate-800 font-extrabold text-sm sm:text-base transition-colors cursor-pointer min-w-0"
            >
              <ArrowLeft className="w-5 h-5 text-blue-600 shrink-0" />
              <span className="truncate max-w-[130px] sm:max-w-none">
                {VIEW_LABELS[view]}
              </span>
            </button>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setChapterModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-2xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-extrabold text-xs transition-all cursor-pointer"
              title="Choose active Aspekte Beruf chapters"
            >
              <BookMarked className="w-3.5 h-3.5 shrink-0" />
              <span className="max-w-[92px] sm:max-w-none truncate">
                {chaptersPillLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-2xl bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-800 border border-slate-200 hover:border-blue-300 font-bold text-xs sm:text-sm transition-all cursor-pointer shrink-0"
              title="Import JSON batches or export backup"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Import &amp; Backup</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 pt-5">
        {view === 'home' && (
          <HomeDashboard
            content={activeContent}
            allVocabularyCount={fullContent.vocabulary.length}
            allVocabularyMasteredCount={allVocabularyMasteredCount}
            progress={progress}
            habit={habit}
            selectedChapters={selectedChapters}
            onChangeChapters={setSelectedChapters}
            onNavigate={navigate}
            onResetCategory={handleResetCategory}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {view === 'wortkarten' && (
          <WortkartenView
            vocabulary={activeContent.vocabulary}
            masteredIds={progress.vocabMastered}
            needsReviewIds={progress.vocabNeedsReview}
            sessionSize={sessionPrefs.sessionSize}
            unlockAll={sessionPrefs.unlockAll}
            onChangeSessionSize={handleChangeSessionSize}
            onToggleUnlockAll={handleToggleUnlockAll}
            onMarkKnown={handleMarkVocabKnown}
            onMarkUnknown={handleMarkVocabUnknown}
            onResetProgress={() => handleResetCategory('wortkarten')}
          />
        )}

        {view === 'wortliste' && (
          <WortlisteView
            vocabulary={activeContent.vocabulary}
            allVocabulary={fullContent.vocabulary}
            selectedChapters={selectedChapters}
            masteredIds={progress.vocabMastered}
            dailyWordGoal={habit.dailyWordGoal}
            todayWordsPracticed={habitStats.todayWords}
            onChangeDailyWordGoal={(goal) =>
              setHabit((prev) => ({ ...prev, dailyWordGoal: goal }))
            }
            onToggleWordDone={handleToggleWordDone}
          />
        )}

        {view === 'grammatik' && (
          <GrammatikLabView
            topics={activeContent.grammar}
            solvedIds={progress.grammarSolved}
            sessionSize={sessionPrefs.sessionSize}
            unlockAll={sessionPrefs.unlockAll}
            onChangeSessionSize={handleChangeSessionSize}
            onToggleUnlockAll={handleToggleUnlockAll}
            onSolveQuestion={handleSolveGrammar}
            onResetProgress={() => handleResetCategory('grammatik')}
          />
        )}

        {view === 'redemittel' && (
          <RedemittelLabView
            categories={activeContent.redemittel}
            solvedIds={progress.redemittelSolved}
            sessionSize={sessionPrefs.sessionSize}
            unlockAll={sessionPrefs.unlockAll}
            onChangeSessionSize={handleChangeSessionSize}
            onToggleUnlockAll={handleToggleUnlockAll}
            onSolveExercise={handleSolveRedemittel}
            onResetProgress={() => handleResetCategory('redemittel')}
          />
        )}

        {view === 'verben' && (
          <VerbenPrepositionenView
            items={activeContent.verbsPrepositions}
            solvedIds={progress.verbsSolved}
            sessionSize={sessionPrefs.sessionSize}
            unlockAll={sessionPrefs.unlockAll}
            onChangeSessionSize={handleChangeSessionSize}
            onToggleUnlockAll={handleToggleUnlockAll}
            onSolveItem={handleSolveVerb}
            onResetProgress={() => handleResetCategory('verben')}
          />
        )}

        {view === 'synonyme' && (
          <SynonymeAntonymeView
            pairs={activeContent.synonymsAntonyms}
            solvedSynonymIds={progress.synonymsSolved}
            solvedAntonymIds={progress.antonymsSolved}
            sessionSize={sessionPrefs.sessionSize}
            unlockAll={sessionPrefs.unlockAll}
            onChangeSessionSize={handleChangeSessionSize}
            onToggleUnlockAll={handleToggleUnlockAll}
            onSolvePair={handleSolveSynonymAntonym}
            onResetProgress={handleResetSynAntMode}
          />
        )}

        {view === 'nvv' && (
          <NomenVerbView
            items={activeContent.nomenVerbVerbindungen}
            allItems={fullContent.nomenVerbVerbindungen}
            selectedChapters={selectedChapters}
            solvedIds={progress.nvvSolved}
            sessionSize={sessionPrefs.sessionSize}
            unlockAll={sessionPrefs.unlockAll}
            onChangeSessionSize={handleChangeSessionSize}
            onToggleUnlockAll={handleToggleUnlockAll}
            onSolveItem={handleSolveNvv}
            onUnsolveItem={handleUnsolveNvv}
            onResetProgress={() => handleResetCategory('nvv')}
          />
        )}
      </main>

      {/* Chapter Filter Modal (accessible from header anywhere) */}
      <ChapterPickerModal
        isOpen={chapterModalOpen}
        onClose={() => setChapterModalOpen(false)}
        selectedChapters={selectedChapters}
        onChangeChapters={setSelectedChapters}
      />

      {/* Settings / Import / Backup Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        seedContent={seedContent}
        customContent={customContent}
        progress={progress}
        selectedChapters={selectedChapters}
        habit={habit}
        onApplyCustomContent={setCustomContent}
        onRestoreBackup={(nextProgress, nextCustom, nextChapters, nextHabit) => {
          setProgress(nextProgress);
          setCustomContent(nextCustom);
          if (nextChapters && nextChapters.length > 0) {
            setSelectedChapters(nextChapters);
          }
          if (nextHabit) {
            setHabit(recordAppOpened(nextHabit));
          }
        }}
        onClearCustomContent={() => setCustomContent({ ...EMPTY_CONTENT })}
        onResetAllProgress={() => setProgress({ ...EMPTY_PROGRESS })}
      />
    </div>
  );
}

export default App;
