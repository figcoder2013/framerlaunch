-- Create rate_limits table for rate limiting protection
CREATE TABLE public.rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NULL,
  action text NOT NULL,
  window_start timestamptz NOT NULL,
  count int NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Index for efficient lookups
CREATE INDEX idx_rate_limits_lookup 
ON public.rate_limits(lead_id, action, window_start);

-- RLS enabled, no policies (server-only via service role)
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;