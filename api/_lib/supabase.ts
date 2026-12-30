import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  buildRoomSummaryFromRows,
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
  const { data, error } = await supabase
    .from('room_volunteers')
    .select('roll_number, room_number')
    .order('roll_number', { ascending: true });

  if (error) throw error;

  const rows = (data ?? []) as Array<{
    roll_number: string;
    room_number: number;
  }>;

  return buildRoomSummaryFromRows(rows);
}
