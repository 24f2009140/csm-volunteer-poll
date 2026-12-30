import { useEffect, useState } from 'react';
import { EntryScreen } from './components/EntryScreen';
import { RoomPicker } from './components/RoomPicker';
import { getRoomDisplayName } from './data/rooms';
import {
  ApiError,
  checkVolunteerStatus,
  fetchRoomCounts,
  saveVolunteerRooms,
  type RoomSummary,
} from './lib/api';
import { clearSavedRoll, getSavedRoll, saveRoll } from './lib/storage';

const EMPTY_SUMMARY: RoomSummary = {
  totalVolunteers: 0,
  totalSelections: 0,
  maxPerOption: 7,
  counts: {
    '1': 0,
    '2': 0,
    '3': 0,
    '4': 0,
    '5': 0,
    '6': 0,
    '7': 0,
    '8': 0,
    '9': 0,
    '10': 0,
    '11': 0,
  },
  members: {
    '1': [],
    '2': [],
    '3': [],
    '4': [],
    '5': [],
    '6': [],
    '7': [],
    '8': [],
    '9': [],
    '10': [],
    '11': [],
  },
  updatedAt: '',
};

type Stage = 'entry' | 'rooms';

export default function App() {
  const [stage, setStage] = useState<Stage>('entry');
  const [rollNumber, setRollNumber] = useState('');

  const [isChecking, setIsChecking] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);

  const [savedRooms, setSavedRooms] = useState<number[]>([]);
  const [selectedRooms, setSelectedRooms] = useState<number[]>([]);
  const [summary, setSummary] = useState<RoomSummary>(EMPTY_SUMMARY);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    const saved = getSavedRoll();
    if (!saved) return;

    let cancelled = false;

    const restore = async () => {
      try {
        const status = await checkVolunteerStatus(saved);
        if (cancelled) return;
        setRollNumber(status.rollNumber);
        setSummary(status.summary);
        setSavedRooms(status.selectedRooms);
        setSelectedRooms(status.selectedRooms);
        setStage('rooms');
      } catch {
        // Stay on entry screen if backend is temporarily unreachable
      }
    };

    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleEnter = async (rawRoll: string) => {
    setEntryError(null);
    setFeedback(null);
    setIsChecking(true);

    try {
      const status = await checkVolunteerStatus(rawRoll);
      saveRoll(status.rollNumber);
      setRollNumber(status.rollNumber);
      setSummary(status.summary);
      setSavedRooms(status.selectedRooms);
      setSelectedRooms(status.selectedRooms);
      setStage('rooms');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setEntryError(
        err instanceof ApiError
          ? err.message
          : 'Network error while checking roll number. Please try again.'
      );
    } finally {
      setIsChecking(false);
    }
  };

  const handleToggleRoom = (room: number) => {
    setFeedback(null);
    setSelectedRooms((prev) =>
      prev.includes(room)
        ? prev.filter((r) => r !== room)
        : [...prev, room].sort((a, b) => a - b)
    );
  };

  const handleSave = async () => {
    if (!rollNumber || isSaving) return;
    setIsSaving(true);
    setFeedback(null);

    try {
      const res = await saveVolunteerRooms(rollNumber, selectedRooms);
      setSavedRooms(res.selectedRooms);
      setSelectedRooms(res.selectedRooms);
      setSummary(res.summary);

      if (res.selectedRooms.length === 0) {
        setFeedback({
          type: 'success',
          text: 'All your volunteer selections have been removed.',
        });
      } else if (res.status === 'joined') {
        setFeedback({
          type: 'success',
          text: `Joined as volunteer for: ${res.selectedRooms.map(getRoomDisplayName).join(', ')}.`,
        });
      } else if (res.status === 'updated') {
        setFeedback({
          type: 'success',
          text: `Updated selections: ${res.selectedRooms.map(getRoomDisplayName).join(', ')}.`,
        });
      } else {
        setFeedback({
          type: 'success',
          text: 'Your selections are already up to date.',
        });
      }
    } catch (err) {
      if (err instanceof ApiError && err.summary) {
        setSummary(err.summary);
      }
      setFeedback({
        type: 'error',
        text:
          err instanceof ApiError
            ? err.message
            : 'Network error while saving selections. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const latest = await fetchRoomCounts();
      setSummary(latest);
    } catch {
      setFeedback({
        type: 'error',
        text: 'Could not refresh volunteer counts right now.',
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSwitchRoll = () => {
    clearSavedRoll();
    setStage('entry');
    setRollNumber('');
    setSavedRooms([]);
    setSelectedRooms([]);
    setFeedback(null);
    setEntryError(null);
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-volunteer-vignette text-[#F4F3EE] overflow-x-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-halftone opacity-50"
      />

      {stage === 'rooms' && (
        <header className="relative z-20 w-full max-w-6xl mx-auto px-4 pt-5 pb-2 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="h-[10px] w-[10px] bg-emerald-400 inline-block rotate-45"
              aria-hidden="true"
            />
            <span className="font-display uppercase tracking-[0.08em] text-xl text-[#F4F3EE]">
              CSM VOLUNTEERS
            </span>
          </div>
          <span className="font-mono text-[11px] sm:text-xs tracking-[0.06em] px-2.5 py-1 bg-white/[0.06] border border-white/15 text-white/85">
            {rollNumber}
          </span>
        </header>
      )}

      <div className="relative z-10 flex-1 flex flex-col">
        {stage === 'entry' ? (
          <EntryScreen
            onContinue={handleEnter}
            isChecking={isChecking}
            serverError={entryError}
            onClearServerError={() => setEntryError(null)}
          />
        ) : (
          <RoomPicker
            rollNumber={rollNumber}
            savedRooms={savedRooms}
            selectedRooms={selectedRooms}
            summary={summary}
            isSaving={isSaving}
            isRefreshing={isRefreshing}
            feedback={feedback}
            onToggleRoom={handleToggleRoom}
            onSubmit={() => {
              void handleSave();
            }}
            onRefresh={() => {
              void handleRefresh();
            }}
            onSwitchRoll={handleSwitchRoll}
          />
        )}
      </div>

      <footer className="relative z-10 w-full py-5 px-4 text-center border-t border-white/[0.06]">
        <p className="font-condensed uppercase tracking-[0.22em] text-[11px] text-white/35">
          CSM VOLUNTEER POLL &bull; MULTI-SELECT &bull; MAX 7 PER OPTION
        </p>
      </footer>
    </div>
  );
}
