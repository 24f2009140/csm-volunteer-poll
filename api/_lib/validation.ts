export const ROOM_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
export type RoomNumber = (typeof ROOM_NUMBERS)[number];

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

export interface RoomSummary {
  totalVolunteers: number;
  counts: Record<string, number>;
  updatedAt: string;
}

export function buildRoomSummary(countsMap: Record<number, number>): RoomSummary {
  const counts: Record<string, number> = {};
  let totalVolunteers = 0;

  for (const room of ROOM_NUMBERS) {
    const value = countsMap[room] ?? 0;
    counts[String(room)] = value;
    totalVolunteers += value;
  }

  return {
    totalVolunteers,
    counts,
    updatedAt: new Date().toISOString(),
  };
}
