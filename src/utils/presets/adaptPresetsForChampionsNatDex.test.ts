import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type CalcdexPokemonPreset } from '@showdex/interfaces/calc';
import { adaptPresetsForChampionsNatDex } from './adaptPresetsForChampionsNatDex';

const ladder = 'gen9championsnationaldex';
const draft = 'gen9championsnatdexdraft';

const toId = (value: string) => value?.toLowerCase().replace(/[^a-z0-9]+/g, '') || '';

const lookup = (entries: Record<string, unknown>[]) => ({
  get: (name: string) => entries.find((e) => toId(e.name as string) === toId(name)) || { exists: false },
});

const species = [
  { name: 'Charizard', abilities: { 0: 'Blaze', H: 'Solar Power' } },
  { name: 'Charizard-Mega-Y', baseSpecies: 'Charizard', abilities: { 0: 'Drought' }, isMega: true },
  { name: 'Terapagos', abilities: { 0: 'Tera Shift' }, otherFormes: ['Terapagos-Terastal'] },
  { name: 'Terapagos-Terastal', baseSpecies: 'Terapagos', abilities: { 0: 'Tera Shell' }, battleOnly: 'Terapagos' },
  { name: 'Smeargle', abilities: { 0: 'Own Tempo' } },
  { name: 'Garchomp', abilities: { 0: 'Sand Veil', H: 'Rough Skin' } },
].map((s) => ({ exists: true, id: toId(s.name), baseSpecies: s.name, ...s }));

const items = [
  { name: 'Leftovers' },
  { name: 'Choice Specs' },
  { name: 'Charizardite Y', megaStone: { Charizard: 'Charizard-Mega-Y' } },
  { name: 'Firium Z', zMove: true },
  { name: 'Eject Ghost' }, // not in the format's item list
].map((i) => ({ exists: true, id: toId(i.name), ...i }));

const moves = ['Flamethrower', 'Roost', 'Solar Beam', 'Air Slash', 'Focus Blast', 'Tera Blast', 'Boomburst', 'Earthquake', 'Sketch']
  .map((name) => ({ exists: true, id: toId(name), name }));

const dex = { species: lookup(species), items: lookup(items), moves: lookup(moves) };
const learn = (...names: string[]) => Object.fromEntries(names.map((n) => [toId(n), '9a']));

const createPreset = (overrides?: Partial<CalcdexPokemonPreset>) => ({
  calcdexId: 'preset',
  id: 'preset',
  source: 'smogon',
  name: 'Wallbreaker',
  gen: 9,
  format: 'nationaldex',
  speciesForme: 'Charizard',
  ability: 'Solar Power',
  altAbilities: ['Solar Power'],
  item: 'Choice Specs',
  altItems: ['Choice Specs'],
  moves: ['Flamethrower', 'Roost', 'Solar Beam', 'Air Slash'],
  altMoves: ['Flamethrower', 'Roost', 'Solar Beam', 'Air Slash', 'Focus Blast'],
  nature: 'Timid',
  ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
  evs: { hp: 0, atk: 0, def: 4, spa: 252, spd: 0, spe: 252 },
  spreads: [{
    nature: 'Timid',
    ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
    evs: { hp: 0, atk: 0, def: 4, spa: 252, spd: 0, spe: 252 },
  }],
  teraTypes: ['Fire'],
  ...overrides,
} as CalcdexPokemonPreset);

const adapt = (overrides?: Partial<CalcdexPokemonPreset>, format = ladder) => (
  adaptPresetsForChampionsNatDex([createPreset(overrides)], format)[0]
);

