import { supabase, supabaseConfigured } from '../lib/supabase.js';

export async function listSessions() {
  if (!supabaseConfigured || !supabase) {
    return { ok: false, code: 'BACKEND_NOT_CONFIGURED', sessions: [] };
  }
  const { data, error } = await supabase.rpc('list_spinning_sessions');
  if (error) return { ok: false, code: 'BACKEND_ERROR', sessions: [], error };
  return { ok: true, sessions: Array.isArray(data) ? data : [] };
}

export async function getAvailability(sessionId) {
  if (!supabaseConfigured || !supabase) {
    return { ok: false, code: 'BACKEND_NOT_CONFIGURED', data: null };
  }
  const { data, error } = await supabase.rpc('get_spinning_session_availability', {
    p_session_id: sessionId,
  });
  if (error) return { ok: false, code: 'BACKEND_ERROR', data: null, error };
  const row = Array.isArray(data) ? data[0] : null;
  if (!row) return { ok: false, code: 'SESSION_UNAVAILABLE', data: null };
  return { ok: true, data: row };
}

export async function bookBike({ sessionId, bikeNumber, firstName, lastName }) {
  if (!supabaseConfigured || !supabase) {
    return { ok: false, code: 'BACKEND_NOT_CONFIGURED' };
  }
  const { data, error } = await supabase.rpc('book_spinning_bike', {
    p_session_id: sessionId,
    p_bike_number: bikeNumber,
    p_first_name: firstName,
    p_last_name: lastName,
  });
  if (error) {
    return { ok: false, code: 'BACKEND_ERROR', error };
  }
  const row = Array.isArray(data) ? data[0] : null;
  if (!row) return { ok: false, code: 'NO_RESULT' };
  if (!row.success) return { ok: false, code: row.code || 'BOOKING_FAILED' };
  return {
    ok: true,
    code: 'RESERVED',
    reservationId: row.reservation_id,
    sessionId: row.session_id,
    bikeNumber: row.bike_number,
  };
}

export async function cancelBike({ reservationId, token }) {
  if (!supabaseConfigured || !supabase) {
    return { ok: false, code: 'BACKEND_NOT_CONFIGURED' };
  }
  const { data, error } = await supabase.rpc('cancel_spinning_reservation', {
    p_reservation_id: reservationId,
    p_cancellation_token_hash: token,
  });
  if (error) {
    return { ok: false, code: 'BACKEND_ERROR', error };
  }
  const row = Array.isArray(data) ? data[0] : null;
  if (!row) return { ok: false, code: 'NO_RESULT' };
  if (!row.success) return { ok: false, code: row.code || 'CANCELLATION_ERROR' };
  return {
    ok: true,
    code: 'CANCELLED',
    reservationId: row.reservation_id,
    sessionId: row.session_id,
  };
}

export async function changeBike({ reservationId, token, newBike }) {
  if (!supabaseConfigured || !supabase) {
    return { ok: false, code: 'BACKEND_NOT_CONFIGURED' };
  }
  const { data, error } = await supabase.rpc('change_spinning_reservation_bike', {
    p_reservation_id: reservationId,
    p_cancellation_token_hash: token,
    p_new_bike_number: newBike,
  });
  if (error) {
    return { ok: false, code: 'BACKEND_ERROR', error };
  }
  const row = Array.isArray(data) ? data[0] : null;
  if (!row) return { ok: false, code: 'NO_RESULT' };
  if (!row.ok) return { ok: false, code: row.error || 'CHANGE_BIKE_FAILED' };
  return {
    ok: true,
    code: 'CHANGED',
    reservationId: row.reservation_id,
    sessionId: row.session_id,
    newBike: row.new_bike,
    message: row.message,
  };
}
