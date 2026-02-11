-- Enable pgcrypto extension for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- TABLE 1: leads (central entity)
CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL, -- ✅ removed UNIQUE
  verified boolean NOT NULL DEFAULT false,
  verified_at timestamptz NULL,
  verification_token_hash text NULL,
  token_expires_at timestamptz NULL,
  stage text NOT NULL DEFAULT 'email_submitted',
  source text NULL,
  utm_source text NULL,
  utm_medium text NULL,
  utm_campaign text NULL,
  referrer text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- TABLE 2: submissions
CREATE TABLE public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  wizard_data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- TABLE 3: plans
CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_randomUUID(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  submission_id uuid NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  preview_output text NULL,
  full_output text NULL,
  final_output text NULL,
  model text NULL,
  prompt_version text NOT NULL DEFAULT 'v1',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- TABLE 4: refinements
CREATE TABLE public.refinements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  user_input text NOT NULL,
  ai_output text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- TABLE 5: contacts
CREATE TABLE public.contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- INDEXES
CREATE INDEX idx_leads_email ON public.leads(email); -- ✅ new non-unique index
CREATE INDEX idx_leads_stage ON public.leads(stage);
CREATE INDEX idx_submissions_lead_id ON public.submissions(lead_id);
CREATE INDEX idx_plans_lead_id ON public.plans(lead_id);
CREATE INDEX idx_plans_submission_id ON public.plans(submission_id);
CREATE INDEX idx_refinements_plan_id ON public.refinements(plan_id);
CREATE INDEX idx_contacts_lead_id ON public.contacts(lead_id);

-- updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach triggers to leads and plans
CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_plans_updated_at
  BEFORE UPDATE ON public.plans
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
