---
title: Curio
headline: A personal site kept as a cabinet of curiosities, where nine unrelated hobbies each get their own drawer, layout and catalogue numbers
summary: An invented piano tuner's cabinet of things she loves, from half-frame photographs to orphan keys, each drawer laid out its own way, built on @sdxc/ui.
tagline: Nine hobbies, nine drawers, one label
accent: "oklch(0.635 0.205 32)"
cover: home
shots:
  - id: home
    page: ""
    alt: The Curio front wall, a huge grotesk headline reading Things I love, labelled and kept, beside a taped note of what Noor is doing this month.
  - id: wall
    page: ""
    highlight: "[data-slot=curio-wall]"
    alt: The scrapbook wall, a polaroid, a record with its disc sliding out of the sleeve, a key on a specimen card, a plotting sheet, a cinema ticket and a game box, each taped at its own angle.
  - id: shelf
    page: "records"
    highlight: "[data-slot=curio-shelf]"
    alt: The record shelf spine out, seven coloured spines of different heights standing on a thick ink shelf, an LP rising out of the row.
  - id: tracklist
    page: "records/glass-harbour"
    highlight: "[data-slot=curio-tracklist]"
    alt: The tracklist of Glass Harbour, Side A and Side B with track lengths, and Noor's notes in a red italic serif in the margin beside two tracks.
  - id: tray
    page: "keys"
    highlight: "[data-slot=curio-key-tray]"
    alt: The orphan keys laid in a green felt specimen tray, each key drawn to the same scale above a cream label with its catalogue number, metal, length and era.
  - id: route
    page: "journeys/faroe-in-fog"
    highlight: "[data-slot=curio-route-map]"
    alt: The route map of Faroe in fog, six numbered green pins on a gridded sheet joined by a dotted line, taped at two corners beside the day-by-day entries.
  - id: moments
    page: "films/the-quiet-ferry"
    highlight: "[data-slot=curio-moments]"
    alt: The runtime strip for The Quiet Ferry, a sprocketed film strip with three pink marks at the minutes Noor annotated, and the timecoded notes listed below.
  - id: games
    page: "games"
    highlight: "[data-slot=curio-games-playing]"
    alt: The game library's Playing group, a save slot with its box art, title, verdict and a segmented bar of the hours played.
  - id: phone
    page: ""
    viewport: phone
    alt: The Curio front wall on a phone, the headline over the taped now note, and the wall's pieces hung in one column alternating sides.
---

Curio is the invented personal site of Noor Achterberg, a piano tuner in Rotterdam who collects everything except pianos: half-frame photographs, records with flat notes in them, games she has given an honest number of hours to, travel journals, films she presses on friends, keys that no longer open anything, a little writing, a little software, and whatever she is currently bad at. Neither Noor nor any of her things exist. The site is built from [@sdxc/ui](/pkg/ui) and [@sdxc/u](/pkg/u), and it is drawn as a cabinet of curiosities: a cool gallery-white wall, warm paper specimen labels, strips of tape, catalogue numbers in monospace, and nine loud drawer colours.

It is the demo to read for a personal site whose owner has many unrelated interests and no wish to flatten them into posts. Every hobby is a drawer, and every drawer keeps its things its own way: albums with contact sheets, a shelf of spines, a plotting sheet, a felt specimen tray. The only things they share are a catalogue number, a label and the owner's voice.

## The brief

The brief asked for a cabinet of curiosities: the personal site of someone with many hobbies that have nothing to do with each other, presented as curated collections with purpose-built layouts rather than as generic posts. Photographs should be albums, music a record shelf, travel a map, games a library. It should be contemporary and expressive, playful but polished, with scrapbook and museum influences, and it should feel like discovering a person through the things they love.

The design question was what holds nine unrelated collections together without making them look alike. A blog answers that with a post template, and a portfolio with a card grid; both erase the difference between a record and a key. Curio answers it with the museum's own device. Every object, whatever it is, gets an accession number when it enters its drawer (`RC·004`, `KY·001`), a label in the same voice, and a place in one accession register. Inside a drawer, the layout is free to be whatever that kind of thing wants.

## A front wall instead of a feed

The home page is a wall, not a list. A greeting in heavy grotesk type, with the word labelled set in an italic book serif in the stamp's vermilion, sits beside a lined "now" note taped at an angle. Below it, one object from each drawer is pinned up in its own medium: a polaroid from the harbour album, a record whose disc slides out of the sleeve and turns when you point at it, a key on a cream specimen card, a corner of the plotting sheet, a pink cinema ticket with a perforated edge, a game box with its save slot, a typed page, an index card of what Noor is learning with pencil-thin progress lines, and a green parts tag from the workbench.

![The scrapbook wall, a polaroid, a record with its disc sliding out of the sleeve, a key on a specimen card, a plotting sheet, a cinema ticket and a game box, each taped at its own angle](/showcase/curio/wall.webp "Every drawer sends one object to the wall, in the medium that suits it.")

The wall is a twelve-column grid where each piece names its own columns, drop and tilt, so the rows never line up. A piece straightens and lifts a little under the pointer or keyboard focus, and the whole piece is one link captioned with its drawer. On a phone the pieces hang in one column and alternate sides, with half the tilt. Under the wall, the nine drawers sit in an ink cabinet case, each with a brass label holder naming its catalogue range, and the last six accessions close the page as ledger lines.

## A shelf you read spine out

The records drawer opens on the shelf as it stands. Each record is a link drawn as a spine, at the height its format stands (an LP full height, a seven-inch at about half, a cassette lower still), its title running up it in the display face and its accent colour along one edge. A spine rises out of the row under the pointer or focus, as you would pull it to read it. Two filter rows, genre and format, are plain links that combine in the address, and the shelf and the face-out grid below it both follow them.

