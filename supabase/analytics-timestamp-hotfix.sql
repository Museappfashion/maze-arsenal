-- Mist Maze analytics timestamp repair (2026-10-06)
-- Run this whole file once in the SAME Supabase project's SQL Editor.
-- Replaces only the analytics recording function and restates its existing
-- server-only execution permissions. No tables or recorded data are deleted.
-- CURRENT_TIME is a reserved SQL expression returning time without a date;
-- v_event_time safely holds the timestamp needed by all analytics events.

begin;

create or replace function public.record_developer_usage_server(
  p_user_id uuid,
  p_event text,
  p_donation_key text default null,
  p_seconds integer default 0,
  p_player_name text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event_time timestamptz := clock_timestamp();

  clean_name text := nullif(
    left(trim(coalesce(p_player_name, '')), 20),
    ''
  );

  safe_seconds integer := greatest(
    0,
    least(coalesce(p_seconds, 0), 120)
  );

  wall_seconds integer := 0;
  credited_seconds integer := 0;

  stats public.developer_usage_stats%rowtype;
begin
  if p_user_id is null then
    raise exception 'User id is required';
  end if;

  if p_event is null
     or p_event not in (
       'visitor',
       'game_start',
       'game_finish',
       'playtime',
       'donation'
     ) then
    raise exception 'Invalid analytics event';
  end if;

  if p_event = 'donation'
     and (
       p_donation_key is null
       or p_donation_key not in (
         '1',
         '2',
         '5',
         'custom'
       )
     ) then
    raise exception 'Invalid donation key';
  end if;

  insert into public.developer_usage_stats (
    user_id,
    last_player_name,
    last_seen_at
  )
  values (
    p_user_id,
    clean_name,
    v_event_time
  )
  on conflict (user_id) do nothing;

  select *
  into stats
  from public.developer_usage_stats
  where user_id = p_user_id
  for update;

  if stats.active_run_started_at is not null then
    wall_seconds := greatest(
      0,
      floor(
        extract(
          epoch from (
            v_event_time
            - coalesce(
              stats.last_playtime_at,
              stats.active_run_started_at
            )
          )
        )
      )::integer
    );
  end if;

  if p_event = 'visitor' then
    update public.developer_usage_stats
    set
      last_player_name = coalesce(
        clean_name,
        last_player_name
      ),
      last_seen_at = v_event_time
    where user_id = p_user_id;

    return;
  end if;

  if p_event = 'game_start' then
    if stats.last_game_start_at is null
       or v_event_time - stats.last_game_start_at
          >= interval '2 seconds' then

      credited_seconds := least(
        wall_seconds,
        120
      );

      update public.developer_usage_stats
      set
        last_player_name = coalesce(
          clean_name,
          last_player_name
        ),
        games_started = games_started + 1,
        seconds_played =
          seconds_played + credited_seconds,
        active_run_started_at = v_event_time,
        last_playtime_at = v_event_time,
        last_game_start_at = v_event_time,
        last_seen_at = v_event_time
      where user_id = p_user_id;
    else
      update public.developer_usage_stats
      set
        last_player_name = coalesce(
          clean_name,
          last_player_name
        ),
        last_seen_at = v_event_time
      where user_id = p_user_id;
    end if;

    return;
  end if;

  if p_event = 'playtime' then
    if stats.active_run_started_at is not null then
      credited_seconds := least(
        safe_seconds,
        wall_seconds,
        120
      );

      update public.developer_usage_stats
      set
        last_player_name = coalesce(
          clean_name,
          last_player_name
        ),
        seconds_played =
          seconds_played + credited_seconds,
        last_playtime_at = v_event_time,
        last_seen_at = v_event_time
      where user_id = p_user_id;
    end if;

    return;
  end if;

  if p_event = 'game_finish' then
    if stats.active_run_started_at is not null
       and v_event_time - stats.active_run_started_at
          >= interval '1 second' then

      credited_seconds := least(
        safe_seconds,
        wall_seconds,
        120
      );

      update public.developer_usage_stats
      set
        last_player_name = coalesce(
          clean_name,
          last_player_name
        ),
        games_finished = games_finished + 1,
        seconds_played =
          seconds_played + credited_seconds,
        active_run_started_at = null,
        last_playtime_at = null,
        last_seen_at = v_event_time
      where user_id = p_user_id;
    end if;

    return;
  end if;

  if p_event = 'donation' then
    if stats.last_donation_at is null
       or v_event_time - stats.last_donation_at
          >= interval '2 seconds' then

      update public.developer_usage_stats
      set
        donation_1_attempts =
          donation_1_attempts
          + case
              when p_donation_key = '1' then 1
              else 0
            end,
        donation_2_attempts =
          donation_2_attempts
          + case
              when p_donation_key = '2' then 1
              else 0
            end,
        donation_5_attempts =
          donation_5_attempts
          + case
              when p_donation_key = '5' then 1
              else 0
            end,
        donation_custom_attempts =
          donation_custom_attempts
          + case
              when p_donation_key = 'custom' then 1
              else 0
            end,
        last_donation_at = v_event_time,
        last_seen_at = v_event_time
      where user_id = p_user_id;
    else
      update public.developer_usage_stats
      set last_seen_at = v_event_time
      where user_id = p_user_id;
    end if;
  end if;
end;
$$;

revoke all
  on function public.record_developer_usage_server(
    uuid,
    text,
    text,
    integer,
    text
  )
  from public, anon, authenticated;

grant execute
  on function public.record_developer_usage_server(
    uuid,
    text,
    text,
    integer,
    text
  )
  to service_role;

commit;
