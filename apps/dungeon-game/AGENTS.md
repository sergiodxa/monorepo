# AGENTS.md — dungeon-game

Instructions for working in this app. The root `AGENTS.md` still applies.

## What this app is

The action RPG designed in `docs/proposals/dungeon-game.md` at the repository
root. Read that document before adding a mechanic: **Agreed** sections are decisions, **Proposed**
ones say how the game does it today, which playtesting may still change.

## How it fits together

- `app/services/game/` is the engine. It knows nothing about screens, sound or devices.
  `Game.step(controls)` advances one fixed step of 1/60 s and notes what happened as events;
  `Game.takeEvents()` hands them over.
- `app/services/play/` plays it in a browser: input, sound, camera, options and the drawing of each
  frame.
- `resources/art/` holds every drawing, palette, letter and tilesheet, written as code.
- `resources/components/game/` holds only components. `game.tsx` lists the screens
  and renders the page. `app/services/play/play.ts` joins the engine with `render/frame.ts`,
  `sound-player.ts` and `input.ts`, and turns events into sounds, effects and notices.
- A new screen is a file in `resources/components/game/screens/` and a line in `SCREENS`.
- A branch of magic is a folder in `app/services/game/magic/branches/` (`spells.ts` declares it,
  `balance.ts` has the numbers of its places, `craft.ts` what its spells do) and one file named after it
  in each of `resources/art/spells/` (the list of its animations, each drawn in a file of the folder beside it), `resources/art/spells/looks/` (icons, each a bitmap in the folder of its name, circle, lights and
  the cover of its grimoires), `app/services/play/render/magic/`, `app/services/play/sounds/branches/` and
  `resources/locales/magic/{en,es}/`. A line in the list beside each one adds it to the game, always at the
  end, since the order is the one players see; the types fail until every list has it. A branch with an object
  of its own for the other hand names it as `object`, which puts it in the loot, the shops and the wiki.
- An ally a spell calls is a file named after it in `app/services/game/allies/kinds/` (its numbers, its shot and
  what its effects do), `resources/art/allies/` (its face, the color of its orders, and its walk or the creature it
  is drawn as) and `app/services/play/render/allies/` (how a room draws it), with a line at the end of the
  `index.ts` beside each, and the text that sends it under `send` in its branch, in both languages.
- A god goes at the end of `GODS`, and their follower at the end of `GUILDMATES`; the types fail until every list
  has both: the gift and branch in `gifts.ts`, the place in the order of the first screen in `fighting-styles.ts`, and
  how hard the start is in `START_LEVELS` (measured with `balance.ts levels`). A new branch needs its emblem in
  a file of `resources/art/spells/emblems/`, listed in `emblems.ts`. At most two gods share a weapon or a branch.
- A style of floors (three of the fifteen of a stratum) is a folder named after it in
  `app/services/game/styles/` (`style.ts` has its groups and lays its detail, `craft.ts` says what the detail does,
  `species.ts` and `monsters.ts` list its monsters) and in `resources/art/styles/` (`look.ts` draws its tiles, light
  and doors, `effects.ts` what moves, `creatures.ts` lists its monsters), and one file in each of
  `app/services/play/render/styles/` (the detail in a room), `app/services/play/sounds/styles/`,
  `resources/locales/styles/{en,es}/` and `wiki/content/{,es/}places/`. The lists beside them already have every one,
  so filling one in changes no shared file but `UNFINISHED` in `world/types.ts`: the floors of a style named there go on
  in the one before it. `catacombs` is the complete example.
- The air of a style is its line in `AIRS` of `app/services/play/air/airs.ts`: beds from `air/beds.ts` and small sounds from `sounds/air.ts`, shared with
  the styles like it. It stays about 8 dB under the calm music (-40 LUFS at the first volumes), and uses nothing close to a warning of its own style.
- A slime is a line in `SLIMES` of `app/services/game/styles/slimes/kinds.ts`, put together from the powers all of them
  share, with its colors and its sign in a file of `resources/art/styles/slimes/variants/`, listed in `variants.ts`, and its style in `groups.ts`.
