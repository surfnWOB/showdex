import { describe, expect, it, vi } from 'vitest';
import { type CalcdexPokemonPreset } from '@showdex/interfaces/calc';
import { findMatchingUsage } from './findMatchingUsage';

vi.mock('@showdex/utils/battle/replaceBehemothMoves', () => ({
  replaceBehemothMoves: (_: string, moves: string[]) => moves,
}));

const createUsage = (calcdexId: string, moves: string[]) => ({
  calcdexId,
  source: 'usage',
  speciesForme: 'Charizard',
  altMoves: moves.map((move) => [move, 0.5]),
} as CalcdexPokemonPreset);

const first = createUsage('first', ['Flamethrower', 'Roost', 'Solar Beam']);
const second = createUsage('second', ['Flamethrower', 'Roost']);

describe('findMatchingUsage()', () => {
  it('finds the first one w/ all of the moves', () => {
    expect(findMatchingUsage([second, first], { speciesForme: 'Charizard', moves: ['Solar Beam'] } as CalcdexPokemonPreset))
      .toBe(first);
  });

  it('returns the usage itself when that was applied, even if an earlier one has the same moves', () => {
    const { speciesForme, altMoves } = second;

    expect(findMatchingUsage([first, second], second)).toBe(second);
    expect(findMatchingUsage([first, second], { speciesForme, altMoves, moves: [], presetId: 'second' })).toBe(second);
  });
});
