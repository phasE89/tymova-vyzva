-- TENHLE SOUBOR DO SUPABASE NEVKLÁDEJ. Chybí v něm nastavení týmu a hra by nefungovala.
-- Spusť `npm run databaze` a do SQL editoru vlož celý soubor databaze.sql, který vznikne.
--
-- The whole database of the challenge, for an empty Supabase project. The script adds the settings from vyzva.config.ts.
--
-- Only the app's server talks to the database, with the service key. Row security is on, there is no policy
-- and no grant for the public keys, so a visitor with the anonymous key reads nothing.
--
-- Rules of the game (points, badges, daily limits) live in lib/. The database keeps what must hold even when
-- two phones write at once: one revision number, unique rows and sane numbers.
begin;

-- {"nozicky": 120, "drepy": 30}: any drills, whole numbers from 0.
create function public.challenge_amounts(amounts jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(amounts) <> 'object' then false else not exists (
    select 1 from jsonb_each(amounts) a
    where a.key !~ '^[a-z]{1,30}$' or jsonb_typeof(a.value) <> 'number' or a.value::text !~ '^[0-9]{1,6}$') end;
$$;

create table public.settings (
  id integer primary key default 1 check (id = 1),
  -- Every change of players, trainings, badges, passes or settings raises it (challenge_commit).
  revision bigint not null default 0,
  -- Reactions have a number of their own, so they never make anybody's change start again.
  reactions bigint not null default 0,
  team_name text not null check (length(team_name) between 1 and 100),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  goal_points integer not null check (goal_points > 0),
  daily_goal_points integer not null check (daily_goal_points > 0),
  -- The goal follows the number of players until the coach types his own.
  goal_auto boolean not null default true,
  daily_point_cap integer not null check (daily_point_cap > 0),
  streak_min_points integer not null check (streak_min_points > 0),
  drill_caps jsonb not null check (public.challenge_amounts(drill_caps)),
  -- [{"id","points","title","description"}], growing; the last one is the goal.
  milestones jsonb not null check (jsonb_typeof(milestones) = 'array'),
  allow_logging_outside_window boolean not null default false
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  -- First name or nickname only, never a surname.
  name text not null check (length(name) between 1 and 40),
  jersey_number integer not null unique check (jersey_number between 0 and 999),
  -- scrypt salt:hash; null until the player chooses a PIN.
  pin_hash text,
  avatar text check (avatar ~ '^[a-z0-9_-]{1,40}$'),
  worn_badge text check (worn_badge ~ '^[a-z0-9_]{1,60}$'),
  -- One-time finds: id -> day.
  deeds jsonb not null default '{}' check (jsonb_typeof(deeds) = 'object'),
  is_active boolean not null default true,
  -- The coach's hidden account: never ranked, no team points.
  is_coach boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index one_coach on public.players(is_coach) where is_coach;

create table public.training_logs (
  id uuid primary key,
  player_id uuid not null references public.players on delete cascade,
  amounts jsonb not null check (public.challenge_amounts(amounts)),
  raw_points integer not null check (raw_points >= 0),
  awarded_points integer not null check (awarded_points between 0 and raw_points),
  log_date date not null,
  created_at timestamptz not null
);
create index training_player on public.training_logs(player_id, log_date);

create table public.player_badges (
  player_id uuid not null references public.players on delete cascade,
  code text not null check (code ~ '^[a-z0-9_]{1,60}$'),
  unlocked_at timestamptz not null,
  primary key (player_id, code)
);

-- The team's feed. The id says what happened ("full_day-<player>-<day>"), so nothing is announced twice.
create table public.feed_events (
  id text primary key check (id ~ '^[a-z0-9_-]{1,120}$'),
  player_id uuid references public.players on delete cascade,
  kind text not null check (kind in ('training','full_day','badge','streak','team_day','milestone','goal')),
  data jsonb not null default '{}',
  -- A training's post shows the amounts of its training and goes with it.
  log_id uuid references public.training_logs on delete cascade,
  created_at timestamptz not null
);
create index feed_recent on public.feed_events(created_at desc, id desc);

create table public.reactions (
  event_id text not null references public.feed_events on delete cascade,
  player_id uuid not null references public.players on delete cascade,
  emoji text not null check (length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (event_id, player_id)
);
create index reactions_player on public.reactions(player_id);

create table public.passes (
  id uuid primary key,
  from_player uuid not null references public.players on delete cascade,
  to_player uuid not null references public.players on delete cascade,
  day date not null,
  created_at timestamptz not null,
  -- When the receiver passed back or put it aside; `returned` tells which.
  settled_at timestamptz,
  returned boolean not null default false,
  unique (from_player, to_player, day),
  check (from_player <> to_player)
);

-- Sign-ins and visits for the coach.
create table public.activity_log (
  id bigint generated always as identity primary key,
  player_id uuid references public.players on delete cascade,
  kind text not null check (kind in ('pin_set','login','visit','guest','party')),
  created_at timestamptz not null,
  check ((player_id is null) = (kind = 'guest'))
);
create index activity_recent on public.activity_log(created_at desc);
create index activity_player on public.activity_log(player_id, created_at desc);

-- Tries of a PIN in a running window, by account and device.
create table public.login_windows (
  scope text primary key,
  started_at timestamptz not null default now(),
  attempts integer not null default 1
);

-- What the whole team shares: the parents' PIN and the team's code.
create table public.entrances (
  id integer primary key default 1 check (id = 1),
  -- Null keeps the parents' entrance closed.
  pin_hash text,
  -- A new PIN (or closing) changes it and so ends every guest session.
  generation text not null default gen_random_uuid()::text,
  changed_at timestamptz,
  -- Kept readable: the coach sends it to the children in the link. Null: anybody with the address sees the roster.
  team_code text check (team_code ~ '^[A-Z2-9]{6}$')
);
insert into public.entrances default values;

-- ---------------------------------------------------------------- reads

create function public.challenge_players() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'revision', (select s.revision from public.settings s),
    'settings', (select to_jsonb(s) - 'id' - 'revision' - 'reactions' from public.settings s),
    'players', coalesce((select jsonb_agg(p order by p.jersey_number) from public.players p), '[]'));
$$;

-- What a change is decided from, all of one moment. With an actor only that player's rows come and the points
-- of the others are summed by day; without one (the coach) everything does.
create function public.challenge_read(actor uuid) returns jsonb
language sql stable set search_path = '' as $$
  select public.challenge_players() || jsonb_build_object(
    'actor', actor,
    'training_logs', coalesce((select jsonb_agg(l) from public.training_logs l where actor is null or l.player_id = actor), '[]'),
    'player_badges', coalesce((select jsonb_agg(b) from public.player_badges b where actor is null or b.player_id = actor), '[]'),
    'feed_events', coalesce((select jsonb_agg(e) from public.feed_events e
      where e.kind not in ('training','badge') and (actor is null or e.player_id = actor or e.player_id is null)), '[]'),
    'passes', coalesce((select jsonb_agg(x) from public.passes x where actor is null or actor in (x.from_player, x.to_player)), '[]'),
    'cheers', coalesce((select jsonb_object_agg(c.player_id, c.n) from (
      select r.player_id, count(*) as n from public.reactions r where actor is null or r.player_id = actor group by r.player_id) c), '{}'),
    'other_days', coalesce((select jsonb_object_agg(d.log_date, d.points) from (
      select l.log_date, sum(l.awarded_points) as points from public.training_logs l join public.players p on p.id = l.player_id
      where actor is not null and l.player_id <> actor and p.is_active and not p.is_coach group by l.log_date) d), '{}'));
$$;

-- What the ranking and the coach's lists count from, by player: points of each day, all amounts and those of `today`,
-- when the points last grew, and the badges from the newest. The trainings themselves stay here: a big team has thousands.
create function public.challenge_sums(today date) returns jsonb
language sql stable set search_path = '' as $$
  with days as (
    select d.player_id, jsonb_object_agg(d.log_date, d.points) as days, max(d.reached) as reached from (
      select l.player_id, l.log_date, sum(l.awarded_points) as points, max(l.created_at) filter (where l.awarded_points > 0) as reached
      from public.training_logs l group by l.player_id, l.log_date) d group by d.player_id),
  amounts as (
    select a.player_id, jsonb_object_agg(a.key, a.total) as amounts, jsonb_object_agg(a.key, a.today) filter (where a.today > 0) as today from (
      select l.player_id, x.key, sum(x.value::integer) as total, sum(x.value::integer) filter (where l.log_date = challenge_sums.today) as today
      from public.training_logs l, jsonb_each_text(l.amounts) x group by l.player_id, x.key) a group by a.player_id),
  badges as (
    select b.player_id, jsonb_agg(b.code order by b.unlocked_at desc, b.code) as badges from public.player_badges b group by b.player_id)
  select coalesce(jsonb_object_agg(p.id, jsonb_build_object('days', coalesce(d.days, '{}'), 'reached', d.reached,
    'amounts', coalesce(a.amounts, '{}'), 'today', coalesce(a.today, '{}'), 'badges', coalesce(b.badges, '[]'))), '{}')
  from public.players p left join days d on d.player_id = p.id left join amounts a on a.player_id = p.id left join badges b on b.player_id = p.id;
$$;

-- One page of the feed (31 rows: the last one says there is more) and, with `today`, everything the main screen shows.
create function public.challenge_page(actor uuid, cursor_time timestamptz, cursor_id text, today date) returns jsonb
language sql stable set search_path = '' as $$
  with page as materialized (
    select e.id, e.player_id, e.kind, e.created_at,
      case when l.id is null then e.data else jsonb_build_object('amounts', l.amounts, 'points', l.awarded_points) end as data
    from public.feed_events e left join public.training_logs l on l.id = e.log_id left join public.players p on p.id = e.player_id
    where (e.player_id is null or (p.is_active and not p.is_coach))
      and (cursor_time is null or (e.created_at, e.id) < (cursor_time, cursor_id))
    order by e.created_at desc, e.id desc limit 31)
  select public.challenge_players() || jsonb_build_object(
    'feed_events', coalesce((select jsonb_agg(page order by page.created_at desc, page.id desc) from page), '[]'),
    'reactions', coalesce((select jsonb_agg(r order by r.created_at) from public.reactions r join page on page.id = r.event_id), '[]'))
  || case when today is null then '{}' else jsonb_build_object(
    'reactions_revision', (select s.reactions from public.settings s),
    'sums', public.challenge_sums(today),
    'training_logs', coalesce((select jsonb_agg(l) from public.training_logs l where l.player_id = actor), '[]'),
    'player_badges', coalesce((select jsonb_agg(b) from public.player_badges b where b.player_id = actor), '[]'),
    'passes', coalesce((select jsonb_agg(x) from public.passes x where actor in (x.from_player, x.to_player)), '[]'),
    'cheers', (select count(*) from public.reactions r where r.player_id = actor)) end;
$$;

-- Two numbers that tell an open screen whether anything has changed since it last asked.
create function public.challenge_revision() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('revision', s.revision, 'reactions_revision', s.reactions) from public.settings s;
$$;

-- The coach's page: the sums and what happened since the given moment, the newest first.
create function public.challenge_coach(today date, since timestamptz) returns jsonb
language sql stable set search_path = '' as $$
  select public.challenge_players() || jsonb_build_object(
    'sums', public.challenge_sums(today),
    'recent', coalesce((select jsonb_agg(r order by r.at desc) from (
      select * from (select l.created_at as at, l.player_id as player, 'training' as kind from public.training_logs l where l.created_at >= since order by 1 desc limit 200) t
      union all
      -- Badges won at once are one line.
      select * from (select distinct b.unlocked_at, b.player_id, 'badge' from public.player_badges b where b.unlocked_at >= since order by 1 desc limit 200) t
      union all
      select * from (select a.created_at, a.player_id, a.kind from public.activity_log a where a.created_at >= since order by 1 desc limit 200) t) r), '[]'),
    'last_seen', coalesce((select jsonb_object_agg(m.player_id, m.at) from (
      select a.player_id, max(a.created_at) as at from public.activity_log a where a.player_id is not null group by a.player_id) m), '{}'));
$$;
-- The newest trainings, of one player or one day when asked.
create function public.challenge_logs(player uuid, day date, most integer) returns jsonb
language sql stable set search_path = '' as $$
  with found as materialized (
    select l.* from public.training_logs l join public.players p on p.id = l.player_id
    where not p.is_coach and (player is null or l.player_id = player) and (day is null or l.log_date = day))
  select jsonb_build_object('total', (select count(*) from found), 'logs', coalesce((select jsonb_agg(f order by f.log_date desc, f.created_at desc, f.id) from (
    select * from found order by log_date desc, created_at desc, id limit most) f), '[]'));
$$;

-- ---------------------------------------------------------------- writes

-- Stores one change made of several rows, but only on top of the revision it was decided from. False: somebody
-- was faster and the server decides again (lib/server/store.ts).
create function public.challenge_commit(expected_revision bigint, changes jsonb) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.settings where revision = expected_revision for update;
  if not found then return false; end if;
  -- A new training must never land on another player's.
  if exists (select 1 from public.training_logs l join jsonb_array_elements(changes->'training_logs') n on l.id = (n->>'id')::uuid
             where l.player_id <> (n->>'player_id')::uuid) then
    raise exception 'this training belongs to another player' using errcode = '23505';
  end if;

  delete from public.feed_events where id in (select jsonb_array_elements_text(changes->'removed'->'feed_events'));
  delete from public.training_logs where id in (select jsonb_array_elements_text(changes->'removed'->'training_logs')::uuid);

  insert into public.players select * from jsonb_populate_recordset(null::public.players, changes->'players')
  on conflict (id) do update set name = excluded.name, jersey_number = excluded.jersey_number, pin_hash = excluded.pin_hash,
    avatar = excluded.avatar, worn_badge = excluded.worn_badge, deeds = excluded.deeds, is_active = excluded.is_active;
  insert into public.training_logs select * from jsonb_populate_recordset(null::public.training_logs, changes->'training_logs')
  on conflict (id) do update set amounts = excluded.amounts, raw_points = excluded.raw_points,
    awarded_points = excluded.awarded_points, log_date = excluded.log_date, created_at = excluded.created_at;
  insert into public.player_badges select * from jsonb_populate_recordset(null::public.player_badges, changes->'player_badges')
  on conflict do nothing;
  -- A post that is there already only moves, with its training, to another day.
  insert into public.feed_events select * from jsonb_populate_recordset(null::public.feed_events, changes->'feed_events')
  on conflict (id) do update set created_at = excluded.created_at;
  insert into public.passes select * from jsonb_populate_recordset(null::public.passes, changes->'passes')
  on conflict (id) do update set settled_at = excluded.settled_at, returned = excluded.returned;

  if changes ? 'settings' then
    update public.settings s set (team_name, start_date, end_date, goal_points, daily_goal_points, goal_auto,
      daily_point_cap, streak_min_points, drill_caps, milestones, allow_logging_outside_window) =
      (n.team_name, n.start_date, n.end_date, n.goal_points, n.daily_goal_points, n.goal_auto,
      n.daily_point_cap, n.streak_min_points, n.drill_caps, n.milestones, n.allow_logging_outside_window)
    from jsonb_populate_record(null::public.settings, changes->'settings') n where s.id = 1;
  end if;
  update public.settings set revision = revision + 1 where id = 1;
  return true;
end $$;

-- Reactions are frequent and touch nothing else, so they skip challenge_commit. One per post and player, none on an
-- own post. Returns how many posts the player reacts to, or null when the post is gone, or -1 for an own post.
create function public.challenge_react(actor uuid, event text, glyph text, enabled boolean) returns integer
language plpgsql set search_path = '' as $$
declare author uuid;
begin
  -- First, in the same order as challenge_commit, so the two never wait for each other.
  update public.settings set reactions = reactions + 1 where id = 1;
  select e.player_id into author from public.feed_events e left join public.players p on p.id = e.player_id
  where e.id = event and (e.player_id is null or (p.is_active and not p.is_coach)) for share of e;
  if not found then return null; end if;
  if author = actor then return -1; end if;
  if enabled then
    insert into public.reactions(event_id, player_id, emoji) values (event, actor, glyph)
    on conflict (event_id, player_id) do update set emoji = excluded.emoji;
  else
    delete from public.reactions where event_id = event and player_id = actor and emoji = glyph;
  end if;
  return (select count(*) from public.reactions where player_id = actor);
end $$;

-- The clean start before the first day: trainings, badges, posts, finds and passes go; players, PINs, pictures
-- and settings stay. Trainings outside the dates are switched off. False and nothing deleted: the challenge has begun
-- or somebody has stored something since the coach's page was checked (the row is locked, so nobody can in between).
create function public.challenge_clear(expected_revision bigint, today date) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.settings where revision = expected_revision and start_date > today for update;
  if not found then return false; end if;
  update public.settings set revision = revision + 1, allow_logging_outside_window = false where id = 1;
  -- Supabase refuses a delete or an update without a condition.
  delete from public.feed_events where id is not null;
  delete from public.training_logs where id is not null;
  delete from public.player_badges where code is not null;
  delete from public.passes where id is not null;
  delete from public.activity_log where id is not null;
  update public.players set worn_badge = null, deeds = '{}' where id is not null;
  return true;
end $$;

-- ---------------------------------------------------------------- sign-ins

-- One more wrong try in a window of so many minutes; returns how many there are.
create function public.challenge_count(scope text, minutes integer) returns integer
language sql set search_path = '' as $$
  insert into public.login_windows as w(scope) values (challenge_count.scope)
  on conflict (scope) do update set
    attempts = case when w.started_at < now() - make_interval(mins => minutes) then 1 else least(w.attempts + 1, 10000) end,
    started_at = case when w.started_at < now() - make_interval(mins => minutes) then now() else w.started_at end
  returning attempts;
$$;
-- May this device try a PIN? Eight wrong ones in ten minutes. When the account has had more than `most` wrong ones
-- in an hour from anywhere, a device gets only three, but never none: the owner's right PIN still opens it.
-- The try counts as wrong at once, so many sent together do not slip through; the right PIN takes it back below.
create function public.challenge_attempt(device text, account text, most integer) returns boolean
language plpgsql set search_path = '' as $$
declare busy boolean;
begin
  select w.attempts >= most into busy from public.login_windows w where w.scope = account and w.started_at > now() - interval '1 hour';
  if public.challenge_count(device, 10) > (case when busy then 3 else 8 end) then return false; end if;
  perform public.challenge_count(account, 60);
  return true;
end $$;
create function public.challenge_attempt_right(device text, account text) returns void
language sql set search_path = '' as $$
  delete from public.login_windows w where w.scope = device;
  update public.login_windows w set attempts = greatest(w.attempts - 1, 0) where w.scope = account;
$$;

-- A visit is noted at most once in ten minutes; the coach's account leaves no trace.
create function public.challenge_note(actor uuid, what text, stamp timestamptz) returns void
language sql set search_path = '' as $$
  insert into public.activity_log(player_id, kind, created_at)
  select actor, what, stamp
  where not exists (select 1 from public.players p where p.id = actor and p.is_coach)
    and (what <> 'visit' or not exists (
      select 1 from public.activity_log a where a.player_id = actor and a.created_at > stamp - interval '10 minutes'));
$$;

create function public.challenge_entrances() returns jsonb
language sql stable set search_path = '' as $$ select to_jsonb(e) - 'id' from public.entrances e; $$;
create function public.challenge_guest_set(hash text, stamp timestamptz) returns void
language sql set search_path = '' as $$
  update public.entrances set pin_hash = hash, generation = gen_random_uuid()::text, changed_at = stamp where id = 1;
$$;
create function public.challenge_code_set(code text) returns void
language sql set search_path = '' as $$
  update public.entrances set team_code = code where id = 1;
$$;

-- ---------------------------------------------------------------- rights: the server only

do $$
declare item text;
begin
  foreach item in array array['settings','players','training_logs','player_badges','feed_events','reactions','passes',
                              'activity_log','login_windows','entrances'] loop
    execute format('alter table public.%I enable row level security', item);
    execute format('revoke all on public.%I from public, anon, authenticated', item);
    execute format('grant select, insert, update, delete on public.%I to service_role', item);
  end loop;
  -- The numbers of activity_log. Older projects hand every new sequence to the public keys as well.
  for item in select c.oid::regclass::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'S' loop
    execute 'revoke all on sequence ' || item || ' from public, anon, authenticated';
    execute 'grant usage on sequence ' || item || ' to service_role';
  end loop;
  for item in select p.oid::regprocedure::text from pg_proc p
              where p.pronamespace = 'public'::regnamespace and p.proname like 'challenge\_%' loop
    execute 'revoke all on function ' || item || ' from public, anon, authenticated';
    execute 'grant execute on function ' || item || ' to service_role';
  end loop;
end $$;

commit;
