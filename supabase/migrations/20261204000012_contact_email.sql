-- Compulsory email alongside phone for sourcing requests and inquiries.
-- `contact` remains the phone/WhatsApp channel; `email` is the written channel.

alter table public.sourcing_requests
  add column if not exists email text;

alter table public.inquiries
  add column if not exists email text;
