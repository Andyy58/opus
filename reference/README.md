# Reference

Frozen material the site is rebuilt from. Nothing in `src/` imports from here, and nothing here is edited.

- `prototype/opus-april.html` — the single-file prototype: the behaviour spec. Open it in a browser (serve this folder
  with any static server) to see and hear what a feature should do; read its `<script>` to learn exact numbers
  (timings, rates, sizes). Its code structure is not a model: follow `ARCHITECTURE.md` instead.
- `prototype/` also holds the images it uses and the favicon files.
- `midi/` — the three source MIDI files and `gen.py`, the script the prototype used to turn them into note arrays
  (`[ms since previous note, pitch, hold in 1/100 s with the pedal folded in, velocity]`, leading silence trimmed).
  The build-time converter in `tools/midi/` must produce the same notes.