- A family that lives in many styles (`elementals`, `golems`, `ghosts`, `trades`) is a folder of `styles/` without floors: its `groups.ts` says which
  styles have each one and whom it comes with. The first style of each stratum never gets any, since who waits on its
  floors stays as published. A wild elemental that an ally shares its drawing with is that drawing with `isWild`, and the
  horns, eyes and hollow that tell them apart are in `resources/art/creatures/elementals/wild.ts`.
- An outline of rooms is an id in `SHAPE_IDS` of `world/shapes.ts`, how it is cut, and its place in `PREFERRED` for the styles that like it; `world/outlines.ts` gives
  the rooms of a new floor their outlines and sizes once their kinds are known. Floors down to `squared` in the save keep their rectangles. Nothing assumes a rectangle or a door in
  the middle of a side: ask `sizeOf`, `spanOf`, `doorAt` and the tiles. `bun app/test/floors.ts --seeds 20` walks every floor and prints what cannot be reached; `--draw 7` shows one.
- The rooms of a floor are a tree (`connect`) with some more doors (`world/loops.ts`), so whatever needs the way to a room searches for it by its doors, and
  `depth` is how far it is in the tree. The doors come from a stream of their own, never bring the stairs closer and never open in the room of a boss. Floors down to `branched` in the save have none.
- A room made by hand is an id in `HANDMADE_IDS`, its plan and its styles in `world/handmade.ts`, and its scenery in `resources/art/handmade/`, put together from the shapes of
  `sculpture.ts`: `x` in the plan is what nobody walks on, and a test compares both. It takes the place of a common fight, from a stream of its own, on floors past `branched`. It sets
  `adorned`, so whatever adds decoration to rooms leaves it alone.
- The plan of a safe zone is its entry in `CAMPS` of `world/camps.ts`, one for each stratum; the stairs, the passage and the doors are the same in all.
- A hall is a room of two screens by two that `world/halls.ts` adds to a finished floor, hanging from the rooms where `world/openings.ts` finds that a door can open. On floors down to `hung` in the save it is under the safe zone. Whatever
  picks a room of a floor by chance asks `withoutHall` first, so what a seed gave before stays the same, and what
  measures a room asks `sizeOf`, never `ROOM` or `SCREEN`.
- An enormous thing is its id in `ENORMOUS_OF` and its size in `ENORMOUS_SIZES` of `world/enormous.ts`, and its drawing in a file of `resources/art/enormous/`, by whether it grew, was made or is hidden, which is cut in
  tiles and joins the sheet of its stratum. It is kept apart in `world.enormous`, changes no tile, and is laid only over far wall or ice, so any shape of room cuts it. A room has
  one kind of decoration at most: a statue of a god, something enormous or an odd detail.
- The statues of the gods below (`world/idols.ts`, drawn by `art/statues/ruined.ts`) are scenery: each stands on a pillar of its room and is kept
  apart in `world.idols`, so the tiles of a floor never change and whatever breaks the pillar takes it. What grows on them in each style is in `art/statues/growth.ts`.
- What is felt on arriving is `foreboding.ts`: something new that makes a floor special goes in `FOREBODINGS`, by weight, with its line in the world locales.
- A horde (`hordes/horde.ts`, its numbers in `hordes/balance.ts`) waits in each hall. Its foes carry `isHorde`, go back under
  the floor when the character leaves, and count for nothing about the floor: clearing it, its outbreak, its answer.
- A king or queen is a file in `app/services/game/kings/` (how it fights, `court`, whom it calls, and the `realm` of strata
  or styles it can take), its name at the end of `kinds.ts` and its line in `kings.ts`, a drawing in
  `resources/art/creatures/kings/`, seven sounds in `play/sounds/kings.ts`, its name and title in the economy locales and a wiki page
  in both languages. `court.ts` has what all of them do: the call, which any hit cuts short, and never more than ten servants at
  once. What a king weighs on each floor (its power, its servants, its bar) is `reignAt` in `reign.ts`, from `BY_DEPTH`. A call with `orders` sends the servants to one of their own moves, and `flies`, `chills` and `coils` are marks of a king.
  Texts say "who rules", so they fit a queen as well.
