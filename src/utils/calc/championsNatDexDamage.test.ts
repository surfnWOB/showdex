import {
  calculate,
  Field,
  Generations,
  Move,
  Pokemon,
  type AbilityName,
  type ItemName,
  type MoveName,
  type StatID,
  type StatusName,
  type Terrain,
  type Weather,
} from '@smogon/calc';
import { describe, expect, it, vi } from 'vitest';
import { type CalcdexPokemon } from '@showdex/interfaces/calc';
import { calcMoveBasePower } from './calcMoveBasePower';

vi.mock('@showdex/utils/dex', () => ({
  detectGenFromFormat: () => 9,
  detectLegacyGen: () => false,
  getDexForFormat: () => ({
    moves: { get: (name: MoveName) => ({ exists: true, name, type: 'Normal', basePower: 0 }) },
  }),
}));

const format = 'gen9championsnationaldex';
const gen = Generations.get(9);

interface Fighter {
  species: string;
  ability: string;
  item?: string;
  boostedStat?: Exclude<StatID, 'hp'>;
  status?: StatusName;
}

interface Receipt {
  rule: string;
  attacker: Fighter;
  defender: Fighter;
  move: string;
  weather?: Weather;
  terrain?: Terrain;
  rolls: number[];
}

// Receipts from gen9championsnationaldex's real Battle turns: level 100, 31 IVs, no stat points,
// neutral natures, non-critical hits, each damage roll from 85 to 100.
const receipts: Receipt[] = [
  {
    rule: 'Mold Breaker ignores Aura Guard',
    attacker: { species: 'Excadrill', ability: 'Mold Breaker' },
    defender: { species: 'Lucario-Mega-Z', ability: 'Aura Guard' },
    move: 'Rapid Spin',
    rolls: [31, 32, 32, 33, 33, 33, 34, 34, 34, 35, 35, 36, 36, 36, 37, 37],
  },
  {
    rule: 'Sunsteel Strike ignores Aura Guard',
    attacker: { species: 'Solgaleo', ability: 'Full Metal Body' },
    defender: { species: 'Lucario-Mega-Z', ability: 'Aura Guard' },
    move: 'Sunsteel Strike',
    rolls: [94, 96, 96, 98, 99, 100, 101, 102, 103, 105, 105, 107, 108, 109, 110, 111],
  },
  {
    rule: 'Knock Off gets no boost when Raichu-Alola holds a Raichu Mega Stone',
    attacker: { species: 'Excadrill', ability: 'Sand Rush' },
    defender: { species: 'Raichu-Alola', ability: 'Surge Surfer', item: 'Raichunite Y' },
    move: 'Knock Off',
    rolls: [210, 212, 214, 218, 220, 222, 224, 228, 230, 232, 234, 238, 240, 242, 244, 248],
  },
  {
    rule: "Knock Off gets no boost from the holder's own Mega Stone",
    attacker: { species: 'Excadrill', ability: 'Sand Rush' },
    defender: { species: 'Raichu', ability: 'Static', item: 'Raichunite Y' },
    move: 'Knock Off',
    rolls: [98, 99, 100, 102, 103, 104, 105, 106, 107, 109, 110, 111, 112, 113, 114, 116],
  },
  {
    rule: "Knock Off is boosted by another species' Mega Stone",
    attacker: { species: 'Excadrill', ability: 'Sand Rush' },
    defender: { species: 'Garchomp', ability: 'Rough Skin', item: 'Raichunite Y' },
    move: 'Knock Off',
    rolls: [95, 96, 97, 98, 99, 100, 101, 103, 104, 105, 106, 107, 108, 109, 110, 112],
  },
  {
    rule: 'Acrobatics is doubled once Booster Energy is spent',
    attacker: {
      species: 'Roaring Moon', ability: 'Protosynthesis', item: 'Booster Energy', boostedStat: 'atk',
    },
    defender: { species: 'Garchomp', ability: 'Rough Skin' },
    move: 'Acrobatics',
    rolls: [142, 144, 146, 147, 149, 151, 152, 154, 156, 157, 159, 161, 162, 164, 166, 168],
  },
  {
    rule: 'Acrobatics is not doubled while the sun keeps Booster Energy unspent',
    attacker: {
      species: 'Roaring Moon', ability: 'Protosynthesis', item: 'Booster Energy', boostedStat: 'atk',
    },
    defender: { species: 'Torkoal', ability: 'Drought' },
    move: 'Acrobatics',
    weather: 'Sun',
    rolls: [51, 52, 53, 53, 54, 54, 55, 56, 56, 57, 57, 58, 59, 59, 60, 61],
  },
  {
    rule: 'Poltergeist hits a target whose Booster Energy is unspent on Electric Terrain',
    attacker: { species: 'Pincurchin', ability: 'Electric Surge' },
    defender: {
      species: 'Iron Valiant', ability: 'Quark Drive', item: 'Booster Energy', boostedStat: 'atk',
    },
    move: 'Poltergeist',
    terrain: 'Electric',
    rolls: [87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 103],
  },
  {
    rule: 'Mega Sol keeps the rain from weakening Solar Beam',
    attacker: { species: 'Meganium-Mega', ability: 'Mega Sol' },
    defender: { species: 'Garchomp', ability: 'Rough Skin' },
    move: 'Solar Beam',
    weather: 'Rain',
    rolls: [202, 204, 207, 208, 211, 214, 216, 219, 220, 223, 226, 228, 231, 232, 235, 238],
  },
  {
    rule: 'Mega Sol ignores the Defense that snow gives Ice types',
    attacker: { species: 'Meganium-Mega', ability: 'Mega Sol' },
    defender: { species: 'Abomasnow', ability: 'Snow Warning' },
    move: 'Body Slam',
    weather: 'Snow',
    rolls: [73, 73, 74, 75, 76, 77, 78, 79, 79, 80, 81, 82, 83, 84, 85, 86],
  },
  {
    rule: 'Mega Sol ignores the Sp. Def that sand gives Rock types',
    attacker: { species: 'Meganium-Mega', ability: 'Mega Sol' },
    defender: { species: 'Tyranitar', ability: 'Sand Stream' },
    move: 'Energy Ball',
    weather: 'Sand',
    rolls: [266, 270, 272, 276, 278, 282, 284, 288, 290, 294, 296, 300, 302, 306, 308, 314],
  },
  {
    rule: 'Toxic Boost doubles Facade while badly poisoned',
    attacker: { species: 'Zangoose', ability: 'Toxic Boost', status: 'tox' },
    defender: { species: 'Iron Treads', ability: 'Quark Drive' },
    move: 'Facade',
    rolls: [144, 147, 148, 150, 151, 153, 155, 156, 159, 160, 162, 163, 165, 167, 168, 171],
  },
  {
    rule: 'Toxic Boost doubles Knock Off while poisoned',
    attacker: { species: 'Zangoose', ability: 'Toxic Boost', status: 'psn' },
    defender: { species: 'Garchomp', ability: 'Rough Skin' },
    move: 'Knock Off',
    rolls: [110, 111, 113, 114, 115, 117, 118, 119, 120, 122, 123, 124, 126, 127, 128, 130],
  },
  {
    rule: 'Flower Gift raises the Attack of Cherrim in its Sunshine forme',
    attacker: { species: 'Cherrim-Sunshine', ability: 'Flower Gift' },
    defender: { species: 'Garchomp', ability: 'Rough Skin' },
    move: 'Body Slam',
    weather: 'Sun',
    rolls: [63, 64, 65, 66, 66, 67, 68, 69, 69, 70, 71, 72, 72, 73, 74, 75],
  },
  {
    rule: 'Flower Gift raises the Sp. Def of Cherrim in its Sunshine forme',
    attacker: { species: 'Garchomp', ability: 'Rough Skin' },
    defender: { species: 'Cherrim-Sunshine', ability: 'Flower Gift' },
    move: 'Flamethrower',
    weather: 'Sun',
    rolls: [134, 134, 136, 138, 140, 142, 142, 144, 146, 148, 150, 150, 152, 154, 156, 158],
  },
];

