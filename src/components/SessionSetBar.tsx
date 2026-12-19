import { Lock, CheckCircle2, Unlock, Sparkles, ArrowRight } from 'lucide-react';

export interface SessionSlice<T> {
  setIndex: number;
  items: T[];
  solvedCount: number;
  isComplete: boolean;
  isUnlocked: boolean;
}

export function buildSessionSlices<T extends { id: string }>(
  allItems: T[],
  solvedIds: string[],
  sessionSize: number,
  unlockAll: boolean
): SessionSlice<T>[] {
  const safeSize = Math.max(1, sessionSize);
  const slices: SessionSlice<T>[] = [];
  const solvedSet = new Set(solvedIds);

  for (let i = 0; i < allItems.length; i += safeSize) {
    const chunk = allItems.slice(i, i + safeSize);
    const solvedCount = chunk.filter((item) => solvedSet.has(item.id)).length;
    const isComplete = chunk.length > 0 && solvedCount === chunk.length;
    const prevComplete = slices.length === 0 ? true : slices[slices.length - 1].isComplete;
    slices.push({
      setIndex: slices.length,
      items: chunk,
      solvedCount,
      isComplete,
      isUnlocked: unlockAll || prevComplete,
    });
  }

  return slices;
}

interface SessionSetBarProps<T extends { id: string }> {
  slices: SessionSlice<T>[];
  activeSetIndex: number;
  sessionSize: number;
  sizeOptions?: number[];
  unlockAll: boolean;
  accentColor?: 'emerald' | 'violet' | 'amber' | 'rose' | 'cyan' | 'teal';
  onSelectSet: (index: number) => void;
  onChangeSessionSize: (size: number) => void;
  onToggleUnlockAll: () => void;
}

const ACCENT_STYLES = {
  emerald: {
    activeBtn: 'bg-emerald-600 text-white border-emerald-600',
    sizeActive: 'bg-emerald-600 text-white border-emerald-600',
    nextBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    banner: 'bg-emerald-50 border-emerald-300 text-emerald-950',
  },
  violet: {
    activeBtn: 'bg-violet-600 text-white border-violet-600',
    sizeActive: 'bg-violet-600 text-white border-violet-600',
    nextBtn: 'bg-violet-600 hover:bg-violet-700 text-white',
    banner: 'bg-violet-50 border-violet-300 text-violet-950',
  },
  amber: {
    activeBtn: 'bg-amber-500 text-white border-amber-500',
    sizeActive: 'bg-amber-500 text-white border-amber-500',
    nextBtn: 'bg-amber-500 hover:bg-amber-600 text-white',
    banner: 'bg-amber-50 border-amber-300 text-amber-950',
  },
  rose: {
    activeBtn: 'bg-rose-600 text-white border-rose-600',
    sizeActive: 'bg-rose-600 text-white border-rose-600',
    nextBtn: 'bg-rose-600 hover:bg-rose-700 text-white',
    banner: 'bg-rose-50 border-rose-300 text-rose-950',
  },
  cyan: {
    activeBtn: 'bg-cyan-600 text-white border-cyan-600',
    sizeActive: 'bg-cyan-600 text-white border-cyan-600',
    nextBtn: 'bg-cyan-600 hover:bg-cyan-700 text-white',
    banner: 'bg-cyan-50 border-cyan-300 text-cyan-950',
  },
  teal: {
    activeBtn: 'bg-teal-600 text-white border-teal-600',
    sizeActive: 'bg-teal-600 text-white border-teal-600',
    nextBtn: 'bg-teal-600 hover:bg-teal-700 text-white',
    banner: 'bg-teal-50 border-teal-300 text-teal-950',
  },
};

export function SessionSetBar<T extends { id: string }>({
  slices,
  activeSetIndex,
  sessionSize,
  sizeOptions = [5, 10, 15, 20],
  unlockAll,
  accentColor = 'emerald',
  onSelectSet,
  onChangeSessionSize,
  onToggleUnlockAll,
}: SessionSetBarProps<T>) {
  if (slices.length === 0) return null;

  const styles = ACCENT_STYLES[accentColor];
  const safeIdx = Math.min(activeSetIndex, slices.length - 1);
  const currentSlice = slices[safeIdx];
  const nextSlice = slices[safeIdx + 1];

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
        {/* Top Row: Per-Session Size + Guided Lock Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold text-slate-600 mr-0.5">
              Per session:
            </span>
            {sizeOptions.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onChangeSessionSize(sz)}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border transition-all cursor-pointer ${
                  sessionSize === sz
                    ? styles.sizeActive
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleUnlockAll}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
              unlockAll
                ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                : 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
            }`}
            title={
              unlockAll
                ? 'All sets are unlocked. Click to switch back to progressive unlocking.'
                : 'Guided mode: master each set to unlock the next. Click to unlock all sets.'
            }
          >
            {unlockAll ? (
              <>
                <Unlock className="w-3.5 h-3.5" />
                Free Browse
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                Guided Unlock
              </>
            )}
          </button>
        </div>

        {/* Set Pills */}
        <div className="flex flex-wrap gap-1.5">
          {slices.map((slice) => {
            const isActive = slice.setIndex === safeIdx;
            const locked = !slice.isUnlocked;

            let cls = 'bg-white text-slate-800 border-slate-200 hover:border-slate-400';
            if (isActive) {
              cls = `${styles.activeBtn} shadow-xs`;
            } else if (locked) {
              cls = 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed';
            } else if (slice.isComplete) {
              cls = 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100';
            }

            return (
              <button
                key={slice.setIndex}
                type="button"
                disabled={locked}
                onClick={() => onSelectSet(slice.setIndex)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1.5 transition-all ${
                  locked ? '' : 'cursor-pointer'
                } ${cls}`}
              >
                {locked ? (
                  <Lock className="w-3 h-3 shrink-0" />
                ) : slice.isComplete ? (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-white' : 'text-emerald-600'
                    }`}
                  />
                ) : null}
                <span>Set {slice.setIndex + 1}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.2 rounded-md ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : locked
                        ? 'bg-slate-200/70 text-slate-400'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {slice.solvedCount}/{slice.items.length}
                </span>
              </button>
            );
          })}
        </div>

        {!unlockAll && slices.some((s) => !s.isUnlocked) && (
          <p className="text-[11px] font-semibold text-slate-500">
            Complete all {currentSlice.items.length} items in{' '}
            <strong>Set {safeIdx + 1}</strong> to unlock{' '}
            <strong>Set {safeIdx + 2}</strong>.
          </p>
        )}
      </div>

      {/* Unlock Celebration Banner when current set is 100% mastered and a next set exists */}
      {currentSlice.isComplete && nextSlice && (
        <div
          className={`rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${styles.banner}`}
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 shrink-0" />
            <div>
              <div className="font-extrabold text-sm sm:text-base">
                Set {safeIdx + 1} Complete! Set {safeIdx + 2} is unlocked!
              </div>
              <div className="text-xs opacity-85">
                Ready for the next {nextSlice.items.length} items whenever you are.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectSet(safeIdx + 1)}
            className={`px-4 py-2.5 rounded-xl font-extrabold text-sm inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${styles.nextBtn}`}
          >
            Start Set {safeIdx + 2}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
