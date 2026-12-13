-- ITZU Phase 6: Lock down support form submissions
-- Run in the Supabase SQL Editor, then deploy the matching /api/support route.
--
-- Before: anyone holding the public (publishable) key could INSERT into
-- public.support_requests directly, bypassing /api/support, with no limit.
--
-- After:
--   1. anon / authenticated lose INSERT; the public insert policy is dropped.
--      Admin read access from admin_rls.sql is untouched.
--   2. Submissions go only through public.submit_support_request(), which only
--      service_role (the server) may execute.
--   3. The function enforces, per 10 minutes: max 3 per sender (hashed IP) and
--      max 3 per email address; plus max 60 site-wide per hour.
--   4. Only a SHA-256 hash of the sender IP is stored, never the raw IP.

-- 1. Sender fingerprint column + indexes for the rate-limit lookups
alter table public.support_requests
  add column if not exists sender_key text
  check (sender_key is null or char_length(sender_key) = 64);

create index if not exists support_requests_created_at_idx
  on public.support_requests (created_at desc);
create index if not exists support_requests_sender_key_created_at_idx
  on public.support_requests (sender_key, created_at desc);
create index if not exists support_requests_email_created_at_idx
  on public.support_requests (lower(email), created_at desc);

-- 2. Remove direct public writes
drop policy if exists "Allow public support submissions" on public.support_requests;
revoke insert on table public.support_requests from anon, authenticated;

-- service_role bypasses RLS but still needs table privileges for SECURITY INVOKER
grant select, insert on table public.support_requests to service_role;

-- 3. Rate-limited submission function (server-only)
create or replace function public.submit_support_request(
  p_name text,
  p_email text,
  p_product_slug text,
  p_topic text,
  p_message text,
  p_sender_key text
)
returns table (
  request_id uuid,
  accepted boolean,
  reason text,
  retry_after_seconds integer
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  c_window constant interval := interval '10 minutes';
  c_per_sender constant integer := 3;
  c_per_email constant integer := 3;
  c_global_window constant interval := interval '1 hour';
  c_global_max constant integer := 60;
  v_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_count integer;
  v_id uuid;
begin
  if p_sender_key is null or pg_catalog.char_length(p_sender_key) <> 64 then
    raise exception 'A valid sender key is required.' using errcode = '22023';
  end if;

  -- Serialize submissions from the same sender so parallel requests can't
  -- slip past the count check.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('support:' || p_sender_key, 0)
  );

  select pg_catalog.count(*) into v_count
  from public.support_requests s
  where s.sender_key = p_sender_key
    and s.created_at > pg_catalog.now() - c_window;
  if v_count >= c_per_sender then
    return query select null::uuid, false, 'rate_limited_sender'::text, 600;
    return;
  end if;

  select pg_catalog.count(*) into v_count
  from public.support_requests s
  where pg_catalog.lower(s.email) = v_email
    and s.created_at > pg_catalog.now() - c_window;
  if v_count >= c_per_email then
    return query select null::uuid, false, 'rate_limited_email'::text, 600;
    return;
  end if;

  select pg_catalog.count(*) into v_count
  from public.support_requests s
  where s.created_at > pg_catalog.now() - c_global_window;
  if v_count >= c_global_max then
    return query select null::uuid, false, 'rate_limited_global'::text, 900;
    return;
  end if;

  -- Length rules are also enforced by the table's CHECK constraints.
  insert into public.support_requests (
    name, email, product_slug, topic, message, sender_key
  )
  values (
    pg_catalog.btrim(p_name),
    pg_catalog.btrim(p_email),
    coalesce(nullif(pg_catalog.btrim(p_product_slug), ''), 'general'),
    pg_catalog.btrim(p_topic),
    pg_catalog.btrim(p_message),
    p_sender_key
  )
  returning id into v_id;

  return query select v_id, true, 'accepted'::text, 0;
end;
$$;

revoke all on function public.submit_support_request(text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_support_request(text, text, text, text, text, text)
  to service_role;