![The record shelf spine out, seven coloured spines of different heights standing on a thick ink shelf, an LP rising out of the row](/showcase/curio/shelf.webp "The shelf is the navigation: every spine is a link to its record.")

A record's page puts the sleeve beside the liner notes, with the disc half out of it; the disc slides further and turns on hover, and holds still for visitors who prefer reduced motion. The tracklist is the part a music app does not have: each side is numbered A1, A2, B1, and Noor's note on a track sits in the margin beside it in a red italic serif, the way you would pencil it on the inner sleeve. On a narrow screen the note drops under its track.

![The tracklist of Glass Harbour, Side A and Side B with track lengths, and Noor's notes in a red italic serif in the margin beside two tracks](/showcase/curio/tracklist.webp "Annotations sit beside the track they are about, not in a block below.")

## A specimen tray for the physical collection

The orphan keys are the cabinet's real objects, so they get the most museum treatment. The drawer is a felt tray in a wooden frame, a compartment per key, and every key is drawn in code from its own measurements: bow shape, length in millimetres, the depth of each cut, a hollow barrel or a flat blade. In the tray every key is drawn at the same scale, so the hundred-and-eighteen-millimetre church tower key spans two compartments and the diary key is a small thing in a corner. A filter by metal narrows the tray.

![The orphan keys laid in a green felt specimen tray, each key drawn to the same scale above a cream label with its catalogue number, metal, length and era](/showcase/curio/tray.webp "Drawn to one scale, the keys compare as they would in the drawer.")

Each key's page is a specimen sheet: the drawing over a millimetre rule, a paper tag if it came with one, and a label with where it was found and what it probably opened, marked as a guess. That honesty is the collection's premise, and the label says so.

## A plotting sheet for the journeys

The travel journals are pinned on a navigator's plotting sheet: a graticule of real latitude and longitude with no coastlines, each trip pinned where it began and its course drawn from Rotterdam as a dashed arc. It suits a site whose owner is learning celestial navigation, and it avoids drawing a world map badly. Every pin is a link named after its trip.

A journal's page holds its route map beside the days: the stops fitted to their own bounding box, joined in the order of the days and numbered. Each pin links to `#day-n` further down the page, where the entry gives the date, the place, the weather, what happened, and what went into the envelope at the back of the notebook.

![The route map of Faroe in fog, six numbered green pins on a gridded sheet joined by a dotted line, taped at two corners beside the day-by-day entries](/showcase/curio/route.webp "Each stop on the route is a link to that day's entry.")

## Films with the minutes marked

Film recommendations are a programme, one row per film, with a tilted poster, the credits, when to watch it in Noor's italic hand, and the first moment to catch pinned at the side. A mood filter narrows it to slow, warm, strange, tense or joyful. On a film's page the runtime is drawn as a strip of sprocketed film with a mark at each annotated moment, placed at its minute, and each mark links to its note.

![The runtime strip for The Quiet Ferry, a sprocketed film strip with three pink marks at the minutes Noor annotated, and the timecoded notes listed below](/showcase/curio/moments.webp "The marks show where in the film each note falls before you read it.")

## Save slots and honest hours

The game library groups games by status (playing, forever, finished, shelved), each with a line on what the status means here. A game is a save slot with its box art, a one-line verdict and a segmented bar of hours played, on a square-root scale so a nine-hour game still registers next to four hundred hours of a train simulator. A tabletop game counts plays instead. Platform and status filters combine in the address, and each game's page ends with its save log, a dated line for every moment worth keeping.

![The game library's Playing group, a save slot with its box art, title, verdict and a segmented bar of the hours played](/showcase/curio/games.webp "Hours are shown, not hidden: the library is honest about where the time went.")

## Kept near: walking between drawers

What makes nine collections one cabinet is the cross-references. Every object can be kept near objects in other drawers, each with Noor's reason: the Lisbon journal points to the record bought on its last day and the padlock key from the Sintra stall; the record points back, and to her Portuguese homework on the learning page. These appear at the foot of each object as pinned labels, so a visitor can wander from a film to a record to a key the way they would walk around the room.

Search runs across every drawer at once with a plain `GET ?q=` and groups results by drawer as specimen labels. The accession register lists every object by the date it came in, filterable by drawer, and the about page ends with a visitors' book, a posted form that redirects back with a thank-you.

![The Curio front wall on a phone, the headline over the taped now note, and the wall's pieces hung in one column alternating sides](/showcase/curio/phone.webp "On a phone the drawers fold into one menu and the wall hangs in a single column.")

Every picture on the site is drawn in code: half-frame photographs as seeded scenes with film grain, record sleeves, film posters, game boxes, the keys and a cut-paper portrait. A seed always draws the same picture, and the album pages open them full screen in the `Lightbox` from @sdxc/ui, a native dialog opened by invoker commands.

## Takes after

- [Chester How](https://chester.how/) — a personal site that treats many hobbies as collections with their own displays; Curio takes the idea of a different layout per collection and pushes it to one per drawer.
- [Tania Rascia](https://www.taniarascia.com/) — curated shelves of the things she likes beside the technical writing; Curio's record shelf and game library are shelves in the same spirit.
- [Henry Codes](https://henry.codes/) — expressive type and an art direction that commits; Curio's heavy grotesk against mono labels and a serif annotation hand comes from the same willingness to be loud.
- [Carolyn Yoo](https://www.carolynyoo.com/) — analog textures that make a site feel like a personal space; Curio's tape, paper labels, felt and lined notes borrow that tactility.
- [Maggie Appleton](https://maggieappleton.com/) — a content taxonomy with a cohesive visual language across very different kinds of work; Curio's catalogue numbers and drawer colours play that unifying part.
