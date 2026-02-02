-- Add plan_access_token_hash column to plans table for token-based access security
ALTER TABLE plans 
ADD COLUMN plan_access_token_hash text;