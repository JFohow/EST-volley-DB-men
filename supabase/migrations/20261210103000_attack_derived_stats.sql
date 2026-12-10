-- attack_efficiency = (kills - errors - blocked) / total * 100 when errors and blocked are both known,
-- otherwise (kills - attack_errors_combined) / total * 100.
-- attack_errors_combined is entered manually and is not calculated.
-- If the inputs are unknown, the derived value is NULL, never zero.

begin;

create or replace function public.player_match_stats_attack_derived()
returns trigger
language plpgsql
as $$
declare
  errors_total integer;
begin
  if new.attack_errors is not null and new.attack_blocked is not null then
    errors_total := new.attack_errors + new.attack_blocked;
  else
    errors_total := new.attack_errors_combined;
  end if;

  if new.attack_total > 0 and new.attack_kills is not null and errors_total is not null then
    new.attack_efficiency := round(
      (new.attack_kills - errors_total)::numeric / new.attack_total * 100,
      2
    );
  else
    new.attack_efficiency := null;
  end if;

  return new;
end;
$$;

drop trigger if exists player_match_stats_attack_derived on public.player_match_stats;

create trigger player_match_stats_attack_derived
before insert or update of attack_total, attack_kills, attack_errors, attack_blocked, attack_errors_combined
on public.player_match_stats
for each row
execute function public.player_match_stats_attack_derived();

-- Recalculate existing rows through the trigger.
update public.player_match_stats set attack_total = attack_total;

commit;
