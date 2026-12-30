export interface RoomSummary {
  totalVolunteers: number;
  counts: Record<string, number>;
  updatedAt: string;
}

export interface StatusResponse {
  hasJoined: boolean;
  rollNumber: string;
  roomNumber?: number;
  createdAt?: string;
  updatedAt?: string;
  summary: RoomSummary;
}

export interface VolunteerResponse {
  status: 'joined' | 'updated' | 'unchanged';
  rollNumber: string;
  roomNumber: number;
  previousRoom: number | null;
  createdAt: string;
  updatedAt: string;
  summary: RoomSummary;
}

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      typeof data.message === 'string' ? data.message : 'Request failed. Please try again.';
    const code = typeof data.error === 'string' ? data.error : 'UNKNOWN_ERROR';
    throw new ApiError(message, code, res.status);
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

export async function saveVolunteerRoom(
  rollNumber: string,
  roomNumber: number
): Promise<VolunteerResponse> {
  const res = await fetch('/api/volunteer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rollNumber, roomNumber }),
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
