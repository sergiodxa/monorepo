# Dungeon Game

An action RPG with one city and one endless dungeon. This prototype has the
character's room, a town to walk, a sword, a shield and floors that go down without end.

Production URL: https://rpg.games.sergiodxa.com

The whole design is in [the proposal](../../docs/proposals/dungeon-game.md).

## Development

1. Run `bun install` at the repository root
2. Run `bun dev` from `apps/dungeon-game` to play at http://localhost:3014

The Worker reads no secrets and binds no storage, so `.dev.vars` (copied from `.env.example`) stays
empty.

## Controls

The keyboard, the gamepad and a touch screen all work at any moment, and the page names the buttons
of the last one used.

| Action                                | Keyboard    | Gamepad              |
| ------------------------------------- | ----------- | -------------------- |
| Move                                  | Arrows      | Left stick           |
| Shield                                | A           | L1                   |
| Attack; hold to charge                | S           | R1                   |
| Dodge, or use what is near            | D           | ✕                    |
| Use the belt's item                   | F           | R2                   |
| Change the belt's item                | G           | Arrows left or right |
| Cast the first, second or third spell | W, E or R   | □, △ or ○            |
| Aim a spell or a shot                 |             | Right stick          |
| Run                                   | Shift       | L2                   |
| See the map of the floor              | Tab         | Touchpad             |
| Pause, or go back                     | Q or Escape | Options              |

On a touch screen, a stick appears where the left thumb lands: inside its ring the character walks,
and past it they run. The right side has the buttons for attack, shield, dodge or use, and the belt.
Touching the belt at the top changes its item too, and touching the map opens the whole one. Held upright, the game is above and the buttons
have their own area below. Each spell the character knows has a button of its own. A key or a gamepad
button hides them, and a touch brings them back.

A new playthrough opens in the church. Choosing a god can wait: the church is always open.

A superior spell is chanted: its button is held until the bar over the character is full.

The game teaches each control in one line, the first time it is needed, and remembers it in the
browser. The whole list is in the options.

In the whole screen, most browsers keep Escape for leaving it, so Q is the key for the menu there.

Doors, stairs and passages are also taken by walking into them, once no foe is awake.

## Features

- A chain of three hits, a charged turn, a roll and a shield that returns a well-timed hit
- Stamina, armor that wears down and three wounds, with the same order of resolution for foes
- Skeletons that charge, archers, bats in groups and guards behind a shield, with stronger and rare
  versions
- Endless floors decided by the playthrough's seed, each harder than the one above, with a minimap
- A church where the character chooses a god, whose blessing lasts the whole playthrough
- A town between the home and the dungeon, with nine people to talk to
- Jobs from the Guild, new every day, and a reputation that moves the prices of the town
- An inventory with six things to wear and a bag, and a chest in the homes the character buys
- A Guild that buys crystals and sells larger bags, and a smith and a shop with new stock every day that
  buy what the character found
- Day and night, with lamps, windows and fires that light the streets
- A camp every third floor, and passages that stay open once found
- A dark dungeon where only what glows shows from afar
- Crystals, experience that only a prayer applies, and a bag left behind after a fall
- A new playthrough begins by creating the character: hair, skin, eyes and clothes, chosen only once
- Every drawing and sound made from code with `@sdxc/raster` and `@sdxc/synth`
- A title screen, and options for the sounds, the music, the language and the full screen
- An iPhone opens it without the browser's bars from its home screen, and the options say how
- English and Spanish, following the browser until the player chooses
- The playthrough is kept in the browser, saved whenever the character is home or reaches the town

## Code

| Folder                       | Contents                                                          |
| ---------------------------- | ----------------------------------------------------------------- |
| `app/services/game/`         | The rules, which run without a page                               |
| `app/services/play/`         | What plays them in a browser: input, sound, camera and each frame |
| `resources/art/`             | Drawings, palettes, letters and tilesheets, all written as code   |
| `resources/components/game/` | The components of the screens and menus                           |

## Cloudflare Services

A Worker serves the page and its assets. It has no bindings: the game runs in the browser.

## Routes

| Route         | Purpose                  |
| ------------- | ------------------------ |
| `GET /`       | The game                 |
| `GET /health` | Answers whether it is up |

## Scripts

- `bun dev`: Development server
- `bun run build`: Production build
- `sdxc run typegen`: The Worker's environment types
- `sdxc run about`: The app's name and versions

## Deployment

Run `sdxc deploy --skip migrate` from `apps/dungeon-game`; the app has no database.
