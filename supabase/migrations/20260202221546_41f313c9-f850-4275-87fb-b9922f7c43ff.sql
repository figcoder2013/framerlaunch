ALTER TABLE public.leads
ADD COLUMN deleted_at timestamptz NULL,
ADD COLUMN deleted_by uuid NULL,
ADD COLUMN delete_reason text NULL;

CREATE INDEX idx_leads_deleted_at ON public.leads(deleted_at);