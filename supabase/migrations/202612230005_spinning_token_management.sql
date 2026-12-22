-- Spinning — token-based booking, cancellation, bike change, and one active bike per visitor.
-- Also fixes session availability/count queries so cancelled reservations free their bike.

-- 1. Booking RPC: returns the plaintext cancellation token once, stores only its SHA-256 hash,
--    and rejects a second active reservation for the same visitor (name) in the same session.
DROP FUNCTION IF EXISTS public.book_spinning_bike(UUID, INTEGER, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.book_spinning_bike(
  p_session_id UUID,
  p_bike_number INTEGER,
  p_first_name TEXT,
  p_last_name TEXT
)
RETURNS TABLE (
  success BOOLEAN,
  code TEXT,
  reservation_id UUID,
  session_id UUID,
  bike_number INTEGER,
  cancellation_token TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
SET statement_timeout = '5s'
AS $$
DECLARE
  v_session public.spinning_sessions%rowtype;
  v_reservation_id UUID;
  v_first_name TEXT := btrim(COALESCE(p_first_name, ''));
  v_last_name TEXT := btrim(COALESCE(p_last_name, ''));
  v_token TEXT;
  v_token_hash TEXT;
  v_existing_bike INTEGER;
BEGIN
  IF p_session_id IS NULL THEN
    RETURN QUERY SELECT false, 'INVALID_SESSION', NULL::UUID, NULL::UUID, NULL::INTEGER, NULL::TEXT;
    RETURN;
  END IF;

  IF p_bike_number IS NULL OR p_bike_number < 1 OR p_bike_number > 9 THEN
    RETURN QUERY SELECT false, 'INVALID_BIKE', NULL::UUID, p_session_id, p_bike_number, NULL::TEXT;
    RETURN;
  END IF;

  IF v_first_name = '' OR char_length(v_first_name) > 80 THEN
    RETURN QUERY SELECT false, 'INVALID_FIRST_NAME', NULL::UUID, p_session_id, p_bike_number, NULL::TEXT;
    RETURN;
  END IF;

  IF v_last_name = '' OR char_length(v_last_name) > 80 THEN
    RETURN QUERY SELECT false, 'INVALID_LAST_NAME', NULL::UUID, p_session_id, p_bike_number, NULL::TEXT;
    RETURN;
  END IF;

  SELECT s.* INTO v_session
  FROM public.spinning_sessions s
  WHERE s.id = p_session_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'SESSION_NOT_FOUND', NULL::UUID, p_session_id, p_bike_number, NULL::TEXT;
    RETURN;
  END IF;

  IF v_session.status <> 'scheduled' THEN
    RETURN QUERY SELECT false, 'SESSION_CLOSED', NULL::UUID, p_session_id, p_bike_number, NULL::TEXT;
    RETURN;
  END IF;

  IF v_session.ends_at <= now() OR v_session.starts_at <= now() THEN
    RETURN QUERY SELECT false, 'SESSION_EXPIRED', NULL::UUID, p_session_id, p_bike_number, NULL::TEXT;
    RETURN;
  END IF;

  IF v_session.booking_closes_at IS NOT NULL AND v_session.booking_closes_at <= now() THEN
    RETURN QUERY SELECT false, 'BOOKING_CLOSED', NULL::UUID, p_session_id, p_bike_number, NULL::TEXT;
    RETURN;
  END IF;

  -- One active bike per visitor (same name, same session)
  SELECT r.bike_number INTO v_existing_bike
  FROM public.spinning_reservations r
  WHERE r.session_id = p_session_id
    AND r.cancelled_at IS NULL
    AND lower(btrim(r.first_name)) = lower(v_first_name)
    AND lower(btrim(r.last_name)) = lower(v_last_name)
  ORDER BY r.created_at
  LIMIT 1;

  IF FOUND THEN
    RETURN QUERY SELECT false, 'ALREADY_RESERVED', NULL::UUID, p_session_id, v_existing_bike, NULL::TEXT;
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.spinning_reservations r
    WHERE r.session_id = p_session_id
      AND r.bike_number = p_bike_number
      AND r.cancelled_at IS NULL
  ) THEN
    RETURN QUERY SELECT false, 'BIKE_RESERVED', NULL::UUID, p_session_id, p_bike_number, NULL::TEXT;
    RETURN;
  END IF;

  v_token := encode(gen_random_bytes(16), 'hex');
  v_token_hash := encode(digest(v_token, 'sha256'), 'hex');

  BEGIN
    INSERT INTO public.spinning_reservations
      (session_id, bike_number, first_name, last_name, cancellation_token)
    VALUES
      (p_session_id, p_bike_number, v_first_name, v_last_name, v_token_hash)
    RETURNING id INTO v_reservation_id;
  EXCEPTION WHEN unique_violation THEN
    RETURN QUERY SELECT false, 'BIKE_RESERVED', NULL::UUID, p_session_id, p_bike_number, NULL::TEXT;
    RETURN;
  END;

  RETURN QUERY SELECT true, 'RESERVED', v_reservation_id, p_session_id, p_bike_number, v_token;
END;
$$;

REVOKE ALL ON FUNCTION public.book_spinning_bike(UUID, INTEGER, TEXT, TEXT) FROM public;
GRANT EXECUTE ON FUNCTION public.book_spinning_bike(UUID, INTEGER, TEXT, TEXT) TO anon, authenticated;

-- 2. Cancellation RPC: validates hashed token, only before session start, blocks double cancel.
CREATE OR REPLACE FUNCTION public.cancel_spinning_reservation(p_reservation_id UUID, p_token TEXT)
RETURNS TABLE(success BOOLEAN, code TEXT, message TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_reservation public.spinning_reservations%rowtype;
  v_session public.spinning_sessions%rowtype;
BEGIN
  IF p_reservation_id IS NULL THEN
    RETURN QUERY SELECT false, 'INVALID_ID', 'Référence de réservation requise.';
    RETURN;
  END IF;

  IF p_token IS NULL OR btrim(p_token) = '' THEN
    RETURN QUERY SELECT false, 'INVALID_TOKEN', 'Code d’annulation requis.';
    RETURN;
  END IF;

  SELECT s.* INTO v_reservation
  FROM public.spinning_reservations s
  WHERE s.id = p_reservation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'RESERVATION_NOT_FOUND', 'Réservation introuvable. Vérifie ta référence.';
    RETURN;
  END IF;

  IF v_reservation.cancellation_token IS NULL
     OR v_reservation.cancellation_token <> encode(digest(btrim(p_token), 'sha256'), 'hex') THEN
    RETURN QUERY SELECT false, 'TOKEN_MISMATCH', 'Code d’annulation invalide.';
    RETURN;
  END IF;

  IF v_reservation.cancelled_at IS NOT NULL THEN
    RETURN QUERY SELECT false, 'ALREADY_CANCELLED', 'Cette réservation a déjà été annulée.';
    RETURN;
  END IF;

  SELECT s.* INTO v_session
  FROM public.spinning_sessions s
  WHERE s.id = v_reservation.session_id;

  IF v_session.starts_at <= now() OR v_session.status <> 'scheduled' THEN
    RETURN QUERY SELECT false, 'SESSION_ENDED', 'Cette séance a déjà commencé ou n’est plus ouverte, l’annulation n’est plus possible.';
    RETURN;
  END IF;

  UPDATE public.spinning_reservations
  SET cancelled_at = now()
  WHERE id = p_reservation_id AND cancelled_at IS NULL;

  RETURN QUERY SELECT true, 'SUCCESS', 'Ta réservation a été annulée.';
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_spinning_reservation(UUID, TEXT) FROM public;
GRANT EXECUTE ON FUNCTION public.cancel_spinning_reservation(UUID, TEXT) TO anon, authenticated;

-- 3. Retrieve a reservation using its reference + cancellation code (manage flow after reload).
CREATE OR REPLACE FUNCTION public.get_spinning_reservation(
  p_reservation_id UUID,
  p_cancellation_token TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_reservation public.spinning_reservations%rowtype;
  v_session public.spinning_sessions%rowtype;
BEGIN
  IF p_reservation_id IS NULL OR p_cancellation_token IS NULL OR btrim(p_cancellation_token) = '' THEN
    RETURN json_build_object('ok', false, 'code', 'INVALID_INPUT', 'error', 'Référence et code d’annulation requis.');
  END IF;

  SELECT s.* INTO v_reservation
  FROM public.spinning_reservations s
  WHERE s.id = p_reservation_id;

  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'code', 'RESERVATION_NOT_FOUND', 'error', 'Réservation introuvable. Vérifie ta référence et ton code.');
  END IF;

  IF v_reservation.cancellation_token IS NULL
     OR v_reservation.cancellation_token <> encode(digest(btrim(p_cancellation_token), 'sha256'), 'hex') THEN
    RETURN json_build_object('ok', false, 'code', 'INVALID_TOKEN', 'error', 'Référence ou code d’annulation invalide.');
  END IF;

  IF v_reservation.cancelled_at IS NOT NULL THEN
    RETURN json_build_object('ok', false, 'code', 'ALREADY_CANCELLED', 'error', 'Cette réservation a été annulée.');
  END IF;

  SELECT s.* INTO v_session
  FROM public.spinning_sessions s
  WHERE s.id = v_reservation.session_id;

  RETURN json_build_object(
    'ok', true,
    'reservation_id', v_reservation.id,
    'session_id', v_reservation.session_id,
    'starts_at', v_session.starts_at,
    'ends_at', v_session.ends_at,
    'first_name', v_reservation.first_name,
    'last_name', v_reservation.last_name,
    'bike_number', v_reservation.bike_number,
    'can_manage', (v_session.status = 'scheduled' AND v_session.starts_at > now())
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_spinning_reservation(UUID, TEXT) FROM public;
GRANT EXECUTE ON FUNCTION public.get_spinning_reservation(UUID, TEXT) TO anon, authenticated;

-- 4. Availability & session list must ignore cancelled reservations so freed bikes can be rebooked.
CREATE OR REPLACE FUNCTION public.get_spinning_session_availability(p_session_id UUID)
RETURNS TABLE(id UUID, starts_at TIMESTAMPTZ, ends_at TIMESTAMPTZ, status TEXT, reserved_bike_numbers INTEGER[], available_bike_numbers INTEGER[], available_bikes INTEGER)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH chosen AS (
    SELECT s.*
    FROM public.spinning_sessions s
    WHERE s.id = p_session_id
      AND s.status = 'scheduled'
      AND s.ends_at > NOW()
      AND s.starts_at > NOW()
      AND (s.booking_closes_at IS NULL OR s.booking_closes_at > NOW())
  ), reserved AS (
    SELECT COALESCE(ARRAY_AGG(r.bike_number ORDER BY r.bike_number), '{}'::INTEGER[]) AS bikes
    FROM public.spinning_reservations r
    JOIN chosen c ON c.id = r.session_id
    WHERE r.cancelled_at IS NULL
  )
  SELECT c.id,
         c.starts_at,
         c.ends_at,
         c.status,
         reserved.bikes,
         (SELECT ARRAY(SELECT n FROM generate_series(1, 9) n WHERE NOT n = ANY(reserved.bikes) ORDER BY n)),
         9 - cardinality(reserved.bikes)
  FROM chosen c
  CROSS JOIN reserved;
$$;

REVOKE ALL ON FUNCTION public.get_spinning_session_availability(UUID) FROM public;
GRANT EXECUTE ON FUNCTION public.get_spinning_session_availability(UUID) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.list_spinning_sessions()
RETURNS TABLE(id UUID, starts_at TIMESTAMPTZ, ends_at TIMESTAMPTZ, status TEXT, available_bikes INTEGER)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.id, s.starts_at, s.ends_at, s.status,
         (9 - COUNT(r.id)::INTEGER) AS available_bikes
  FROM public.spinning_sessions s
  LEFT JOIN public.spinning_reservations r
    ON r.session_id = s.id AND r.cancelled_at IS NULL
  WHERE s.status = 'scheduled'
    AND s.ends_at > NOW()
    AND s.starts_at > NOW()
    AND (s.booking_closes_at IS NULL OR s.booking_closes_at > NOW())
  GROUP BY s.id, s.starts_at, s.ends_at, s.status
  HAVING COUNT(r.id) < 9
  ORDER BY s.starts_at ASC;
$$;

REVOKE ALL ON FUNCTION public.list_spinning_sessions() FROM public;
GRANT EXECUTE ON FUNCTION public.list_spinning_sessions() TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
