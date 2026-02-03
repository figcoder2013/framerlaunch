-- Remove NOT NULL constraint from leads.email
-- This allows leads to be created during wizard CTA before email submission
ALTER TABLE leads ALTER COLUMN email DROP NOT NULL;

-- Clean up existing placeholder emails
UPDATE leads 
SET email = NULL 
WHERE email LIKE 'pending-%@placeholder.local';