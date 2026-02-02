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
  deleted_at: string | null;
  deleted_by: string | null;
  delete_reason: string | null;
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

// Lead Detail types
export interface Submission {
  id: string;
  lead_id: string;
  wizard_data: Record<string, unknown>;
  created_at: string;
}

export interface Plan {
  id: string;
  lead_id: string;
  submission_id: string;
  preview_output: string | null;
  full_output: string | null;
  final_output: string | null;
  model: string | null;
  prompt_version: string;
  created_at: string;
  updated_at: string;
}

export interface Refinement {
  id: string;
  plan_id: string;
  user_input: string;
  ai_output: string;
  created_at: string;
}

export interface Contact {
  id: string;
  lead_id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
}

export interface LeadDetail {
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
  deleted_at: string | null;
  deleted_by: string | null;
  delete_reason: string | null;
}

export interface LeadDetailResponse {
  lead: LeadDetail;
  submission: Submission | null;
  plan: Plan | null;
  refinements: Refinement[];
  contacts: Contact[];
}
