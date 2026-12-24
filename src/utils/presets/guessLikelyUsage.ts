import { type CalcdexPokemon, type CalcdexPokemonPreset } from '@showdex/interfaces/calc';
import { hasMegaForme } from '@showdex/utils/dex/hasMegaForme';
import { flattenAlts } from './flattenAlts';

/**
 * Guesses which of the `usages[]` most likely describes the `pokemon`.
 *
 * * Smogon counts a Pokemon that Mega Evolves separately from the same Pokemon when it doesn't, so before Mega Evolving,
 *   there could be a few to pick from (e.g., Charizard, Charizard-Mega-X & Charizard-Mega-Y).
 *   - What was revealed so far narrows them down, after which it's the most used one.
 * * Assumes that the provided `usages[]` are already pre-selected for this `pokemon`.
 *
 * @since 1.4.2
 */
export const guessLikelyUsage = (
  usages: CalcdexPokemonPreset[],
  pokemon: Pick<CalcdexPokemon, 'speciesForme' | 'revealedMoves'> & Partial<Pick<CalcdexPokemon, 'item' | 'prevItem' | 'transformedForme'>>,
): CalcdexPokemonPreset => {
  // note: selectPokemonPresets() puts the transformedForme's first (& a transformed Pokemon can't Mega Evolve)
  if (pokemon?.transformedForme) {
    return usages?.[0];
  }

  const own = usages?.find((u) => u.speciesForme === pokemon?.speciesForme) || usages?.[0];

  if (!own || hasMegaForme(pokemon?.speciesForme)) {
    return own;
  }

  let candidates = usages.filter((u) => u === own || hasMegaForme(u.speciesForme));
  const revealedItem = pokemon.item || pokemon.prevItem;

  if (revealedItem) {
    candidates = candidates.filter((u) => flattenAlts(u.altItems).includes(revealedItem));
  }

  const matchesMoves = candidates.filter((u) => {
    const pool = flattenAlts(u.altMoves);

    return pokemon.revealedMoves?.every((move) => pool.includes(move));
  });

  if (matchesMoves.length) {
    candidates = matchesMoves;
  }

  return candidates.reduce(
    (prev, usage) => ((usage.formeUsage || 0) > (prev?.formeUsage || 0) ? usage : prev),
    candidates[0],
  ) || own;
};
