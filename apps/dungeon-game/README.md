# Dungeon Game

An action RPG with one town and one endless dungeon, played in the browser: go down, fight, bring back
what you found and go deeper.

Production URL: https://rpg.games.sergiodxa.com

## Development

1. Run `bun install` at the repository root
2. Copy `.env.example` to `.dev.vars`; both stay empty, since the Worker reads no secrets
3. Run `bun dev` from `apps/dungeon-game` to play at http://localhost:3014

## Controls

The keyboard, the gamepad and a touch screen all work at any moment, and the page names the buttons
of the last one used.

| Action                                | Keyboard    | Gamepad              |
| ------------------------------------- | ----------- | -------------------- |
| Move                                  | Arrows      | Left stick           |
| Use the right hand; hold to charge    | S           | R1                   |
| Use the left hand; hold to charge     | A           | L1                   |
| Dodge, or use what is near            | D           | ✕                    |
| Use the belt's item                   | F           | R2                   |
| Change the belt's item                | G           | Arrows left or right |
| Cast the first, second or third spell | W, E or R   | □, △ or ○            |
| Aim, with a spell or the bow held     | Arrows      | Left or right stick  |
| Run                                   | Shift       | L2                   |
| See the map of the floor              | Tab         | Touchpad             |
| Pause, or go back                     | Q or Escape | Options              |

Each hand does what it holds, and the player chooses the hand when equipping a weapon or a shield. With
a weapon for two hands, the right one gives quick hits and the left one heavy hits.

On a touch screen, a stick appears where the left thumb lands: inside its ring the character walks,
and past it they run. The right side has the buttons for both hands, dodge or use, the belt and each
spell the character knows. Touching the belt at the top changes its item too, and touching the map
opens the whole one. Held upright, the game is above and the buttons have their own area below. A key
or a gamepad button hides them, and a touch brings them back.

A tap of a spell's button casts it ahead. Holding it aims: the arrows or the left stick point the spell
while the character stands still, the right stick points it while they walk slowly, and on a touch
screen the finger drags from the button. Letting go casts it. Dragging back onto the button, rolling or
a wound cancels it for free. A drawn bow aims the same way.

A superior spell is chanted before it leaves, whether its button is held or not. Held past the end of
the chant, it waits to be let go.

Doors, stairs and passages are also taken by walking into them, once no foe is awake.

The game teaches each control in one line, the first time it is needed, and remembers it in the
browser. The whole list is in the options.

In full screen, most browsers keep Escape for leaving it, so Q is the key for the menu there.

A gamepad shakes on a wound and, more lightly, on a well-timed block, in the browsers that can do it:
Chrome and Edge, and Safari on a Mac. The options turn it off while such a gamepad is connected.

## Cloudflare Services

None. A Worker serves the page and its assets, and the game runs in the browser. Observability is
enabled.

## Features

- **Fighting**: eight kinds of weapon with their own chains and charged attacks, combos, a roll,
  shields, stamina, armor that wears down, and three wounds
- **Magic**: 29 spells in nine branches and four ranks, learned from grimoires, three at a time, each improving with
  use; five of them call allies that fight beside the character
- **Weaknesses**: every foe is weak to a type of damage, and resists others deeper down
- **Gods**: twenty-one of them, from Týr to Poseidon, each with an affinity, a blessing and a mission to level up
- **Growth**: five attributes that a prayer at home improves, levels that add a new layer to them, and
  a skill with each level
- **Dungeon**: endless floors decided by a seed, in five strata with their own foes, rule and boss,
  and the Abyss below floor 75
- **Rests on the way**: camps, safe zones with merchants, and floor cities with a church
- **Equipment**: six slots, six rarities, properties, and pieces with a name of their own
- **The start**: a screen to choose a god, one at a time, gives the first weapon and spell, and the Guild gives the bag, the potions
  and the first job before opening the way down
- **Town**: the Guild, the smith, the shop, the church, the bank, the artisans' workshop and people to
  talk to, by day in the browser's light mode and by night in its dark mode
- **Economy**: jobs, a reputation that moves prices, loans, commissions, outbreaks, and homes from a
  borrowed room to a mansion
- **Falling**: the bag stays below to be recovered, or the playthrough ends in the mode with one life
- **Story**: told in fragments on the way down, with an ending on floor 75
- **Cheats**: a menu that a code on the title screen unlocks; those that help mark the playthrough
- **Character**: hair, skin, eyes and clothes chosen at the start
- **Made from code**: every drawing with `@sdxc/raster`, and every sound and song with `@sdxc/synth`
- **Languages**: English and Spanish, following the browser until the player chooses
- **Save**: up to three games side by side, kept in the browser, whenever the character is home or reaches the town
- **Offline**: the first visit keeps the whole game on the device, which then opens without a connection; with one, the page always comes from the server
- **Versions**: the title shows the build, and says when the game changed since the player last played; a game left open asks every half hour whether there is a later one
- **Wiki**: a page for every enemy, weapon, spell, god and place, and for each part of the game a player looks up, in both languages, with the numbers the engine plays with
- **On a phone**: it opens without the browser's bars from the home screen, and the options say how

## Code

| Folder                       | Contents                                                          |
| ---------------------------- | ----------------------------------------------------------------- |
| `app/services/game/`         | The rules, which run without a page                               |
| `app/services/play/`         | What plays them in a browser: input, sound, camera and each frame |
| `resources/art/`             | Drawings, palettes, letters and tilesheets, all written as code   |
| `app/services/wiki/`         | The wiki's pages that come from the engine's numbers              |
| `wiki/content/`              | The wiki's texts, in Markdown                                     |
| `resources/components/game/` | The components of the screens and menus                           |

The numbers that change how the game feels are in the `balance.ts` files of `app/services/game/`. From
the repository root, `bun apps/dungeon-game/app/test/balance.ts trips` measures them with scripted
players; `weapons` and `gods` compare those instead, and `levels` measures the first trips with every god,
which is where the levels of `START_LEVELS` come from.

## Routes

| Route                                       | Description                                          |
| ------------------------------------------- | ---------------------------------------------------- |
| `GET /`                                     | The game                                             |
| `GET /wiki/*path`                           | The wiki, with its pages in Spanish below `/wiki/es` |
| `GET /images/wiki/logo.png`                 | The logo of the wiki                                 |
| `GET /images/enemies/:species/:posture.png` | A picture of an enemy                                |
| `GET /images/items/:item.png`               | A picture of an item, a spell or a god               |
| `GET /health`                               | Answers whether it is up                             |

## Scripts

| Script              | Description                           |
| ------------------- | ------------------------------------- |
| `bun dev`           | Start the development server          |
| `bun run build`     | Build for production                  |
| `bun run start`     | Serve the production build            |
| `bun run typecheck` | Check the types                       |
| `sdxc run typegen`  | Write the Worker's environment types  |
| `sdxc run about`    | Print the app's name and its versions |

## Deployment

Run it from `apps/dungeon-game`; the app has no database to migrate:

```bash
sdxc deploy --skip migrate
```

## Documentation

- [The design of the game](../../docs/proposals/dungeon-game.md)
- [Where the code of the game lives](../../docs/adr/dungeon-game/ADR-001-where-the-code-of-the-game-lives.md)
- [One file for each screen](../../docs/adr/dungeon-game/ADR-002-one-file-for-each-screen.md)

## Environment Variables

None. `.env.example` is where a secret is declared when the Worker needs one.
