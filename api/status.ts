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
    if (!rollNumber) {
      return res.status(400).json({
        error: 'MISSING_ROLL_NUMBER',
        message: 'Roll number is required.',
      });
    }

    if (!isValidRollNumber(rollNumber)) {
      return res.status(400).json({
        error: 'INVALID_ROLL_NUMBER',
        message:
          'Invalid roll number. Use 24VD1A6601–24VD1A6671 or 24VD5A6601–24VD5A6606.',
      });
    }

    const supabase = getSupabaseAdmin();

    const [{ data, error }, summary] = await Promise.all([
      supabase
        .from('room_volunteers')
        .select('room_number, created_at, updated_at')
        .eq('roll_number', rollNumber)
        .maybeSingle(),
      fetchRoomSummary(supabase),
    ]);

    if (error) {
      console.error('[status] Supabase query failed:', error);
      return res.status(500).json({
        error: 'DATABASE_ERROR',
        message: 'Unable to check your volunteer status right now. Please try again.',
      });
    }

    if (!data) {
      return res.status(200).json({
        hasJoined: false,
        rollNumber,
        summary,
      });
    }

    if (!isValidRoomNumber(data.room_number)) {
      return res.status(500).json({
        error: 'DATA_INTEGRITY_ERROR',
        message: 'Stored room choice is invalid.',
      });
    }

    return res.status(200).json({
      hasJoined: true,
      rollNumber,
      roomNumber: data.room_number,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      summary,
    });
  } catch (err) {
    console.error('[status] Unexpected error:', err);
    return res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Something went wrong on the server. Please try again.',
    });
  }
}
