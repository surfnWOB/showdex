import { env, nonEmptyObject } from '@showdex/utils/core';
import { detectChampionsNatDexFormat } from './detectChampionsNatDexFormat';
import { getGenfulFormat } from './getGenfulFormat';
import { parseBattleFormat } from './parseBattleFormat';

/**
 * Attempts to figure out the default level of Pokemon for the given `format`.
 *
 * * Initially reads from Showdown's `BattleFormats` global, then some hardcoded levels set in the `env`.
 *   - Currently, only two formats have hardcoded default levels: VGC & LC (Little Cup).
 *   - VGC is defined by the `CALCDEX_POKEMON_DEFAULT_VGC_LEVEL` & LC by `CALCDEX_POKEMON_DEFAULT_LC_LEVEL`.
 *   - (Note that as of the time of writing, VGC `BattleFormats` do define a `teambuilderLevel` of `50`.)
 * * `CALCDEX_POKEMON_DEFAULT_LEVEL` will be returned if the level couldn't be determined.
 *   - (& if that isn't defined, `null` will be returned.)
 *
 * @since 1.2.0
 */
export const determineDefaultLevel = (
  format: string,
): number => {
  const {
    gen,
    base: formatBase,
  } = parseBattleFormat(format);

  if (!gen || !formatBase || !nonEmptyObject(BattleFormats)) {
    return null;
  }

  const baseFormat = getGenfulFormat(gen, formatBase);

  const matchedFormat = Object.values(BattleFormats).find((f) => {
    const parsed = parseBattleFormat(f?.id);
    const value = getGenfulFormat(parsed.gen, parsed.base);

    return value === baseFormat;
  });

  if (matchedFormat?.teambuilderLevel) {
    return matchedFormat?.teambuilderLevel;
  }

  if (formatBase.includes('vgc')) {
    return env.int('calcdex-pokemon-default-vgc-level');
  }

  // surfnWOB (keep-ours on upstream merges): unlike most other Champions formats, the Champions NatDex ladder isn't adjusted to 50 (its draft format is, though)
  if (formatBase.includes('champions') && (!detectChampionsNatDexFormat(format) || formatBase.includes('draft'))) {
    return env.int('calcdex-pokemon-default-vgc-level'); // 50
  }

  if (formatBase.includes('lc')) {
    return env.int('calcdex-pokemon-default-lc-level');
  }

  return env.int('calcdex-pokemon-default-level', null);
};
