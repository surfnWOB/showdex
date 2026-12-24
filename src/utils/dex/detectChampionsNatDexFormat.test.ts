import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { detectChampionsNatDexFormat } from './detectChampionsNatDexFormat';
import { detectZMoveFormat } from './detectZMoveFormat';
import { determineDefaultLevel } from './determineDefaultLevel';
import { guessTableFormatKey } from './guessTableFormatKey';
import { guessTableFormatSlice } from './guessTableFormatSlice';
import { parseBattleFormat } from './parseBattleFormat';

const Ladder = 'gen9championsnationaldex';
const Draft = 'gen9championsnatdexdraft';

describe('Champions NatDex format facts', () => {
  beforeEach(() => {
    vi.stubGlobal('BattleTeambuilderTable', {
      champions: {},
      natdexchampions: {},
      gen9natdex: {},
    });

    vi.stubGlobal('BattleFormats', {
      [Ladder]: { id: Ladder },
      [Draft]: { id: Draft, teambuilderLevel: 50 },
      gen9championsou: { id: 'gen9championsou', teambuilderLevel: 50 },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('only matches formats that are both Champions & NatDex', () => {
    expect(detectChampionsNatDexFormat(Ladder)).toBe(true);
    expect(detectChampionsNatDexFormat(Draft)).toBe(true);
    expect(detectChampionsNatDexFormat('gen9championsou')).toBe(false);
    expect(detectChampionsNatDexFormat('gen9nationaldex')).toBe(false);
    expect(detectChampionsNatDexFormat(null)).toBe(false);
  });

  // server's rule tables: the ladder format has the Level Clause Mod (max 100), whereas the draft one adjusts to 50
  it('is level 100 on the ladder & level 50 in draft', () => {
    expect(determineDefaultLevel(Ladder)).toBe(100);
    expect(determineDefaultLevel(Draft)).toBe(50);
    expect(determineDefaultLevel('gen9championsou')).toBe(50);
  });

  it('reads the Champions NatDex teambuilder table', () => {
    expect(guessTableFormatKey(Ladder)).toBe('natdexchampions');
    expect(guessTableFormatKey(Draft)).toBe('natdexchampions');
    expect(guessTableFormatKey('gen9championsou')).toBe('champions');
    expect(guessTableFormatKey('gen9nationaldex')).toBe('gen9natdex');
  });

  it('falls back to the Champions table on a client without the NatDex one', () => {
    vi.stubGlobal('BattleTeambuilderTable', { champions: {} });

    expect(guessTableFormatKey(Ladder)).toBe('champions');
  });

  it('starts the forme list from OU on the ladder & from the top in draft', () => {
    expect(guessTableFormatSlice(Ladder)).toEqual(['OU']);
    expect(guessTableFormatSlice(Draft)).toEqual(['AG', 'Uber']);
  });

  it('has readable labels', () => {
    expect(parseBattleFormat(Ladder).label).toBe('Champions NatDex');
    expect(parseBattleFormat(Draft).label).toBe('Champions NatDex Draft');
  });

  // server's rule tables: only the ladder format has the Z-Move Clause
  it('has no Z-Moves on the ladder, unlike the other NatDex formats', () => {
    expect(detectZMoveFormat(Ladder)).toBe(false);
    expect(detectZMoveFormat(Draft)).toBe(true);
    expect(detectZMoveFormat('gen9championsou')).toBe(false);
    expect(detectZMoveFormat('gen9nationaldex')).toBe(true);
    expect(detectZMoveFormat('gen9natdexdraft')).toBe(true);
    expect(detectZMoveFormat('gen7ou')).toBe(true);
    expect(detectZMoveFormat('gen9ou')).toBe(false);
  });
});
