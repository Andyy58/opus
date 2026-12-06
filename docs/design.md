# Design rules

What the site is, as agreed with the owner while the prototype was built. These are rules, not suggestions; when the
prototype in `reference/` differs from this page, this page wins. Reasons and dates are in [decisions.md](decisions.md).

## The idea

The site is a score. Sections are movements (I Overture, II Experience, III Works, IV Notes, V Coda), each with a
tempo marking; projects are catalogue entries ("No. 1"); the site's version is an opus number. Copy keeps that
vocabulary without forcing it. Italian markings (Allegro, Cantabile, Fine) are never translated.

The page opens in ink on paper, silent. Touching it makes music; playing it brings colour.

## Colour ("bloom")

- The page starts monochrome. Colour is a single value from 0 to 100%.
- Colour is earned by playing and by scrolling: each note a visitor plays adds 1%; scrolling adds by time spent
  moving and by distance, in either direction. Notes sounded *by* scrolling do not also add note colour.
- Position sets a floor: 70% at the bottom of the page, however the visitor got there.
- Colour is paid out at no more than 15% per second, so a jump to the bottom does not flash the page into colour.
- A small meter shows the value. At 100% petals sprout around its border from the top middle, clockwise, sparse
  and uneven in size, until the ring closes; then it pops and throws them, and the meter is gone.
- The background wash is warm, painted-looking gradients that pulse slightly and drift between two placements.
  Colours swap in pairs with overlapping fades; the page never passes through white on the way.
- Paper is a true warm white, never grey.
- Images that carry their own colour (logos, the university seal) are greyscale until the page has colour.

## Music

- Sound is off until the visitor turns it on. Nothing plays by itself.
- There is one current piece and one position in it. The staff, touches, scrolling, play-through and the sound
  switch all advance that same position.
- Interaction plays the next step (a note or chord) of the piece. It is never faster than the written rhythm
  (and never tighter than 85 ms or looser than 900 ms between steps); extra touches queue two deep, then drop.
- One gesture, one step. A sweep across the staff is one touch however many lines it crosses, and so is a cursor
  crossing a works row: each is answered at once or not at all, never by notes that sound after the hand has gone.
  Only clicks and turning (scrolling the page, cranking the roll) may wait in the queue.
- A strum's speed colours its loudness a little: a narrow range, never startling.
- Scrolling plays one step for about every 110 px.
- Turning sound on plays one to two seconds of the piece at its normal tempo, from the shared position.
- Hovering the staff plays in real time for as long as the cursor rests; stopping rewinds to the first unheard note.
  Resting on the works catalogue does the same.
- Turning the experience roll plays like a music box: one step for each month that passes the playhead and one
  where a role begins, however the roll is moved.
- Clicking things (works, roles) plays the next step at an even, moderate loudness. No accented notes.
- The pieces: 彩云追月 (Andante ♩ = 92), Chopin Étude Op. 25 No. 5, middle section (Più lento ♩ = 128), Ravel's
  Pavane (Assez doux ♩ = 70). The piece is chosen from the programme in the bottom bar, nowhere else.
- The piano should sound like a piano: sampled, with the instant synth only as a stand-in while samples load.

## Petals and water

- Petals fall only once there is colour; more of them as colour grows, noticeably present at 100%.
- Scrolling shakes petals loose from the top of the screen in proportion to scroll speed, bounded (a handful per
  second at most). Lively, never a storm.
- About one petal in ten carries a water drop; drops are always rarer than petals. Splashes vary in ring count, reach
  and speed. There is no control for turning water off.

## Motion

- Nothing overshoots its bounds. A vibrating line never leaves its row, and never hides what it borders.
- Hover and focus changes ease in; text never jumps. Titles shift aside for a notehead; incipit notes "sing".
- Switching language is animated: the page cross-fades, and anything that changes size (header buttons, the meter)
  glides to its new shape. No abrupt reflow anywhere.
- Reduced-motion visitors get the same page without travel: fades at most, no falling, no drifting.

## Header

- Top left: the favicon mark, then the name (it joins once the hero title has scrolled away), then the marking of
  the movement being read.
- Then the movement nav, the colour tag, the language seal, and the sound switch. The nav sits in the middle of the
  page and stays there while the things beside it change width.

## Language

- English and Chinese. A seal is the switch: it shows 杨 while the page is English and A while it is Chinese — where
  a click will take you. Both the header seal and the large seal beside the name in the hero switch.
- Switching happens in place: nothing reloads, music and colour continue, the choice is remembered.
- Chinese text is never slanted (no faux italics). Latin names of companies, tools and pieces stay as they are.

## Sections

- **Overture (hero).** The name, one line of description, and a staff that is both the nav (noteheads labelled with
  the sections) and an instrument.
- **Experience.** Work only, as a piano roll scrolled sideways on its own; the page never waits for it and it never
  scrolls itself. It opens on the current role. Company logos are the noteheads. Each role's pill fills to show
  progress through it. The keyboard gutter is wide enough to read as a keyboard. "Play through" runs briskly.
- **Works.** A thematic catalogue: number, title and tags, an eight-note incipit derived from the title, year; rows
  open to a description and link, one at a time, the first open to begin with. Row rules are strings that can be
  plucked; a mouse crossing a row plucks its rule and plays a soft step, and resting on the catalogue plays.
- **Notes.** A short bio in the owner's voice, a Studies card (the university seal, degree, dates), and Ensemble
  (languages, libraries, tools). No instrument lists, key changes or tune pickers here.
- **Coda.** The invitation and links. Only when the page is scrolled right to its end and is in full colour, a
  faint pixel-art duet fades in behind the text, after a moment's pause: a violinist at the left, a pianist at the
  right. The opus number sits small near the bottom ("Op. 01").

## Bottom bar

- A piano keyboard. Its top edge is a string that every sounding note plucks above its key; the keys are cut to the
  string's shape, so the line is the keys' edge and never lies across them.
- The lid can be closed. Closed, the bar is one line of small text — state, piece, composer, time — and the string
  alone across the bottom. The lid's tab, the meter and the end of the page move with the lid; the page above never
  jumps.
- The programme (piece list) opens from the bar.
- Pressing a key sounds that key's own pitch, outside the piece, and turns the sound on. A piece played to its end
  is answered with a shower of petals. One hidden tune (seven notes, in any key) fills the page with colour.

## Type

- Cormorant Garamond for text and display, IBM Plex Mono for labels. Nothing lighter than body weight 480 / mono 500;
  thin strokes at small sizes are hard to read.
- Chinese uses the system serif. Small labels are upper-case mono in English only.

## Favicon

The uncoloured mark: a disc with AY, two wave lines beneath in warm greys. It inverts on dark browser themes.

## Accessibility

Not the focus, but never broken: real headings and landmarks, everything reachable and operable by keyboard, visible
focus, `lang` set correctly (including on single foreign words), text alternatives for meaningful images, decorative
canvases hidden from assistive tech, contrast kept on tokens, reduced motion honoured, no sound without consent.
