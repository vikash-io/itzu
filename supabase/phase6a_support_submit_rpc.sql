-- ITZU Phase 6a: rate-limited support submissions (ADDITIVE, safe to run first)
--
-- Run in the Supabase SQL Editor BEFORE deploying the /api/support route that
-- calls public.submit_support_request(). This part only adds things: the
-- existing public INSERT path keeps working, so neither the old nor the new
-- route breaks. Phase 6b (phase6b_support_lockdown.sql) removes the public
-- INSERT path once the new route is live and verified.
--
-- What this adds:
--   * support_requests.sender_key: 64-char lowercase hex (HMAC-SHA-256 of the
--     sender IP, computed on the server). Raw IPs are never stored.
--   * Indexes for the rate-limit lookups.
--   * public.submit_support_request(), executable by service_role only, which
--     validates input and enforces, inside one transaction:
--       - max 3 submissions per sender_key per 10 minutes
--       - max 3 submissions per email address per 10 minutes
--       - max 60 submissions site-wide per hour
--     Concurrency: three transaction-scoped advisory locks, always taken in
--     the same order (sender -> email -> global), so parallel requests cannot
--     slip past a count check and lock order cannot deadlock.

begin;

-- 0. Verify the real table shape instead of assuming it. Aborts the whole
--    migration with a clear message if anything differs.
do $$
declare
  v_missing text;
begin
  if to_regclass('public.support_requests') is null then
    raise exception 'public.support_requests does not exist';
  end if;

  select string_agg(expected.col || ' ' || expected.typ, ', ')
    into v_missing
  from (values
    ('id', 'uuid'),
    ('name', 'text'),
    ('email', 'text'),
    ('product_slug', 'text'),
    ('topic', 'text'),
    ('message', 'text'),
    ('created_at', 'timestamp with time zone')
  ) as expected(col, typ)
  where not exists (
    select 1
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = 'support_requests'
      and c.column_name = expected.col
      and c.data_type = expected.typ
  );
  if v_missing is not null then
    raise exception 'support_requests is missing expected columns: %', v_missing;
  end if;

  -- The function inserts only these columns, so id and created_at must have
  -- defaults.
  if exists (
    select 1
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = 'support_requests'
      and c.column_name in ('id', 'created_at')
      and c.column_default is null
  ) then
    raise exception 'support_requests.id and created_at must have defaults';
  end if;

  -- Any other NOT NULL column without a default would make the insert fail.
  select string_agg(c.column_name, ', ')
    into v_missing
  from information_schema.columns c
  where c.table_schema = 'public'
    and c.table_name = 'support_requests'
    and c.is_nullable = 'NO'
    and c.column_default is null
    and c.column_name not in ('id', 'name', 'email', 'product_slug', 'topic',
                              'message', 'created_at');
  if v_missing is not null then
    raise exception 'support_requests has unexpected NOT NULL columns without defaults: %',
      v_missing;
  end if;

  if not (select c.relrowsecurity from pg_class c
          where c.oid = 'public.support_requests'::regclass) then
    raise exception 'Row level security must be enabled on support_requests';
  end if;
end;
$$;

-- 1. Sender fingerprint column, validated as a SHA-256 hex digest.
alter table public.support_requests
  add column if not exists sender_key text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.support_requests'::regclass
      and conname = 'support_requests_sender_key_format'
  ) then
    alter table public.support_requests
      add constraint support_requests_sender_key_format
      check (sender_key is null or sender_key ~ '^[0-9a-f]{64}$')
      not valid;
  end if;
end;
$$;
-- Existing rows all have sender_key = null, so validation is instant.
alter table public.support_requests
  validate constraint support_requests_sender_key_format;

-- 2. Indexes for the rate-limit lookups.
create index if not exists support_requests_created_at_idx
  on public.support_requests (created_at desc);
create index if not exists support_requests_sender_key_created_at_idx
  on public.support_requests (sender_key, created_at desc)
  where sender_key is not null;
create index if not exists support_requests_email_lower_created_at_idx
  on public.support_requests (lower(email), created_at desc);

-- 3. service_role bypasses RLS, but a SECURITY INVOKER function still needs
--    table privileges for the role that calls it.
grant select, insert on table public.support_requests to service_role;

-- 4. The submission function.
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
volatile
security invoker
set search_path = ''
-- Fail fast instead of piling up connections if something holds a lock.
set lock_timeout = '5s'
as $$
declare
  c_window constant interval := interval '10 minutes';
  c_per_sender constant integer := 3;
  c_per_email constant integer := 3;
  c_global_window constant interval := interval '1 hour';
  c_global_max constant integer := 60;

  v_name text := pg_catalog.btrim(coalesce(p_name, ''));
  v_email text := pg_catalog.btrim(coalesce(p_email, ''));
  v_email_key text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_topic text := pg_catalog.btrim(coalesce(p_topic, ''));
  v_message text := pg_catalog.btrim(coalesce(p_message, ''));
  v_slug text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_product_slug, '')));
  v_count integer;
  v_id uuid;
begin
  -- Input validation. The table's own CHECK constraints are not relied on.
  if p_sender_key is null or p_sender_key !~ '^[0-9a-f]{64}$' then
    raise exception 'A valid sender key is required.' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_name) not between 1 and 120 then
    raise exception 'Name must be 1-120 characters.' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_email) not between 3 and 254
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'A valid email address is required.' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_topic) not between 1 and 120 then
    raise exception 'Topic must be 1-120 characters.' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_message) not between 1 and 2000 then
    raise exception 'Message must be 1-2000 characters.' using errcode = '22023';
  end if;
  if v_slug !~ '^[a-z0-9-]{1,64}$' then
    v_slug := 'general';
  end if;

  -- Advisory locks, always in this order: sender -> email -> global.
  -- Every caller takes all three, so no two transactions can wait on each
  -- other in opposite orders. The global lock serialises submissions
  -- (cheap at <= 60/hour) so the site-wide count is exact. All three are
  -- released automatically at commit or rollback.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('itzu:support:sender:' || p_sender_key, 0)
  );
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('itzu:support:email:' || v_email_key, 0)
  );
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('itzu:support:global', 0)
  );

  -- Counts run after the locks, so each sees rows committed by earlier holders.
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
  where pg_catalog.lower(s.email) = v_email_key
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

  insert into public.support_requests (
    name, email, product_slug, topic, message, sender_key
  )
  values (v_name, v_email, v_slug, v_topic, v_message, p_sender_key)
  returning id into v_id;

  return query select v_id, true, 'accepted'::text, 0;
end;
$$;

comment on function public.submit_support_request(text, text, text, text, text, text) is
  'Rate-limited support form submission. service_role only; called by /api/support.';

-- 5. Only the server may call it. Supabase grants EXECUTE on new public
--    functions to anon and authenticated by default, so revoke explicitly.
revoke all on function public.submit_support_request(text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_support_request(text, text, text, text, text, text)
  to service_role;

commit;
