// `.mid` files are converted at build time by tools/midi/vite-plugin.ts into the compact note array:
// [ms since previous note, pitch, hold in 1/100 s, velocity] for every note (see core/score.ts), and `beats`: the
// index of the first note of every beat.
declare module '*.mid' {
  const notes: readonly number[];
  export const beats: readonly number[];
  export default notes;
}

// `./<id>.mid?from=<note>&opening`: the right hand's first bars from that note on (tools/midi/convert.ts `opening`).
// Further options go before `&opening`: `split=<pitch>` where one track holds both hands, `bpm=<tempo>` where the
// file was played in freely and its grid does not follow the bars.
declare module '*&opening' {
  const opening: import('@/core/score').Opening;
  export default opening;
}

// `./<id>.mid?played`: every distinct [pitch, velocity] the piece plays, with the longest hold it is played with in
// 1/100 s (tools/midi/convert.ts `played`), from which the sampled piano picks and trims its recordings (core/piano.ts).
declare module '*?played' {
  const played: readonly (readonly [pitch: number, velocity: number, hold: number])[];
  export default played;
}
