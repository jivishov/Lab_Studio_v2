/**
 * The largest file each of the 3D app's file pickers reads (M10 of the S00–S20 fidelity review, 2026-11-27). The
 * size is checked before the file is read, so a huge file is refused without loading it into memory. Each limit is
 * far above any real file: the largest shipped experiment is about 50 kB, a run's results a few kilobytes, and the
 * largest technique about 170 kB. The limits are in bytes; the text checks after reading (`share.ts`, `results.ts`)
 * count characters, and a JSON file's characters are almost all one byte each.
 */
export const FILE_LIMITS = {
  /** A shared experiment (`share.ts` refuses the same size of text). */
  shared: 4_000_000,
  /** A student's results file (`results.ts` refuses the same size of text). */
  results: 2_000_000,
  /** An experiment document opened in the Studio. */
  experiment: 4_000_000,
  /** A compiled experiment or a technique imported into the Studio. */
  studioImport: 4_000_000,
} as const;

/** Whether a picked file is bigger than `limit` bytes, read from the file's size alone. */
export const tooLargeToRead = (file: { size: number }, limit: number): boolean => file.size > limit;
