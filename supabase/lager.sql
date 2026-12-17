-- Lager: Artikel im Regal, Barcode/QR, Buchungen (Entnahme/Zugang) mit Protokoll
-- Alle angemeldeten Mitarbeiter sehen Artikel + Bestand und buchen über lager_buchen().
-- Artikel anlegen/ändern und das ganze Protokoll: nur Admin (profiles.is_admin).

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (length(trim(code)) between 1 and 64),   -- Inhalt von Barcode/QR
  name text not null check (length(trim(name)) between 1 and 120),
  unit text not null default 'Stk',
  location text not null default '',          -- Regalplatz, z. B. "A3"
  min_stock int not null default 0 check (min_stock >= 0),
  stock int not null default 0 check (stock >= 0),
  active boolean not null default true,
  alarm boolean not null default false,      -- Push an Admin, wenn Bestand auf/unter min_stock fällt
  alarm_pending boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.stock_moves (
  id bigint generated always as identity primary key,
  article_id uuid not null references public.articles on delete restrict,
  user_id uuid default auth.uid() references auth.users on delete set null,   -- leer, falls Konto gelöscht
  delta int not null check (delta <> 0),       -- negativ = Entnahme, positiv = Zugang
  stock_after int not null,
  project text not null default '',            -- Projekt- oder Incident-Nummer (Pflicht bei Entnahme)
  note text not null default '',
  ts timestamptz not null default now()
);
create index if not exists stock_moves_article_ts on public.stock_moves (article_id, ts desc);
create index if not exists stock_moves_user_ts on public.stock_moves (user_id, ts desc);

alter table public.articles enable row level security;
alter table public.stock_moves enable row level security;

drop policy if exists read_all on public.articles;
drop policy if exists admin_write on public.articles;
create policy read_all on public.articles for select to authenticated using (true);
create policy admin_write on public.articles for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Bestand nur über lager_buchen() ändern (auch nicht als Admin direkt)
create or replace function public.guard_article_stock()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' and (new.stock is distinct from old.stock or new.alarm_pending is distinct from old.alarm_pending) then
    raise exception 'Bestand nur über Buchungen ändern';
  end if;
  return new;
end $$;
drop trigger if exists guard_article_stock on public.articles;
create trigger guard_article_stock before update on public.articles
  for each row execute function public.guard_article_stock();
-- Neue Artikel starten bei 0; Anfangsbestand wird als Buchung erfasst
create or replace function public.guard_article_insert()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' then new.stock := 0; new.alarm_pending := false; end if;
  new.code := trim(new.code);
  return new;
end $$;
drop trigger if exists guard_article_insert on public.articles;
create trigger guard_article_insert before insert on public.articles
  for each row execute function public.guard_article_insert();

-- Protokoll: eigene Buchungen sehen alle, alle Buchungen nur der Admin. Schreiben nur über die Funktion.
drop policy if exists read_own_or_admin on public.stock_moves;
create policy read_own_or_admin on public.stock_moves for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Buchen: sperrt die Zeile, verhindert Bestand unter 0, verlangt bei Entnahme Projekt/Incident,
-- schreibt Protokoll und stösst bei Unterschreiten des Mindestbestands die Push-Nachricht an
drop function if exists public.lager_buchen(uuid, int, text);
create or replace function public.lager_buchen(p_article uuid, p_delta int, p_project text default '', p_note text default '')
returns int language plpgsql security definer set search_path = public as $$
declare a public.articles; nxt int; proj text := left(coalesce(trim(p_project), ''), 40);
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  if exists (select 1 from public.profiles where user_id = auth.uid() and disabled) then
    raise exception 'Konto deaktiviert';
  end if;
  if p_delta is null or p_delta = 0 or abs(p_delta) > 100000 then raise exception 'Ungültige Menge'; end if;
  if p_delta < 0 and proj = '' then raise exception 'Projekt- oder Incident-Nummer fehlt'; end if;
  select * into a from public.articles where id = p_article and active for update;
  if not found then raise exception 'Artikel nicht gefunden'; end if;
  nxt := a.stock + p_delta;
  if nxt < 0 then raise exception 'Nicht genug am Lager (Bestand %)', a.stock using errcode = 'P0001'; end if;
  update public.articles set stock = nxt,
    alarm_pending = alarm_pending or (a.alarm and a.min_stock > 0 and a.stock > a.min_stock and nxt <= a.min_stock)
    where id = p_article;
  insert into public.stock_moves (article_id, user_id, delta, stock_after, project, note)
    values (p_article, auth.uid(), p_delta, nxt, proj, left(coalesce(trim(p_note), ''), 200));
  if a.alarm and a.min_stock > 0 and a.stock > a.min_stock and nxt <= a.min_stock then
    -- Edge Function "lager-alarm" schickt die Push-Nachricht an die Admins (asynchron, blockiert nicht)
    perform net.http_post(
      url := 'https://omdalyspizybxcytvhin.supabase.co/functions/v1/lager-alarm',
      headers := '{"Content-Type": "application/json"}'::jsonb,
      body := '{"action": "send"}'::jsonb);
  end if;
  return nxt;
