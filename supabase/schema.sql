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

create or replace function public.community_price_estimates()
returns table (
  material_id text,
  median_price bigint,
  report_count bigint,
  updated_at timestamptz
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
  )
  select
    reports.material_id,
    percentile_cont(0.5) within group (order by reports.price)::bigint,
    count(*)::bigint,
    max(reports.updated_at)
  from consensus_reports as reports
  group by reports.material_id
  having count(*) >= 5;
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
          updated_at = excluded.updated_at;
  end loop;
end;
$function$;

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
