import { CheckCircle2, Loader2, LogOut, RefreshCw, Users } from 'lucide-react';
import type { RoomSummary } from '../lib/api';

const ROOMS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

interface RoomPickerProps {
  rollNumber: string;
  currentRoom: number | null;
  selectedRoom: number | null;
  summary: RoomSummary;
  isSaving: boolean;
  isRefreshing: boolean;
  feedback: { type: 'success' | 'error'; text: string } | null;
  onSelectRoom: (room: number) => void;
  onSubmit: () => void;
  onRefresh: () => void;
  onSwitchRoll: () => void;
}

export function RoomPicker({
  rollNumber,
  currentRoom,
  selectedRoom,
  summary,
  isSaving,
  isRefreshing,
  feedback,
  onSelectRoom,
  onSubmit,
  onRefresh,
  onSwitchRoll,
}: RoomPickerProps) {
  const maxCount = Math.max(
    1,
    ...ROOMS.map((room) => summary.counts[String(room)] ?? 0)
  );

  const hasJoined = currentRoom !== null;
  const isUnchanged = hasJoined && selectedRoom === currentRoom;
  const canSubmit = selectedRoom !== null && !isSaving && !isUnchanged;

  const buttonLabel = isSaving
    ? 'RECORDING...'
    : !hasJoined
      ? 'JOIN AS VOLUNTEER'
      : isUnchanged
        ? `JOINED ROOM ${currentRoom}`
        : `CHANGE TO ROOM ${selectedRoom}`;

  return (
    <main className="w-full max-w-5xl mx-auto px-4 pt-6 pb-12 sm:pt-10">
      {/* Heading */}
      <div className="animate-reveal text-center max-w-3xl mx-auto mb-8 sm:mb-10">
        <p className="font-condensed uppercase tracking-[0.26em] text-xs sm:text-sm text-emerald-400 font-semibold mb-2">
          {hasJoined ? 'Volunteer Recorded' : 'Pick One Room'}
        </p>
        <h1 className="font-display uppercase tracking-[0.025em] text-[clamp(2.2rem,6vw,4rem)] leading-[1.02] text-[#F4F3EE]">
          {hasJoined ? (
            <>
              You&apos;re in <span className="text-amber-300">Room {currentRoom}</span>
            </>
          ) : (
            <>
              Join as a <span className="text-emerald-400">Volunteer</span>
            </>
          )}
        </h1>
        <p className="font-condensed uppercase tracking-[0.16em] text-xs sm:text-sm text-[#989CB0] mt-3">
          {hasJoined
            ? 'Want a different room? Select another room below and update your choice.'
            : 'Choose one room from 1 to 8 • You can change your choice anytime'}
        </p>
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

      {/* Room Stats Bar */}
      <div className="animate-reveal-delay-1 flex flex-wrap items-center justify-between gap-3 mb-5 px-1">
        <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-condensed uppercase tracking-[0.14em] text-white/75">
          <Users className="w-4 h-4 text-emerald-400" />
          <span>
            Total Volunteers:{' '}
            <strong className="font-mono text-white text-sm sm:text-base">
              {summary.totalVolunteers}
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

      {/* Rooms 1–8 Grid */}
      <div className="animate-reveal-delay-2 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {ROOMS.map((room) => {
          const count = summary.counts[String(room)] ?? 0;
          const pct = summary.totalVolunteers > 0 ? Math.round((count / maxCount) * 100) : 0;
          const isSelected = selectedRoom === room;
          const isSaved = currentRoom === room;

          return (
            <button
              key={room}
              type="button"
              onClick={() => onSelectRoom(room)}
              disabled={isSaving}
              aria-pressed={isSelected}
              className={[
                'group relative text-left p-4 sm:p-5 rounded-[2px] border-[1.5px] transition-all duration-150 panel-texture',
                'flex flex-col justify-between min-h-[126px] sm:min-h-[140px]',
                isSelected
                  ? 'bg-emerald-950/35 border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.22)] -translate-y-0.5'
                  : isSaved
                    ? 'bg-amber-950/20 border-amber-400/70 hover:border-amber-300'
                    : 'bg-[#0E1118]/90 border-white/15 hover:border-white/40 hover:bg-[#131722]',
              ].join(' ')}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-display uppercase tracking-[0.04em] text-2xl sm:text-3xl text-[#F4F3EE]">
                  Room {room}
                </span>

                {isSaved ? (
                  <span className="px-2 py-0.5 text-[10px] font-condensed uppercase tracking-[0.12em] font-bold bg-amber-400 text-[#08090D] rounded-[2px]">
                    Yours
                  </span>
                ) : isSelected ? (
                  <span className="px-2 py-0.5 text-[10px] font-condensed uppercase tracking-[0.12em] font-bold bg-emerald-400 text-[#08090D] rounded-[2px]">
                    Picked
                  </span>
                ) : null}
              </div>

              <div className="mt-4">
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="font-condensed uppercase tracking-[0.12em] text-white/55">
                    Volunteers
                  </span>
                  <span className="font-mono font-bold text-sm text-white/90">
                    {count}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-white/[0.08] rounded-full overflow-hidden">
                  <div
                    className={[
                      'h-full rounded-full transition-all duration-300',
                      isSelected
                        ? 'bg-emerald-400'
                        : isSaved
                          ? 'bg-amber-400'
                          : 'bg-white/35 group-hover:bg-white/55',
                    ].join(' ')}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Primary CTA */}
      <div className="animate-reveal-delay-3 mt-8 sm:mt-10 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          className={[
            'comic-cta inline-flex items-center justify-center gap-3 px-9 sm:px-14 py-4 min-w-[260px]',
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
          Recording as {rollNumber}
        </p>
      </div>
    </main>
  );
}
