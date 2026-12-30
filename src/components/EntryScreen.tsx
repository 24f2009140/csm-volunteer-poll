import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import {
  EMPTY_DIGITS,
  parsePastedRoll,
  validateRollDigits,
  type RollDigits,
} from '../lib/rollNumber';

interface EntryScreenProps {
  onContinue: (rollNumber: string) => Promise<void>;
  isChecking: boolean;
  serverError: string | null;
  onClearServerError: () => void;
}

const SLOT_LABELS = ['Section (1 or 5)', 'Roll digit 1', 'Roll digit 2'] as const;

export function EntryScreen({
  onContinue,
  isChecking,
  serverError,
  onClearServerError,
}: EntryScreenProps) {
  const [digits, setDigits] = useState<RollDigits>([...EMPTY_DIGITS] as RollDigits);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const validation = validateRollDigits(digits);

  useEffect(() => {
    const isDesktop = window.matchMedia('(pointer: fine)').matches;
    if (isDesktop) {
      inputRefs.current[0]?.focus();
    }
  }, []);

  const focusSlot = (index: number) => {
    const clamped = Math.max(0, Math.min(2, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const handleChange = (index: number, rawValue: string) => {
    onClearServerError();

    if (rawValue.length > 1) {
      const parsed = parsePastedRoll(rawValue);
      if (parsed) {
        setDigits(parsed);
        const firstEmpty = parsed.findIndex((d) => d === '');
        focusSlot(firstEmpty === -1 ? 2 : firstEmpty);
      }
      return;
    }

    if (rawValue !== '' && !/^[0-9]$/.test(rawValue)) {
      return;
    }

    const next = [...digits] as RollDigits;
    next[index] = rawValue;
    setDigits(next);

    if (rawValue !== '' && index < 2) {
      focusSlot(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index] === '' && index > 0) {
        e.preventDefault();
        const next = [...digits] as RollDigits;
        next[index - 1] = '';
        setDigits(next);
        focusSlot(index - 1);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      focusSlot(index - 1);
    } else if (e.key === 'ArrowRight' && index < 2) {
      e.preventDefault();
      focusSlot(index + 1);
    } else if (e.key === 'Enter' && validation.isValid && !isChecking) {
      e.preventDefault();
      void onContinue(validation.rollNumber);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    onClearServerError();
    const pasted = e.clipboardData.getData('text');
    const parsed = parsePastedRoll(pasted);
    if (parsed) {
      setDigits(parsed);
      const firstEmpty = parsed.findIndex((d) => d === '');
      focusSlot(firstEmpty === -1 ? 2 : firstEmpty);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.isValid || isChecking) return;
    void onContinue(validation.rollNumber);
  };

  const renderSlot = (slotIndex: number) => {
    const isInvalid = validation.invalidSlots[slotIndex];
    const hasValue = digits[slotIndex] !== '';

    return (
      <div key={slotIndex} className="flex flex-col items-center">
        <input
          ref={(el) => {
            inputRefs.current[slotIndex] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={10}
          placeholder="_"
          value={digits[slotIndex]}
          onChange={(e) => handleChange(slotIndex, e.target.value)}
          onKeyDown={(e) => handleKeyDown(slotIndex, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          aria-label={SLOT_LABELS[slotIndex]}
          aria-invalid={isInvalid}
          autoComplete="off"
          spellCheck={false}
          className={[
            'w-12 h-14 sm:w-14 sm:h-16 text-center font-mono font-bold text-2xl sm:text-[28px]',
            'bg-[#0F1118] border-[1.5px] rounded-[2px] outline-none transition-all duration-150',
            'caret-emerald-400 placeholder:text-white/20',
            isInvalid
              ? 'border-red-500 text-red-400 bg-red-950/25 shadow-[0_0_16px_rgba(239,68,68,0.45)] focus:border-red-400'
              : hasValue
                ? 'border-emerald-400/80 text-[#F4F3EE] focus:border-emerald-300 focus:shadow-[0_0_18px_rgba(52,211,153,0.3)]'
                : 'border-white/25 text-[#F4F3EE] hover:border-white/45 focus:border-emerald-400 focus:shadow-[0_0_18px_rgba(52,211,153,0.28)]',
          ].join(' ')}
        />
        <span
          className={[
            'mt-1.5 text-[10px] sm:text-[11px] font-condensed uppercase tracking-[0.08em] min-h-[14px] leading-none',
            isInvalid ? 'text-red-400 font-semibold' : 'text-white/35',
          ].join(' ')}
        >
          {isInvalid ? 'invalid' : slotIndex === 0 ? '1 or 5' : slotIndex === 1 ? 'N1' : 'N2'}
        </span>
      </div>
    );
  };

  const renderFixed = (text: string) => (
    <div className="flex flex-col items-center">
      <div
        aria-hidden="true"
        className="h-14 sm:h-16 px-3 sm:px-5 flex items-center justify-center bg-white/[0.06] border-[1.5px] border-white/15 rounded-[2px] font-mono font-bold text-xl sm:text-2xl tracking-[0.08em] text-amber-300 select-none"
      >
        {text}
      </div>
      <span
        className="mt-1.5 min-h-[14px] opacity-0 select-none text-[10px]"
        aria-hidden="true"
      >
        -
      </span>
    </div>
  );

  return (
    <main className="relative flex-1 flex flex-col items-center justify-center px-4 py-12 sm:py-16">
      <div className="w-full max-w-2xl mx-auto text-center">
        <p className="animate-reveal font-condensed uppercase tracking-[0.3em] text-xs sm:text-sm text-emerald-400 font-semibold mb-3">
          Room Volunteer Signup
        </p>

        <div className="animate-reveal-delay-1 relative inline-block mb-4">
          <h1 className="font-display uppercase text-[clamp(3rem,11vw,6rem)] leading-[0.92] tracking-[0.03em] text-[#F4F3EE] drop-shadow-[0_12px_36px_rgba(16,185,129,0.2)]">
            CSM VOLUNTEERS
          </h1>
          <div
            aria-hidden="true"
            className="mt-2.5 mx-auto h-[3px] w-28 sm:w-44 bg-gradient-to-r from-emerald-500 via-amber-400 to-emerald-400"
          />
        </div>

        <p className="animate-reveal-delay-2 font-condensed uppercase tracking-[0.16em] text-lg sm:text-2xl text-white/90 font-bold mt-6 mb-3">
          Enter your roll number
        </p>
        <p className="animate-reveal-delay-2 text-xs sm:text-sm text-[#989CB0] mb-8">
          <span className="font-mono text-white/80">1A</span>: 01–71 &nbsp;&bull;&nbsp;{' '}
          <span className="font-mono text-white/80">5A</span>: 01–06 &nbsp;&bull;&nbsp; You can change your room anytime
        </p>

        <form onSubmit={handleSubmit} className="animate-reveal-delay-3 flex flex-col items-center">
          <div
            role="group"
            aria-label="Roll Number Input 24VD_A66__"
            className="inline-flex items-start justify-center gap-1.5 sm:gap-2.5 p-3.5 sm:p-5 bg-[#0C0E14]/90 border border-white/15 panel-texture max-w-full"
          >
            {renderFixed('24VD')}
            {renderSlot(0)}
            {renderFixed('A66')}
            <div className="flex gap-1.5 sm:gap-2">
              {renderSlot(1)}
              {renderSlot(2)}
            </div>
          </div>

          <div className="min-h-[28px] mt-4 px-2 flex items-center justify-center">
            {serverError ? (
              <p role="alert" className="text-xs sm:text-sm text-red-400 font-medium">
                {serverError}
              </p>
            ) : validation.messages.length > 0 ? (
              <p role="alert" className="text-xs sm:text-sm text-red-400/95 font-medium">
                {validation.messages[0]}
              </p>
            ) : validation.isValid ? (
              <p className="text-xs sm:text-sm text-emerald-400 font-mono">
                Ready: {validation.rollNumber} ({validation.sectionLabel})
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={!validation.isValid || isChecking}
            className={[
              'comic-cta mt-4 inline-flex items-center justify-center gap-3 px-9 sm:px-12 py-4',
              'font-display uppercase tracking-[0.12em] text-xl sm:text-2xl',
              'border-[1.5px] rounded-[2px]',
              validation.isValid && !isChecking
                ? 'bg-[#F4F3EE] text-[#08090D] border-[#F4F3EE] cursor-pointer hover:bg-emerald-400 hover:border-emerald-400'
                : 'bg-white/[0.06] text-white/30 border-white/15 cursor-not-allowed shadow-none',
            ].join(' ')}
          >
            {isChecking ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>CHECKING</span>
              </>
            ) : (
              <>
                <span>CONTINUE</span>
                <ArrowRight className="w-5 h-5 stroke-[2.5]" />
              </>
            )}
          </button>

          <p className="mt-8 font-condensed uppercase tracking-[0.22em] text-xs sm:text-sm text-white/55 font-semibold">
            ORGANIZED BY <span className="text-emerald-satin font-bold">CSE(AI&amp;ML)</span> BRANCH
          </p>
        </form>
      </div>
    </main>
  );
}
