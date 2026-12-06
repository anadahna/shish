-- Move the RLS helper out of the public API (Supabase security advisor 0029).
-- Policies keep working because they reference the function itself, not its name.
create schema if not exists private;
grant usage on schema private to authenticated;
alter function public.is_room_member(uuid) set schema private;
