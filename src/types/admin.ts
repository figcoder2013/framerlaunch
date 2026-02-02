export interface Lead {
  id: string;
  email: string;
  verified: boolean;
  stage: string;
  source: string | null;
  referrer: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  created_at: string;
  updated_at: string;
  submissions_count: number;
  contacts_count: number;
  refinements_count: number;
  has_plan: boolean;
}

export interface LeadsResponse {
  page: number;
  page_size: number;
  total: number;
  leads: Lead[];
}
