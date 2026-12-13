-- ITZU Phase 6b: remove the direct public INSERT path on support_requests
--
-- Run ONLY after:
--   1. phase6a_support_submit_rpc.sql has been applied, and
--   2. the /api/support route that calls submit_support_request() is deployed
--      and a real test submission has succeeded.
-- Running this earlier breaks the old route, which inserts with the public key.
--
-- Keeps: admin SELECT access ("Admins can read support requests" policy plus
-- the SELECT grant to authenticated from admin_rls.sql), and service_role's
-- SELECT/INSERT used by the function.

begin;

-- 1. The function must exist before public inserts are removed.
do $$
begin
  if to_regprocedure(
       'public.submit_support_request(text, text, text, text, text, text)'
     ) is null then
    raise exception 'Apply phase6a_support_submit_rpc.sql first';
  end if;
end;
$$;

-- 2. Remove write privileges from every client-facing role. SELECT for
--    authenticated stays: admins read through an RLS policy.
revoke insert, update, delete, truncate on table public.support_requests
  from public, anon, authenticated;

-- 3. Drop the known public insert policy from schema.sql.
drop policy if exists "Allow public support submissions" on public.support_requests;

-- 4. Refuse to finish if any other write policy still applies to client
--    roles. Unknown policies are reported for review, not dropped silently.
do $$
declare
  v_policies text;
begin
  select string_agg(
           format('%I (cmd=%s, roles=%s)', p.policyname, p.cmd, p.roles::text),
           '; ')
    into v_policies
  from pg_policies p
  where p.schemaname = 'public'
    and p.tablename = 'support_requests'
    and p.cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
    and p.roles && array['public', 'anon', 'authenticated']::name[];
  if v_policies is not null then
    raise exception 'Write policies still exist on support_requests: %. Review and drop them, then re-run.',
      v_policies;
  end if;
end;
$$;

-- 5. Refuse to finish if any client role can still write to the table.
do $$
begin
  if has_table_privilege('anon', 'public.support_requests', 'INSERT')
     or has_table_privilege('authenticated', 'public.support_requests', 'INSERT')
     or has_table_privilege('anon', 'public.support_requests', 'UPDATE')
     or has_table_privilege('authenticated', 'public.support_requests', 'UPDATE')
     or has_table_privilege('anon', 'public.support_requests', 'DELETE')
     or has_table_privilege('authenticated', 'public.support_requests', 'DELETE') then
    raise exception 'A client role can still write to support_requests (check role memberships and column grants)';
  end if;
  if not has_table_privilege('service_role', 'public.support_requests', 'INSERT') then
    raise exception 'service_role lost INSERT on support_requests';
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'support_requests'
      and policyname = 'Admins can read support requests'
  ) then
    raise exception 'Admin read policy is missing; re-run the support part of admin_rls.sql';
  end if;
end;
$$;

commit;