const createPokemon = (fighter: Fighter) => new Pokemon(gen, fighter.species, {
  ability: fighter.ability as AbilityName,
  item: fighter.item as ItemName,
  boostedStat: fighter.boostedStat,
  status: fighter.status,
});

describe('Champions NatDex damage', () => {
  it.each(receipts)('$rule', ({ attacker, defender, move, weather, terrain, rolls }) => {
    const result = calculate(
      gen,
      createPokemon(attacker),
      createPokemon(defender),
      new Move(gen, move),
      new Field({ weather, terrain }),
      { champions: true },
    );

    expect(result.damage).toEqual(rolls);
  });

  // from a gen9nationaldex turn, as above
  it('Toxic Boost stays at 1.5x outside of Champions', () => {
    const attacker = createPokemon({ species: 'Zangoose', ability: 'Toxic Boost', status: 'tox' });
    const defender = createPokemon({ species: 'Iron Treads', ability: 'Quark Drive' });

    expect(calculate(gen, attacker, defender, new Move(gen, 'Facade'), new Field()).damage)
      .toEqual([109, 110, 111, 113, 114, 115, 117, 118, 119, 120, 122, 123, 124, 126, 127, 129]);
  });

  // 357 max HP; the server rounds 178.5 down
  it.each(['Super Fang', 'Ruination', "Nature's Madness"])('%s takes half of the HP that is left', (move) => {
    const attacker = createPokemon({ species: 'Raticate', ability: 'Guts' });
    const defender = createPokemon({ species: 'Garchomp', ability: 'Rough Skin' });

    expect(calculate(gen, attacker, defender, new Move(gen, move), new Field()).damage).toBe(178);
  });

  it('Endeavor brings the target down to the HP of the attacker', () => {
    const attacker = createPokemon({ species: 'Shuckle', ability: 'Sturdy' });
    const defender = createPokemon({ species: 'Garchomp', ability: 'Rough Skin' });

    attacker.originalCurHP = 1;

    expect(calculate(gen, attacker, defender, new Move(gen, 'Endeavor'), new Field()).damage).toBe(356);
  });

  it('Dragonize gives Normal moves the 1.2x boost of the other type-changing abilities', () => {
    const calcPower = (ability: string) => calcMoveBasePower(format, {
      speciesForme: 'Feraligatr-Mega',
      ability,
    } as CalcdexPokemon, 'Return' as MoveName);

    expect(calcPower('Sheer Force')).toBe(102);
    expect(calcPower('Dragonize')).toBe(122);
  });
});
