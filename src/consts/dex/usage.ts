/**
 * Formats whose usage stats come from our fork instead of pkmn, which doesn't publish them.
 *
 * * surfnWOB (keep-ours on upstream merges): each one has a pkmn-compatible file on the fork's `usage-data` branch
 *   & a copy bundled in `src/assets/bundles` for when it can't be downloaded.
 *
 * @since 1.4.2
 */
export const ForkUsageFormats: string[] = [
  'gen9championsnationaldex',
];

/**
 * Where the usage stats of each of the `ForkUsageFormats` are downloaded from.
 *
 * @since 1.4.2
 */
export const ForkUsageBaseUrl = 'https://raw.githubusercontent.com/surfnWOB/showdex/usage-data';
