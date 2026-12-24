import { type PkmnApiSmogonStats } from './PkmnApiSmogonStats';

/**
 * JSON response schema from the pkmn Format Stats API.
 *
 * @since 1.0.3
 */
export interface PkmnApiSmogonFormatStatsResponse {
  battles: number;

  /**
   * When the stats were last updated, e.g., `'2026-12-01T16:32:55.000Z'`.
   *
   * * Only exists in the `ForkUsageFormats`, as pkmn relies on the `Last-Modified` response header instead.
   *
   * @since 1.4.2
   */
  updated?: string;

  pokemon: {
    [speciesForme: string]: PkmnApiSmogonStats;
  };
}
