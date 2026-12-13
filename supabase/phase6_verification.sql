-- ITZU Phase 6: read-only verification queries for support_requests.
-- Safe to run any time in the Supabase SQL Editor: they only read catalogs.
-- "Expected" notes give the result after both 6a and 6b are applied, unless
-- marked BEFORE (the state to confirm before applying anything).

-- 1. BEFORE: actual table columns, types, defaults, nullability.
--    Expected: id uuid default gen_random_uuid(); name, email, topic, message
--    text NOT NULL; product_slug text NOT NULL default 'general'; created_at
--    timestamptz NOT NULL default now(). After 6a, also sender_key text, null.
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'support_requests'
order by ordinal_position;

-- 2. BEFORE: every CHECK and other constraint. Do not assume any exist.
--    Expected (from schema.sql, if it was applied as written): length checks
--    on name (1-120), email (3-254), topic (1-120), message (1-2000), plus the
--    primary key. After 6a, also support_requests_sender_key_format, validated.
select conname, contype, convalidated, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.support_requests'::regclass
order by conname;

-- 3. RLS enabled. Expected: relrowsecurity = true.
--    relforcerowsecurity is normally false (service_role bypasses RLS anyway).
select relrowsecurity, relforcerowsecurity
from pg_class where oid = 'public.support_requests'::regclass;

-- 4. ALL policies on the table.
--    BEFORE: "Allow public support submissions" (INSERT, {anon,authenticated})
--            and "Admins can read support requests" (SELECT, {authenticated}).
--    AFTER 6b: only "Admins can read support requests" (SELECT).
select policyname, cmd, roles, permissive, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'support_requests'
order by policyname;

-- 5. Table grants per role.
--    AFTER 6b expected: authenticated -> SELECT only; anon -> nothing;
--    service_role -> at least SELECT and INSERT; postgres -> all.
select grantee, string_agg(privilege_type, ', ' order by privilege_type) as privileges
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'support_requests'
group by grantee
order by grantee;

-- 6. Column-level grants (a column INSERT grant would bypass the table revoke).
--    Expected: no INSERT/UPDATE rows for anon or authenticated.
select grantee, column_name, privilege_type
from information_schema.column_privileges
where table_schema = 'public' and table_name = 'support_requests'
  and grantee in ('anon', 'authenticated', 'PUBLIC')
  and privilege_type in ('INSERT', 'UPDATE')
order by grantee, column_name;

-- 7. Effective privileges, including anything inherited through roles.
--    AFTER 6b expected: anon_insert = false, auth_insert = false,
--    auth_select = true, service_insert = true, service_select = true.
select
  has_table_privilege('anon', 'public.support_requests', 'INSERT') as anon_insert,
  has_table_privilege('authenticated', 'public.support_requests', 'INSERT') as auth_insert,
  has_table_privilege('authenticated', 'public.support_requests', 'SELECT') as auth_select,
  has_table_privilege('service_role', 'public.support_requests', 'INSERT') as service_insert,
  has_table_privilege('service_role', 'public.support_requests', 'SELECT') as service_select;

-- 8. service_role must bypass RLS. Expected: rolbypassrls = true.
select rolname, rolbypassrls from pg_roles
where rolname in ('service_role', 'anon', 'authenticated');

-- 9. Function definition settings.
--    Expected: security_definer = false (SECURITY INVOKER), volatility 'v',
--    config contains search_path="" and lock_timeout=5s, owner postgres.
select p.oid::regprocedure as function,
       p.prosecdef as security_definer,
       p.provolatile as volatility,
       p.proconfig as config,
       pg_get_userbyid(p.proowner) as owner
from pg_proc p
where p.oid = to_regprocedure(
  'public.submit_support_request(text, text, text, text, text, text)');

-- 10. Who can execute the function.
--     Expected: anon = false, authenticated = false, service_role = true.
select
  has_function_privilege('anon',
    'public.submit_support_request(text, text, text, text, text, text)', 'EXECUTE') as anon_exec,
  has_function_privilege('authenticated',
    'public.submit_support_request(text, text, text, text, text, text)', 'EXECUTE') as auth_exec,
  has_function_privilege('service_role',
    'public.submit_support_request(text, text, text, text, text, text)', 'EXECUTE') as service_exec;

-- 11. Raw ACL, to spot a lingering PUBLIC (=X/...) entry.
--     Expected: entries only for postgres and service_role; no "=X/" entry.
select proacl from pg_proc
where oid = to_regprocedure(
  'public.submit_support_request(text, text, text, text, text, text)');

-- 12. No other overloads that could be called instead.
--     Expected: exactly one row.
select oid::regprocedure from pg_proc
where proname = 'submit_support_request'
  and pronamespace = 'public'::regnamespace;

-- 13. Rate-limit indexes exist. Expected: the three phase 6a indexes.
select indexname, indexdef from pg_indexes
where schemaname = 'public' and tablename = 'support_requests'
order by indexname;

-- 14. Triggers that could interfere with inserts. Expected: none, or only ones
--     you know about (for example an email-outbox trigger).
select tgname, pg_get_triggerdef(oid) from pg_trigger
where tgrelid = 'public.support_requests'::regclass and not tgisinternal;

-- 15. After deploying the new route and sending ONE real test message from
--     the site: newest row has a 64-char hex sender_key.
--     Expected: sender_key_ok = true.
select id, created_at, sender_key ~ '^[0-9a-f]{64}$' as sender_key_ok
from public.support_requests
order by created_at desc
limit 3;
