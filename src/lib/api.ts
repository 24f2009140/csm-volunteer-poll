export interface RoomSummary {
  totalVolunteers: number;
  totalSelections: number;
  maxPerOption: number;
  counts: Record<string, number>;
  members: Record<string, string[]>;
  updatedAt: string;
}

export interface StatusResponse {
  hasJoined: boolean;
  rollNumber: string;
  selectedRooms: number[];
  summary: RoomSummary;
}

export interface VolunteerResponse {
  status: 'joined' | 'updated' | 'unchanged';
  rollNumber: string;
  selectedRooms: number[];
  previousRooms: number[];
  summary: RoomSummary;
}

export class ApiError extends Error {
  code: string;
  status: number;
  summary?: RoomSummary;

  constructor(message: string, code: string, status: number, summary?: RoomSummary) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.summary = summary;
  }
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      typeof data.message === 'string' ? data.message : 'Request failed. Please try again.';
    const code = typeof data.error === 'string' ? data.error : 'UNKNOWN_ERROR';
    const summary = data.summary as RoomSummary | undefined;
    throw new ApiError(message, code, res.status, summary);
  }
  return data as T;
}

export async function checkVolunteerStatus(rollNumber: string): Promise<StatusResponse> {
  const res = await fetch('/api/status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rollNumber }),
  });
  return parseJson<StatusResponse>(res);
}

export async function saveVolunteerRooms(
  rollNumber: string,
  roomNumbers: number[]
): Promise<VolunteerResponse> {
  const res = await fetch('/api/volunteer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rollNumber, roomNumbers }),
  });
  return parseJson<VolunteerResponse>(res);
}

export async function fetchRoomCounts(): Promise<RoomSummary> {
  const res = await fetch('/api/rooms', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  return parseJson<RoomSummary>(res);
}
