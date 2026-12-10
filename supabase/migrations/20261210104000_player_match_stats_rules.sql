-- Value rules for player_match_stats (women's project).
-- These rules apply only when manual_entry is not TRUE.
-- Requires: 20261210091500 (position rule) and 20261210103000 (attack derived stats).

begin;

-- Serve, reception and attack rules that only depend on the row itself.
alter table public.player_match_stats
  add constraint player_match_stats_serve_rules check (
    manual_entry
    or serve_total is null
    or (serve_total > 0 and serve_aces is not null and serve_errors is not null)
    or (serve_total = 0 and serve_aces is null and serve_errors is null)
  ),
  add constraint player_match_stats_reception_rules check (
    manual_entry
    or reception_total is null
    or (reception_total > 0
        and reception_errors is not null
        and reception_positive_pct is not null
        and reception_excellent_pct is not null)
    or (reception_total = 0
        and reception_errors is null
        and reception_positive_pct is null
        and reception_excellent_pct is null)
  ),
  add constraint player_match_stats_attack_rules check (
    manual_entry
    or attack_total is null
    or (attack_total = 0
        and attack_errors is null
        and attack_blocked is null
        and attack_kills is null
        and attack_kill_pct is null)
    or (attack_total > 0
        and attack_kills is not null
        and attack_kill_pct is not null
        and (
          (attack_errors is not null and attack_blocked is not null)
          or (attack_errors is null and attack_blocked is null and attack_errors_combined is not null)
        ))
  );

-- Required values when the player has set positions.
-- Needs appearances.player_position_in_match, so it is a trigger, not a CHECK.
create or replace function public.player_match_stats_required_values()
returns trigger
language plpgsql
as $$
declare
  v_position text;
begin
  if new.manual_entry then
    return new;
  end if;

  if new.set1_position is null and new.set2_position is null and new.set3_position is null
     and new.set4_position is null and new.set5_position is null and new.set6_position is null then
    return new;
  end if;

  select a.player_position_in_match into v_position
  from public.appearances a
  where a.appearance_id = new.appearance_id;

  if v_position = 'LIB' then
    if new.plus_minus is null or new.reception_total is null then
      raise exception 'LIB stats need plus_minus and reception_total when sets have positions';
    end if;
  elsif new.points is null
     or new.break_points is null
     or new.plus_minus is null
     or new.serve_total is null
     or new.reception_total is null
     or new.attack_total is null
     or new.block_points is null then
    raise exception 'Stats need points, break_points, plus_minus, serve_total, reception_total, attack_total and block_points when sets have positions';
  end if;

  return new;
end;
$$;

drop trigger if exists player_match_stats_required_values on public.player_match_stats;

create trigger player_match_stats_required_values
before insert or update on public.player_match_stats
for each row
execute function public.player_match_stats_required_values();

-- attack_kill_pct vs kills / total: highlighted for review, never blocks a save.
create or replace view public.attack_kill_pct_check as
select
  stat_id,
  appearance_id,
  attack_total,
  attack_kills,
  attack_kill_pct,
  round(attack_kills::numeric / attack_total * 100, 2) as calculated_kill_pct
from public.player_match_stats
where attack_total > 0
  and attack_kills is not null
  and attack_kill_pct is not null
  and abs(attack_kill_pct - attack_kills::numeric / attack_total * 100) > 0.5;

commit;