- A floor a king has taken is one more thing that stirs (`economy/taken.ts` says when, `kings/taken.ts` who holds its rooms and how they
  fill again), with no end but the fall of its king. Whatever else stirs asks for floors where nothing does.
- A small wrong detail is a line in `ODDITY_SHAPES` of `world/oddities.ts` (what it is drawn on, its size and its strata) and a drawing in
  `resources/art/oddities/`. It is baked in the ground or stands in the place of a pillar, so it costs a frame nothing; only `furniture`, for safe zones, is one more picture. And no text, sound or rule knows of it.
- A sanctuary is a room that `lords/sanctuaries.ts` adds to a finished floor, before its hall so it always finds a wall (after it on floors down to `hung`), behind a wall it opens. `lordOn` says which floors have
  one, `withoutHall` leaves it out with the hall, and clearing a floor, its outbreak and its answer ignore it. Its places, days and gifts are in `lords/balance.ts`.
  It is empty until the character touches its circle (`lords/circle.ts`): the lord is in `room.rising` while it comes out and in `room.foes` after, and neither is ever saved.
- The lord of an element is a file in `app/services/game/lords/` (how it fights in three phases, its `servant` and the spell it `teaches`), its name at
  the end of `kinds.ts` and its line in `lords.ts`, a drawing in `resources/art/creatures/lords/`, its voice in `play/sounds/lords.ts`, its place in
  `SANCTUARIES`, its name and title in the economy locales and a wiki page in both languages.
- Tiamat (`app/services/game/tiamat/`) is five foes, one for each head, that `fight.ts` moves together: `room.tiamat` has her bars, whose turn it is and
  where she stands, and is never saved. `poses.ts` says where every head is, for the rules and for the drawing alike. A head only does what its turn tells it,
  so whatever goes through every species leaves out the ones `isHead` names. Her sheets are painted by part in `resources/art/tiamat/queen/`, never as creatures; the
  drawings in `creatures/bosses/tiamat.ts` are for the bestiary and the wiki.
- A dragon that guards the stairs of the Abyss has its fight in `foes/named-dragons.ts` and its drawing in `resources/art/creatures/bosses/`,
  put together from `great.ts`. `ABYSS_GUARDS` in `foes/guards.ts` lists them and says who waits on each boss floor: ask `guardOf` and `partyOf`, never `BOSS_OF.abyss`.
  It waits in a den (`world/dens.ts`, its size in `DEN`; its style and its pillars in `DEN_PLANS`, what lies on its floor and wall in `resources/art/dens/`), which `openDen` makes of the finished room of the boss, so the rest of the floor never changes. A den takes one place of the
  map and is larger than it: ask `isDen`, and `cornerOf` for where a room is on its floor. What its size asks of the fights is `DEN_FIGHT`, and `bun app/test/dens.ts` compares them with those in one screen.
- A detail draws its randomness from the stream `lay` gives it and takes only the tiles of `free`, so the floor of a
  seed stays the one it was; `strikeWithDetail` hurts the character, allies and foes alike.
- A monster is a file named after it in the engine folder of its style (`defineMonster`: moves, weakness, spoils, kind
  of name, habitat, missions) and one in its art folder, with its name and its attacks in the locales of the style, two
  sounds (`<id>-signal` and `<id>-attack`) and a wiki page in both languages. What only it does goes under `monsters`
  in the `craft.ts` of its style; what two share is a kind of move in `foes/moves.ts`.
- A piece with a name is its id at the end of `UNIQUES` (`types.ts`), its line in `UNIQUE_PIECES`, its power in `NAMED` (`named/powers.ts`, numbers in
  `UNIQUE`), its name, its text and a wiki page in both languages, its icon in a file of `art/pieces/icons/` and what it looks like held in one of `art/pieces/held/`, each listed in the module of the same name, or worn
  (`art/attire/`). A shield has both drawings in a file of `art/gear/shields/named/`, listed once in its `index.ts`. A power is data: a new kind of effect is a field that `named.ts` or `feats.ts` runs, a price goes in `purse.ts`, and what stays on the floor in `workings.ts`.
