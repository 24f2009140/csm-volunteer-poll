import { useEffect, useState } from 'react';
import { EntryScreen } from './components/EntryScreen';
import { RoomPicker } from './components/RoomPicker';
import { getRoomDisplayName } from './data/rooms';
import {
  ApiError,
  checkVolunteerStatus,
  fetchRoomCounts,
  saveVolunteerRoom,
  type RoomSummary,
} from './lib/api';
import { clearSavedRoll, getSavedRoll, saveRoll } from './lib/storage';

const EMPTY_SUMMARY: RoomSummary = {
  totalVolunteers: 0,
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
  updatedAt: '',
};

type Stage = 'entry' | 'rooms';

export default function App() {
  const [stage, setStage] = useState<Stage>('entry');
  const [rollNumber, setRollNumber] = useState('');

  const [isChecking, setIsChecking] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);

  const [currentRoom, setCurrentRoom] = useState<number | null>(null);
  const [selectedRoom, setSelectedRoom] = useState<number | null>(null);
  const [summary, setSummary] = useState<RoomSummary>(EMPTY_SUMMARY);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Restore last verified roll number on refresh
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
        if (status.hasJoined && status.roomNumber) {
          setCurrentRoom(status.roomNumber);
          setSelectedRoom(status.roomNumber);
        } else {
          setCurrentRoom(null);
          setSelectedRoom(null);
        }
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

      if (status.hasJoined && status.roomNumber) {
        setCurrentRoom(status.roomNumber);
        setSelectedRoom(status.roomNumber);
      } else {
        setCurrentRoom(null);
        setSelectedRoom(null);
      }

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

  const handleSave = async () => {
    if (!rollNumber || selectedRoom === null || isSaving) return;
    setIsSaving(true);
    setFeedback(null);

    try {
      const res = await saveVolunteerRoom(rollNumber, selectedRoom);
      setCurrentRoom(res.roomNumber);
      setSelectedRoom(res.roomNumber);
      setSummary(res.summary);

      if (res.status === 'joined') {
        setFeedback({
          type: 'success',
          text: `You joined as a volunteer for ${getRoomDisplayName(res.roomNumber)}! You can change your room anytime.`,
        });
      } else if (res.status === 'updated') {
        setFeedback({
          type: 'success',
          text: `Choice updated: moved from ${getRoomDisplayName(res.previousRoom ?? res.roomNumber)} to ${getRoomDisplayName(res.roomNumber)}.`,
        });
      } else {
        setFeedback({
          type: 'success',
          text: `You're already recorded for ${getRoomDisplayName(res.roomNumber)}.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof ApiError
            ? err.message
            : 'Network error while recording your room. Please try again.',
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
        text: 'Could not refresh room counts right now.',
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSwitchRoll = () => {
    clearSavedRoll();
    setStage('entry');
    setRollNumber('');
    setCurrentRoom(null);
    setSelectedRoom(null);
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
        <header className="relative z-20 w-full max-w-5xl mx-auto px-4 pt-5 pb-2 flex items-center justify-between">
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
            currentRoom={currentRoom}
            selectedRoom={selectedRoom}
            summary={summary}
            isSaving={isSaving}
            isRefreshing={isRefreshing}
            feedback={feedback}
            onSelectRoom={(room) => {
              setSelectedRoom(room);
              setFeedback(null);
            }}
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
          CSM VOLUNTEER POLL &bull; ROOMS 1–8 &bull; CHOICE CAN BE CHANGED
        </p>
      </footer>
    </div>
  );
}
