-- Create RPC: change_spinning_reservation_bike
-- Allows a visitor to change their reserved bike within the same session.
-- Protected by reservation reference and cancellation code (SHA-256 hashed in DB).
-- SECURITY DEFINER: spinning tables are revoked from anon; the function validates access itself.
CREATE OR REPLACE FUNCTION public.change_spinning_reservation_bike(
  p_reservation_id UUID,
  p_cancellation_token TEXT,
  p_new_bike_number INTEGER
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_reservation public.spinning_reservations%rowtype;
  v_session public.spinning_sessions%rowtype;
  v_bike_count INTEGER;
BEGIN
  IF p_reservation_id IS NULL THEN
    RETURN json_build_object('ok', false, 'code', 'RESERVATION_NOT_FOUND', 'error', 'Référence de réservation requise.');
  END IF;

  IF p_cancellation_token IS NULL OR btrim(p_cancellation_token) = '' THEN
    RETURN json_build_object('ok', false, 'code', 'INVALID_TOKEN', 'error', 'Code d’annulation requis.');
  END IF;

  IF p_new_bike_number IS NULL OR p_new_bike_number < 1 OR p_new_bike_number > 9 THEN
    RETURN json_build_object('ok', false, 'code', 'INVALID_BIKE', 'error', 'Numéro de vélo invalide. Choisis un numéro entre 1 et 9.');
  END IF;

  SELECT s.* INTO v_reservation
  FROM public.spinning_reservations s
  WHERE s.id = p_reservation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'code', 'RESERVATION_NOT_FOUND', 'error', 'Réservation introuvable. Vérifie ta référence.');
  END IF;

  IF v_reservation.cancelled_at IS NOT NULL THEN
    RETURN json_build_object('ok', false, 'code', 'ALREADY_CANCELLED', 'error', 'Cette réservation a déjà été annulée.');
  END IF;

  SELECT s.* INTO v_session
  FROM public.spinning_sessions s
  WHERE s.id = v_reservation.session_id;

  IF NOT FOUND OR v_session.status <> 'scheduled' THEN
    RETURN json_build_object('ok', false, 'code', 'SESSION_CLOSED', 'error', 'Cette séance n’est plus ouverte à la réservation.');
  END IF;

  IF v_session.starts_at <= now() THEN
    RETURN json_build_object('ok', false, 'code', 'SESSION_STARTED', 'error', 'Le changement n’est plus possible, la séance a déjà commencé.');
  END IF;

  IF v_reservation.cancellation_token IS NULL
     OR v_reservation.cancellation_token <> encode(digest(btrim(p_cancellation_token), 'sha256'), 'hex') THEN
    RETURN json_build_object('ok', false, 'code', 'INVALID_TOKEN', 'error', 'Code d’annulation invalide.');
  END IF;

  IF p_new_bike_number = v_reservation.bike_number THEN
    RETURN json_build_object(
      'ok', true,
      'message', 'Ton vélo est déjà le numéro ' || p_new_bike_number || '.',
      'old_bike', v_reservation.bike_number,
      'new_bike', p_new_bike_number,
      'reservation_id', v_reservation.id,
      'session_id', v_reservation.session_id
    );
  END IF;

  SELECT count(*) INTO v_bike_count
  FROM public.spinning_reservations r
  WHERE r.session_id = v_reservation.session_id
    AND r.bike_number = p_new_bike_number
    AND r.cancelled_at IS NULL
    AND r.id <> p_reservation_id;

  IF v_bike_count > 0 THEN
    RETURN json_build_object('ok', false, 'code', 'BIKE_RESERVED', 'error', 'Ce vélo est déjà réservé pour cette séance. Choisis un autre vélo.');
  END IF;

  BEGIN
    UPDATE public.spinning_reservations
    SET bike_number = p_new_bike_number
    WHERE id = p_reservation_id;
  EXCEPTION WHEN unique_violation THEN
    RETURN json_build_object('ok', false, 'code', 'BIKE_RESERVED', 'error', 'Ce vélo est déjà réservé pour cette séance. Choisis un autre vélo.');
  END;

  RETURN json_build_object(
    'ok', true,
    'message', 'Ton vélo a été changé : vélo ' || p_new_bike_number || '.',
    'old_bike', v_reservation.bike_number,
    'new_bike', p_new_bike_number,
    'reservation_id', v_reservation.id,
    'session_id', v_reservation.session_id
  );
END
$$;

revoke all on function public.change_spinning_reservation_bike(uuid, text, integer) from public;
grant execute on function public.change_spinning_reservation_bike(uuid, text, integer) to anon, authenticated;
