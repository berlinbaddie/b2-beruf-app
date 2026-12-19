import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Settings } from 'lucide-react';
import type { AppView, StudyContent, StudyProgress } from './types';
import {
  EMPTY_CONTENT,
  EMPTY_PROGRESS,
  getSeedContent,
  loadCustomContent,
  loadProgress,
  mergeStudyContent,
  saveCustomContent,
  saveProgress,
} from './utils/storage';
import { HomeDashboard, type ResettableCategory } from './components/HomeDashboard';
import { WortkartenView } from './components/WortkartenView';
import { WortlisteView } from './components/WortlisteView';
import { GrammatikLabView } from './components/GrammatikLabView';
import { RedemittelLabView } from './components/RedemittelLabView';
import { VerbenPrepositionenView } from './components/VerbenPrepositionenView';
import { SynonymeAntonymeView } from './components/SynonymeAntonymeView';
import { SettingsModal } from './components/SettingsModal';

const VIEW_LABELS: Record<AppView, string> = {
  home: 'B2 Beruf Trainer',
  wortkarten: 'Wortkarten',
  wortliste: 'Wortliste',
  grammatik: 'Grammatik-Lab',
  redemittel: 'Redemittel-Lab',
  verben: 'Verben & Präpositionen',
  synonyme: 'Synonyme & Antonyme',
};

export function App() {
  const seedContent = useMemo(() => getSeedContent(), []);
  const [customContent, setCustomContent] = useState<StudyContent>(() =>
    loadCustomContent()
  );
  const [progress, setProgress] = useState<StudyProgress>(() => loadProgress());
  const [view, setView] = useState<AppView>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const content = useMemo(
    () => mergeStudyContent(seedContent, customContent),
    [seedContent, customContent]
  );

  useEffect(() => {
    saveCustomContent(customContent);
  }, [customContent]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const navigate = (nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMarkVocabKnown = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      vocabMastered: prev.vocabMastered.includes(id)
        ? prev.vocabMastered
        : [...prev.vocabMastered, id],
      vocabNeedsReview: prev.vocabNeedsReview.filter((x) => x !== id),
    }));
  };

  const handleMarkVocabUnknown = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      vocabMastered: prev.vocabMastered.filter((x) => x !== id),
      vocabNeedsReview: prev.vocabNeedsReview.includes(id)
        ? prev.vocabNeedsReview
        : [...prev.vocabNeedsReview, id],
    }));
  };

  const handleSolveGrammar = (questionId: string) => {
    setProgress((prev) => ({
      ...prev,
      grammarSolved: prev.grammarSolved.includes(questionId)
        ? prev.grammarSolved
        : [...prev.grammarSolved, questionId],
    }));
  };

  const handleSolveRedemittel = (exerciseId: string) => {
    setProgress((prev) => ({
      ...prev,
      redemittelSolved: prev.redemittelSolved.includes(exerciseId)
        ? prev.redemittelSolved
        : [...prev.redemittelSolved, exerciseId],
    }));
  };

  const handleSolveVerb = (id: string) => {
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

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Sticky Top App Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          {view === 'home' ? (
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <img
                src="/icon.svg"
                alt="B2 Beruf"
                className="w-9 h-9 rounded-xl shadow-xs"
              />
              <div>
                <div className="font-extrabold text-base sm:text-lg text-slate-900 leading-none">
                  B2 Beruf Trainer
                </div>
                <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                  Deutsch B2 · English
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-2 px-3 py-2 -ml-2 rounded-2xl hover:bg-slate-100 text-slate-800 font-extrabold text-sm sm:text-base transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5 text-blue-600" />
              <span>Dashboard</span>
              <span className="text-slate-300 font-normal">/</span>
              <span className="text-slate-600 font-bold truncate max-w-[150px] sm:max-w-none">
                {VIEW_LABELS[view]}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-800 border border-slate-200 hover:border-blue-300 font-bold text-xs sm:text-sm transition-all cursor-pointer shrink-0"
          >
            <Settings className="w-4 h-4" />
            <span>Import &amp; Backup</span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 pt-5">
        {view === 'home' && (
          <HomeDashboard
            content={content}
            progress={progress}
            onNavigate={navigate}
            onResetCategory={handleResetCategory}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {view === 'wortkarten' && (
          <WortkartenView
            vocabulary={content.vocabulary}
            masteredIds={progress.vocabMastered}
            needsReviewIds={progress.vocabNeedsReview}
            onMarkKnown={handleMarkVocabKnown}
            onMarkUnknown={handleMarkVocabUnknown}
            onResetProgress={() => handleResetCategory('wortkarten')}
          />
        )}

        {view === 'wortliste' && (
          <WortlisteView
            vocabulary={content.vocabulary}
            masteredIds={progress.vocabMastered}
          />
        )}

        {view === 'grammatik' && (
          <GrammatikLabView
            topics={content.grammar}
            solvedIds={progress.grammarSolved}
            onSolveQuestion={handleSolveGrammar}
            onResetProgress={() => handleResetCategory('grammatik')}
          />
        )}

        {view === 'redemittel' && (
          <RedemittelLabView
            categories={content.redemittel}
            solvedIds={progress.redemittelSolved}
            onSolveExercise={handleSolveRedemittel}
            onResetProgress={() => handleResetCategory('redemittel')}
          />
        )}

        {view === 'verben' && (
          <VerbenPrepositionenView
            items={content.verbsPrepositions}
            solvedIds={progress.verbsSolved}
            onSolveItem={handleSolveVerb}
            onResetProgress={() => handleResetCategory('verben')}
          />
        )}

        {view === 'synonyme' && (
          <SynonymeAntonymeView
            pairs={content.synonymsAntonyms}
            solvedSynonymIds={progress.synonymsSolved}
            solvedAntonymIds={progress.antonymsSolved}
            onSolvePair={handleSolveSynonymAntonym}
            onResetProgress={handleResetSynAntMode}
          />
        )}
      </main>

      {/* Settings / Import / Backup Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        seedContent={seedContent}
        customContent={customContent}
        progress={progress}
        onApplyCustomContent={setCustomContent}
        onRestoreBackup={(nextProgress, nextCustom) => {
          setProgress(nextProgress);
          setCustomContent(nextCustom);
        }}
        onClearCustomContent={() => setCustomContent({ ...EMPTY_CONTENT })}
        onResetAllProgress={() => setProgress({ ...EMPTY_PROGRESS })}
      />
    </div>
  );
}

export default App;
