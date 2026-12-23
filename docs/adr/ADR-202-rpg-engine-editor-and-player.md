# ADR-202: RPG Engine, Editor and Player

## Status

**Proposed** - 2026-11-20

The engine, the editor app and the archive format below are working designs. Names are
placeholders (`@sdxc/rpg`, `apps/rpg`, `rpgmaker.app`), and the new packages in "Proposed
packages" wait for approval before they are created.

## Background

RPG Maker has let people build role-playing games without writing code since 1992. Maps are
painted from tilesets, logic is a list of event commands, a tabbed database holds actors,
skills, items and enemies, and from RPG Maker XP onward a scripting layer lets authors replace
any part of the engine. XP-era scripters rewrote battle systems wholesale, bringing back older
versions' battles or building creature-collection games, and that freedom is a large part of
why the series kept an audience. Each version also dropped features the previous one had, so
no single version holds the whole set. [docs/research/rpg-maker.md](../research/rpg-maker.md)
lists every version's features, including the removed ones.

This repository already builds a story engine with the same ideas: `@sdxc/novel` declares
scenes like routes, stores scripts as directives, plays through an async generator of frames
and validates saves against schemas. A role-playing game engine built the same way runs in a
browser and loads a game from one archive file. Anyone can build a game in a hosted editor and
share it as a file another person plays locally.

## Context

### What RPG Maker is made of

| Part    | What it holds                                                                                                          | Cost to rebuild                                              |
| ------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Runtime | Game loop, tilemap renderer, event interpreter, database objects, battle, menus, audio, saves                          | Roughly MZ's 35–40k lines of JavaScript                      |
| Editor  | Map painter, event editor with ~120 command dialogs, 15 database tabs, move routes, troops, animations, test play      | Larger than the runtime                                      |
| RTP     | The stock tilesets, characters, faces, battlers, enemies, icons, music and sound effects every new project starts with | Art and audio work; RPG Maker's license ties it to RPG Maker |

### Features across versions

The features this engine draws on, by area (all from the research document):

| Area              | Range across versions                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------ |
| Map layers        | 2 (2000), 3 with tile priorities (XP), automatic (VX–MV), manual 4 (MZ)                                      |
| Tile sizes        | 16, 32 or 48 px, fixed per version; MZ makes it a project setting                                            |
| Background planes | Panoramas (2000, XP), fogs with blend modes (XP), parallax (VX+)                                             |
| Cell data         | Terrain IDs (2000), terrain tags (XP+), regions (Ace+), bush/counter/ladder/damage flags                     |
| Events            | Pages with conditions, five triggers, move routes, ~120 commands, battle events                              |
| Database          | Fixed formulas until VX; Ace adds formula strings, traits, effects, notetags                                 |
| Battles           | Front-view (2000, XP, VX, Ace), side-view ATB (2003), front/side toggle (MV), time progress (MZ)             |
| Scripting         | None (95–2003), Ruby with the whole engine editable (XP–Ace), JavaScript plugins (MV, MZ), C# addons (Unite) |

### Repository pieces this builds on

| Package                                               | Use                                                                                                                |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `@sdxc/novel`                                         | The patterns: scripts as directives, an engine with no clock, frames, save migration, a test driver, static checks |
| `@sdxc/expression`                                    | Conditions and formulas as typed JSON, also writable as text                                                       |
| `@sdxc/random`                                        | Seeded random streams with resumable state, saved with the game                                                    |
| `@sdxc/json-patch`                                    | Editor history: every edit is a patch                                                                              |
| `@sdxc/json-schema`                                   | The game format's schemas as JSON Schema, which the editor generates forms from                                    |
| `@sdxc/messageformat`, `@sdxc/i18n`                   | Game text in MessageFormat 2 bundles                                                                               |
| `@sdxc/font`                                          | Glyph metrics, shaping and subsetting for canvas text                                                              |
| `@sdxc/synth`                                         | MIDI playback and generated placeholder music                                                                      |
| `@sdxc/png`                                           | Encoding generated sprites                                                                                         |
| `remix/tar-parser`                                    | Reading game archives, with `DecompressionStream("gzip")`                                                          |
| `remix/data-schema`, `@sdxc/validate`, `@sdxc/result` | Validating untrusted archives and saves                                                                            |

