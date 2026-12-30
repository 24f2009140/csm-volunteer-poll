import { CheckCircle2, Loader2, LogOut, RefreshCw, Users } from 'lucide-react';
import { getRoomDisplayName, ROOMS } from '../data/rooms';
import type { RoomSummary } from '../lib/api';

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
    ...ROOMS.map((room) => summary.counts[String(room.number)] ?? 0)
  );

  const hasJoined = currentRoom !== null;
  const isUnchanged = hasJoined && selectedRoom === currentRoom;
  const canSubmit = selectedRoom !== null && !isSaving && !isUnchanged;

  const currentRoomObj = currentRoom
    ? ROOMS.find((r) => r.number === currentRoom)
    : null;
  const selectedRoomObj = selectedRoom
    ? ROOMS.find((r) => r.number === selectedRoom)
    : null;

  const buttonLabel = isSaving
    ? 'RECORDING...'
    : !hasJoined
      ? 'JOIN AS VOLUNTEER'
      : isUnchanged
        ? `JOINED ${currentRoomObj?.title.toUpperCase() ?? `ROOM ${currentRoom}`}`
        : `SWITCH TO ${selectedRoomObj?.isTba ? `ROOM ${selectedRoom} (TBA)` : (selectedRoomObj?.title.toUpperCase() ?? `ROOM ${selectedRoom}`)}`;

  return (
    <main className="w-full max-w-6xl mx-auto px-4 pt-6 pb-12 sm:pt-10">
      {/* Heading */}
      <div className="animate-reveal text-center max-w-3xl mx-auto mb-8 sm:mb-10">
        <p className="font-condensed uppercase tracking-[0.26em] text-xs sm:text-sm text-emerald-400 font-semibold mb-2">
          {hasJoined ? 'Volunteer Recorded' : 'Pick One Room'}
        </p>
        <h1 className="font-display uppercase tracking-[0.025em] text-[clamp(2.1rem,5.8vw,3.9rem)] leading-[1.03] text-[#F4F3EE]">
          {hasJoined ? (
            <>
              You&apos;re in{' '}
              <span className="text-amber-300">
                {getRoomDisplayName(currentRoom)}
              </span>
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

      {/* Rooms 1–8 Image Card Grid */}
      <div className="animate-reveal-delay-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {ROOMS.map((room) => {
          const count = summary.counts[String(room.number)] ?? 0;
          const pct = summary.totalVolunteers > 0 ? Math.round((count / maxCount) * 100) : 0;
          const isSelected = selectedRoom === room.number;
          const isSaved = currentRoom === room.number;

          return (
            <button
              key={room.number}
              type="button"
              onClick={() => onSelectRoom(room.number)}
              disabled={isSaving}
              aria-pressed={isSelected}
              className={[
                'group relative text-left rounded-[2px] border-[1.5px] overflow-hidden transition-all duration-200 bg-[#0E1118]/95',
                'flex flex-col',
                isSelected
                  ? 'border-emerald-400 shadow-[0_0_26px_rgba(16,185,129,0.28)] -translate-y-1'
                  : isSaved
                    ? 'border-amber-400/80 hover:border-amber-300'
                    : 'border-white/15 hover:border-white/45 hover:-translate-y-0.5',
              ].join(' ')}
            >
              {/* 16:9 Room Artwork */}
              <div className="relative w-full aspect-video overflow-hidden bg-[#08090D]">
                <img
                  src={room.image}
                  alt={room.isTba ? `${room.label} TBA` : `${room.label}: ${room.title}`}
                  loading="lazy"
                  className={[
                    'w-full h-full object-cover transition-transform duration-300 group-hover:scale-105',
                    room.isTba ? 'opacity-80' : 'opacity-95',
                  ].join(' ')}
                />
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 bg-gradient-to-t from-[#0E1118] via-[#0E1118]/25 to-transparent`}
                />
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 bg-gradient-to-br ${room.accent} opacity-60`}
                />

                {/* Top-left Room Number Pill */}
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-[0.08em] bg-[#08090D]/80 backdrop-blur-sm border border-white/15 text-white/85 rounded-[2px]">
                  {room.label}
                </span>

                {/* Top-right Status Badge */}
                {isSaved ? (
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 text-[10px] font-condensed uppercase tracking-[0.12em] font-bold bg-amber-400 text-[#08090D] rounded-[2px]">
                    Yours
                  </span>
                ) : isSelected ? (
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 text-[10px] font-condensed uppercase tracking-[0.12em] font-bold bg-emerald-400 text-[#08090D] rounded-[2px]">
                    Picked
                  </span>
                ) : room.isTba ? (
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 text-[10px] font-condensed uppercase tracking-[0.12em] font-bold bg-white/15 backdrop-blur-sm text-white/80 rounded-[2px]">
                    TBA
                  </span>
                ) : null}
              </div>

              {/* Card Body */}
              <div className="flex-1 flex flex-col justify-between p-4">
                <div>
                  <h2
                    className={[
                      'font-display uppercase tracking-[0.03em] text-2xl leading-tight',
                      room.isTba ? 'text-white/75' : 'text-[#F4F3EE]',
                    ].join(' ')}
                  >
                    {room.isTba ? `${room.label} — TBA` : room.title}
                  </h2>
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between text-xs mb-1.5">
                    <span className="font-condensed uppercase tracking-[0.12em] text-white/55">
                      Volunteers
                    </span>
                    <span className="font-mono font-bold text-sm text-white/95">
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
                            : 'bg-white/35 group-hover:bg-white/60',
                      ].join(' ')}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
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
            'comic-cta inline-flex items-center justify-center gap-3 px-9 sm:px-14 py-4 min-w-[270px]',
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
