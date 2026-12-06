// `.mid` files are converted at build time by tools/midi/vite-plugin.ts into the compact note array:
// [ms since previous note, pitch, hold in 1/100 s, velocity] for every note (see core/score.ts), and `beats`: the
// index of the first note of every beat.
declare module '*.mid' {
  const notes: readonly number[];
  export const beats: readonly number[];
  export default notes;
}