## Decision

Build three parts: an engine package anyone can install, an editor app this repository hosts,
and a player that runs a game archive locally in the browser.

### 1. The engine package (`@sdxc/rpg`)

| Entry point | Holds                                                                                                        |
| ----------- | ------------------------------------------------------------------------------------------------------------ |
| `.`         | The core: game loop, scene stack, input, audio commands, data loading, the event interpreter, the plugin API |
| `./format`  | The schemas for every archive file, as `remix/data-schema` builders and as JSON Schema                       |
| `./player`  | The embeddable player: sandboxed iframe, Worker, OffscreenCanvas, input and audio forwarding                 |
| `./plugins` | The built-in plugins: battle, menus, message window, shops, movement rules, saving                           |
| `./test`    | A headless driver, static checks and exploration                                                             |

**A small core, defaults as plugins.** The core holds only what every game needs. The default
battle system, menus, message window and shops are plugins written against the same public API
a game's own plugins use, so a game replaces any of them the way XP scripters replaced the
default scripts.

**The interpreter is a state machine.** An interpreter is a command list, an index and a stack
of child interpreters, all plain data. A save can then capture a running event or parallel
process mid-way, which RPG Maker supports and JavaScript generators cannot serialize. The
async-generator-of-frames API sits on top for UIs and tests.

**The engine has no clock.** Durations, waits and animations are facts the renderer acts on;
the headless driver advances through them instantly. Each frame gives the interpreter a step
budget, so a loop without a wait yields to the next frame instead of freezing the page.

**Rendering is WebGL2 on a canvas.** Tone, hue, blend modes, plane blending, tints and flashes
need shaders. A sprite and tilemap batcher of a few thousand lines replaces PIXI. The UI
(windows, menus, text) is drawn on the same canvas.

### 2. The archive format

A game is one `.tar.gz`. It is the contract between the editor, the player and exported games.

```text
game.json        manifest: id, title, format version, plugin API version, plugins, languages, tile size
data/            database tables, including tables plugins declare
maps/            one file per map: layers, events, cell properties
locales/         one MessageFormat 2 bundle per language
assets/          images, audio, fonts
plugins/         ES modules, each with a schema manifest
```

**Everything is data.** Maps, events, the database, conditions and formulas are JSON. Event
commands form a complete language: variables, branches, loops, labels, and common events with
parameters and return values standing in for functions. Conditions and damage formulas are
`@sdxc/expression` values. The only code a game carries is its plugins.

**Map primitives cover every version.** A game sets one tile size. A map has any number of
layers:

| Layer kind     | Covers                                                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------------------------- |
| Tile layer     | 2000's two layers, XP's three, MZ's four, or more; each with its own tileset                                        |
| Plane layer    | Panoramas, fogs and parallax: an image with z-order, scroll factor, auto-scroll, blend mode, opacity, tint and loop |
| Property layer | Terrain IDs, terrain tags, regions and passability flags as named cell properties                                   |

Draw depth is one rule for tiles and characters, which covers XP's priorities and the
below/same/above setting. Sprites can be any size, independent of the tile size.

**Tilesets describe their own autotiles.** With no fixed sheet layout, a tileset declares its
autotile patterns (blob-47, Wang tiles) and animation frames as data.

**Generated maps.** A map is either hand-built or generated: a generator ID, its parameters and
a seed drawn from the play's random stream. The map rebuilds from the seed when the player
enters, so a save stores the seed rather than the tiles, and changes made inside a generated
level (an opened chest) are stored against that level. Generators are plugins. v1 ships the
interface and hand-built levels; a first built-in generator follows.

