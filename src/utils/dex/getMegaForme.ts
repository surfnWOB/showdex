import { type GenerationNum } from '@smogon/calc';
import { getDexForFormat } from './getDexForFormat';
import { hasMegaForme } from './hasMegaForme';

/**
 * Returns the Mega forme that the `speciesForme` Mega Evolves into when holding the `item`.
 *
 * * Returns `null` if the `item` isn't one of its Mega Stones.
 * * Reads the client dex's `megaStone`, which is either:
 *   - a record of who can use the stone, e.g., `{ Charizard: 'Charizard-Mega-Y' }` (current client), or
 *   - only the name of the Mega forme, e.g., `'Charizard-Mega-Y'` (older clients).
 *
 * @example
 * ```ts
 * getMegaForme('gen9nationaldex', 'Charizardite Y', 'Charizard'); // 'Charizard-Mega-Y'
 * getMegaForme('gen9nationaldex', 'Charizardite Y', 'Garchomp'); // null
 * ```
 * @since 1.4.2
 */
export const getMegaForme = (
  format: string | GenerationNum,
  item: string,
  speciesForme: string,
): string => {
  if (!item || !speciesForme) {
    return null;
  }

  const dex = getDexForFormat(format);
  const megaStone = dex?.items.get(item)?.megaStone as string | Record<string, string>;

  if (!megaStone) {
    return null;
  }

  const baseSpecies = dex.species.get(speciesForme)?.baseSpecies;

  if (typeof megaStone === 'string') {
    return dex.species.get(megaStone)?.baseSpecies === baseSpecies ? megaStone : null;
  }

  if (Object.values(megaStone).includes(speciesForme)) {
    return speciesForme;
  }

  // note: only Mega formes can go by their base species here, since other formes might not be able to Mega Evolve
  // (e.g., Raichu-Alola can't use the stones of Raichu)
  return megaStone[speciesForme]
    || (hasMegaForme(speciesForme) && megaStone[baseSpecies])
    || null;
};
