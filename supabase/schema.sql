create table if not exists public.community_price_reports (
  reporter_id uuid not null,
  material_id text not null,
  price bigint not null check (price between 0 and 9007199254740991),
  updated_at timestamptz not null default now(),
  primary key (reporter_id, material_id),
  constraint community_price_reports_material_id_format
    check (material_id ~ '^[A-Za-z0-9_-]{1,32}$')
);

create index if not exists community_price_reports_updated_at_idx
  on public.community_price_reports (updated_at);

alter table public.community_price_reports enable row level security;
revoke all on table public.community_price_reports from public, anon, authenticated;

create table if not exists public.community_price_estimate_snapshots (
  material_id text primary key
    constraint community_price_estimate_snapshots_material_id_format
    check (material_id ~ '^[A-Za-z0-9_-]{1,32}$'),
  median_price bigint not null check (median_price between 0 and 9007199254740991),
  report_count bigint not null check (report_count >= 5),
  updated_at timestamptz not null default now()
);

alter table public.community_price_estimate_snapshots enable row level security;
revoke all on table public.community_price_estimate_snapshots from public, anon, authenticated;

drop function if exists public.community_price_estimates();

create or replace function public.community_price_estimates()
returns table (
  material_id text,
  median_price bigint,
  report_count bigint,
  updated_at timestamptz,
  is_stale boolean
)
language sql
stable
security definer
set search_path = ''
as $function$
  with recent_reports as (
    select reports.material_id, reports.price, reports.updated_at
    from public.community_price_reports as reports
    where reports.updated_at >= now() - interval '30 days'
  ),
  medians as (
    select
      reports.material_id,
      percentile_cont(0.5) within group (order by reports.price)::numeric as median_price
    from recent_reports as reports
    group by reports.material_id
  ),
  consensus_reports as (
    select reports.material_id, reports.price, reports.updated_at
    from recent_reports as reports
    join medians using (material_id)
    where abs(reports.price::numeric - medians.median_price) <= medians.median_price * 0.20
  ),
  current_estimates as (
    select
      reports.material_id,
      percentile_cont(0.5) within group (order by reports.price)::bigint as median_price,
      count(*)::bigint as report_count,
      max(reports.updated_at) as updated_at,
      false as is_stale
    from consensus_reports as reports
    group by reports.material_id
    having count(*) >= 5
  ),
  snapshot_estimates as (
    select snapshots.material_id,
      snapshots.median_price,
      snapshots.report_count,
      snapshots.updated_at,
      true
    from public.community_price_estimate_snapshots as snapshots
    where snapshots.updated_at >= now() - interval '90 days'
      and not exists (
        select 1
        from current_estimates as estimates
        where estimates.material_id = snapshots.material_id
      )
  )
  select * from current_estimates
  union all
  select * from snapshot_estimates;
$function$;

