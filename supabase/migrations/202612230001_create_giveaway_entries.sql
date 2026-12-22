-- Giveaway entries table — separate from Spinning, never cleaned by pg_cron
CREATE TABLE public.giveaway_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  normalized_phone TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS: anonymous can only INSERT (submit), SELECT is restricted
ALTER TABLE public.giveaway_entries ENABLE ROW LEVEL SECURITY;

-- Allow anonymous visitors to submit entries
CREATE POLICY "Allow anonymous submit" ON public.giveaway_entries
  FOR INSERT WITH CHECK (true);

-- Prevent anonymous visitors from reading or enumerating entries
CREATE POLICY "Restrict anonymous read" ON public.giveaway_entries
  FOR ALL USING (false);

-- All anonymous access goes through the SECURITY DEFINER RPCs only
REVOKE ALL ON TABLE public.giveaway_entries FROM anon, authenticated;