**Text is i18n from the start.** Every text field holds a message key. Event text codes map to
MessageFormat 2: variables (`{$gold}`), markup for color and size (`{#color red}…{/color}`),
standalone markup for icons, waits and speed. Line breaking uses `Intl.Segmenter`, fonts and
other assets can be overridden per language, and the language follows the browser and the
settings.

### 3. Plugins

A plugin is an ES module plus a manifest. The manifest is data: the plugin's parameters, the
event commands it adds and the database tables and fields it extends, all as JSON Schema, plus
its dependencies, conflicts and load-order constraints.

| Extension point | Use                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Commands        | New event commands with schema'd arguments                                                                                           |
| Middleware      | Wrapping engine steps (`useItem`, `applyDamage`, `transfer`, battle turn steps), with `next()` standing in for RGSS's `alias` chains |
| Registries      | Replacing a battle system, scene, window, sprite or map generator wholesale                                                          |
| Data            | New database tables and fields, validated like the built-in ones                                                                     |
| Listeners       | Reacting to typed game events                                                                                                        |

A plugin draws randomness from the engine's seeded stream and keeps its state in schema'd data,
so saves keep working. Conflicts stay possible; the engine makes them visible by enforcing the
declared load order, showing declared conflicts in the editor, and attributing every hook error
to the plugin that threw it.

Plugin authors write TypeScript against the engine's published types. A command line in the
engine package builds a plugin into an ES module and its schema manifest.

### 4. The sandbox

A game from a stranger runs code, so the player isolates it:

1. A sandboxed iframe (`sandbox="allow-scripts"`, no `allow-same-origin`) gives the game an
   opaque origin: no cookies and none of the host's storage.
2. A strict CSP inside it (`connect-src 'none'`) blocks network access.
3. The whole engine, plugins included, runs in a Worker started from that iframe, rendering to a
   transferred OffscreenCanvas. Plugin hooks stay synchronous, and `terminate()` stops a game
   that hangs.

The iframe's page polls gamepads and forwards input, and plays audio from the engine's audio
commands, since Workers have neither. The opaque origin has no storage, so the trusted host page
keeps saves, receives them by `postMessage`, and validates every message. The host also unpacks
the archive into its own OPFS and streams assets into the sandbox on request, so a large game is
never held in memory whole.

### 5. The editor app (`apps/rpg`)

The editor is a browser app at a URL this repository controls.

- **Local-first.** The game lives in the browser: JSON in IndexedDB, images and audio in OPFS
  keyed by content hash. The editor calls `navigator.storage.persist()`, prompts for regular
  exports, and offers installing as a PWA, because browsers evict unpersisted storage (Safari
  after 7 days without a visit).
- **A snapshot plus patches.** A project is an initial JSON document and an append-only list of
  JSON Patch operations. Undo applies the inverse patch, autosave appends, and the editor
  periodically folds the patches into a new snapshot. Binary assets stay out of the patches,
  which only change their hash references.
- **Forms come from schemas.** Database tabs and event-command dialogs are generated from the
  format's JSON Schema, plugin-declared tables and commands included. Hand-built editors cover
  what generated forms serve poorly: the map canvas, the event list, move routes, traits,
  troop pages and commands whose fields depend on each other.
- **The editor runs no plugin code in its own page.** It reads plugin manifests to build forms.
  The map view and test play embed the sandboxed player, so plugins that change rendering
  preview correctly, and the editor and the game share one renderer.
- **Export** writes the `.tar.gz`, or a website folder (below).

### 6. Playing and distributing games

| Way to play      | What it is                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| `/play`          | A page on its own origin where a player picks a `.tar.gz`; the game runs fully locally on the latest engine |
| Exported website | A static folder a game developer hosts on itch.io, GitHub Pages or any static host                          |

The exported folder carries its own engine, as RPG Maker games carry their runtime:

