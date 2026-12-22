import { supabase, supabaseConfigured } from '../lib/supabase.js';

const CANCEL_CODE_MAP = {
  INVALID_ID: 'RESERVATION_NOT_FOUND',
  RESERVATION_NOT_FOUND: 'RESERVATION_NOT_FOUND',
  INVALID_TOKEN: 'CANCELLATION_INVALID_TOKEN',
  NO_TOKEN: 'CANCELLATION_INVALID_TOKEN',
  TOKEN_MISMATCH: 'CANCELLATION_INVALID_TOKEN',
  SESSION_ENDED: 'CANCELLATION_SESSION_ENDED',
  ALREADY_CANCELLED: 'ALREADY_CANCELLED',
};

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
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return { ok: false, code: 'NO_RESULT' };
  if (!row.success) {
    return {
      ok: false,
      code: row.code || 'BOOKING_FAILED',
      existingBike: row.code === 'ALREADY_RESERVED' ? row.bike_number : null,
    };
  }
  return {
    ok: true,
    code: 'RESERVED',
    reservationId: row.reservation_id,
    sessionId: row.session_id,
    bikeNumber: row.bike_number,
    cancellationToken: row.cancellation_token,
  };
}

export async function cancelBike({ reservationId, token }) {
  if (!supabaseConfigured || !supabase) {
    return { ok: false, code: 'BACKEND_NOT_CONFIGURED' };
  }
  const { data, error } = await supabase.rpc('cancel_spinning_reservation', {
    p_reservation_id: reservationId,
    p_token: token,
  });
  if (error) {
    return { ok: false, code: 'BACKEND_ERROR', error };
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return { ok: false, code: 'NO_RESULT' };
  if (!row.success) {
    return {
      ok: false,
      code: CANCEL_CODE_MAP[row.code] || 'CANCELLATION_ERROR',
      message: row.message,
    };
  }
  return {
    ok: true,
    code: 'CANCELLED',
    message: row.message,
  };
}

export async function changeBike({ reservationId, token, newBike }) {
  if (!supabaseConfigured || !supabase) {
    return { ok: false, code: 'BACKEND_NOT_CONFIGURED' };
  }
  const { data, error } = await supabase.rpc('change_spinning_reservation_bike', {
    p_reservation_id: reservationId,
    p_cancellation_token: token,
    p_new_bike_number: newBike,
  });
  if (error) {
    return { ok: false, code: 'BACKEND_ERROR', error };
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return { ok: false, code: 'NO_RESULT' };
  if (!row.ok) {
    return {
      ok: false,
      code: row.code || 'CHANGE_BIKE_FAILED',
      message: row.error || row.message || '',
    };
  }
  return {
    ok: true,
    code: 'CHANGED',
    reservationId: row.reservation_id,
    sessionId: row.session_id,
    oldBike: row.old_bike,
    newBike: row.new_bike,
    message: row.message,
  };
}

export async function getReservation({ reservationId, token }) {
  if (!supabaseConfigured || !supabase) {
    return { ok: false, code: 'BACKEND_NOT_CONFIGURED' };
  }
  const { data, error } = await supabase.rpc('get_spinning_reservation', {
    p_reservation_id: reservationId,
    p_cancellation_token: token,
  });
  if (error) {
    return { ok: false, code: 'BACKEND_ERROR', error };
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return { ok: false, code: 'NO_RESULT' };
  if (!row.ok) {
    return {
      ok: false,
      code: row.code || 'RESERVATION_NOT_FOUND',
      message: row.error || '',
    };
  }
  return { ok: true, reservation: row };
}
