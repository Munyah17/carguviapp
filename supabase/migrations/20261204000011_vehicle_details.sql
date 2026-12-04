-- Structured vehicle details captured at checkout, part requests and inquiries.
-- vehicle_type: car | bakkie | suv | van | truck | other

alter table public.customer_vehicles
  add column if not exists vehicle_type text
  check (vehicle_type in ('car', 'bakkie', 'suv', 'van', 'truck', 'other'));

alter table public.orders
  add column if not exists vehicle_type text,
  add column if not exists vehicle_make_id bigint references public.vehicle_makes (id) on delete set null,
  add column if not exists vehicle_model_id bigint references public.vehicle_models (id) on delete set null,
  add column if not exists vehicle_year int;

alter table public.sourcing_requests
  add column if not exists vehicle_type text,
  add column if not exists vehicle_make_id bigint references public.vehicle_makes (id) on delete set null,
  add column if not exists vehicle_model_id bigint references public.vehicle_models (id) on delete set null,
  add column if not exists vehicle_year int;

alter table public.inquiries
  add column if not exists vehicle_type text,
  add column if not exists vehicle_make_id bigint references public.vehicle_makes (id) on delete set null,
  add column if not exists vehicle_model_id bigint references public.vehicle_models (id) on delete set null,
  add column if not exists vehicle_year int,
  add column if not exists photo_url text;
