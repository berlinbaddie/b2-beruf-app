import { Flame, CalendarCheck2, Award, CheckCircle2 } from 'lucide-react';
import type { HabitData } from '../types';
import { computeHabitStats } from '../utils/storage';

interface HabitTrackerCardProps {
  habit: HabitData;
}

export function HabitTrackerCard({ habit }: HabitTrackerCardProps) {
  const stats = computeHabitStats(habit);
  const practicedToday = stats.todayActions > 0;

  return (
    <section className="rounded-3xl bg-white border-2 border-orange-300 p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
              practicedToday
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-orange-50 border-orange-200 text-orange-600'
            }`}
          >
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Daily Habit Tracker
              </h2>
              {practicedToday ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Done today ({stats.todayActions})
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
                  Opened · Practice 1 item to log today
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Consistency beats cramming — practice even 5 minutes daily to keep
              your streak alive.
            </p>
          </div>
        </div>
      </div>

      {/* 3 Compact Stat Tiles */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-orange-50/70 border border-orange-200 p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-xs font-bold text-orange-800">
            <Flame className="w-3.5 h-3.5" />
            Streak
          </div>
          <div className="text-xl font-extrabold text-slate-900 mt-0.5">
            {stats.currentStreak}{' '}
            <span className="text-xs font-bold text-slate-500">
              {stats.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-xs font-bold text-emerald-800">
            <CalendarCheck2 className="w-3.5 h-3.5" />
            Last 7 Days
          </div>
          <div className="text-xl font-extrabold text-slate-900 mt-0.5">
            {stats.weekPracticedCount}
            <span className="text-sm font-bold text-slate-500">/7</span>
          </div>
        </div>

        <div className="rounded-2xl bg-blue-50/70 border border-blue-200 p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-xs font-bold text-blue-800">
            <Award className="w-3.5 h-3.5" />
            Best Streak
          </div>
          <div className="text-xl font-extrabold text-slate-900 mt-0.5">
            {stats.bestStreak}{' '}
            <span className="text-xs font-bold text-slate-500">
              {stats.bestStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
        </div>
      </div>

      {/* 14-Day Consistency Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500">
          <span>Last 14 Days</span>
          <div className="flex items-center gap-2.5 text-[11px]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
              Practiced
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-300 inline-block" />
              Opened
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-200 inline-block" />
              Rest
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {stats.last14Days.map((day) => {
            let tileCls = 'bg-slate-100 text-slate-500 border-slate-200';
            if (day.practiced) {
              tileCls = 'bg-emerald-500 text-white border-emerald-600 shadow-xs';
            } else if (day.opened) {
              tileCls = 'bg-amber-100 text-amber-900 border-amber-300';
            }

            return (
              <div
                key={day.dateKey}
                title={`${day.dateKey}: ${
                  day.practiced
                    ? `${day.actions} practice actions`
                    : day.opened
                      ? 'App opened (no practice logged yet)'
                      : 'No activity'
                }`}
                className={`rounded-xl border py-1.5 px-1 text-center flex flex-col items-center justify-center ${tileCls} ${
                  day.isToday ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                }`}
              >
                <span className="text-[10px] font-bold opacity-85 leading-none">
                  {day.dayLabel}
                </span>
                <span className="text-xs font-extrabold mt-0.5 leading-none">
                  {day.dayNum}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
