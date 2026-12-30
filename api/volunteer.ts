import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchRoomSummary, getSupabaseAdmin } from './_lib/supabase.js';
import {
  isValidRollNumber,
  MAX_VOLUNTEERS_PER_OPTION,
  normalizeRollNumber,
  normalizeRoomSelections,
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

    // Support both roomNumbers: number[] (multi-select) and legacy single roomNumber
    const rawRooms =
      Array.isArray(body.roomNumbers)
        ? body.roomNumbers
        : body.roomNumber !== undefined && body.roomNumber !== null
          ? [body.roomNumber]
          : null;

    if (!rollNumber || rawRooms === null) {
      return res.status(400).json({
        error: 'MISSING_FIELDS',
        message: 'rollNumber and roomNumbers are required.',
      });
    }

    if (!isValidRollNumber(rollNumber)) {
      return res.status(400).json({
        error: 'INVALID_ROLL_NUMBER',
        message:
          'Invalid roll number. Use 24VD1A6601–24VD1A6671 or 24VD5A6601–24VD5A6606.',
      });
    }

    const roomNumbers = normalizeRoomSelections(rawRooms);
    if (!roomNumbers) {
      return res.status(400).json({
        error: 'INVALID_ROOM_NUMBER',
        message: 'Selections must be valid options between 1 and 11.',
      });
    }

    const supabase = getSupabaseAdmin();

    // Check previous selections so we can return a clear status
    const { data: existingRows, error: lookupError } = await supabase
      .from('room_volunteers')
      .select('room_number')
      .eq('roll_number', rollNumber)
      .order('room_number', { ascending: true });

    if (lookupError) {
      console.error('[volunteer] Lookup failed:', lookupError);
      return res.status(500).json({
        error: 'DATABASE_ERROR',
        message: 'Could not verify existing selections. Please try again.',
      });
    }

    const previousRooms = (existingRows ?? []).map((r) => Number(r.room_number));

    // Atomic RPC enforcing max 7 volunteers per option with an advisory lock
    const { error: rpcError } = await supabase.rpc('set_volunteer_choices', {
      p_roll_number: rollNumber,
      p_room_numbers: roomNumbers,
    });

    if (rpcError) {
      const msg = rpcError.message || '';
      const fullMatch = msg.match(/OPTION_FULL:(\d+)/);
      if (fullMatch) {
        const fullRoom = Number(fullMatch[1]);
        const summary = await fetchRoomSummary(supabase);
        return res.status(409).json({
          error: 'OPTION_FULL',
          fullRoom,
          message: `That option just reached the limit of ${MAX_VOLUNTEERS_PER_OPTION} volunteers. Please pick another option.`,
          summary,
        });
      }

      console.error('[volunteer] set_volunteer_choices RPC failed:', rpcError);
      return res.status(500).json({
        error: 'SAVE_FAILED',
        message: 'Could not save your volunteer selections. Please try again.',
      });
    }

    const summary = await fetchRoomSummary(supabase);
    const sameAsBefore =
      previousRooms.length === roomNumbers.length &&
      previousRooms.every((r, idx) => r === roomNumbers[idx]);

    return res.status(previousRooms.length === 0 ? 201 : 200).json({
      status:
        previousRooms.length === 0
          ? 'joined'
          : sameAsBefore
            ? 'unchanged'
            : 'updated',
      rollNumber,
      selectedRooms: roomNumbers,
      previousRooms,
      summary,
    });
  } catch (err) {
    console.error('[volunteer] Unexpected error:', err);
    return res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Unexpected server error while recording your choices.',
    });
  }
}
