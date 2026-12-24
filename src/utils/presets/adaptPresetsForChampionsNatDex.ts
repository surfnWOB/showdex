import { type AbilityName, type ItemName, type MoveName } from '@smogon/calc';
import { type CalcdexPokemonPreset } from '@showdex/interfaces/calc';
import { formatId } from '@showdex/utils/core/formatId';
import { nonEmptyObject } from '@showdex/utils/core/nonEmptyObject';
import { evsToStatPoints } from '@showdex/utils/dex/convertStatPoints';
import { detectZMoveFormat } from '@showdex/utils/dex/detectZMoveFormat';
import { getDexForFormat } from '@showdex/utils/dex/getDexForFormat';
import { getMegaForme } from '@showdex/utils/dex/getMegaForme';
import { getPokemonLearnset } from '@showdex/utils/dex/getPokemonLearnset';
import { guessTableFormatKey } from '@showdex/utils/dex/guessTableFormatKey';
import { flattenAlt } from './flattenAlts';

/**
 * Finds what goes in the slot of an unusable `move`.
 *
 * * `altMoves[]` lists the moves slot by slot, so its alternatives are those between itself & the next slot's move.
 */
const findSlotMove = (
  move: MoveName,
  { moves, altMoves }: CalcdexPokemonPreset,
  usable: (value: MoveName) => boolean,
): MoveName => {
  const pool = altMoves?.map(flattenAlt) || [];
  const start = pool.indexOf(move) + 1;

  if (!start) {
    return null;
  }

  const length = pool.slice(start).findIndex((m) => moves.includes(m));

  return pool.slice(start, length < 0 ? undefined : start + length).find(usable) || null;
};

/**
 * Makes sets from other Gen 9 formats usable in the Champions NatDex `format`, leaving out those that can't work there.
 *
 * * Sets are left out when they're built on something that the Pokemon can't have in the `format`:
 *   - a held item that doesn't exist there (e.g., a Z-Crystal on the ladder) or another Pokemon's Mega Stone,
 *   - a move that it can't learn there, or Tera Blast (as there's no Terastallization), &
 *   - an ability that isn't its own (e.g., from *Almost Any Ability*).
 * * A set can still be used if it lists an alternative that does work.
 * * EVs are converted into stat points; IVs, Tera types & levels are removed as they don't apply.
 * * Bans aren't checked since a banned Pokemon wouldn't be in the battle to begin with.
 *
 * @since 1.4.2
 */
export const adaptPresetsForChampionsNatDex = (
  presets: CalcdexPokemonPreset[],
  format: string,
): CalcdexPokemonPreset[] => {
  const dex = getDexForFormat(format);

  if (!dex || !presets?.length) {
    return [];
  }

  // note: the table's list also has some ['header', 'Popular Items'] tuples in it
  const table = BattleTeambuilderTable?.[guessTableFormatKey(format)] as { items?: (string | [string, string])[]; };
  const itemIds = new Set(table?.items?.filter((id) => typeof id === 'string'));
  const zMoves = detectZMoveFormat(format);
  const learnsets: Record<string, Set<string>> = {};
  const abilities: Record<string, Set<string>> = {};

  const usableItem = (speciesForme: string, name: ItemName) => {
    const item = dex.items.get(name);

    return !!item?.exists
      && (!itemIds.size || itemIds.has(formatId(name)))
      && (zMoves || !item.zMove)
      && (!item.megaStone || !!getMegaForme(format, name, speciesForme));
  };

  const usableMove = (speciesForme: string, name: MoveName) => {
    learnsets[speciesForme] ||= new Set(getPokemonLearnset(format, speciesForme).map((m) => formatId(m)));

    const id = formatId(name);

    return id !== 'terablast' && (
      learnsets[speciesForme].has(id.startsWith('hiddenpower') ? 'hiddenpower' : id)
        || learnsets[speciesForme].has('sketch')
    );
  };

  const usableAbility = (speciesForme: string, name: AbilityName) => {
    if (!abilities[speciesForme]) {
      const species = dex.species.get(speciesForme);

      // sets might list the ability before Mega Evolving or after changing formes (e.g., Terapagos' Tera Shell)
      const formes = [
        species,
        species?.isMega && dex.species.get(species.baseSpecies),
        ...(species?.otherFormes || []).map((f) => dex.species.get(f)).filter((s) => s?.battleOnly === species.name),
      ].filter(Boolean);

      abilities[speciesForme] = new Set(formes.flatMap((s) => Object.values(s.abilities || {})).map((a) => formatId(a)));
    }

    return abilities[speciesForme].has(formatId(name));
  };

  return presets.flatMap((preset) => {
    const { speciesForme } = preset;
    const itemWorks = (name: ItemName) => usableItem(speciesForme, name);
    const moveWorks = (name: MoveName) => usableMove(speciesForme, name);
    const abilityWorks = (name: AbilityName) => usableAbility(speciesForme, name);

    const altItems = preset.altItems?.filter((alt) => itemWorks(flattenAlt(alt)));
    const altMoves = preset.altMoves?.filter((alt) => moveWorks(flattenAlt(alt)));
    const altAbilities = preset.altAbilities?.filter((alt) => abilityWorks(flattenAlt(alt)));

    const item = !preset.item || itemWorks(preset.item) ? preset.item : flattenAlt(altItems?.[0]);
    const ability = !preset.ability || abilityWorks(preset.ability) ? preset.ability : flattenAlt(altAbilities?.[0]);

    const moves = (preset.moves || []).reduce<MoveName[]>((prev, move) => [
      ...prev,
      moveWorks(move) ? move : findSlotMove(move, preset, (m) => moveWorks(m) && !prev.includes(m)),
    ], []);

    if ((preset.item && !item) || (preset.ability && !ability) || !moves.every(Boolean)) {
      return [];
    }

    // Champions sets might already be in stat points
    const convert = (evs: Showdown.StatsTable) => (
      preset.format?.includes('champions') && Object.values(evs).every((value) => value <= 32)
        ? { ...evs }
        : evsToStatPoints(evs)
    );

    const output: CalcdexPokemonPreset = {
      ...preset,
      ability,
      item,
      moves,
      ...(altAbilities && { altAbilities }),
      ...(altItems && { altItems }),
      ...(altMoves && { altMoves }),
      ...(nonEmptyObject(preset.evs) && { evs: convert(preset.evs) }),
      ...(preset.spreads && {
        spreads: preset.spreads.map((spread) => ({ ...spread, ivs: {}, evs: convert(spread.evs) })),
      }),
    };

    delete output.ivs;
    delete output.level;
    delete output.teraTypes;

    return [output];
  });
};