- The character's luck is `luck.ts`: whatever makes a piece they find spreads `chanceIn(game)` into its `Making`, and what must not depend on luck (shops,
  trophies, sets, gifts) leaves `fortune` out. It reads the same draw again, so a seed gives a better rarity or the very same piece. `powersFor` has the
  effects of a fight and `effectsFor` adds luck to them. `bun app/test/luck.ts` measures how many legendary and mythic pieces come out.
- The adventurers met below are `guildmates/others/`: `placing.ts` decides who is on a new floor, `meeting.ts` has traces and whoever is hurt, `fighting.ts` a
  fight already under way, and `balance.ts` the numbers. One met in a fight is a companion whose `mate.met` is set: `companionsOf` leaves them out, and so must
  whatever asks who goes with the character. A hurt one is an escort. What each one says is in `resources/locales/guildmates/below/`, a line for every adventurer.
- A set is its name and its jewel in `app/services/game/sets/kinds.ts`, what it does whole in `SET_POWERS` (a power like those of `named/`, its numbers in
  `sets/balance.ts`), who leaves it in `sets/drops.ts`, how it looks worn in `art/attire/`, its jewel in a file of `art/pieces/jewels/` (a `ring` or an `amulet`) listed in `jewels.ts` and its names and text in
  `resources/locales/sets/`. A set works only whole and nothing stands in for a piece; `isLone` tells the pieces with a name that belong to none.
  Each god has one: its coat and shoes in `attire/god-coats.ts`, its headpiece in `attire/god-heads.ts`, each in colors of its own, and its power in `GOD_POWERS`.
  How often its pieces fall is `GOD_DROPS`, measured so one's own set takes about thirty floors beaten whole. In the chest at home they take no slot. The two largest homes (`showcase` in `HOMES`) keep them in the Collection (`collection.ts`), with whatever has a name, is a trophy, legendary or mythic: `isCollected` reads it from the
  item, all of it stays in `progress.chest.items`, and it takes no slot of the chest. A smaller home shows them in the chest.
  The set of Tiamat (`QUEEN_SET`) has a fifth place, `hand`: her weapon keeps its own `weapon` kind, which `sets/reforge.ts` changes, so whatever draws or measures it
  reads the item, never `UNIQUE_PIECES`. Its look in each kind is in `art/pieces/fangs.ts`, and its five heads of light are `named/heads.ts` and `play/render/light-heads.ts`.
- What falls goes through `leaveItem` in `pack.ts`. The glow brings small loot, `isSmall`, or the character walks over it; everything else waits for the
  button (`waitingIn`), which `finds.ts` answers, along with wearing it at once and the great finds left behind. How it shows is in `render/finds.ts`.
- A piece in a slot may be broken (`isBroken`): what a slot does asks `usableIn` or the readers of `gear.ts` built on it, and only what weighs, shows or
  changes the slot reads `gear` itself.
- A room of a home is a plan in `PLANS` of `resources/art/interior/rooms.ts` (its walls, furniture and where its things
  are) and its entry in `HOME_ROOMS` of `app/services/game/homes.ts` (its place, its openings and the tiles the rules
  walk through). The first one is the entrance and every other is one opening from it. A test compares the tiles of
  both, and what is tall stands against the far wall.
- Whoever speaks has a frame of their own, listed in `resources/art/voices.ts` (god, glow, person, guild, game). A window where somebody
  speaks names it (`<Panel voice="god">`), and so does a notice (`notices.say(text, "god")`); without one a window is a menu.
- A god has a frame for the screen of a new level in `resources/art/god-frames.ts`: a border of 16 pixels that repeats and a sign of ten by ten.
  Its shape alone tells it from the others, without the color; a test compares the borders two by two.
- A skill has the medal of what earns it, and a unique one its own, in `SKILL_SIGNS` of `resources/art/skill-signs.ts`: ten by ten, inside a circle.
  A unique skill also needs its line in `growth.earned`, in both languages.
