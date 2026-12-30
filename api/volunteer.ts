import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchRoomSummary, getSupabaseAdmin } from './_lib/supabase.js';
import {
  isValidRollNumber,
  isValidRoomNumber,
  normalizeRollNumber,
} from './_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
  }

  try {
    const body =
      typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body ?? {});

    const rollNumber = normalizeRollNumber(body.rollNumber);
    const roomNumber = Number(body.roomNumber);

    if (!rollNumber || body.roomNumber === undefined || body.roomNumber === null) {
      return res.status(400).json({
        error: 'MISSING_FIELDS',
        message: 'Both rollNumber and roomNumber are required.',
      });
    }

    if (!isValidRollNumber(rollNumber)) {
      return res.status(400).json({
        error: 'INVALID_ROLL_NUMBER',
        message:
          'Invalid roll number. Use 24VD1A6601–24VD1A6671 or 24VD5A6601–24VD5A6606.',
      });
    }

    if (!isValidRoomNumber(roomNumber)) {
      return res.status(400).json({
        error: 'INVALID_ROOM_NUMBER',
        message: 'Selection must be a valid room or team option (1–11).',
      });
    }

    const supabase = getSupabaseAdmin();

    // Check existing record so we can tell the UI whether this was a new join or a room change
    const { data: existing, error: lookupError } = await supabase
      .from('room_volunteers')
      .select('room_number')
      .eq('roll_number', rollNumber)
      .maybeSingle();

    if (lookupError) {
      console.error('[volunteer] Lookup failed:', lookupError);
      return res.status(500).json({
        error: 'DATABASE_ERROR',
        message: 'Could not verify existing record. Please try again.',
      });
    }

    const previousRoom = existing?.room_number ?? null;

    // Atomic upsert: allows first-time join AND changing room choice later
    const { data: saved, error: upsertError } = await supabase
      .from('room_volunteers')
      .upsert(
        {
          roll_number: rollNumber,
          room_number: roomNumber,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'roll_number' }
      )
      .select('roll_number, room_number, created_at, updated_at')
      .single();

    if (upsertError || !saved) {
      console.error('[volunteer] Upsert failed:', upsertError);
      return res.status(500).json({
        error: 'SAVE_FAILED',
        message: 'Could not record your volunteer room. Please try again.',
      });
    }

    const summary = await fetchRoomSummary(supabase);

    return res.status(existing ? 200 : 201).json({
      status: existing ? (previousRoom === roomNumber ? 'unchanged' : 'updated') : 'joined',
      rollNumber: saved.roll_number,
      roomNumber: saved.room_number,
      previousRoom,
      createdAt: saved.created_at,
      updatedAt: saved.updated_at,
      summary,
    });
  } catch (err) {
    console.error('[volunteer] Unexpected error:', err);
    return res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Unexpected server error while recording your choice.',
    });
  }
}
