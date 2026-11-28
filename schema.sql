-- Hable con ella: esquema para Supabase (SQL Editor → Run).

create table funciones (
  id uuid primary key default gen_random_uuid(),
  pelicula text not null,
  detalle text,                -- director · año · duración, etc.
  fecha timestamptz not null,
  poster_url text,
  estado text not null default 'activa' check (estado in ('activa', 'cancelada')),
  aviso text,                  -- se muestra en la cartelera (p. ej. cambio de horario)
  creada timestamptz not null default now()
);

create table reservas (
  id uuid primary key default gen_random_uuid(),
  funcion_id uuid not null references funciones on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 80),
  whatsapp text not null check (whatsapp ~ '^[0-9]{10,15}$'),
  creada timestamptz not null default now()
);

-- Solo los usuarios listados aquí pueden administrar.
create table admins (user_id uuid primary key references auth.users on delete cascade);

create function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid())
$$;

alter table funciones enable row level security;
alter table reservas enable row level security;
alter table admins enable row level security;  -- sin políticas: nadie la lee desde la página

create policy "cartelera publica" on funciones for select using (true);
create policy "admin funciones" on funciones for all to authenticated
  using (es_admin()) with check (es_admin());

-- El público solo puede crear reservas (no leerlas) y solo para funciones activas y futuras.
create policy "reservar" on reservas for insert to anon, authenticated
  with check (exists (select 1 from funciones f
                      where f.id = funcion_id and f.estado = 'activa' and f.fecha > now()));
create policy "admin lee reservas" on reservas for select to authenticated using (es_admin());
create policy "admin borra reservas" on reservas for delete to authenticated using (es_admin());

-- Cartelera inicial (del Canva): edítala desde el panel.
insert into funciones (pelicula, detalle, fecha, poster_url, aviso)
select pelicula, detalle, (fecha || ' America/Mazatlan')::timestamptz,
       'https://general-code-innovacion.github.io/hable-con-ella/img/' || img || '.jpg', aviso
from (values
  ('The Fly', 'David Cronenberg · USA · 1986 · 96 min', '2026-11-05 18:30', 'the-fly', null),
  ('La bola negra', 'Javier Ambrossi, Javier Calvo · España, Francia · 2026 · 159 min', '2026-11-11 18:15', 'la-bola-negra', 'Función secreta'),
  ('Primetime', 'Lance Oppenheim · USA · 2026 · 110 min', '2026-11-11 18:15', 'primetime', null),
  ('Videodrome', 'David Cronenberg · Canadá · 1983 · 88 min', '2026-11-12 18:30', 'videodrome', null),
  ('Crash', 'David Cronenberg · Canadá · 1996 · 100 min', '2026-11-19 18:30', 'crash', null),
  ('eXistenZ', 'David Cronenberg · Canadá · 1999 · 97 min', '2026-11-26 18:30', 'existenz', null),
  ('Eyes Wide Shut', 'Stanley Kubrick · Reino Unido · 1999 · 159 min', '2027-01-14 18:30', 'eyes-wide-shut', null),
  ('Carol', 'Todd Haynes · Reino Unido · 2015 · 118 min', '2027-01-14 18:30', 'carol', null),
  ('Fargo', 'Joel Coen · Reino Unido · 1996 · 98 min', '2027-01-14 18:30', 'fargo', null)
) as v (pelicula, detalle, fecha, img, aviso);

-- Pósters subidos desde el panel: bucket público (cualquiera los ve), solo admins suben.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('posters', 'posters', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "admin sube posters" on storage.objects for insert to authenticated
  with check (bucket_id = 'posters' and public.es_admin());
