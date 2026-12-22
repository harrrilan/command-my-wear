-- One private manifest per account. Clients update only the revision they read.
create table public.wardrobe_snapshots (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null default 1 check (revision > 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.wardrobe_snapshots enable row level security;
revoke all on public.wardrobe_snapshots from public, anon, authenticated;
grant select, insert, update, delete on public.wardrobe_snapshots to authenticated;

create policy wardrobe_snapshot_owner on public.wardrobe_snapshots
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create function public.wardrobe_stamp_snapshot()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.revision := 1;
  elsif new.revision <> old.revision + 1 then
    raise exception 'Expected the next wardrobe revision';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.wardrobe_stamp_snapshot() from public, anon, authenticated;
create trigger wardrobe_snapshot_version before insert or update on public.wardrobe_snapshots
  for each row execute function public.wardrobe_stamp_snapshot();

-- Fail on a conflicting existing bucket instead of inheriting unknown visibility.
insert into storage.buckets (id, name, public)
values ('wardrobe-private', 'wardrobe-private', false);

-- Constrain broad policies already on storage.objects within this bucket only.
create policy wardrobe_folder_guard on storage.objects
  as restrictive for all to public
  using (bucket_id <> 'wardrobe-private' or (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id <> 'wardrobe-private' or (storage.foldername(name))[1] = (select auth.uid())::text);

create policy wardrobe_immutable on storage.objects
  as restrictive for update to public
  using (bucket_id <> 'wardrobe-private')
  with check (bucket_id <> 'wardrobe-private');

create policy wardrobe_read on storage.objects
  for select to authenticated
  using (bucket_id = 'wardrobe-private' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy wardrobe_upload on storage.objects
  for insert to authenticated
  with check (bucket_id = 'wardrobe-private' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy wardrobe_remove on storage.objects
  for delete to authenticated
  using (bucket_id = 'wardrobe-private' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- The private owner list starts empty. Only the project administrator manages it.
create schema if not exists wardrobe_private;
revoke all on schema wardrobe_private from public, anon, authenticated;
grant usage on schema wardrobe_private to authenticated;
create table wardrobe_private.allowed_owner (
  singleton boolean primary key default true check(singleton),
  email text not null
);
revoke all on wardrobe_private.allowed_owner from public, anon, authenticated;
alter table wardrobe_private.allowed_owner enable row level security;

create function wardrobe_private.is_owner()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    join wardrobe_private.allowed_owner a on lower(a.email)=lower(u.email)
    where u.id=auth.uid() and u.email_confirmed_at is not null
  )
$$;
revoke all on function wardrobe_private.is_owner() from public, anon;
grant execute on function wardrobe_private.is_owner() to authenticated;
create policy wardrobe_owner_only on public.wardrobe_snapshots
  as restrictive for all to authenticated
  using ((select wardrobe_private.is_owner()))
  with check ((select wardrobe_private.is_owner()));
create policy wardrobe_storage_owner_only on storage.objects
  as restrictive for all to authenticated
  using (bucket_id <> 'wardrobe-private' or (select wardrobe_private.is_owner()))
  with check (bucket_id <> 'wardrobe-private' or (select wardrobe_private.is_owner()));

create function public.can_sync_wardrobe()
returns boolean language sql stable security invoker set search_path = ''
as $$ select wardrobe_private.is_owner() $$;
revoke all on function public.can_sync_wardrobe() from public, anon;
grant execute on function public.can_sync_wardrobe() to authenticated;
