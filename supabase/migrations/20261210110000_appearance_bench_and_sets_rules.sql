-- Bench and sets for appearances (run on both women's and men's projects), replacing the sets and bench triggers.
-- Per appearance and version (ALL, AM):
--   manual_entry = TRUE: skipped; appearances bench and sets columns are left as entered by hand.
--   no stats row:        sets are NULL; on_the_bench_am is NULL; on_the_bench_all is left unchanged.
--   all set positions NULL: on_the_bench = TRUE, sets = 0.
--   otherwise: on_the_bench = FALSE, sets_played = filled positions,
--              sets_started = positions 1-6, plus '*' for LIB when it is the only LIB '*' in that set column.

begin;

-- 1. Remove the old sets and bench triggers.
drop trigger if exists player_match_stats_sync_on_the_bench on public.player_match_stats;
drop trigger if exists player_match_stats_sets on public.player_match_stats;
drop trigger if exists appearances_sets on public.appearances;
drop trigger if exists appearances_sets_delete on public.appearances;
drop function if exists public.sync_on_the_bench();
drop function if exists public.trg_player_match_stats_sets();
drop function if exists public.trg_appearances_sets();
drop function if exists public.refresh_match_sets(bigint);

-- 2. Columns.
alter table public.appearances rename column on_the_bench to on_the_bench_all;
alter table public.appearances add column on_the_bench_am boolean;

-- 3. Recalculate one match.
create or replace function public.refresh_match_bench_sets(p_match_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  a record;
  s public.player_match_stats%rowtype;
  v text;
  found_row boolean;
  v_bench boolean;
  v_played integer;
  v_started integer;
  v_positions text[];
  i integer;
  v_val text;
  v_lib_stars integer;
begin
  for a in
    select appearance_id, player_position_in_match
    from public.appearances
    where match_id = p_match_id
  loop
    foreach v in array array['ALL', 'AM'] loop
      select * into s
      from public.player_match_stats
      where appearance_id = a.appearance_id and stats_version = v
      limit 1;
      found_row := found;

      if found_row and s.manual_entry then
        continue;
      end if;

      if not found_row then
        v_bench := null;
        v_played := null;
        v_started := null;
      elsif s.set1_position is null and s.set2_position is null and s.set3_position is null
         and s.set4_position is null and s.set5_position is null and s.set6_position is null then
        v_bench := true;
        v_played := 0;
        v_started := 0;
      else
        v_bench := false;
        v_positions := array[s.set1_position, s.set2_position, s.set3_position,
                             s.set4_position, s.set5_position, s.set6_position];
        v_played := 0;
        v_started := 0;
        for i in 1..6 loop
          v_val := v_positions[i];
          if v_val is null then
            continue;
          end if;
          v_played := v_played + 1;
          if v_val ~ '^[1-6]$' then
            v_started := v_started + 1;
          elsif v_val = '*' and a.player_position_in_match = 'LIB' then
            -- Counts as started only when no other LIB in this match and version has '*' in the same set.
            select count(*) into v_lib_stars
            from public.player_match_stats s2
            join public.appearances a2 on a2.appearance_id = s2.appearance_id
            where a2.match_id = p_match_id
              and a2.player_position_in_match = 'LIB'
              and s2.stats_version = v
              and s2.manual_entry is not true
              and (array[s2.set1_position, s2.set2_position, s2.set3_position,
                         s2.set4_position, s2.set5_position, s2.set6_position])[i] = '*';
            if v_lib_stars = 1 then
              v_started := v_started + 1;
            end if;
          end if;
        end loop;
      end if;

      if v = 'ALL' then
        update public.appearances
        set on_the_bench_all = coalesce(v_bench, on_the_bench_all),
            sets_played_all = v_played,
            sets_started_all = v_started
        where appearance_id = a.appearance_id;
      else
        update public.appearances
        set on_the_bench_am = v_bench,
            sets_played_am = v_played,
            sets_started_am = v_started
        where appearance_id = a.appearance_id;
      end if;
    end loop;
  end loop;
end;
$$;

-- 4. Stats-row changes recalculate the match (old and new match if it moved).
create or replace function public.trg_player_match_stats_bench_sets()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  m_old bigint;
  m_new bigint;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    select match_id into m_old from public.appearances where appearance_id = old.appearance_id;
    if m_old is not null then
      perform public.refresh_match_bench_sets(m_old);
    end if;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    select match_id into m_new from public.appearances where appearance_id = new.appearance_id;
    if m_new is not null and m_new is distinct from m_old then
      perform public.refresh_match_bench_sets(m_new);
    end if;
  end if;
  return null;
end;
$$;

drop trigger if exists player_match_stats_bench_sets on public.player_match_stats;
create trigger player_match_stats_bench_sets
after insert or update or delete on public.player_match_stats
for each row execute function public.trg_player_match_stats_bench_sets();

-- 5. Position or match changes, and appearance deletes, recalculate the match.
create or replace function public.trg_appearances_bench_sets()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    perform public.refresh_match_bench_sets(old.match_id);
    return null;
  end if;
  perform public.refresh_match_bench_sets(new.match_id);
  if tg_op = 'UPDATE' and old.match_id is distinct from new.match_id then
    perform public.refresh_match_bench_sets(old.match_id);
  end if;
  return null;
end;
$$;

drop trigger if exists appearances_bench_sets on public.appearances;
create trigger appearances_bench_sets
after update of player_position_in_match, match_id on public.appearances
for each row execute function public.trg_appearances_bench_sets();

drop trigger if exists appearances_bench_sets_delete on public.appearances;
create trigger appearances_bench_sets_delete
after delete on public.appearances
for each row execute function public.trg_appearances_bench_sets();

-- 6. Backfill every match.
select public.refresh_match_bench_sets(match_id)
from (select distinct match_id from public.appearances) m;

commit;
