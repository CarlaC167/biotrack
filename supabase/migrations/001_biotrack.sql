-- BioTrack · esquema de base de datos (PostgreSQL en Supabase)
-- Ejecutar completo en: Supabase > SQL Editor > New query > Run

create extension if not exists pgcrypto;

-- Clínicas: cada equipo pertenece a una clínica
create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  join_code text not null unique,
  created_at timestamptz not null default now()
);

-- Perfil de cada usuario (técnico o gerente) y su clínica
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  full_name text,
  role text not null default 'technician' check (role in ('technician', 'manager')),
  created_at timestamptz not null default now()
);

-- Equipos biomédicos
create table if not exists public.equipment (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  code text not null check (code ~ '^[A-Z]{2,5}-[0-9]{3,5}$'),
  name text not null check (char_length(name) between 2 and 80),
  type text not null,
  location text not null default '',
  last_maintenance date not null,
  interval_days int not null check (interval_days between 1 and 730),
  created_at timestamptz not null default now(),
  unique (clinic_id, code)
);

-- Historial de mantenimientos
create table if not exists public.maintenance_logs (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipment(id) on delete cascade,
  performed_on date not null,
  notes text not null default '',
  performed_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Incidentes (con sugerencia de IA y confirmación del técnico)
create table if not exists public.incidents (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipment(id) on delete cascade,
  description text not null check (char_length(description) between 5 and 500),
  ai_category text,
  ai_priority text,
  ai_summary text,
  category text,
  priority text check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending_review' check (status in ('pending_review', 'confirmed')),
  reported_by uuid references auth.users(id),
  confirmed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);

-- Regla de validación de salud (segunda capa, además de la API):
-- no se aceptan fechas futuras ni fechas imposibles.
create or replace function public.reject_impossible_dates()
returns trigger language plpgsql as $$
declare
  today date := (now() at time zone 'America/Guayaquil')::date;
  d date;
begin
  if tg_table_name = 'equipment' then d := new.last_maintenance; else d := new.performed_on; end if;
  if d > today then
    raise exception 'Maintenance date cannot be in the future';
  end if;
  if d < date '2000-01-01' then
    raise exception 'Maintenance date is not valid';
  end if;
  return new;
end $$;

drop trigger if exists equipment_dates on public.equipment;
create trigger equipment_dates before insert or update on public.equipment
  for each row execute function public.reject_impossible_dates();

drop trigger if exists maintenance_dates on public.maintenance_logs;
create trigger maintenance_dates before insert or update on public.maintenance_logs
  for each row execute function public.reject_impossible_dates();

-- Seguridad: RLS activado y SIN políticas para el cliente.
-- Resultado: la app no puede leer ni escribir tablas directamente;
-- todo pasa por la Edge Function "api" (el backend), que valida la sesión.
alter table public.clinics enable row level security;
alter table public.profiles enable row level security;
alter table public.equipment enable row level security;
alter table public.maintenance_logs enable row level security;
alter table public.incidents enable row level security;

create index if not exists equipment_clinic_idx on public.equipment (clinic_id);
create index if not exists logs_equipment_idx on public.maintenance_logs (equipment_id, performed_on desc);
create index if not exists incidents_equipment_idx on public.incidents (equipment_id, created_at desc);
