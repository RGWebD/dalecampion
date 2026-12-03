-- 032: storage meter for the Ranger station (admin only): bytes per bucket
create or replace function public.storage_usage() returns table(bucket text, bytes bigint, files bigint)
language plpgsql stable security definer set search_path = public, storage as $$
begin
  if not public.is_admin() then return; end if;
  return query select o.bucket_id::text, coalesce(sum((o.metadata->>'size')::bigint), 0)::bigint, count(*)::bigint from storage.objects o group by o.bucket_id;
end $$;
revoke all on function public.storage_usage() from public, anon;
grant execute on function public.storage_usage() to authenticated;
