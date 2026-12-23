# An RPG Maker-style engine in TypeScript

Research into building an RPG Maker-like game engine on Remix 3's API patterns and this
repository's packages, written before any code. It lists every feature the RPG Maker series
has shipped since 1992, including the ones later versions removed. It then maps each subsystem
onto a design, sizes the work, and proposes a build order. The renderer is a canvas, not
`remix/component`.

Status (2026-11-19): research only. Nothing is decided.

Sources: Wikipedia ([RPG Maker](https://en.wikipedia.org/wiki/RPG_Maker),
[RPG Maker 3](https://en.wikipedia.org/wiki/RPG_Maker_3)); the
[MZ feature page](https://www.rpgmakerweb.com/products/rpg-maker-mz); the EasyRPG wiki
([2000 vs 2003](https://wiki.easyrpg.org/development/technical-details/differences-rpg-maker-2000-2003),
[2003 version history](https://wiki.easyrpg.org/development/technical-details/rpg-maker-2003-version-history));
[EasyRPG Player](https://easyrpg.org/player/);
[handwiki on RPG Maker 2000](https://handwiki.org/wiki/Software:RPG_Maker_2000);
[the fandom wiki on RPG Tsukūru 95](https://rpgmaker.fandom.com/wiki/RPG_Tsukuru_95);
gamefromscratch and Gematsu on
[Unite](https://gamefromscratch.com/rpg-maker-unite-for-unity-released/)
([custom expansions](https://gematsu.com/2022/12/rpg-maker-unite-details-custom-expansions))
and U2U ([announcement](https://gematsu.com/2026/05/rpg-maker-u2u-announced-for-pc),
[release date](https://www.gematsu.com/2026/11/rpg-maker-u2u-launches-january-28-2027)).

Event command lists, database fields, file formats and engine internals come from knowledge of
the help files, not from pages read for this document. Uncertain items are marked
**(unverified)**. rpgmaker.net refused automated fetches.

---

## 1. Summary

- **Runtime:** a runtime with RPG Maker MZ's features is feasible, and it fits this repo's
  patterns well. MZ's own engine is roughly 35–40k lines of JavaScript on PIXI (a recollection,
  not a count). A typed TypeScript version with tests would be about 1.5–2× that.
- **Editor:** the editor is the expensive part. RPG Maker is three products: the runtime, the
  editor, and the RTP art. The editor covers maps, about 120 event-command dialogs, 15
  database tabs, move routes, troops and animations. It is larger than the runtime. The RTP's
  license ties it to RPG Maker, so it cannot be reused (check the EULA).
- **Scripting:** RGSS-level scripting means rewriting any engine class, and that clashes with
  type safety. Middleware plus registries cover what that scripting was mostly used for (§4.2).
- **Build order:** build a headless runtime first, and use RPG Maker MZ (through a JSON
  importer) or Tiled as the editor until the runtime proves itself (§6).

---

## 2. Timeline

| Version                                    | Year (JP / West)                  | Platform                                           | Resolution                  | Tile                    | Scripting                       |
| ------------------------------------------ | --------------------------------- | -------------------------------------------------- | --------------------------- | ----------------------- | ------------------------------- |
| RPG Tsukūru Dante 98                       | 1992                              | PC-9801                                            | PC-98 native                | n/a                     | none                            |
| Dante 98 II                                | 1996                              | PC-9801                                            | PC-98 native                | n/a                     | none                            |
| RPG Tsukūru 95 / 95+                       | 1997                              | Windows                                            | 640×480                     | 32                      | none                            |
| RPG Maker 2000 (VALUE! 1.50, VALUE!+ 1.52) | 2000; English 2015                | Windows                                            | 320×240                     | 16                      | none (community patches)        |
| RPG Maker 2003                             | 2002; English 2015                | Windows                                            | 320×240                     | 16                      | none (DynRPG, Maniacs)          |
| RPG Maker XP                               | 2004 / 2005                       | Windows                                            | 640×480 at 40 fps           | 32                      | RGSS1 (Ruby 1.8)                |
| RPG Maker VX                               | 2007 / 2008                       | Windows                                            | 544×416 at 60 fps           | 32                      | RGSS2 (Ruby 1.8)                |
| RPG Maker VX Ace                           | 2011 / 2012                       | Windows                                            | 544×416 (640×480 by script) | 32                      | RGSS3 (Ruby 1.9.2)              |
| RPG Maker MV                               | 2015                              | Win/Mac editor; exports Win/Mac/Linux/HTML5/mobile | 816×624                     | 48                      | JS plugins (PIXI v4)            |
| RPG Maker MZ                               | 2020                              | Windows; Mac via Steam                             | 816×624, editable           | 48, adjustable          | JS plugins (PIXI v5, Effekseer) |
| RPG Maker Unite                            | 2023                              | Inside the Unity Editor                            | high-res                    | ~96 px **(unverified)** | C# addons                       |
| RPG Maker U2U                              | Jan 28, 2027 (announced May 2026) | Standalone, Unity-based                            | high-res                    | P2D maps                | not documented yet              |

---

## 3. Features by version

### 3.1 Dante 98 (1992) and Dante 98 II (1996)

- Japan-only PC-9801 releases from ASCII. Today they run through "Dante for Windows" and D2win.
- Fixed-template JRPG builders with separate map, monster and scenario editors.
- Events are driven by switches. There are no variables.
- Super Famicom ports: RPG Tsukūru Super Dante (1995, also broadcast on Satellaview) and RPG
  Tsukūru 2 (1996).
- No reliable technical specs exist online.

### 3.2 RPG Tsukūru 95 (1997)

- 640×480 with 32×32 tiles, two walking frames per direction, one chipset per game.
- No unified database: data is edited in separate tools, such as a monster editor.
- Events are switch-based. Numeric variables first appear in 2000.
- Audio is MIDI and WAV.
- 95+ is a minor re-release **(unverified details)**.

### 3.3 RPG Maker 2000 (2000)

**Display**

- 320×240, 16×16 tiles.
- Charsets are 288×256 (8 characters of 24×32, 3 frames × 4 directions). Faces are 48×48.
- Battle animation sheets are 480×480, with 96×96 cells.

**Maps**

- Two layers per map, one chipset (480×256).
- Lower layer: water A/B, deep water, animated tiles, 12 autotile terrains, ground.
- Upper layer: 144 tiles. Each is passable, blocked or "star" (drawn above the hero), with
  4-direction passability and a counter flag.
- Each lower tile has a Terrain ID. The terrain sets the battle background, damage, footstep
  sound and vehicle passage.
- Panorama background with horizontal/vertical loop and auto-scroll.
- Map loop: none, vertical, horizontal or both. Maps go up to 500×500.
- Map tree with encounter "Areas" (rectangles with their own troops) and a step-based
  encounter rate.

**Event pages**

- Conditions: two switches, variable ≥ value, item held, hero in party, timer ≤ time.
- Triggers: Push Key, On Hero Touch, On Collision, Auto Start, Parallel Process.
- Layer: below, same level as, or above the hero, plus Forbid Event Overlap.
- Animation types: non-continuous, continuous, fixed graphic, spin.
- Movement: stay still, random, cycle up-down, cycle left-right, approach hero, away from
  hero, by route. Speed 1–6, frequency 1–8.

**Move-route commands**

- Moving: 4 directions and 4 diagonals, random, toward or away from the hero, forward.
- Facing: 4 directions, turn 90° right/left, turn 180°, random 90° turn, random, toward or
  away from the hero.
- Timing: wait, begin jump / end jump.
- Toggles: lock facing, speed ±, frequency ±, switch on/off, change graphic, play SE,
  phasing, stop/resume animation, transparency ±.
- Options: repeat, ignore if impossible.

**Event commands**

- Messages: Show Message, Message Style (transparency, position, avoid hero, events move
  during text), Select Face, Show Choice, Input Number.
- State: Change Switch; Change Variable (operands include random, item count, hero stats,
  event position and direction, money, timer, party size, save count and battle stats);
  Timer Operation.
- Party: Change Money, Items, Party, Experience, Level, Parameters, Skills, Equipment, HP, MP
  and Condition; Full Recovery; Damage Hero; Change Hero Name/Title, Graphic and Face.
- System: Change Vehicle Graphic, System BGM/SE, System Graphics and Screen Transition.
- Scenes: Start Combat, Open Shop, Show Inn, Enter Hero Name.
- Location: Teleport, Memorize Place, Go to Memorized Place, Ride/Exit Vehicle, Set Vehicle
  Location, Change Event Location, Swap Event Positions, Get Terrain ID, Get Event ID.
- Screen: Erase/Show Screen, Set Screen Tone, Flash Screen, Shake Screen, Pan Screen,
  Weather (rain, snow).
- Pictures: Show, Move, Erase (40, later 50).
- Characters: Show Battle Animation, Set Hero Opacity, Flash Event, Move Event, Wait Until
  Moved, Stop All Movement, Wait.
- Audio and video: Play BGM, Fade Out BGM, Memorize BGM, Play Memorized BGM, Play SE, Play
  Movie (AVI/MPG).
- **Key Input Processing:** stores a key code into a variable, optionally waiting for a press.
  VALUE! made each arrow key assignable separately.
- Map changes: Change Chipset, Change Panorama, Change Encounter Rate, Change Tile.
- Menus and saving: Set/Enable Teleport Location, Set/Enable Escape Location, Call Save Menu,
  Enable Saving, Call System Menu, Enable System Menu.
- Flow: Conditional Branch, Label, Jump to Label, Loop, Break Loop, End Event Processing,
  Erase Event, Call Event (a common event or another map event's page), Comment, Game Over,
  Return to Title.
- Battle only: Change Monster HP/MP and Condition, Show Hidden Monster, Change Battle
  Background, Show Battle Animation, battle Conditional Branch, Terminate Battle.

**Database tabs:** Hero, Skill, Item, Monster, Monster Group (with troop battle events),
Attribute, Condition, Battle Animation, Terrain, Chipset, Vocabulary, System, Common Event.

**Damage:** fixed formulas. A skill sets base effect, attack influence, intelligence influence
and variance.

**Battles**

- Front-view and turn-based; heroes aren't drawn.
- Party command: Fight, Auto, Escape. Each hero chooses Attack, Skill, Defend or Item.
- Vehicles: boat, ship, airship.

**Text codes:** `\C[n]` color, `\S[n]` speed, `\N[n]` hero name, `\V[n]` variable, `\$` gold
window, `\!` wait for input, `\.` and `\|` waits, `\>` `\<` instant text, `\^` close without
input, `\_` half space.

**Audio:** MIDI and WAV. MP3 arrived in VALUE! 1.50.

### 3.4 RPG Maker 2003 (2002)

Same engine and map format as 2000. The differences:

**Battles**

- Side-view ATB with three modes: Traditional, Alternative and Gauge.
- Initiative, back attack, surround and pincer rates.
- Two-layer scrolling battle backgrounds.
- A death handler for random encounters.

**New database tabs**

- Class: overrides a hero's stats, skill progression and battle commands.
- Battle Commands: Attack, Skill, Skill Subset, Defend, Item, Escape, Link to Event.
- Battle Animation 2: battler poses and weapon animations.

**Items and skills**

- Equipment can be limited to heroes or classes, inflict states, be used as an item, or be
  cursed.
- Skills can cost a percentage of max MP. Negative attribute rates make an element heal.
- New positive states.

**Limits:** level 99, 99,999 monster HP, 7-digit variables, up to 50 pictures (1.05), 500-frame
animations.

**New commands**

- Change Class, Change Battle Commands, Force Flee, Enable Combo.
- Show Choice and Change Money work in battle, and common events run there.
- Key Input gains Shift, 0–9 and operators, plus elapsed time.
- Fog and Heatwave weather, new shake modes, two timers, a frame overlay, a configurable
  menu, and a weak random dungeon generator.
- The official English 1.10+ build adds load, exit and video commands **(unverified)**.

**Community extensions**

- RPG_RT.exe patches: Ineluki's key/MP3 patch, Power Mode 2003, Destiny Patch (a script
  language).
- DynRPG: a C++ plugin SDK.
- Maniacs Patch: strings, mouse input, save control.
- [EasyRPG Player](https://easyrpg.org/player/): a GPLv3 reimplementation of the runtime.

### 3.5 RPG Maker XP (2004)

**Display:** 640×480 at 40 fps, 32×32 tiles.

**Maps**

- **Three layers.** Tilesets are 256 px wide and any height, plus **7 autotile slots**
  (96×128, 48 patterns).
- Per-tile settings: passage, 4-direction passage, **priority 0–5**, bush, counter, **terrain
  tag 0–7**.
- Each tileset carries a **panorama**, a **fog** (opacity, normal/add/subtract blend, zoom,
  scroll, hue) and a battleback.
- **No map looping and no vehicles.**

**Event pages**

- Conditions: two switches, variable ≥, and **self switches A–D (new)**. No item, actor or
  timer conditions.
- Options: move animation, stop animation, direction fix, through, always on top.
- Draw height comes from the graphic's tile priority; there is no below/same/above setting.

**Move routes** (the set XP through MZ share)

- Moving: 8 directions, random, toward or away from the player, 1 step forward or backward,
  jump, wait.
- Turning: 4 directions, 90° right/left, 180°, random 90°, random, toward or away from the
  player.
- Settings: switch on/off, speed, frequency, move animation, stop animation, direction fix,
  through, always on top (XP only; VX+ uses transparent instead).
- Appearance: change graphic, opacity, blending, play SE, script.
- Options: repeat, ignore if can't move, and a separate Wait for Move's Completion.

**Event commands**

- Messages: Show Text, Show Choices, Input Number, Change Text Options, **Button Input
  Processing**, Wait, Comment.
- Flow: Conditional Branch, Loop, Break, Exit Event Processing, Erase Event, Call Common
  Event, Label, Jump to Label.
- State: Control Switches, Variables (operands include map position, screen position,
  direction, terrain tag, map ID, gold, steps, play time and timer), Self Switch, Timer.
- Party: Change Gold, Items, Weapons, Armor, Party Member.
- System: Change Windowskin, Battle BGM, Battle End ME, Save Access, Menu Access, Encounter.
- Map: Transfer Player, Set Event Location, Scroll Map, **Change Map Settings**
  (panorama, fog, battleback), **Change Fog Color Tone**, **Change Fog Opacity**.
- Characters: Show Animation, Change Transparent Flag, Set Move Route, Wait for Move's
  Completion.
- Screen: **Prepare for Transition / Execute Transition**, Screen Color Tone, Flash, Shake.
- Pictures: Show, Move, Rotate, Color Tone, Erase. Weather: rain, storm, snow.
- Audio: BGM and BGS play and fade, Memorize/Restore BGM/BGS, ME, SE, Stop SE.
- Scenes: Battle Processing (win/escape/lose branches), Shop, Name Input, Call Menu, Call
  Save, Game Over, Return to Title.
- Actors: HP, SP, State, Recover All, EXP, Level, Parameters, Skills, Equipment, Name, Class,
  Graphic.
- Battle: Enemy HP/SP/State, Enemy Recover All, Enemy Appearance, Enemy Transform, Show
  Battle Animation, Deal Damage, Force Action, Abort Battle.
- Code: **Script**.

**Database:** Actors, Classes, Skills, Items, Weapons, Armors, Enemies, Troops, States,
Animations, Tilesets, Common Events, System.

- Stats: MaxHP, MaxSP, STR, DEX, AGI, INT, ATK, PDEF, MDEF, EVA.
- Skills set power, ATK-F/EVA-F/STR-F/DEX-F/AGI-F/INT-F, hit rate, PDEF-F/MDEF-F and
  variance.
- Formulas are Ruby in `Game_Battler`, editable in the Script Editor.

**Battles**

- Front-view, with static actor battler images along the bottom.
- 192×192 animation cells with flash and SE timings.

**Other**

- Text codes: `\V` `\N` `\C[0–7]` `\G`.
- Audio: MIDI, OGG, WMA, MP3, WAV. No movies.
- Files: `.rxdata`, `Scripts.rxdata`, `Game.rgssad`.

### 3.6 RPG Maker VX (2007)

**Display:** 544×416 at 60 fps, 32×32 tiles.

**Tilesets**

- One fixed tileset for the whole game, with no Tilesets tab: passability depends on where a
  tile sits on the sheet.
  - A1: animated water. A2: ground. A3: building exteriors. A4: walls. A5: plain tiles.
  - B–E: 256-tile upper sheets.
- New 2×3-block autotile format, auto-shadows, and a shadow pen.
- No priorities: effectively two layers.

**Maps**

- **Parallax** replaces panorama. **Fogs are removed.**
- Map looping, area encounters and **vehicles** come back.

**Characters**

- `$` (single character) and `!` (no offset, no bush) filename prefixes.
- 96×96 faces return to messages.

**Event pages**

- Conditions: adds item and actor.
- Priority: below, same as, or above characters.

**Commands**

- New: Show Balloon Icon, vehicle commands, Fadeout/Fadein Screen.
- Removed: Change Map Settings, the fog commands, Memorize/Restore BGM, Button Input
  Processing (replaced by Conditional Branch → Button), and Prepare/Execute Transition.

**Database:** adds Terms.

- Stats: MaxHP, MaxMP, ATK, DEF, SPI, AGI.
- Fixed formulas (attack = A.atk×4 − B.def×2).

**Battles**

- Front-view with a text log; actors aren't drawn.
- The battle background is a blurred snapshot of the map.

**Other**

- Text codes: `\C[0–31]` (windowskin palette), `\G`, waits.
- Files: RGSS2, `.rvdata`, `Game.rgss2a`.

### 3.7 RPG Maker VX Ace (2011)

**Display:** 544×416; `Graphics.resize_screen` goes up to 640×480.

**Tilesets**

- **Multiple tilesets return**, each assigning A1–A5 and B–E sheets with a mode: Field, Area
  or VX-compatible.
- Flags: passage, 4-direction, **ladder**, bush, counter, **damage floor**, terrain tag 0–7.

**Maps**

- **Regions 0–63**, with region-limited encounters.
- Display names, parallax, battlebacks 1 and 2 (floor and wall), followers.

**New commands**

- Show Scrolling Text, Select Key Item, Play Movie (OGV).
- Change Parallax, Tileset, Battle Back and Map Name Display; Get Location Info.
- Followers: Change Player Followers, Gather Followers.
- Change Nickname, Formation Access, Window Color, Victory ME, Defeat ME.
- BGM and BGS fades.

**Database:** adds **Types** (elements, skill/weapon/armor types, equip slots).

- **Features (traits)** on actors, classes, equipment, enemies and states:
  - Rates: element, debuff and state rates; state resist.
  - Params: params, ex-params (HIT, EVA, CRI, CEV, MEV, MRF, CNT, HRG, MRG, TRG) and
    sp-params (TGR, GRD, REC, PHA, MCR, TCR, PDR, MDR, FDR, EXR).
  - Attack: element, state, speed, times+.
  - Skills: add/seal skill type, add/seal skill.
  - Equipment: allowed types, fix/seal, dual wield.
  - Other: action times+, special flags, collapse effect, party abilities.
- **Effects** on items and skills: recover HP/MP, gain TP, add/remove state, buffs/debuffs,
  escape, grow, learn skill, common event.
- **Damage formula strings**, evaluated as Ruby with `a`, `b`, `v`: `a.atk * 4 - b.def * 2`.
- **Notetags** on database objects; **TP**.
- Stats: MHP, MMP, ATK, DEF, MAT, MDF, AGI, LUK.

**Other**

- Battles: front-view with surprise and preemptive strikes.
- Text codes: adds `\I[n]` icon, `\{` `\}` size, `\$` gold, `\P[n]` party member.
- Editor: **Character Generator**, sample maps, Resource Manager.
- Files: RGSS3 (a Fiber-based `Game_Interpreter`), `.rvdata2`, `Game.rgss3a`.

### 3.8 RPG Maker MV (2015)

**Display:** 816×624, 48×48 tiles.

- Tilesets: A1–A5 and B–E (768×768).
- The editor auto-layers into 4 tile layers plus shadows and regions.

**Battles**

- **Front-view / side-view toggle.**
- Side-view battler sheets have 18 motions.
- Animations are cel sheets (192×192, two images). Position: head, center, feet or screen.

**Commands:** adds **Plugin Command** (free text), Change TP, Change Profile, Save/Resume BGM.
Mouse and touch input are built in.

**Database:** Ace's tab set. Formulas are JavaScript.

**Plugins**

- Plugin Manager with `@plugindesc`, `@param` and `@default`.
- Typed params came later **(unverified exactly when)**.

**Engine**

- `rpg_core`, `rpg_managers`, `rpg_objects`, `rpg_scenes`, `rpg_sprites` and `rpg_windows` on
  PIXI v4; NW.js on the desktop.
- Saves: `JsonEx` plus LZString, as `.rpgsave` files or localStorage.
- Asset encryption: `.rpgmvp` / `.rpgmvo` / `.rpgmvm`.

**Audio:** OGG plus M4A. **No MIDI.**

**Editor:** the first Mac editor. Exports to Windows, macOS, Linux, HTML5, Android and iOS.

### 3.9 RPG Maker MZ (2020)

**Editor**

- **Manual layer selection** (4 layers or automatic), a return to XP's layering.
- Map tree reordering.

**Battles and animations**

- **Time Progress Battle** (active or wait), the series' ATB returning after 2003.
- Animations are **Effekseer** particles; legacy MV animations came back later
  **(unverified version)**.

**Events and input**

- Picture easing, button-state conditions (triggered, pressed, repeated), move-route preview,
  a speaker-name field.
- Text codes: `\PX[n]`, `\PY[n]`, `\FS[n]`.

**Plugins**

- Plugin commands are structured: `PluginManager.registerCommand` with
  `@command`/`@arg`/`@type struct<…>`.
- Dependencies through `@base`, `@orderAfter` and `@orderBefore`.

**Other**

- Autosave, a redesigned mouse/touch UI, character generator palettes.
- Screen and tile size are set in the editor (System 2).
- Engine files: `rmmz_*` on PIXI v5. Saves are JSON deflated with pako; encrypted assets use
  `.png_` / `.ogg_`.
- Linux export seems dropped **(unverified)**.

### 3.10 Unite (2023) and U2U (2027)

**Unite**

- Runs inside the Unity Editor, with no-code events from preset commands.
- C# **addons** add custom event commands without editing the engine source.
- High-res assets that don't match MV/MZ sizes. No project or plugin conversion.

**U2U**

- Standalone and built on Unity, with **Perspective 2D** maps: depth, lighting and shadows over
  top-down 2D.
- Drag-and-drop P2D map editor. No conversion from earlier versions.
- Its scripting model isn't documented yet.

### 3.11 Console and handheld spinoffs

Only the unique features are listed.

- **RPG Tsukūru 3 / "RPG Maker"** (PS1): Anime Maker for custom sprites.
- **RPG Maker 2** (PS2): the first fully 3D entry. Events run **script objects**, a
  programming-like command language written separately and then assigned to events. Model,
  effect and animation editors.
- **RPG Maker 3** (PS2): 3D field, town and dungeon maps. Scripts are written inline with an
  advanced trigger system.
- **RPG Maker Fes** (3DS): touch editing, a free player app with online sharing.
- **MV Trinity** (consoles): MV with no plugins.
- **RPG Maker With** (Switch 2024, PS 2025): multiplayer co-creation.
- Also: RPG Maker GB, RPG Tsukūru Advance and RPG Tsukūru DS.

---

## 4. What each version removed

- **95 → 2000**
  - Dropped: 640×480 and 32 px tiles, separate editors.
  - Added: the database and variables.
- **2000 → 2003**
  - Front-view became side-view ATB with Classes and Battle Commands.
  - "Auto" became configurable commands. Two timers, fog and heatwave arrived.
- **2003 → XP**
  - Dropped: ATB and side-view, vehicles, map looping, message faces, Play Movie, Key Input,
    Get Terrain ID / Get Event ID (now variable operands), Change Chipset, Change Tile,
    Memorize Place, Inn, Pan Screen, Flash Event, teleport/escape locations, and item, hero and
    timer page conditions.
  - Added: three layers, priorities, panoramas, fogs, self switches, Ruby.
- **XP → VX**
  - Dropped: the third layer and priorities, fogs, Change Map Settings, battleback images,
    actor battlers on screen, the Tilesets tab and multiple tilesets, the 7 autotile slots,
    terrain tags, Prepare/Execute Transition, Memorize BGM, Button Input, 640×480, SP, and the
    STR/DEX/INT/PDEF/MDEF/EVA stats.
  - Restored: vehicles, faces, loops, areas, item/actor conditions, below/same/above.
- **VX → Ace**
  - Restored: tilesets and battlebacks.
  - Added: regions, traits, TP, formulas, notetags, followers, movies.
- **Ace → MV**
  - Dropped: Ruby, the Script Editor, MIDI, WMA, Marshal, 32 px tiles.
  - Added: JS plugins, side-view, 48 px tiles, multiplatform export.
- **MV → MZ**
  - Cel animations became Effekseer (legacy animations returned later).
  - The free-text plugin command left the editor. LZString became pako.
  - Linux export likely dropped.
  - Added: TPB, manual layers, autosave.
- **MZ → Unite → U2U**
  - The JS ecosystem gave way to C# addons; the standalone editor went into Unity and came back
    out.
  - No conversion between generations.

**Removed features worth reconsidering** (with no legacy to protect):

- Key Input Processing
- 2003's ATB, configurable battle commands and two timers
- XP's fogs, tile priorities, three free layers and battleback images
- MIDI
- Change Tile, Memorize Place, Inn, Pan Screen
- The 3D maps and script objects from RPG Maker 2 and 3
- 2003's random dungeon generator

### 4.1 How scripting evolved

1. **95, 2000, 2003:** events only. Extension came through binary patches and later DynRPG and
   Maniacs.
2. **RGSS1–3 (XP, VX, Ace):** the whole engine is Ruby in the Script Editor.
   - Class families: `Game_*` (state), `Sprite_*`, `Spriteset_*`, `Window_*`, `Scene_*`, and
     the `RPG::` data module.
   - Built-ins: `Bitmap`, `Sprite`, `Plane`, `Tilemap`, `Viewport`, `Window`, `Tone`, `Color`,
     `Table` and the `Audio`/`Graphics`/`Input` modules.
   - Data and saves are Ruby Marshal. Ace added formula `eval`, notetags and a Fiber-based
     interpreter.
   - The ecosystem's core idiom is `alias` chaining: rename the old method, define a new one
     that calls it.
3. **MV (JavaScript):** the same class tree as prototypes. Plugins load in order and patch
   prototypes. String plugin commands.
4. **MZ:** ES6 classes, structured `registerCommand` with typed args, dependency metadata.
5. **Unite:** C# addons and custom commands; editing the engine source is unsupported.

---

## 5. A design on Remix 3 patterns

### 5.1 Concept mapping

| RPG Maker concept                           | This repo's design                                                                                                                                                                 |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Map, database and common-event declarations | Contracts like `routes`: `maps({...})`, `game.map(MAPS.town, lazy(() => import(...)))`                                                                                             |
| Event commands                              | Directives as in `@sdxc/novel`, but **stored as data**, with conditions as `@sdxc/expression` JSON so an editor can round-trip them                                                |
| MZ structured plugin commands               | `commands({...})` plus `createCommand(commandset.x, handler)` with schema'd args: the shape of the CLI and MCP contracts                                                           |
| RGSS `alias` chaining                       | **Middleware**: `alias old_update; def update; old_update; …` is `next()`. Typed, with explicit order instead of `@orderAfter`                                                     |
| `$game_party`, `$game_map` globals          | Context publishing: `ctx.party`, `ctx.map`, `ctx.audio`                                                                                                                            |
| Damage formulas (`a.atk*4 - b.def*2`)       | A small formula language or named TS functions. No `eval`, so a strict CSP survives                                                                                                |
| The Script event command                    | A registered TS function referenced by name: type-checked, no `unsafe-eval`                                                                                                        |
| Plugin hooks on game events                 | Typed event dispatch, as in novel                                                                                                                                                  |
| Battle RNG, reproducible battles            | `@sdxc/random`: seeded, with resumable state that goes into saves                                                                                                                  |
| MIDI                                        | `@sdxc/synth`, which brings back a feature MV removed                                                                                                                              |
| Window text and glyph metrics               | `@sdxc/font`, `@sdxc/messageformat` / `@sdxc/i18n`                                                                                                                                 |
| Database JSON loading, save migration       | `remix/data-schema` via `@sdxc/validate`, `@sdxc/result`, versioned `migrate` as in novel                                                                                          |
| Testing                                     | An engine with no clock (as in novel), a `createTestPlay`-style driver, `check` for dangling switches and broken transfers, `@sdxc/spec` scenarios                                 |
| HTML5 export                                | `@sdxc/zip`, `@sdxc/png`, a `sdxc`-style CLI                                                                                                                                       |
| Editor                                      | A Remix app: `remix/component` for dialogs and a canvas map view, writing JSON to disk. A typegen step makes switch, variable and map names into TS types, like `sdxc run typegen` |

### 5.2 Scripting, in layers

1. **Event commands:** no-code, stored as data.
2. **Conditions and formulas:** `@sdxc/expression` and a formula language, both serializable
   and editable.
3. **Named scripts:** TS functions registered with the game and called from events by name.
4. **Plugins:** TS modules that add commands (with schemas), middleware around engine phases
   (`useItem`, `applyDamage`, `transfer`, battle turn steps) and listeners.
5. **Replacement:** plugins replace a scene, window, sprite or battle system through
   registries, which covers what RGSS's whole-class rewrites were used for. Middleware and
   registries are explicit seams. Patching a prototype stays possible in JS, but is
   unsupported.

### 5.3 Saving while an event runs

RPG Maker can save in the middle of an event or a parallel process. JS async generators (and
Ace's Fibers) can't be serialized. So the interpreter is an explicit state machine: a command
list, an index, and a stack of child interpreters. The async generator of frames is an API on
top of it, for UI and tests. Novel's message-key anchoring isn't enough for this.

### 5.4 Rendering

Use WebGL2, not Canvas2D. Tone, hue, blend modes, fog blending, screen tint and flash all need
shaders. A hand-rolled sprite and tilemap batcher of roughly 3–5k lines replaces PIXI.

Canvas UI means building focus handling and accessibility by hand. MV and MZ draw their windows
on canvas too.

---

## 6. Effort and build order

| Subsystem                                                                               | Size     | Notes                                                                                  |
| --------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------- |
| Core loop, input, scene stack, asset loader                                             | S–M      | Fixed timestep, gamepad, touch                                                         |
| WebGL renderer: tilemap and autotiles, sprites, windowskins, pictures, weather, effects | M–L      | Autotile resolution and animated A1 water are fiddly but documented                    |
| Map, events, movement, collision, vehicles, encounters                                  | L        | Many small edge-case rules (through, priority, touch triggers)                         |
| Interpreter and ~120 commands                                                           | L        | The heart; must save mid-event                                                         |
| Database objects, traits, effects, formulas                                             | M–L      | Ace and MV's trait model is the one to copy                                            |
| Battle: turn-based, side-view, ATB/TPB, AI, troop events                                | L        | Pluggable battle systems. Cel sheets and a small particle system rather than Effekseer |
| Menus: title, menu, item, skill, equip, status, shop, name input, save, options         | M        | Focus and accessibility on a canvas                                                    |
| Audio: BGM, BGS, ME, SE, pitch, pan, fades, OGG loop tags, MIDI                         | S–M      |                                                                                        |
| Saves, migration, autosave                                                              | S        |                                                                                        |
| Plugin and extension system                                                             | M        | Little code, hard to design well                                                       |
| **Editor at RPG Maker parity**                                                          | **XL**   | Larger than everything above combined                                                  |
| Assets (an RTP replacement, character generator parts)                                  | XL (art) |                                                                                        |

**Build order**

1. **Headless runtime:** data format, interpreter, database and battle logic, tested without a
   canvas. This is where the repo's patterns pay off most.
2. **Borrow an editor.** Import **RPG Maker MZ's JSON project format**, so MZ itself serves as
   the editor, or use **Tiled** for maps. XP, VX and Ace data can be read with a Ruby Marshal
   parser, but their RGSS scripts would need embedded Ruby (ruby.wasm). Leave script
   compatibility out of scope.
3. **Renderer and UI,** then the plugin model around middleware plus command, scene and window
   registries.
4. **An editor of its own,** only once the runtime has earned it.

**Outlook**

- A playable game built with MZ's editor on this runtime is a realistic target.
- Full parity, editor included, is a multi-quarter project.
