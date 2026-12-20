-- Create RPC: submit_giveaway_entry
-- Anonymous visitors can submit one entry; duplicates are rejected
CREATE OR REPLACE FUNCTION public.submit_giveaway_entry(
  p_full_name TEXT,
  p_phone TEXT
)
RETURNS JSON
LANGUAGE plpgsql
STABLE
AS \$\$
DECLARE
  v_normalized TEXT;
  v_dup_count INTEGER;
  v_result JSON;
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
    RETURN json_build_object('ok', false, 'error', 'Cette adresse telephone a déj\xe9 particip\xe9.');
  END IF;

  -- Insert the entry
  INSERT INTO public.giveaway_entries (full_name, phone, normalized_phone)
  VALUES (p_full_name, p_phone, v_normalized);

  RETURN json_build_object('ok', true, 'message', 'Ta participation a \xe9t\xe9 enregistr\xe9e. Bonne chance !');
END
\$\$;
