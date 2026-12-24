import { describe, expect, it } from 'vitest';
import { evsToStatPoints, evToStatPoint, statPointToEv } from './convertStatPoints';

describe('evToStatPoint()', () => {
  it('maps clean EVs to integer points (1st pt = 4 EVs, rest = 8)', () => {
    expect(evToStatPoint(0)).toBe(0);
    expect(evToStatPoint(4)).toBe(1);
    expect(evToStatPoint(132)).toBe(17);
    expect(evToStatPoint(116)).toBe(15);
    expect(evToStatPoint(252)).toBe(32);
  });

  it('rounds to the nearest integer point for EVs not of the form 8N-4 (Champions points are integers)', () => {
    expect(evToStatPoint(248)).toBe(32); // Cam's case: 248 HP -> 31.5 -> 32 (no more "31.5 SPs" lol)
    expect(evToStatPoint(8)).toBe(2); // 1.5 -> 2
    expect(evToStatPoint(80)).toBe(11); // 10.5 -> 11
    expect(evToStatPoint(84)).toBe(11); // 11 exactly (8*11-4)
  });

  it('clamps to 32 & floors negatives to 0', () => {
    expect(evToStatPoint(508)).toBe(32);
    expect(evToStatPoint(-4)).toBe(0);
  });
});

describe('statPointToEv()', () => {
  it('inverts evToStatPoint for integer points', () => {
    expect(statPointToEv(0)).toBe(0);
    expect(statPointToEv(1)).toBe(4);
    expect(statPointToEv(17)).toBe(132);
    expect(statPointToEv(32)).toBe(252);
  });

  it('inverts fractional points', () => {
    expect(statPointToEv(10.5)).toBe(80);
  });
});

describe('evsToStatPoints()', () => {
  it('converts a whole spread', () => {
    expect(evsToStatPoints({ hp: 248, def: 252, spd: 8 })).toEqual({ hp: 32, def: 32, spd: 2 });
  });

  it('never spends more than the 66 points a Pokemon has', () => {
    // each 100 EVs = exactly 13 points & 8 EVs = 1.5 points, so rounding that last one up to 2 would make it 67
    expect(evsToStatPoints({ hp: 100, atk: 100, def: 100, spa: 100, spd: 100, spe: 8 })).toEqual({
      hp: 13, atk: 13, def: 13, spa: 13, spd: 13, spe: 1,
    });
  });
});
