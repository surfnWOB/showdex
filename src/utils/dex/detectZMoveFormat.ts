import { detectGenFromFormat } from './detectGenFromFormat';

/**
 * Whether Z-Moves can be used in the provided `format`.
 *
 * * The Champions NatDex ladder is the one National Dex format without them (its rules include the Z-Move Clause).
 *
 * @since 1.4.2
 */
export const detectZMoveFormat = (
  format: string,
): boolean => !!format
  && !format.includes('championsnationaldex')
  && (detectGenFromFormat(format) === 7 || /nat(?:ional)?dex/.test(format));