- A person who speaks shows their face: `faceOf(who)` of `resources/art/faces.ts` cuts it from the figure, never drawn apart, and `<Speaking face={…}>`
  of `face.tsx` puts it beside the words, in a window `FACE_ROOM` wider. Who stands at each place below ground is in `strata/residents.ts`.
- What a companion says is a moment of `MOMENTS` in `companions/voice.ts`, its count in `COMPANION_LINES` and its lines for each voice in both languages.
  What they warn of is decided in `companions/warnings.ts`: a new warning waits for a quiet room and the same rest as the others.
- Who guards stairs is drawn through each blow by `play/render/heavy.ts`, with the poses of `HEAVY` in its `extras` and `rush` if it charges. A pose it lacks shows as the nearest one, and the frame that lands keeps its moment.
- How the last hit of a chain moves is a list of places in `resources/art/finish.ts`, and `FINISHES` in `play/render/stance.ts` says which weapon uses it.
- Whoever is made of something hard cracks as its life goes down: a line in `CRACKED` of `resources/art/creatures/cracks.ts`, never flesh.
- What changes in the town with time is in `app/services/game/neighborhood/` (the feast, the sets neighbors collect, what they say of a fight and of a fall) and
  `inn.ts`, where whatever brings an adventurer home safe calls `thankInn`. Whoever helps somebody of the town calls `noteHelped`, so they bring something
  to the next feast. `lookOf` in `neighborhood/town.ts` is everything the picture of the town depends on, and `settlePlaces` says who stands away from their corner.
- A place somebody opens in the town is its id at the end of `PLACE_IDS` (`neighborhood/state.ts`), its house and who runs it in `neighborhood/places.ts`
  (`planPlace` promises it when the request about them ends, `visitPlace` is its counter), its front in `resources/art/town/places.ts`, its room in `VISIT_ROOMS`
  and in `PLANS` of `interior/rooms.ts`, and its texts under `places` in both languages. It needs a house that stands empty, and `game.opens` says whether its door is.
- What somebody says after a fall is a line in `FALL_WORDS` of `neighborhood/falls.ts` (who, and what beat the character) and its text under the same name in both
  languages. Advice has to be true: what it is about goes in `FALL_FOES`, and `falls.test.ts` checks it against the rules.
- An animal to ride is its id in `MOUNTS` of `app/services/game/mounts/kinds.ts` and its drawing in `resources/art/mounts/`, with a folder for its face and its colors, in two layers so its rider goes
  between them. `mounts/riding.ts` has the rules and `riddenBy(hero)` says whether the character is on one: whatever asks about a roll, a shield or stamina
  for moving asks it too. The animal is in the room only while it is ridden, and only on the floors of the dungeon. `mounts/finding.ts` says where the next one waits, `mounts/meeting.ts` how
  each is met (`room.animal`, never saved; one with more to it has its own file, as `lizard.ts`), `mounts/aid.ts` what some do in a fight by themselves, `mounts/state.ts` keeps the ones found, `TRAITS` in its `balance.ts` what each is good at, and
  `mountOf(progress)` is the one that comes along. They live loose at the ranch, which takes the place of the house `workshop` from the first one on: `ranch-map.ts` has its field
  and `withRanch` puts it on any map of the town, `mounts/ranch.ts` picks who comes along, and `mounts/herd.ts` moves them, each at its pace in `GRAZING`.
- `balance.ts` holds every number that changes how a fight feels.

## Rules

- MUST keep the engine free of the DOM, the clock and `Math.random`, so the same seed and buttons
  always play the same fight. Effects may use `Math.random`, because the engine never reads them.
- MUST add a rule to the engine with a test that plays it through `step()`, and put its numbers in
  `balance.ts` with their unit.
- MUST draw with the `Bitmap` and `Sprite` of `@sdxc/pixel-art`, with near-black outlines at 16 by 24 pixels for a figure, in
  the style of A Link to the Past. A drawing by hand is `Bitmap.parse(rows, { palettes })`, which throws on a row of another length or a key without
  a color; the same shape in other colors is one more palette, picked with `recolor`. A shape worked out by a rule (`Figure`, `Effect`, `Sketch`) builds rows and ends in a bitmap. A piece set in one of them with `Sketch.stamp`
  is `drawn(rows, PALETTE)` with the palette of the place, which has a module of its own.
