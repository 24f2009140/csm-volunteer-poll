import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchRoomSummary, getSupabaseAdmin } from './_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use GET.' });
  }

  try {
    const supabase = getSupabaseAdmin();
    const summary = await fetchRoomSummary(supabase);
    return res.status(200).json(summary);
  } catch (err) {
    console.error('[rooms] Unexpected error:', err);
    return res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to load room volunteer counts.',
    });
  }
}