end $$;
revoke all on function public.lager_buchen(uuid, int, text, text) from public, anon;
grant execute on function public.lager_buchen(uuid, int, text, text) to authenticated;

-- Namen zum Protokoll (Admin), da profiles nur eigene Zeile zeigt
drop function if exists public.lager_protokoll(timestamptz);
create or replace function public.lager_protokoll(p_from timestamptz default now() - interval '365 days')
returns table (ts timestamptz, code text, article text, unit text, delta int, stock_after int, project text, note text, who text)
language sql stable security definer set search_path = public as $$
  select m.ts, a.code, a.name, a.unit, m.delta, m.stock_after, m.project, m.note,
         coalesce(nullif(p.name, ''), p.email, '?')
  from public.stock_moves m
  join public.articles a on a.id = m.article_id
  left join public.profiles p on p.user_id = m.user_id
  where public.is_admin() and m.ts >= p_from
  order by m.ts desc
$$;
revoke all on function public.lager_protokoll(timestamptz) from public, anon;
grant execute on function public.lager_protokoll(timestamptz) to authenticated;

-- Erweiterung 2026-12-17: Herstellerangaben und Foto pro Artikel
alter table public.articles add column if not exists maker text not null default '';
alter table public.articles add column if not exists maker_no text not null default '';
alter table public.articles add column if not exists eldas text not null default '';

-- Foto als kleines JPEG (data:-URL, ca. 320 px), separat damit die Artikelliste schlank bleibt
create table if not exists public.article_photos (
  article_id uuid primary key references public.articles on delete cascade,
  data text not null check (length(data) < 400000 and data like 'data:image/%'),
  updated_at timestamptz not null default now()
);
alter table public.article_photos enable row level security;
drop policy if exists read_all on public.article_photos;
drop policy if exists admin_write on public.article_photos;
create policy read_all on public.article_photos for select to authenticated using (true);
create policy admin_write on public.article_photos for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Erweiterung 2026-12-17: Kategorie pro Artikel (Gruppierung in der Liste); Import-Buchungen als "Import" anzeigen
alter table public.articles add column if not exists category text not null default '';
create or replace function public.lager_protokoll(p_from timestamptz default now() - interval '365 days')
returns table (ts timestamptz, code text, article text, unit text, delta int, stock_after int, project text, note text, who text)
language sql stable security definer set search_path = public as $$
  select m.ts, a.code, a.name, a.unit, m.delta, m.stock_after, m.project, m.note,
         case when m.user_id is null then 'Import' else coalesce(nullif(p.name, ''), p.email, '?') end
  from public.stock_moves m
  join public.articles a on a.id = m.article_id
  left join public.profiles p on p.user_id = m.user_id
  where public.is_admin() and m.ts >= p_from
  order by m.ts desc
$$;

-- Erweiterung 2026-12-17: Beschreibung (z. B. deutsche Artikelbezeichnung), Name = Typbezeichnung des Herstellers
alter table public.articles add column if not exists description text not null default '';