- MUST give each sprite, with its bitmaps, a file of its own, and so each bitmap that belongs to no sprite, named after what it shows. The modules that used to hold
  many only list them. What one rule draws in series, such as the slabs of a floor, is one family in one file.
- MUST show a drawing as a `Plate` (`{ bitmap, detail? }`), and hand whatever draws it often the same bitmap each time, since its runs, its paths and its pixels are kept by bitmap: `recolor` once and keep the result.
- MUST keep what a module works out as it loads small, since a floor waits for every module its painter imports: draw something costly the first time it is
  asked for, and import only the drawings a place uses (`town/below.ts` is the town the dungeon uses).
- MUST draw places (tiles, stairs, furniture, the campfire) at 32 pixels for each tile, twice the
  detail of figures, as bitmaps made with `tileset.ts`, and compose rooms from the tiles in `tiles.ts`; never paint a room on its own. The lair of Tiamat and the dens of the
  dragons are the exception: something is painted over their tiles.
- MUST change the town through its map in `app/services/game/town.ts` and lay it from the pieces in
  `resources/art/town/`; a building is put together from walls, roofs, doors and windows by its size,
  and never drawn as one picture. A light of the town goes in `town/lights.ts`.
- MUST make every canvas through `KEEPER` in `resources/art/keeper.ts` (`picture` for a drawing others copy from,
  `view` for one on a screen), so it comes back when the browser drops it: Safari does so without an event.
- MUST give the dark of a stratum or a style a color of its own (`night` in its `light`), as deep as the others and never plain black; `strata.test.ts` measures it. What it hides depends on its strength, not on its color.
- MUST give the floor of a new style a color in `FLOOR_DYES` (`resources/art/strata/dye.ts`), and draw the floor itself without it: the dye goes on when the stratum is painted. `dye.test.ts` measures that warnings and loot stand out from it within 3.5% of the plain floor; when one does not, change the color or its light in `DIMMED`. Rooms with a light of their own (`LIT`) keep the plain floor.
- MUST give a new style two more grounds and a path in `resources/art/strata/grounds/`, made of the drawings in `patterns.ts`, and never one that looks like water, ice, snow, lava, a hole or a trap of its stratum. The three grounds of a style differ in the shape of their pieces and not only in tone, so they are told apart with the dark on. `lay.test.ts` measures warnings and loot over a room laid with each; when one falls short, change the `light` of that ground. Which ground a room has, its paths and its patches come from `lay.ts`, from the seed, the floor and the id of the room: nothing there may use a stream the world is made with.
- MUST keep the dark meaningful: nothing outside the character's light shows unless it glows. Safe zones, halls, sanctuaries, courts of kings and floor cities are the exception: they are lit by `gloom.ts`, whatever the character can see. So is the room of a boss once it sees them; a boss that fights with the dark says in `bossLightAt` (`world/lit.ts`) when its light goes out. The largest monsters carry a light of their own shape, listed in `render/body-light.ts`, so they are seen whole.
- MUST keep hair visible: a headpiece is an open band, never a closed helmet.
- MUST make every action reachable from the keyboard and from the gamepad, menus included, and keep
  the keyboard's actions together under the left hand with movement on the arrows.
- MUST write every text in both `resources/locales/en.ts` and `resources/locales/es.ts`; Spanish is
  Rioplatense.
- MUST give a new field of the save a default, with a test that reads a save without it, so a
  playthrough survives an update. Bump `SAVE_VERSION` only when an old save cannot be understood; it
  starts a new playthrough.
- MUST add what a player notices of a change to `wiki/content/guides/updates.md` and its Spanish page
  before it is deployed, in the section of its day; the title's "Game updated" notice leads there.
- MUST build menus from `game-dialog.tsx`, `panel.tsx` and `menu.tsx`, with the game's own letters.
  A menu opens on its first choice, and one press too many never changes or loses anything.
