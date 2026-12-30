export const ALLOWED_SECTIONS = ['1', '5'] as const;

/**
 * Fixed format: 24VD_A66__
 * - Section 1 (1A): roll numbers 01 to 71
 * - Section 5 (5A): roll numbers 01 to 06
 */
export const ROLL_NUMBER_REGEX =
  /^24VD(?:1A66(?:0[1-9]|[1-6][0-9]|7[01])|5A660[1-6])$/;

/**
 * Editable digit indices (3 editable boxes total):
 * [fixed: 24VD]
 * 0 -> S  (1 for 1A, 5 for 5A)
 * [fixed: A66]
 * 1 -> N1 (first digit of roll number)
 * 2 -> N2 (second digit of roll number)
 */
export type RollDigits = [string, string, string];

export const EMPTY_DIGITS: RollDigits = ['', '', ''];

export function buildRollNumber(digits: RollDigits): string {
  const [s, n1, n2] = digits;
  return `24VD${s}A66${n1}${n2}`.toUpperCase();
}

export function normalizeRollInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^0-9A-Z]/g, '');
}

export function parsePastedRoll(raw: string): RollDigits | null {
  const cleaned = normalizeRollInput(raw);

  // Full 10-char roll like 24VD1A6605 or 24VD5A6603
  if (
    cleaned.length === 10 &&
    cleaned.startsWith('24VD') &&
    cleaned.slice(5, 8) === 'A66'
  ) {
    const extracted = [cleaned[4], cleaned[8], cleaned[9]];
    if (extracted.every((ch) => /^[0-9]$/.test(ch))) {
      return extracted as RollDigits;
    }
  }

  // Digits-only paste (up to 3 digits like 105 or 503)
  const onlyDigits = cleaned.replace(/\D/g, '');
  if (onlyDigits.length > 0 && onlyDigits.length <= 3) {
    const next: RollDigits = ['', '', ''];
    for (let i = 0; i < onlyDigits.length; i++) {
      next[i] = onlyDigits[i];
    }
    return next;
  }

  return null;
}

export interface SlotValidation {
  invalidSlots: [boolean, boolean, boolean];
  messages: string[];
  isComplete: boolean;
  isValid: boolean;
  rollNumber: string;
  sectionLabel: string | null;
}

export function validateRollDigits(digits: RollDigits): SlotValidation {
  const [s, n1, n2] = digits;
  const invalidSlots: [boolean, boolean, boolean] = [false, false, false];
  const messages: string[] = [];

  if (s !== '' && !ALLOWED_SECTIONS.includes(s as (typeof ALLOWED_SECTIONS)[number])) {
    invalidSlots[0] = true;
    messages.push('First blank must be 1 (1A) or 5 (5A).');
  }

  const isFiveA = s === '5';
  const maxTail = isFiveA ? 6 : 71;
  const rangeLabel = isFiveA ? '01–06' : '01–71';

  if (n1 !== '') {
    if (isFiveA && n1 !== '0') {
      invalidSlots[1] = true;
      messages.push('For 5A, roll number must be between 01 and 06.');
    } else if (!isFiveA && !/^[0-7]$/.test(n1)) {
      invalidSlots[1] = true;
      messages.push(`For ${s === '1' ? '1A' : '1A'}, roll number must be between ${rangeLabel}.`);
    }
  }

  if (n2 !== '') {
    if (!/^[0-9]$/.test(n2)) {
      invalidSlots[2] = true;
      messages.push(`Roll number must be between ${rangeLabel}.`);
    } else if (n1 !== '') {
      const tail = Number(`${n1}${n2}`);
      if (tail < 1 || tail > maxTail) {
        invalidSlots[2] = true;
        messages.push(
          isFiveA
            ? 'For 5A, roll number must be between 01 and 06.'
            : 'For 1A, roll number must be between 01 and 71.'
        );
      }
    }
  }

  const isComplete = digits.every((d) => d.length === 1);
  const rollNumber = buildRollNumber(digits);
  const hasAnyInvalid = invalidSlots.some(Boolean);
  const isValid = isComplete && !hasAnyInvalid && ROLL_NUMBER_REGEX.test(rollNumber);
  const sectionLabel = s === '1' ? '1A' : s === '5' ? '5A' : null;

  return {
    invalidSlots,
    messages,
    isComplete,
    isValid,
    rollNumber,
    sectionLabel,
  };
}