```text
index.html       starts the player
engine-<ver>.js  the engine bundle the editor was built with
player.html      the sandboxed iframe page
game.tar.gz      the game
```

The editor's own engine build is the one it exports, so the editor version is the game's engine
version. The folder needs HTTP serving; browsers block modules, Workers and `fetch` on `file://`
pages, so offline desktop builds wait for a wrapper.

The project hosts no uploaded games. A game developer distributes their archive or exported
folder, and players load it themselves.

### 7. Versions

The package publishes with the repository's daily dated releases. Two integers in the manifest
version what games depend on:

| Version            | Covers                                | When it changes                                              |
| ------------------ | ------------------------------------- | ------------------------------------------------------------ |
| Format version     | The shape of the archive's data files | A data file's schema changes; migrations upgrade older games |
| Plugin API version | What plugins compile against          | The plugin API breaks                                        |

- **The format only moves forward.** A newer editor or player migrates an older game when it
  opens it, so games without plugins stay editable and playable on the latest version.
- **The editor is hosted once per plugin API version** (`/v1/`, `/v2/`), since the editor is a
  static app. Projects record their format version, and an editor refuses to open a project a
  newer editor has migrated.
- **The plugin API keeps stable versions,** an exception to the repository's practice of
  breaking package APIs without transitions: a published game cannot update its plugins when the
  engine changes.

### 8. v1 target

A small top-down dungeon crawl, inspired by early action-RPG dungeon crawlers:

- one town with three shops: weapons, armor and consumables;
- a dungeon of N hand-built levels;
- monsters walking each level as map events; touching one starts a separate battle scene;
- turn-based battles;
- saves, settings and two languages.

Every feature in "Features across versions" is the direction; v1 builds what this game needs.
A feature outside it waits until a game needs it. The battle plugin interface stabilizes only
after a second battle system (ATB) exists beside the turn-based one.

### Proposed packages

Created only after approval:

