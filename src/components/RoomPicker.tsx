import { CheckCircle2, Loader2, LogOut, RefreshCw, Users } from 'lucide-react';
import {
  getRoomDisplayName,
  ROOMS,
  TEAM_OPTIONS,
  type RoomOption,
} from '../data/rooms';
import type { RoomSummary } from '../lib/api';

interface RoomPickerProps {
  rollNumber: string;
  savedRooms: number[];
  selectedRooms: number[];
  summary: RoomSummary;
  isSaving: boolean;
  isRefreshing: boolean;
  feedback: { type: 'success' | 'error'; text: string } | null;
  onToggleRoom: (room: number) => void;
  onSubmit: () => void;
  onRefresh: () => void;
  onSwitchRoll: () => void;
}

function sameSelection(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort((x, y) => x - y);
  const sortedB = [...b].sort((x, y) => x - y);
  return sortedA.every((val, idx) => val === sortedB[idx]);
}

export function RoomPicker({
  rollNumber,
  savedRooms,
  selectedRooms,
  summary,
  isSaving,
  isRefreshing,
  feedback,
  onToggleRoom,
  onSubmit,
  onRefresh,
  onSwitchRoll,
}: RoomPickerProps) {
  const maxPerOption = summary.maxPerOption || 7;
  const hasJoined = savedRooms.length > 0;
  const isUnchanged = hasJoined && sameSelection(savedRooms, selectedRooms);
  const canSubmit = !isSaving && !isUnchanged && (hasJoined || selectedRooms.length > 0);

  const buttonLabel = isSaving
    ? 'SAVING...'
    : !hasJoined
      ? selectedRooms.length > 0
        ? `JOIN AS VOLUNTEER (${selectedRooms.length})`
        : 'JOIN AS VOLUNTEER'
      : isUnchanged
        ? `SAVED (${savedRooms.length})`
        : selectedRooms.length === 0
          ? 'REMOVE ALL SELECTIONS'
          : `SAVE CHANGES (${selectedRooms.length})`;

  const renderCard = (option: RoomOption) => {
    const key = String(option.number);
    const count = summary.counts[key] ?? 0;
    const memberList = summary.members[key] ?? [];
    const pct = Math.min(100, Math.round((count / maxPerOption) * 100));

    const isSelected = selectedRooms.includes(option.number);
    const isSaved = savedRooms.includes(option.number);
    const isFullForUser = count >= maxPerOption && !isSaved;
    const disabled = isSaving || (isFullForUser && !isSelected);

    return (
      <button
        key={option.number}
        type="button"
        onClick={() => {
          if (!disabled) onToggleRoom(option.number);
        }}
        disabled={disabled}
        aria-pressed={isSelected}
        className={[
          'group text-left rounded-[2px] border-[1.5px] overflow-hidden transition-all duration-200 bg-[#0E1118]',
          'flex flex-col',
          disabled
            ? 'border-white/10 opacity-75 cursor-not-allowed'
            : isSelected
              ? 'border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.28)] -translate-y-1 cursor-pointer'
              : isSaved
                ? 'border-amber-400/80 hover:border-amber-300 cursor-pointer'
                : 'border-white/15 hover:border-white/45 hover:-translate-y-0.5 cursor-pointer',
        ].join(' ')}
      >
        {/* Unobscured, full-clarity 16:9 image with zero overlays */}
        <div className="w-full aspect-video overflow-hidden bg-[#08090D]">
          <img
            src={option.image}
            alt={option.isTba ? `${option.label} TBA` : option.title}
            loading="lazy"
            className={[
              'w-full h-full object-cover opacity-100 transition-transform duration-300',
              disabled ? '' : 'group-hover:scale-105',
            ].join(' ')}
          />
        </div>

        {/* All labels, badges, counts, and volunteer roll chips below the image */}
        <div className="flex-1 flex flex-col justify-between p-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-white/55">
                {option.label}
              </span>

              {isSelected && isSaved ? (
                <span className="px-2 py-0.5 text-[10px] font-condensed uppercase tracking-[0.12em] font-bold bg-amber-400 text-[#08090D] rounded-[2px]">
                  Joined
                </span>
              ) : isSelected ? (
                <span className="px-2 py-0.5 text-[10px] font-condensed uppercase tracking-[0.12em] font-bold bg-emerald-400 text-[#08090D] rounded-[2px]">
                  Selected
                </span>
              ) : isFullForUser ? (
                <span className="px-2 py-0.5 text-[10px] font-condensed uppercase tracking-[0.12em] font-bold bg-red-500/20 border border-red-500/50 text-red-300 rounded-[2px]">
                  Full
                </span>
              ) : isSaved ? (
                <span className="px-2 py-0.5 text-[10px] font-condensed uppercase tracking-[0.12em] font-bold bg-white/10 text-amber-300 rounded-[2px]">
                  Removing
                </span>
              ) : option.isTba ? (
                <span className="px-2 py-0.5 text-[10px] font-condensed uppercase tracking-[0.12em] font-bold bg-white/10 text-white/75 rounded-[2px]">
                  TBA
                </span>
              ) : null}
            </div>

            <h2
              className={[
                'font-display uppercase tracking-[0.03em] text-2xl leading-tight',
                option.isTba ? 'text-white/75' : 'text-[#F4F3EE]',
              ].join(' ')}
            >
              {option.isTba ? `${option.label} — TBA` : option.title}
            </h2>
          </div>

          <div className="mt-4">
            <div className="flex items-baseline justify-between text-xs mb-1.5">
              <span className="font-condensed uppercase tracking-[0.12em] text-white/55">
                Volunteers
              </span>
              <span
                className={[
                  'font-mono font-bold text-sm',
                  count >= maxPerOption ? 'text-red-300' : 'text-white/95',
                ].join(' ')}
              >
                {count}/{maxPerOption}
              </span>
            </div>
            <div className="h-1.5 w-full bg-white/[0.08] rounded-full overflow-hidden">
              <div
                className={[
                  'h-full rounded-full transition-all duration-300',
                  count >= maxPerOption
                    ? 'bg-red-400'
                    : isSelected
                      ? 'bg-emerald-400'
                      : isSaved
                        ? 'bg-amber-400'
                        : 'bg-white/35 group-hover:bg-white/60',
                ].join(' ')}
                style={{ width: `${pct}%` }}
              />
            </div>

            {/* Public list of volunteer roll endings (e.g. 07, 12, 03 (5A)) */}
            <div className="mt-3 pt-2.5 border-t border-white/[0.07] min-h-[34px]">
              {memberList.length === 0 ? (
                <p className="text-[11px] font-mono text-white/30">No volunteers yet</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {memberList.map((shortRoll) => (
                    <span
                      key={shortRoll}
                      className="px-1.5 py-0.5 text-[11px] font-mono font-bold bg-white/[0.07] border border-white/15 text-white/85 rounded-[2px]"
                    >
                      {shortRoll}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </button>
    );
  };

  return (
    <main className="w-full max-w-6xl mx-auto px-4 pt-6 pb-12 sm:pt-10">
      {/* Heading */}
      <div className="animate-reveal text-center max-w-3xl mx-auto mb-8 sm:mb-10">
        <p className="font-condensed uppercase tracking-[0.26em] text-xs sm:text-sm text-emerald-400 font-semibold mb-2">
          {hasJoined ? 'Volunteer Recorded' : 'Pick One or More Options'}
        </p>
        <h1 className="font-display uppercase tracking-[0.025em] text-[clamp(2.1rem,5.8vw,3.9rem)] leading-[1.03] text-[#F4F3EE]">
          {hasJoined ? (
            <>
              Joined{' '}
              <span className="text-amber-300">
                {savedRooms.length} {savedRooms.length === 1 ? 'Option' : 'Options'}
              </span>
            </>
          ) : (
            <>
              Join as a <span className="text-emerald-400">Volunteer</span>
            </>
          )}
        </h1>
        <p className="font-condensed uppercase tracking-[0.16em] text-xs sm:text-sm text-[#989CB0] mt-3">
          Select multiple options &bull; Max {maxPerOption} volunteers per option &bull; Last 2 digits shown publicly
        </p>
        {hasJoined && (
          <p className="mt-2.5 text-xs sm:text-sm font-mono text-amber-300/90">
            Currently in: {savedRooms.map(getRoomDisplayName).join(', ')}
          </p>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={[
            'animate-reveal mb-6 px-4 py-3 border rounded-[2px] flex items-center justify-center gap-2.5 text-sm font-medium',
            feedback.type === 'success'
              ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
              : 'bg-red-950/50 border-red-500/60 text-red-200',
          ].join(' ')}
        >
          {feedback.type === 'success' && (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Stats Bar */}
      <div className="animate-reveal-delay-1 flex flex-wrap items-center justify-between gap-3 mb-6 px-1">
        <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-condensed uppercase tracking-[0.14em] text-white/75">
          <Users className="w-4 h-4 text-emerald-400" />
          <span>
            Volunteers:{' '}
            <strong className="font-mono text-white text-sm sm:text-base">
              {summary.totalVolunteers}
            </strong>
            <span className="text-white/40 mx-2">&bull;</span>
            Total Slots Taken:{' '}
            <strong className="font-mono text-white text-sm sm:text-base">
              {summary.totalSelections}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-condensed uppercase tracking-[0.14em] bg-white/[0.05] border border-white/15 text-white/80 hover:bg-white/[0.1] hover:text-white transition-colors rounded-[2px] disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={onSwitchRoll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-condensed uppercase tracking-[0.14em] bg-white/[0.05] border border-white/15 text-white/70 hover:bg-white/[0.1] hover:text-white transition-colors rounded-[2px]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Change Roll</span>
          </button>
        </div>
      </div>

      {/* Top Row: Dance, Tech, Crafts */}
      <section className="animate-reveal-delay-2 mb-9" aria-label="Fest Teams">
        <div className="flex items-center gap-3 mb-3.5 px-1">
          <span className="h-[2px] w-6 bg-emerald-400" aria-hidden="true" />
          <h2 className="font-condensed uppercase tracking-[0.2em] text-xs sm:text-sm font-bold text-white/80">
            Teams — Dance, Tech &amp; Crafts (Max {maxPerOption} each)
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          {TEAM_OPTIONS.map(renderCard)}
        </div>
      </section>

      {/* Main Grid: Rooms 1–8 */}
      <section className="animate-reveal-delay-2" aria-label="Rooms 1 to 8">
        <div className="flex items-center gap-3 mb-3.5 px-1">
          <span className="h-[2px] w-6 bg-amber-400" aria-hidden="true" />
          <h2 className="font-condensed uppercase tracking-[0.2em] text-xs sm:text-sm font-bold text-white/80">
            Rooms 1–8 (Max {maxPerOption} each)
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {ROOMS.map(renderCard)}
        </div>
      </section>

      {/* Primary CTA */}
      <div className="animate-reveal-delay-3 mt-8 sm:mt-10 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          className={[
            'comic-cta inline-flex items-center justify-center gap-3 px-9 sm:px-14 py-4 min-w-[280px]',
            'font-display uppercase tracking-[0.1em] text-xl sm:text-2xl',
            'border-[1.5px] rounded-[2px]',
            canSubmit
              ? 'bg-emerald-400 text-[#08090D] border-emerald-400 cursor-pointer hover:bg-amber-300 hover:border-amber-300'
              : 'bg-white/[0.06] text-white/35 border-white/15 cursor-not-allowed shadow-none',
          ].join(' ')}
        >
          {isSaving ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : isUnchanged ? (
            <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
          ) : null}
          <span>{buttonLabel}</span>
        </button>

        <p className="font-mono text-[11px] text-white/45 tracking-[0.06em]">
          Recording as {rollNumber} &bull; Showing last 2 digits publicly
        </p>
      </div>
    </main>
  );
}