create or replace function public.submit_community_price_reports(
  p_reporter_id uuid,
  p_reports jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  report jsonb;
  v_material_id text;
  v_price_text text;
  v_report_price bigint;
begin
  if p_reporter_id is null then
    raise exception 'Reporter ID is required' using errcode = '22023';
  end if;
  if jsonb_typeof(p_reports) is distinct from 'array' then
    raise exception 'Reports must be an array' using errcode = '22023';
  end if;
  if jsonb_array_length(p_reports) > 300 then
    raise exception 'Too many reports' using errcode = '22023';
  end if;

  for report in
    select value from jsonb_array_elements(p_reports) as entries(value)
  loop
    v_material_id := report ->> 'material_id';
    if v_material_id is null or v_material_id !~ '^[A-Za-z0-9_-]{1,32}$' then
      raise exception 'Invalid material ID' using errcode = '22023';
    end if;

    if jsonb_typeof(report -> 'price') = 'null' then
      delete from public.community_price_reports as reports
      where reports.reporter_id = p_reporter_id
        and reports.material_id = v_material_id;
      continue;
    end if;

    if jsonb_typeof(report -> 'price') is distinct from 'number' then
      raise exception 'Price must be a non-negative whole number' using errcode = '22023';
    end if;
    v_price_text := report ->> 'price';
    if v_price_text !~ '^[0-9]{1,16}$' then
      raise exception 'Price must be a non-negative whole number' using errcode = '22023';
    end if;
    v_report_price := v_price_text::bigint;
    if v_report_price < 0 or v_report_price > 9007199254740991 then
      raise exception 'Price is outside the supported range' using errcode = '22023';
    end if;

    insert into public.community_price_reports as reports (
      reporter_id,
      material_id,
      price,
      updated_at
    )
    values (p_reporter_id, v_material_id, v_report_price, now())
    on conflict (reporter_id, material_id) do update
      set price = excluded.price,
          updated_at = case
            when reports.price is distinct from excluded.price
              then excluded.updated_at
            else reports.updated_at
          end;
  end loop;

  insert into public.community_price_estimate_snapshots (
    material_id,
    median_price,
    report_count,
    updated_at
  )
  with recent_reports as (
    select reports.material_id, reports.price, reports.updated_at
    from public.community_price_reports as reports
    where reports.updated_at >= now() - interval '30 days'
  ),
  medians as (
    select reports.material_id,
      percentile_cont(0.5) within group (order by reports.price)::numeric as median_price
    from recent_reports as reports
    group by reports.material_id
  ),
  consensus_reports as (
    select reports.material_id, reports.price, reports.updated_at
    from recent_reports as reports
    join medians using (material_id)
    where abs(reports.price::numeric - medians.median_price) <= medians.median_price * 0.20
  ),
  valid_estimates as (
    select reports.material_id,
      percentile_cont(0.5) within group (order by reports.price)::bigint as median_price,
      count(*)::bigint as report_count,
      max(reports.updated_at) as updated_at
    from consensus_reports as reports
    group by reports.material_id
    having count(*) >= 5
  )
  select
    valid_estimates.material_id,
    valid_estimates.median_price,
    valid_estimates.report_count,
    valid_estimates.updated_at
  from valid_estimates
  on conflict (material_id) do update
    set median_price = excluded.median_price,
        report_count = excluded.report_count,
        updated_at = excluded.updated_at;
end;
$function$;

insert into public.community_price_estimate_snapshots (
  material_id,
  median_price,
  report_count,
  updated_at
)
with recent_reports as (
  select reports.material_id, reports.price, reports.updated_at
  from public.community_price_reports as reports
  where reports.updated_at >= now() - interval '30 days'
),
medians as (
  select reports.material_id,
    percentile_cont(0.5) within group (order by reports.price)::numeric as median_price
  from recent_reports as reports
  group by reports.material_id
),
consensus_reports as (
  select reports.material_id, reports.price, reports.updated_at
  from recent_reports as reports
  join medians using (material_id)
  where abs(reports.price::numeric - medians.median_price) <= medians.median_price * 0.20
),
valid_estimates as (
  select reports.material_id,
    percentile_cont(0.5) within group (order by reports.price)::bigint as median_price,
    count(*)::bigint as report_count,
    max(reports.updated_at) as updated_at
  from consensus_reports as reports
  group by reports.material_id
  having count(*) >= 5
)
select
  valid_estimates.material_id,
  valid_estimates.median_price,
  valid_estimates.report_count,
  valid_estimates.updated_at
from valid_estimates
on conflict (material_id) do update
  set median_price = excluded.median_price,
      report_count = excluded.report_count,
      updated_at = excluded.updated_at;

create or replace function public.remove_community_price_reports(
  p_reporter_id uuid
)
returns void
language sql
security definer
set search_path = ''
as $function$
  delete from public.community_price_reports as reports
  where reports.reporter_id = p_reporter_id;
$function$;

revoke all on function public.community_price_estimates() from public;
revoke all on function public.submit_community_price_reports(uuid, jsonb) from public;
revoke all on function public.remove_community_price_reports(uuid) from public;

grant execute on function public.community_price_estimates() to anon, authenticated;
grant execute on function public.submit_community_price_reports(uuid, jsonb) to anon, authenticated;
grant execute on function public.remove_community_price_reports(uuid) to anon, authenticated;
