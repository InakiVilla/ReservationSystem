-- Minimal pgTAP: only what supabase/tests/database uses. Returns "ok - ..." or "not ok - ...".
create function plan(int) returns text language sql as $$ select 'plan ' || $1 $$;
create function finish() returns text language sql as $$ select 'done' $$;
create function ok(boolean, text default '') returns text language sql as
  $$ select case when $1 then 'ok - ' else 'not ok - ' end || $2 $$;
create function is(anyelement, anyelement, text default '') returns text language sql as
  $$ select case when $1 is not distinct from $2 then 'ok - ' || $3
       else 'not ok - ' || $3 || ' (got ' || coalesce($1::text, 'NULL') || ', want ' || coalesce($2::text, 'NULL') || ')' end $$;
create function matches(text, text, text default '') returns text language sql as
  $$ select case when $1 ~ $2 then 'ok - ' || $3 else 'not ok - ' || $3 || ' (got ' || coalesce($1, 'NULL') || ')' end $$;
create function has_table(name, name, text default '') returns text language sql as
  $$ select case when exists (select 1 from pg_tables where schemaname = $1 and tablename = $2) then 'ok - ' || $3 else 'not ok - ' || $3 end $$;
create function lives_ok(text, text default '') returns text language plpgsql as $$
begin execute $1; return 'ok - ' || $2;
exception when others then return 'not ok - ' || $2 || ' (raised ' || sqlstate || ': ' || sqlerrm || ')'; end $$;
create function throws_ok(text, text, text, text default '') returns text language plpgsql as $$
begin execute $1; return 'not ok - ' || $4 || ' (nothing raised)';
exception when others then
  if ($2 is null or sqlstate = $2) and ($3 is null or sqlerrm = $3) then return 'ok - ' || $4; end if;
  return 'not ok - ' || $4 || ' (raised ' || sqlstate || ': ' || sqlerrm || ')'; end $$;
create function throws_like(text, text, text default '') returns text language plpgsql as $$
begin execute $1; return 'not ok - ' || $3 || ' (nothing raised)';
exception when others then
  if sqlerrm like $2 then return 'ok - ' || $3; end if;
  return 'not ok - ' || $3 || ' (raised ' || sqlstate || ': ' || sqlerrm || ')'; end $$;
