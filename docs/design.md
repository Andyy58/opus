# Design rules

What the site is, as agreed with the owner. These are rules, not suggestions. Reasons and dates are in
[decisions.md](decisions.md).

## The idea

The site is a score. Sections are movements (I Overture, II Experience, III Works, IV Notes, V Coda), each with a
tempo marking; projects are catalogue entries ("No. 1"); the site's version is an opus number. Copy keeps that
vocabulary without forcing it. Italian markings (Allegro, Cantabile, Fine) are never translated.

The page opens in ink on paper, silent. Touching it makes music. Colour comes with time, faster as the visitor plays or scrolls.

## Colour ("bloom")

- The page starts monochrome. Colour is a single value from 0 to 100%.
- Colour comes quickly at first, so even a brief visit shows it. The rate starts at three times the rates below,
  eases down to them by 64% colour and stays there. A short scroll to Works shows about 60–70% colour.
- Each visible second earns one point, as does a played note (a chord counts once). Notes sounded by scrolling
  count only as scrolling. Scrolling in either direction earns two points per second plus 36 per page length,
  counting up to 0.3 page lengths per second.
- Scroll position also sets a minimum on the same curve, reaching full colour at the bottom. The meter catches
  up smoothly after a jump, starting at up to 45 percentage points a second and tapering to 15.
- A small meter shows the value and says nothing else (no hint on how to earn colour beside it). At 100% petals
  sprout around its border from the top middle, clockwise, sparse and uneven in size, until the ring closes; then
  it pops and throws them, and the meter is gone.
- The background wash is warm, painted-looking gradients that pulse slightly and drift between two placements.
  Colours swap in pairs with overlapping fades; the page never passes through white on the way.
- Paper is a true warm white, never grey.
- Images that carry their own colour (logos, the university seal) are greyscale until the page has colour.
- The wash can be turned down. Once the page is in full colour, the header's colour tag opens a slider (a staff
  line with a notehead on it) from none of the wash to all of it, for anyone who finds it hard to read over. It
  changes the wash alone, never the page's other colour, and the choice is remembered.

## Music

- Sound is off until the visitor turns it on. Nothing plays by itself, except in the Coda (below). The choice is
  remembered: a visitor who left
  sound on gets it back at their first click or key press on a later visit (a browser allows no earlier), with no
  taste played.
- There is one current piece and one position in it. Everything that plays — a touch, the staff, scrolling, the
  roll, play-through, the taste when sound is turned on — moves that same position.
- A beat is a crotchet, or a dotted crotchet in compound time (the three quavers of a beat of 9/8 go together).
- **A touch plays a beat.** A strum, a click, a cursor crossing a works row, a notch of scrolling, a month passing
  on the roll: each plays the next beat of the piece in its written rhythm, however many notes the beat holds. A
  beat with no notes in it is passed over.
- **One gesture is one touch.** A sweep across the staff is one strum however many lines it crosses and however
  slowly; turning back, pausing or coming back in begins another.
- **A touch sounds like the piece.** Its notes are as loud as they were recorded, exactly as when the piece plays
  itself; how fast or hard the gesture was changes nothing.
- **Never faster than written, never long after the hand.** Touched again while a beat sounds, the next beat
  follows in time, one beat deep. A cursor merely crossing a works row does not ask for that: it is answered at once
  or not at all. Scrolling (a touch for about every 110 px) and the roll (a touch for each month that passes the
  playhead and one where a role begins, however it is moved) keep the music going only while they keep moving; it
  ends within about a beat of their stopping.
- **Resting plays.** While the cursor rests on the staff, or on the works catalogue, the piece plays in real time;
  leaving stops it and the position goes back to the first note not yet heard. On a touch screen a tap on the staff
  starts it and another stops it.
