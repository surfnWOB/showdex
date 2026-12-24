/**
 * Champions EV <-> stat point conversion.
 *
 * * Per the PS `champions` mod (`data/mods/champions/scripts.ts`): *"the first stat point gives 4 EVs and the
 *   others give 8 EVs"* -- so `EV = 8*pts - 4` (for `pts > 0`), inverse `pts = (EV + 4) / 8`.
 * * `evToStatPoint()` rounds to the nearest **integer** point, since Champions stat points are always integers
 *   (PS validates 0-32 integers -- there's no "31.5 SPs"). Smogon Champions sets stored with standard EVs not of
 *   the form `8N-4` (e.g. a `248 HP` bulk spread -> `31.5`) would otherwise display fractional points.
 *
 * @since 1.4.0
 */

/** Converts a standard EV (0-252) to a Champions stat point (0-32, rounded to the nearest integer). */
export const evToStatPoint = (ev: number): number => (ev > 0 ? Math.min(Math.round((ev + 4) / 8), 32) : 0);

/** Converts a Champions stat point (0-32) back to its EV-equivalent (0-252) for paste export etc. */
export const statPointToEv = (points: number): number => (points > 0 ? Math.min(Math.round(8 * points - 4), 252) : 0);

/**
 * Most stat points that a single Pokemon can have in Champions.
 *
 * @since 1.4.2
 */
const MaxStatPoints = 66;

/**
 * Converts a whole EV spread into Champions stat points.
 *
 * * Since each stat gets rounded on its own, a legal EV spread could end up a few points over the max of 66.
 *   - When that happens, the points come off the stats that were rounded up the most.
 *
 * @since 1.4.2
 */
export const evsToStatPoints = <
  TStats extends Partial<Showdown.StatsTable>,
>(
  evs: TStats,
): TStats => {
  const output = { ...evs };
  const stats = Object.keys(output) as (keyof TStats & Showdown.StatName)[];

  stats.forEach((stat) => {
    output[stat] = evToStatPoint(evs[stat]) as TStats[typeof stat];
  });

  const roundedUpBy = (stat: Showdown.StatName) => (output[stat] > 0 ? output[stat] - ((evs[stat] + 4) / 8) : -Infinity);
  let excess = stats.reduce((sum, stat) => sum + output[stat], 0) - MaxStatPoints;

  for (; excess > 0; excess--) {
    const stat = stats.reduce((prev, current) => (roundedUpBy(current) > roundedUpBy(prev) ? current : prev));

    output[stat]--;
  }

  return output;
};
