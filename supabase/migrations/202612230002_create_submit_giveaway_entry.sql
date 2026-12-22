-- Create RPC: submit_giveaway_entry
-- Anonymous visitors can submit one entry; duplicates are rejected.
-- SECURITY DEFINER so the duplicate check sees all rows (RLS otherwise hides them from anon).
CREATE OR REPLACE FUNCTION public.submit_giveaway_entry(
  p_full_name TEXT,
  p_phone TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_normalized TEXT;
  v_dup_count INTEGER;
BEGIN
  -- Validate name
  IF p_full_name IS NULL OR trim(p_full_name) = '' THEN
    RETURN json_build_object('ok', false, 'error', 'Le prénom et le nom sont requis.');
  END IF;

  -- Validate phone
  IF p_phone IS NULL OR trim(p_phone) = '' THEN
    RETURN json_build_object('ok', false, 'error', 'Le numéro de téléphone est requis.');
  END IF;

  -- Normalize phone: keep only digits, plus possible leading +
  v_normalized := regexp_replace(trim(p_phone), '[^0-9+]', '', 'g');

  IF length(v_normalized) < 8 THEN
    RETURN json_build_object('ok', false, 'error', 'Numéro de téléphone invalide.');
  END IF;

  -- Check for duplicate participation (same phone number)
  SELECT count(*) INTO v_dup_count
  FROM public.giveaway_entries
  WHERE normalized_phone = v_normalized;

  IF v_dup_count > 0 THEN
    RETURN json_build_object('ok', false, 'error', 'Ce numéro de téléphone a déjà participé.');
  END IF;

  -- Insert the entry
  INSERT INTO public.giveaway_entries (full_name, phone, normalized_phone)
  VALUES (p_full_name, p_phone, v_normalized);

  RETURN json_build_object('ok', true, 'message', 'Ta participation a été enregistrée. Bonne chance !');
END
$$;