- Turning sound on plays one to two seconds of the piece at its own tempo, from the shared position.
- **The Coda plays.** With the sound on, arriving in the Coda (the copyright line at the foot of the page is
  showing; the Coda's shortcuts land there) sets the piece
  playing from the shared position, as the play button would; leaving stops it. Paused there by the visitor, it
  stays paused until they come back.
- A key of the bottom bar's keyboard sounds its own pitch, outside the piece.
- The pieces: Debussy's Clair de lune (Andante ♩. = 54, in 9/8), which the page opens with; Chopin Étude Op. 25
  No. 5, middle section (Più lento ♩ = 128); 彩云追月 (Andante ♩ = 92); Ravel's Pavane (Assez doux ♩ = 70). The
  piece is chosen from the programme in the bottom bar, nowhere else.
- The page is written in the piece it plays, from its right hand: the staff's four noteheads are its first four
  notes (a chord by its top note), and each work's incipit is one of its first bars. Both change with the programme.
- The piano should sound like a piano: sampled, with the instant synth only as a stand-in while samples load.
- Sound that is on is heard: on an iPhone the page asks to be treated as music playback, so the ring/silent switch
  does not mute it.

## Petals and water

- Petals fall only once there is colour; more of them as colour grows, noticeably present at 100%.
- Petals come loose by themselves seldom on the way down the page, and often in the Coda. Moving the page looses
  none; the others come from what the visitor plays or touches (a strum, a role struck, a piece played to its end).
- Water is the Coda's: the rings where a note sounds, a petal lands or the visitor presses appear only there.
- A phone-sized screen (760 px wide or less) is quieter still: petals come loose about a third as often, however
  they are asked for, and there is no water at all.
- About one petal in ten carries a water drop; drops are always rarer than petals. Splashes vary in ring count, reach
  and speed. There is no control for turning water off.

## Motion

- Nothing overshoots its bounds. A vibrating line never leaves its row, and never hides what it borders.
- Hover and focus changes ease in; text never jumps, and nothing swells: a note of the hero staff that is pointed
  at takes the highlight colour, with its word, and keeps its size and its face. Titles shift aside for a notehead; an incipit "sings" its bar in time, at the
  piece's tempo.
- Switching language is animated: the page cross-fades, and anything that changes size (header buttons, the meter)
  glides to its new shape. No abrupt reflow anywhere.
- Reduced-motion visitors get the same page without travel: fades at most, no falling, no drifting.

## Header

- Top left: the favicon mark, then the name (it joins once the hero title has scrolled away), then the marking of
  the movement being read.
- Then the movement nav, the colour tag, the language seal, and the sound switch. The nav sits in the middle of the
  page and stays there while the things beside it change width.
- The colour tag says how far the page has bloomed. In full colour it is a button for the wash slider (§ Colour);
  where the header is too narrow for its words, it is hidden until then and comes back as its dot alone.

## Language

- English and Chinese. A seal is the switch: it shows 杨 while the page is English and A while it is Chinese — where
  a click will take you. Both the header seal and the large seal beside the name in the hero switch.
- Switching happens in place: nothing reloads, music and colour continue, the choice is remembered.
- A first visit to `/` opens in Chinese when that is the browser's first language. After that the visitor's own choice
  always wins, and a link to `/zh/` always opens in Chinese.
- Chinese text is never slanted (no faux italics). Latin names of companies, tools and pieces stay as they are.

## Sections

- Each movement after the first opens with its numeral, its title and its marking, with nothing ruled above them:
  the space between sections is what parts them. That space is the same everywhere: from the end of one section to
  the top of the capitals the next one opens with is two capitals of a movement's heading. A shortcut to a section
  lands with the section's top at the header's foot.
- **Overture (hero).** The name, one line of description, and a staff that is both the nav (four noteheads, the
  current piece's first four notes, labelled with the sections) and an instrument. On a wide screen the clef and
  the noteheads are gathered towards the middle, so the staff runs on empty at both ends; the empty lines can be
  strummed like the rest. A phone has no room for that and fills its width.
- **Experience.** Work only, as a piano roll scrolled sideways on its own; the page never waits for it and it never
  scrolls itself. The roll skips idle months between roles. A jagged seam with short stitches marks each calendar jump,
  as faint as the ruler's lines, the stitches a touch darker.
  The first month shown each year carries the year. The playhead stands near the right edge and opens at the end of
  the newest role, which is today for a role still going. Company logos are the noteheads. Each pill fills to show progress
  through it. The keyboard gutter is wide enough to read as a keyboard, and a key chooses the role on its row.
  - *Pinned.* While the section is read the roll stays under the header, with the roles' bar right under it (a
    small chip for each role, and the ← "Play through" → buttons) and the role showing below that. As the page
    scrolls on, the roll closes from the top. Its rows and keys never move on the page: they go on scrolling with
    it, as the role below does, never squashed. Only the band of months stays, so it travels down over them, hiding
    each row it passes and taking down with it any role it meets, which stays in the row just under it. The bottom
    row never moves and is the one left, with every role on it: one white key, its black key standing whole between
    the band and the row. Then the roll closes
    further: the band of months thins to a strip (the months' names and the playhead's date go, the years stay,
    small), and the row that is left grows a little smaller with its key and its notes, whose logos, standing out
    of their pills while the roll is open, come to fit inside them. The closed roll and the
    bar stay until the section has gone. Neither has a ground of its own: the page's colour shows through, and the
    role beneath is cut off at the bar's foot.
  - *Earlier roles.* Once a note is entirely behind the keys on the left, a small left pointer and its logo
    appear beside the keys on that row. When rows fold together their pointers move to the chips underneath.
    A note still partly visible or off the right edge gets no pointer.
  - *Choosing.* A role is chosen by its chip, badge, note, key or the ← → buttons. The roll glides until the role's
    end is at the playhead, and the page moves so the role's card starts right under the bar. Past the first role
    ← goes to the start of the roll; past the last, → goes to the end. Where what is written about a role ends stand
    a button to the role before and one to the role after (a caption, the neighbour's logo, its name), on phones
    too, so a reader at the foot of one role goes on without going back up. Nothing is ruled between the bar and
    the role.
  - *Turning.* Holding an arrow key turns the roll steadily; a single press steps to the next role. A mouse wheel
    over the roll turns it, two months a notch, and at either end goes back to scrolling the page; a trackpad's
    up-and-down scrolling is always the page's. "Play through" winds back to the start, silently, then runs briskly.
    A reader deep in a card when the role changes under them is brought back up to its start.
  - *Points.* What a role's card says is folded to one line a point, its lead-in, with a plus at the right end; the
    first is open to begin with, the rest closed. Pressing a line unfolds its text beneath it and
    colours the lead-in. Any number can be open, so a line never moves from under the hand that pressed it. Each role
    keeps its points as they were left.
  - *Height.* The section is as tall as the role showing, with the points it has open. Changing roles glides from one
    height to the other: a taller role gets its room at once, a shorter one gives it back when the page has stopped.
  - Phones have the same design, smaller, without a role's headline figure: the card is one column there and the
    figure has no place beside the text.
- **Works.** A thematic catalogue: number, title and tags, an incipit (one bar of the current piece's right
  hand, its notes spaced as they fall in the bar and written with their values: beams, flags, dots, triplets), year;
  rows
  open to a description and link, one at a time, the first open to begin with. Beside the title, everything in a
  row stands on the title's baseline: the number, the year, and the incipit, whose bottom line is on it and whose
  staff is exactly as tall as the title's capitals (on a phone the incipit goes under the title instead). A row is
  measured in those capitals: one capital from the rule above to the top of the title's capitals, one from the
  tags' baseline to the rule below, and a lowercase o of the title between its baseline and the tags' capitals. Row rules are strings that can be
  plucked; a mouse crossing a row plucks its rule and plays a beat, and resting on the catalogue plays.
- **Notes.** A short bio in the owner's voice, opening with its greeting ("Hi") set large in the ornamental italic
  with the text running round it, set a little smaller than display text and ending by pointing to the
  Coda for contact (no outside links in the prose), a Studies card (the university seal, degree, dates), and Ensemble
  (six short lists, each under its label: languages, libraries and frameworks, databases and search, tools and
  infrastructure, software and systems, AI and ML). No instrument lists, key changes or tune pickers here.
- **Coda.** The invitation in three lines with no full stop, the last in italics and the accent colour, standing a
  little closer to the line above it than the first two stand to each other; then the links, the top of their
  capitals a lowercase o of the invitation below the foot of its last descender; and the opus number small near the
  bottom ("Op. 01"). Each link has its sign
  (GitHub, LinkedIn, a sheet for the résumé) and a rule that is a string: a cursor coming onto it plucks the rule,
  lifts the sign with the word and plays a beat. Under the links, one short line, chosen afresh at each visit from a few. Behind the text, a
  faint pixel-art duet: a violinist at the left, a pianist at the right. It comes when the page is in the Coda
  (its copyright line showing) and in full colour, only after a second there, and then very slowly; it
  leaves quickly.

## Bottom bar

- A piano keyboard. Its top edge is a string that every sounding note plucks above its key. The keys, and the lid's
  tab standing on it, are cut to the string's shape, so the line is their edge and never lies across them.
- The string is also the piece's progress: from the left, as far as the position is through the piece, it takes the
  highlight colour (ink in monochrome, the rose as the page blooms).
- Pressing a key sounds that key's own pitch and turns the sound on.
- The lid starts shut: the bar is one line of small text — state, piece, composer, time — and the string alone
  across the bottom. It opens by itself the first time the page reaches the Coda (its copyright line showing),
  once a visit; a visitor can open or shut it at any time, and a lid left open by hand is open on the
  next visit. The tab, the meter and the end of the page move with the lid; the page above never jumps.
- The programme (piece list) opens from the bar.
- A piece played to its end is answered with a shower of petals. One hidden tune (seven notes, in any key) fills
  the page with colour.

## Type

- Cormorant Garamond for text and display, IBM Plex Mono for labels. One ornamental face, a display italic
  (Fraunces, light), for the greeting the bio opens with and nothing else; in Chinese, the system's brush-written
  face. Nothing lighter than body weight 480 / mono 500 for text; thin strokes at small sizes are hard to read.
- Chinese uses the system serif. Small labels are upper-case mono in English only.

## Favicon

The uncoloured mark: a disc with AY, two wave lines beneath in warm greys. It inverts on dark browser themes.

## Accessibility

Not the focus, but never broken: real headings and landmarks, everything reachable and operable by keyboard, visible
focus, `lang` set correctly (including on single foreign words), text alternatives for meaningful images, decorative
canvases hidden from assistive tech, contrast kept on tokens, reduced motion honoured, no sound without consent.