| Package                    | Purpose                                                                                                                                                                                                                            |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@sdxc/rpg` (working name) | The engine described above                                                                                                                                                                                                         |
| `@sdxc/bitmap`             | Indexed-color pixel images from a palette and a grid: palette swaps, integer scaling, flips, sprite-sheet packing, out to RGBA and PNG. `@sdxc/raster` antialiases and blends in floats, which suits vector drawing, not pixel art |
| A tar writer               | Writing `.tar` archives for export; `remix/tar-parser` only reads them                                                                                                                                                             |

## Consequences

### Positive

- **Games are files.** One archive holds a whole game, so sharing, backup and import are copying
  a file.
- **The editor always round-trips.** Nothing hides in code except plugins, which declare their
  data as schemas.
- **XP-level extensibility.** Battle systems, menus and scenes are replaceable plugins.
- **Static checks see the whole game.** Dangling switches, broken transfers and unreachable maps
  are found without playing, as in `@sdxc/novel`.
- **Untrusted games are contained.** The sandbox has no network, no host storage and can be
  terminated.
- **Old games keep working.** Exported games carry their engine, and format migrations keep
  plugin-free games current.
- **The page stays responsive.** Game logic runs off the main thread.

### Negative

- **The editor is the largest part.** Generated forms remove most of the database and command
  dialogs, but the map canvas, event list and the other hand-built editors remain a large app.
- **No stock art.** Games start without an RTP; a starter pack from CC0 assets and generated
  sprites and music has to be assembled.
- **The sandbox stack is unproven.** An opaque-origin iframe starting a module Worker from a
  `blob:` URL, importing `blob:` plugin modules, rendering WebGL2 to an OffscreenCanvas and
  timing frames inside the Worker must work in Chrome, Firefox and Safari.
- **Browser storage is fragile.** Local-first projects can be evicted; exports and persistence
  reduce the risk without removing it.
- **Mid-event saves meet game updates.** A save holding an interpreter position in an event the
  author later edits resumes at the wrong command, unless events carry stable anchors or saves
  carry the game version.
- **Plugin conflicts happen,** as they did with RGSS scripts and MV plugins.
- **Canvas UI** needs its own focus handling, key rebinding and accessibility settings.

### Neutral

- **The plugin API's version policy differs** from the rest of the repository.
- **Exported games need a web server** until a desktop wrapper exists.
- **`@sdxc/novel` shares patterns, not components.** Its UI is DOM-based; this engine draws on a
  canvas.

## Implementation Plan

### Phase 0: Sandbox prototype

**Priority:** High

1. Build the iframe, Worker, OffscreenCanvas and `blob:` plugin import chain in a throwaway page.
2. Check it in Chrome, Firefox and Safari, with gamepad, fullscreen and audio forwarded.
3. Record the results in this ADR; a browser gap changes the sandbox design before engine work.

### Phase 1: Format and headless engine

**Priority:** High

1. The archive schemas, manifest and migrations.
2. The interpreter as a state machine, with the core event commands.
3. Maps, events, movement and collision, without rendering.
4. Database objects, expression conditions and formulas, the seeded random stream.
5. The headless test driver and static checks.

### Phase 2: Player

1. The WebGL2 renderer: tile layers, plane layers, sprites, windows, text.
2. The sandbox, input and audio forwarding, host-side unpacking and saves.
3. Built-in plugins: message window, menus, shops, turn-based battle.
4. `/play` and website export.

### Phase 3: Editor

1. Projects in IndexedDB and OPFS, the snapshot plus patches, undo, export and import.
2. Schema-generated database and command forms.
3. The map canvas with autotiles, layers and event placement; the event list editor.
4. Test play through the embedded player.

### Phase 4: v1 game and plugin API

1. Build the v1 target game.
2. Build an ATB battle system as a second plugin, then stabilize plugin API version 1.
3. The plugin build command and the first map generator.

## Alternatives Considered

### 1. Run RPG Maker MZ projects

Read MZ's JSON project format and use RPG Maker MZ as the editor.

**Rejected because**: the engine would be bound to MZ's feature set, and whether its license
allows running its projects elsewhere is unclear.

### 2. Games as TypeScript modules

Write events and the database in code, as `@sdxc/novel` writes scenes.

**Rejected because**: a game made of code cannot be loaded from an archive by a stranger's
browser without running it, and the editor cannot round-trip code. A TypeScript builder that
outputs the archive's JSON remains possible for authors who prefer code.

### 3. A Web Worker alone as the sandbox

**Rejected because**: a Worker shares its page's origin, so it can send credentialed requests and
read the host's storage. The opaque-origin iframe and CSP supply the isolation; the Worker
supplies termination and off-main-thread execution.

### 4. Plugins with no code

Limit extension to data-declared commands built from existing ones.

**Rejected because**: replacing a battle system or adding new mechanics needs code, and that
freedom is what made RPG Maker XP's community productive.

### 5. Host every editor release

**Rejected because**: daily releases rarely change what games depend on. Hosting one editor per
plugin API version covers every game, with format migrations handling the rest.

## References

- [docs/research/rpg-maker.md](../research/rpg-maker.md)
- [ADR-200: Novel Package](./ADR-200-novel-package.md)
- [EasyRPG Player](https://easyrpg.org/player/)
- [Tiled map format](https://doc.mapeditor.org/en/stable/reference/json-map-format/)

## Current Progress

- [ ] Phase 0: Sandbox prototype
- [ ] Phase 1: Format and headless engine
- [ ] Phase 2: Player
- [ ] Phase 3: Editor
- [ ] Phase 4: v1 game and plugin API

## Notes

- "RPG Maker" is a trademark of Gotcha Gotcha Games and Kadokawa; the final package, app and
  domain names avoid it.
- Isometric maps, real-time battles on the map, randomized loot and side-view battles are later
  work, outside v1.
- Exported folders served from someone else's host keep the iframe sandbox; the separate origin
  applies to `/play`.
