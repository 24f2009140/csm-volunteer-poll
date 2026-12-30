import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  buildRoomSummary,
  ROOM_NUMBERS,
  type RoomSummary,
} from './validation.js';

let cachedClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL;

  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      'Server misconfiguration: set SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY).'
    );
  }

  cachedClient = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedClient;
}

export async function fetchRoomSummary(supabase: SupabaseClient): Promise<RoomSummary> {
  const counts: Record<number, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    7: 0,
    8: 0,
    9: 0,
    10: 0,
    11: 0,
  };

  // Prefer the dedicated SQL aggregate RPC function when present
  const { data: rpcData, error: rpcError } = await supabase.rpc(
    'get_room_volunteer_counts'
  );

  if (!rpcError && Array.isArray(rpcData)) {
    for (const row of rpcData as Array<{
      room_number: number | string;
      volunteer_count: number | string;
    }>) {
      const room = Number(row.room_number);
      if (room >= 1 && room <= 11) {
        counts[room] = Number(row.volunteer_count) || 0;
      }
    }
    return buildRoomSummary(counts);
  }

  // Fallback: parallel exact head counts per room (zero roll numbers exposed)
  const results = await Promise.all(
    ROOM_NUMBERS.map(async (room) => {
      const { count, error } = await supabase
        .from('room_volunteers')
        .select('id', { count: 'exact', head: true })
        .eq('room_number', room);

      if (error) throw error;
      return { room, count: count ?? 0 };
    })
  );

  for (const item of results) {
    counts[item.room] = item.count;
  }

  return buildRoomSummary(counts);
}
