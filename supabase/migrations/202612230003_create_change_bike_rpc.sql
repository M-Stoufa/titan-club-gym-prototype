-- Create RPC: change_spinning_reservation_bike
-- Allows a visitor to change their reserved bike within the same session
-- Protected by reservation reference and cancellation token
CREATE OR REPLACE FUNCTION public.change_spinning_reservation_bike(
  p_reservation_id UUID,
  p_cancellation_token TEXT,
  p_new_bike_number INTEGER
)
RETURNS JSON
LANGUAGE plpgsql
STABLE
AS \$\$
DECLARE
  v_reservation public.spinning_reservations%rowtype;
  v_session public.spinning_sessions%rowtype;
  v_old_bike INTEGER;
  v_bike_count INTEGER;
  v_result JSON;
BEGIN
  -- Validate reservation ID
  IF p_reservation_id IS NULL THEN
    RETURN json_build_object('ok', false, 'error', 'Référence de réservation requise.');
  END IF;

  -- Locate the reservation
  SELECT s.* INTO v_reservation
  FROM public.spinning_reservations s
  WHERE s.id = p_reservation_id;

  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'error', 'Réservation introuvable.');
  END IF;

  -- Check already cancelled
  IF v_reservation.cancelled_at IS NOT NULL THEN
    RETURN json_build_object('ok', false, 'error', 'Cette réservation a déjà été annulée.');
  END IF;

  -- Check session has not started
  SELECT s.* INTO v_session
  FROM public.spinning_sessions s
  WHERE s.id = v_reservation.session_id;

  IF v_session.status != 'scheduled' THEN
    RETURN json_build_object('ok', false, 'error', 'La séance n\'est plus ouverte à la réservation.');
  END IF;

  IF v_session.starts_at <= now() THEN
    RETURN json_build_object('ok', false, 'error', 'L\'annulation n\'est plus possible, la séance a déjà commencé.');
  END IF;

  -- Verify cancellation token matches (token is stored as SHA-256 hash)
  IF v_reservation.cancellation_token IS NULL THEN
    RETURN json_build_object('ok', false, 'error', 'Aucun code de cancellation pour cette réservation.');
  ELSIF v_reservation.cancellation_token != encode(digest(p_cancellation_token::text, 'sha256'), 'hex') THEN
    RETURN json_build_object('ok', false, 'error', 'Le code de cancellation est invalide.');
  END IF;

  -- Validate new bike number
  IF p_new_bike_number < 1 OR p_new_bike_number > 9 THEN
    RETURN json_build_object('ok', false, 'error', 'Numéro de vélo invalide. Choisis un numéro entre 1 et 9.');
  END IF;

  -- Check that the new bike is not already reserved in this session
  SELECT count(*) INTO v_bike_count
  FROM public.spinning_reservations
  WHERE session_id = v_reservation.session_id
    AND bike_number = p_new_bike_number
    AND cancelled_at IS NULL;

  IF v_bike_count > 0 THEN
    RETURN json_build_object('ok', false, 'error', 'Ce vélo est d\'jà réservé pour cette séance. Choisis un autre vélo.');
  END IF;

  -- Update the bike number
  UPDATE public.spinning_reservations
  SET bike_number = p_new_bike_number,
      updated_at = now()
  WHERE id = p_reservation_id;

  RETURN json_build_object('ok', true, 'message', 'Ton vélo a été changé avec succès.',
                           'old_bike', v_reservation.bike_number,
                           'new_bike', p_new_bike_number,
                           'reservation_id', v_reservation.id);
END
\$\$;
