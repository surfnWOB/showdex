import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { type CalcdexPokemonPreset } from '@showdex/interfaces/calc';
import { getResourceUrl, runtimeFetch } from '@showdex/utils/core';
import { readPresetsDb, writePresetsDb } from '@showdex/utils/storage';
import { buildPresetQuery } from './buildPresetQuery';
import { buildPresetUrl } from './buildPresetUrl';

vi.mock('@showdex/utils/core', async () => ({
  ...(await import('@showdex/utils/core/getEnv')),
  ...(await import('@showdex/utils/core/nonEmptyObject')),
  getResourceUrl: vi.fn(),
  runtimeFetch: vi.fn(),
}));

vi.mock('@showdex/utils/debug', () => ({
  logger: () => ({ debug: vi.fn(), error: vi.fn(), warn: vi.fn() }),
  runtimer: () => vi.fn(),
}));

vi.mock('@showdex/utils/storage', () => ({
  readPresetsDb: vi.fn(),
  writePresetsDb: vi.fn(),
}));

describe('buildPresetUrl()', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses same-origin data for Gen 3 Mega Random Battles', () => {
    expect(buildPresetUrl('/randbats/data', 'gen3megarandombattle'))
      .toBe('/randbats/data/gen3megarandombattle.json');
    expect(buildPresetUrl('/randbats/data/stats', 'gen3megarandombattle'))
      .toBe('/randbats/data/stats/gen3megarandombattle.json');
  });

  it('uses the configured client host from standalone replay pages', () => {
    vi.stubGlobal('window', {
      Dex: { resourcePrefix: 'https://play.example.test/' },
    });

    expect(buildPresetUrl('/randbats/data', 'gen3megarandombattle'))
      .toBe('https://play.example.test/randbats/data/gen3megarandombattle.json');
  });

  it('keeps standard Random Battle data on the pkmn host', () => {
    expect(buildPresetUrl('/randbats/data', 'gen3randombattle'))
      .toBe('https://pkmn.github.io/randbats/data/gen3randombattle.json');
  });

  it('downloads Champions NatDex usage from the fork, as pkmn does not have it', () => {
    expect(buildPresetUrl('/smogon/data/stats', 'gen9championsnationaldex'))
      .toBe('https://raw.githubusercontent.com/surfnWOB/showdex/usage-data/gen9championsnationaldex.json');
    expect(buildPresetUrl('/smogon/data/stats', 'gen9nationaldex'))
      .toBe('https://pkmn.github.io/smogon/data/stats/gen9nationaldex.json');
  });
});

describe('buildPresetQuery()', () => {
  const remoteUrl = 'https://raw.githubusercontent.com/surfnWOB/showdex/usage-data/gen9championsnationaldex.json';
  const bundledUrl = 'chrome-extension://showdex/gen9championsnationaldex.json';

  const query = buildPresetQuery<string>(
    'usage',
    '/smogon/data/stats',
    () => (data) => (data ? [{ calcdexId: data } as CalcdexPokemonPreset] : []),
  );

  const args = { gen: 9, format: 'gen9championsnationaldex', formatOnly: true, maxAge: { days: 3 } } as const;

  // note: a missing file still "succeeds" as far as fetch() is concerned
  const respondWith = (files: Record<string, string>) => vi.mocked(runtimeFetch).mockImplementation((url) => (
    Promise.resolve({
      ok: (url as string) in files,
      status: (url as string) in files ? 200 : 404,
      headers: {},
      text: () => files[url as string],
      json: () => files[url as string] ?? null,
    })
  ));

  beforeEach(() => {
    vi.mocked(getResourceUrl).mockImplementation((name) => `chrome-extension://showdex/${name}`);
    vi.mocked(readPresetsDb).mockResolvedValue([]);
  });

  it('caches the downloaded usage', async () => {
    respondWith({ [remoteUrl]: 'remote', [bundledUrl]: 'bundled' });

    await expect(query(args)).resolves.toEqual({ data: [{ calcdexId: 'remote' }] });
    expect(writePresetsDb).toHaveBeenCalledOnce();
  });

  it('uses the bundled copy when the file is missing, w/o caching it', async () => {
    respondWith({ [bundledUrl]: 'bundled' });

    await expect(query(args)).resolves.toEqual({ data: [{ calcdexId: 'bundled' }] });
    expect(writePresetsDb).not.toHaveBeenCalled();
  });

  it('uses the bundled copy when offline', async () => {
    respondWith({ [bundledUrl]: 'bundled' });
    vi.mocked(runtimeFetch).mockRejectedValueOnce(new Error('Failed to fetch'));

    await expect(query(args)).resolves.toEqual({ data: [{ calcdexId: 'bundled' }] });
  });

  it('has no bundled copy for formats that pkmn hosts', async () => {
    vi.mocked(runtimeFetch).mockRejectedValue(new Error('Failed to fetch'));

    await expect(query({ ...args, format: 'gen9ou' })).rejects.toThrow('Failed to fetch');
    expect(runtimeFetch).toHaveBeenCalledOnce();
  });
});
