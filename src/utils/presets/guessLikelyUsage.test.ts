import { describe, expect, it } from 'vitest';
import { type CalcdexPokemon, type CalcdexPokemonPreset } from '@showdex/interfaces/calc';
import { guessLikelyUsage } from './guessLikelyUsage';

const createUsage = (
  speciesForme: string,
  formeUsage: number,
  items: string[],
  moves: string[],
) => ({
  calcdexId: speciesForme,
  source: 'usage',
  speciesForme,
  formeUsage,
  altItems: items.map((item) => [item, 0.5]),
  altMoves: moves.map((move) => [move, 0.5]),
} as CalcdexPokemonPreset);

// Smogon counts Pokemon that Mega Evolve separately from those that don't
const base = createUsage('Charizard', 0.0004, ['Heavy-Duty Boots', 'Charizardite X'], ['Flamethrower', 'Roost', 'Will-O-Wisp']);
const megaX = createUsage('Charizard-Mega-X', 0.012, ['Charizardite X'], ['Flare Blitz', 'Dragon Dance', 'Roost']);
const megaY = createUsage('Charizard-Mega-Y', 0.0185, ['Charizardite Y'], ['Flamethrower', 'Solar Beam', 'Roost']);
const usages = [base, megaX, megaY];

const guess = (pokemon?: Partial<CalcdexPokemon>) => guessLikelyUsage(usages, {
  speciesForme: 'Charizard',
  revealedMoves: [],
  ...pokemon,
})?.speciesForme;

describe('guessLikelyUsage()', () => {
  it('guesses the most used one when nothing was revealed', () => {
    expect(guess()).toBe('Charizard-Mega-Y');
    expect(guess({ item: null, prevItem: null })).toBe('Charizard-Mega-Y');
  });

  it('goes by the forme once it has Mega Evolved', () => {
    expect(guess({ speciesForme: 'Charizard-Mega-X' })).toBe('Charizard-Mega-X');
  });

  it('goes by the revealed item, even after losing it', () => {
    expect(guess({ item: 'Heavy-Duty Boots' } as Partial<CalcdexPokemon>)).toBe('Charizard');
    expect(guess({ item: null, prevItem: 'Heavy-Duty Boots' } as Partial<CalcdexPokemon>)).toBe('Charizard');
  });

  it("goes by its own forme when the revealed item isn't in any of them", () => {
    expect(guess({ item: 'Leftovers' } as Partial<CalcdexPokemon>)).toBe('Charizard');
  });

  it('goes by the revealed moves', () => {
    expect(guess({ revealedMoves: ['Dragon Dance'] } as Partial<CalcdexPokemon>)).toBe('Charizard-Mega-X');
    expect(guess({ revealedMoves: ['Will-O-Wisp', 'Roost'] } as Partial<CalcdexPokemon>)).toBe('Charizard');
  });

  it('goes by usage when no single one has all of the revealed moves', () => {
    expect(guess({ revealedMoves: ['Hurricane'] } as Partial<CalcdexPokemon>)).toBe('Charizard-Mega-Y');
  });

  it('never picks another non-Mega forme', () => {
    const ogerpon = createUsage('Ogerpon', 0.1, [], []);
    const wellspring = createUsage('Ogerpon-Wellspring', 0.05, [], []);

    expect(guessLikelyUsage([ogerpon, wellspring], { speciesForme: 'Ogerpon-Wellspring', revealedMoves: [] }))
      .toBe(wellspring);
  });

  it('goes by what it transformed into, which is always sorted first', () => {
    const ditto = createUsage('Ditto', 0.0143, ['Choice Scarf'], ['Transform']);
    const garchomp = createUsage('Garchomp', 0.0308, ['Rocky Helmet'], ['Earthquake']);
    const garchompMega = createUsage('Garchomp-Mega-Z', 0.05, ['Garchompite Z'], ['Earthquake']);

    expect(guessLikelyUsage([garchomp, garchompMega, ditto], {
      speciesForme: 'Ditto',
      transformedForme: 'Garchomp',
      revealedMoves: [],
    })).toBe(garchomp);
  });

  it('handles having nothing to guess from', () => {
    expect(guessLikelyUsage([base], { speciesForme: 'Charizard', revealedMoves: [] })).toBe(base);
    expect(guessLikelyUsage([], { speciesForme: 'Charizard', revealedMoves: [] })).toBeUndefined();
  });
});
