export const ROOM_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
export type RoomNumber = (typeof ROOM_NUMBERS)[number];
export const MAX_VOLUNTEERS_PER_OPTION = 7;

/**
 * Fixed format: 24VD_A66__
 * - Section 1 (1A): roll numbers 01 to 71
 * - Section 5 (5A): roll numbers 01 to 06
 */
export const ROLL_NUMBER_REGEX =
  /^24VD(?:1A66(?:0[1-9]|[1-6][0-9]|7[01])|5A660[1-6])$/;

export function normalizeRollNumber(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidRollNumber(roll: string): boolean {
  return ROLL_NUMBER_REGEX.test(roll);
}

export function isValidRoomNumber(value: unknown): value is RoomNumber {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 11
  );
}

export function normalizeRoomSelections(input: unknown): number[] | null {
  if (!Array.isArray(input)) return null;
  const unique = new Set<number>();
  for (const item of input) {
    const num = Number(item);
    if (!isValidRoomNumber(num)) return null;
    unique.add(num);
  }
  return Array.from(unique).sort((a, b) => a - b);
}

/**
 * Display only the last two digits (e.g. 24VD1A6607 -> "07").
 * Suffix "(5A)" for lateral entry so 24VD5A6603 never collides with 24VD1A6603.
 */
export function formatShortRoll(rollNumber: string): string {
  const tail = rollNumber.slice(-2);
  if (rollNumber.startsWith('24VD5A66')) {
    return `${tail} (5A)`;
  }
  return tail;
}

export interface RoomSummary {
  totalVolunteers: number;
  totalSelections: number;
  maxPerOption: number;
  counts: Record<string, number>;
  members: Record<string, string[]>;
  updatedAt: string;
}

export function buildRoomSummaryFromRows(
  rows: Array<{ roll_number: string; room_number: number }>
): RoomSummary {
  const counts: Record<string, number> = {};
  const rawMembers: Record<string, string[]> = {};
  const uniqueRolls = new Set<string>();

  for (const room of ROOM_NUMBERS) {
    const key = String(room);
    counts[key] = 0;
    rawMembers[key] = [];
  }

  for (const row of rows) {
    const key = String(row.room_number);
    if (!(key in counts)) continue;
    counts[key] += 1;
    rawMembers[key].push(row.roll_number);
    uniqueRolls.add(row.roll_number);
  }

  const members: Record<string, string[]> = {};
  for (const room of ROOM_NUMBERS) {
    const key = String(room);
    members[key] = rawMembers[key]
      .sort((a, b) => a.localeCompare(b))
      .map(formatShortRoll);
  }

  return {
    totalVolunteers: uniqueRolls.size,
    totalSelections: rows.length,
    maxPerOption: MAX_VOLUNTEERS_PER_OPTION,
    counts,
    members,
    updatedAt: new Date().toISOString(),
  };
}
