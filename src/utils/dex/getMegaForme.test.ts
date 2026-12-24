import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMegaForme } from './getMegaForme';

const stubStones = (stones: Record<string, unknown>) => {
  const dex = {
    items: { get: (name: string) => ({ exists: name in stones, name, megaStone: stones[name] }) },
    species: { get: (name: string) => ({ exists: true, name, baseSpecies: name.split('-')[0] }) },
  };

  vi.stubGlobal('Dex', { ...dex, forGen: () => dex });
};

describe('getMegaForme()', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads the species -> Mega forme records of the current client', () => {
    stubStones({ 'Charizardite Y': { Charizard: 'Charizard-Mega-Y' } });

    expect(getMegaForme(9, 'Charizardite Y', 'Charizard')).toBe('Charizard-Mega-Y');
    expect(getMegaForme(9, 'Charizardite Y', 'Charizard-Mega-Y')).toBe('Charizard-Mega-Y');
    expect(getMegaForme(9, 'Charizardite Y', 'Garchomp')).toBeNull();
  });

  it('reads the plain Mega forme names of older clients', () => {
    stubStones({ 'Charizardite Y': 'Charizard-Mega-Y' });

    expect(getMegaForme(9, 'Charizardite Y', 'Charizard')).toBe('Charizard-Mega-Y');
    expect(getMegaForme(9, 'Charizardite Y', 'Garchomp')).toBeNull();
  });

  it('returns null for everything that is not a Mega Stone', () => {
    stubStones({ Leftovers: undefined });

    expect(getMegaForme(9, 'Leftovers', 'Charizard')).toBeNull();
    expect(getMegaForme(9, null, 'Charizard')).toBeNull();
  });
});
