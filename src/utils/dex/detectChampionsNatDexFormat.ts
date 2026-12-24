import { type GenerationNum } from '@smogon/calc';
import { formatId } from '@showdex/utils/core';

/**
 * Whether the provided `format` is a Champions format that's also National Dex.
 *
 * * These use the Champions rules (stat points, no Tera, etc.), but w/ Pokemon, moves & items from every gen.
 *
 * @example
 * ```ts
 * detectChampionsNatDexFormat('gen9championsnationaldex'); // true
 * detectChampionsNatDexFormat('gen9championsnatdexdraft'); // true
 * detectChampionsNatDexFormat('gen9championsou'); // false
 * detectChampionsNatDexFormat('gen9nationaldex'); // false
 * ```
 * @since 1.4.2
 */
export const detectChampionsNatDexFormat = (
  format: string | GenerationNum,
): boolean => typeof format === 'string' && /champions.*nat(?:ional)?dex/.test(formatId(format));