describe('adaptPresetsForChampionsNatDex()', () => {
  beforeEach(() => {
    vi.stubGlobal('Dex', { ...dex, mod: () => dex, forGen: () => dex });
    vi.stubGlobal('BattleTeambuilderTable', {
      learnsets: { charizard: { cut: '1' } },
      natdexchampions: {
        items: [['header', 'Items'], 'leftovers', 'choicespecs', 'charizarditey', 'firiumz'],
        learnsets: {
          charizard: learn('Flamethrower', 'Roost', 'Solar Beam', 'Air Slash', 'Focus Blast', 'Tera Blast'),
          garchomp: learn('Earthquake'),
          smeargle: learn('Sketch'),
          terapagos: learn('Earthquake'),
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('turns EVs into stat points', () => {
    const preset = adapt();
    const points = { hp: 0, atk: 0, def: 1, spa: 32, spd: 0, spe: 32 };

    expect(preset.evs).toEqual(points);
    expect(preset.spreads[0].evs).toEqual(points);
  });

  it('leaves sets that already use stat points alone', () => {
    const points = { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 };

    expect(adapt({ format: 'championsvgc2026', evs: points, spreads: null }).evs).toEqual(points);
  });

  it('forgets IVs, the Tera type & the level', () => {
    const preset = adapt({ level: 50 });

    expect(preset.ivs).toBeUndefined();
    expect(preset.spreads[0].ivs).toEqual({});
    expect(preset.teraTypes).toBeUndefined();
    expect(preset.level).toBeUndefined();
  });

  it('keeps the name & original format so the dropdown can label it', () => {
    expect(adapt()).toMatchObject({ calcdexId: 'preset', name: 'Wallbreaker', format: 'nationaldex' });
  });

  it('does not change the preset it was given', () => {
    const preset = createPreset();

    adaptPresetsForChampionsNatDex([preset], ladder);
    expect(preset).toEqual(createPreset());
  });

  it('hides sets built on a Z-Move on the ladder, where they are banned', () => {
    const zSet = { item: 'Firium Z', altItems: ['Firium Z'] } as Partial<CalcdexPokemonPreset>;

    expect(adapt(zSet)).toBeUndefined();
    expect(adapt(zSet, draft)?.item).toBe('Firium Z');
  });

  it('falls back to the first item that works', () => {
    const preset = adapt({ item: 'Firium Z', altItems: ['Firium Z', 'Eject Ghost', 'Leftovers'] } as Partial<CalcdexPokemonPreset>);

    expect(preset.item).toBe('Leftovers');
    expect(preset.altItems).toEqual(['Leftovers']);
  });

  it('hides sets built on Tera Blast, unless another move goes in its slot', () => {
    expect(adapt({
      moves: ['Tera Blast', 'Roost', 'Solar Beam', 'Air Slash'],
      altMoves: ['Tera Blast', 'Roost', 'Solar Beam', 'Air Slash', 'Focus Blast'],
    } as Partial<CalcdexPokemonPreset>)).toBeUndefined();

    const preset = adapt({
      moves: ['Flamethrower', 'Tera Blast', 'Roost', 'Air Slash'],
      altMoves: ['Flamethrower', 'Tera Blast', 'Focus Blast', 'Roost', 'Air Slash'],
    } as Partial<CalcdexPokemonPreset>);

    expect(preset.moves).toEqual(['Flamethrower', 'Focus Blast', 'Roost', 'Air Slash']);
    expect(preset.altMoves).toEqual(['Flamethrower', 'Focus Blast', 'Roost', 'Air Slash']);
  });

  it('hides sets w/ a move or ability the Pokemon cannot have', () => {
    expect(adapt({
      moves: ['Boomburst', 'Roost', 'Solar Beam', 'Air Slash'],
      altMoves: ['Boomburst', 'Roost', 'Solar Beam', 'Air Slash'],
    } as Partial<CalcdexPokemonPreset>)).toBeUndefined();

    expect(adapt({ ability: 'Huge Power', altAbilities: ['Huge Power'] } as Partial<CalcdexPokemonPreset>)).toBeUndefined();
  });

  it('never fills two slots w/ the same move', () => {
    expect(adapt({
      moves: ['Tera Blast', 'Boomburst', 'Solar Beam', 'Air Slash'],
      altMoves: ['Tera Blast', 'Flamethrower', 'Boomburst', 'Flamethrower', 'Roost', 'Solar Beam', 'Air Slash'],
    } as Partial<CalcdexPokemonPreset>).moves).toEqual(['Flamethrower', 'Roost', 'Solar Beam', 'Air Slash']);
  });

  it('allows the ability that a Pokemon gets by changing formes in battle', () => {
    expect(adapt({
      speciesForme: 'Terapagos',
      ability: 'Tera Shell',
      altAbilities: ['Tera Shell'],
      moves: ['Earthquake'],
      altMoves: ['Earthquake'],
    } as Partial<CalcdexPokemonPreset>)?.ability).toBe('Tera Shell');
  });

  it('allows every move but Tera Blast on Pokemon that learn Sketch', () => {
    const smeargle = { speciesForme: 'Smeargle', ability: 'Own Tempo', altAbilities: ['Own Tempo'] };

    expect(adapt({
      ...smeargle,
      moves: ['Boomburst'],
      altMoves: ['Boomburst'],
    } as Partial<CalcdexPokemonPreset>)?.moves).toEqual(['Boomburst']);

    expect(adapt({
      ...smeargle,
      moves: ['Tera Blast'],
      altMoves: ['Tera Blast'],
    } as Partial<CalcdexPokemonPreset>)).toBeUndefined();
  });

  it("keeps Mega sets, but not ones holding another Pokemon's Mega Stone", () => {
    const mega = { ability: 'Drought', altAbilities: ['Drought'], item: 'Charizardite Y', altItems: ['Charizardite Y'] };

    expect(adapt({ ...mega, speciesForme: 'Charizard-Mega-Y' } as Partial<CalcdexPokemonPreset>)?.item).toBe('Charizardite Y');

    expect(adapt({
      ...mega,
      speciesForme: 'Garchomp',
      ability: 'Rough Skin',
      altAbilities: ['Rough Skin'],
      moves: ['Earthquake'],
      altMoves: ['Earthquake'],
    } as Partial<CalcdexPokemonPreset>)).toBeUndefined();
  });
});
