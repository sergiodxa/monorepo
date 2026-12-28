# Dungeon Builder

A dungeon-building game seen from the other side of the RPG. A mage has found a spring of éter and
digs a dungeon around it. Treasure and monsters lure adventurers in, those who die feed the core, and
what they leave behind pays for a deeper and crueler dungeon.

"Dungeon Builder" is a working title. A prototype is in `apps/dungeon-builder`.

References:

- RollerCoaster Tycoon and Zoo Tycoon: an isometric grid where every tile is the player's choice.
- _How to Build a Dungeon: Book of the Demon King_: only its premise, a mage who builds a dungeon on a
  source of power and summons monsters to defend it.
- Factorio: what worked while small clogs when it grows, and the player can see where.
- Sergio's own board game about managing a dungeon, the source of the classes, traps, families and
  spells below.

Every section separates two kinds of statement:

- **Agreed**: decided with Sergio.
- **Proposed**: a suggestion he has not confirmed. Every number is of this kind.

## Principles

**Agreed**

- The dungeon is a trap with bait in it. Adventurers come for what it holds, and the player makes it
  harder and harder.
- The game is played while it is open. It is not an idle game.
- The premise is enough: there is no story to follow.
- The dungeon has no last floor.

**Proposed**

- The center is building a dungeon that lures people in. A system that competes with that for the
  player's attention is cut down or removed.
- Growing never means more clicks for the same job: whatever becomes routine can be delegated.

## The loop

**Proposed**

1. The player digs floors and fills them with traps, monsters and bait.
2. Adventurers come in without warning, drawn by what the dungeon holds.
3. The dead leave their belongings, and their ánima travels to the core and becomes éter.
4. Those who escape tell what they saw, and the city above grows.
5. Those who reach the core drain it and leave stronger.
6. Éter pays for research, summons and deeper floors.

The tension comes from the second and fourth steps. When everyone dies, nobody spreads the word; when
too many escape, the core starves.

## The player and the assistant

**Agreed**

- The player is a mage who found a source of éter and built a dungeon to protect it. Nothing else about
  them needs telling.
- The first summon is an assistant. She teaches the game, then stays as an advisor.
- She may also do things on the player's behalf.

**Proposed**

- Her advice carries facts: "Six groups died on floor 2, and none of them saw floor 3".
- She announces each group as it crosses the entrance: "Four came in. One is a cleric".
- Delegation starts turned off. She can rearm traps and replace fallen monsters, within a spending limit
  the player sets.

## Éter and ánimas

**Agreed**

- **Éter** is the energy of the dungeon. It pays for floors, summons, traps and the rest.
- **Ánima** is the soul of an adventurer. The core turns it into éter.
- An ánima travels to the core from where its owner died, so the farther the death, the longer it takes
  to become éter.
- There is one global amount of éter, and one more for each battery.
- Adventurers who reach the core drain part of its éter and grow stronger with it.
- A core at zero does not end the game. The player goes on, weakened.
- More floors give more éter: the source is deep in the ground, and each floor gets closer to it.
- The core moves down with each new floor, so it is always on the last one.

**Proposed**

- The global amount is what the core holds, so the éter that pays for everything is also what the
  adventurers come to drain. Spending makes the dungeon grow and leaves it exposed.
- The spring gives a little éter all the time, so there is always a way back.
- On each new floor the spring gives a little more and the core holds more.
- An ánima is worth more the deeper its owner died, so most of what depth gives comes from luring people down, and
  little of it from waiting.
- Each floor costs more than the one before, and a deeper core draws stronger adventurers, who also drain more.
- A stronger adventurer has a larger ánima. One who drained the core carries what they took, and killing
  them returns it with something extra.
- Ánimas are seen as lights that float along the corridors, down to the core.
- A cleric can revive a companion until the ánima arrives.
- The core turns a limited number of ánimas each minute, and the rest wait around it.
- While the core is empty, the player cannot build, summon or cast, traps without a battery stop, and
  monsters fight weakened.

### Batteries and conduits

**Agreed**

- A battery is researched, and catches ánimas on their way.
- This network has few pieces.

**Proposed**

- It has two pieces:
  - A **battery** draws the ánimas of whoever dies nearby, turns them into éter and stores it. Its charge
    is only spent on the traps and spells of its own area.
  - A **conduit** joins a battery to the core, and carries down whatever does not fit in it.
- Without a conduit, a full battery lets ánimas pass, and they go on to the core at their own pace.
- Adventurers who reach a battery drain it, by the same rule as the core.
- The interface shows the core's éter with the total of the batteries beside it, smaller: 1,240 (+340).

## Building

**Agreed**

- The dungeon is a 2D isometric grid with a maximum size, and every tile is built as the player likes.
- Floors are added over time.
- Only one floor is drawn at a time. The others keep running.

**Proposed**

- A floor starts as solid rock, and the player digs it tile by tile. A dug tile can hold a trap, a chest, a
  door or a monster.
- There is always a way from the entrance to the last stairs, and to the core once the last floor is joined.
- When the core moves down, the place it leaves becomes the stairs. The new floor is solid rock, with the stairs on
  one side and the core on the other, and gives nothing until the player joins them.
- Until then groups still come, take what they find above and leave, and ánimas wait at the last stairs. The pause
  gives time to build, and is never worth keeping.
- The game can be paused and sped up, and building works while it is paused.
- A notice tells what happens on the floors that are not on screen.

### The build bar

**Agreed**

- The bar has a fixed set of buttons, however much there is to build: dig, fill, traps, rooms, monsters and remove.
  Traps, rooms and monsters open their options in a row above it.
- The player pins three or four favorite monsters to the bar, to summon them with one key in the middle of a fight.
  They stay where the player put them.
- The monsters are grouped by family once there are enough of them, with each evolution beside its first form. Only
  unlocked forms appear there; the ones still to be found are in the bestiary.

### Rooms

**Agreed**

- A room is a space the player digs and shapes freely, and the piece at its center gives it its purpose.
- A nest raises goblins over time, up to a number set by the size of its room. They cost no éter and return none
  when they die, so a nest replaces the fallen without becoming a source of éter. Only the basic form is
  raised; stronger monsters are summoned.

**Proposed**

- A door closes the room, and more space makes it work better.
- A nest raises one goblin every 45 seconds, and keeps one for each 4 tiles of its room, up to 6. It stops while
  adventurers are near, so nobody appears in the middle of a fight. Other species may have nests of their own.

  | Room      | Center      | Purpose                                                                       |
  | --------- | ----------- | ----------------------------------------------------------------------------- |
  | Treasure  | Large chest | Lures. The more it holds, the farther people come from                        |
  | Lair      | Nest        | Raises goblins. Monsters come back to heal, and defend what is around         |
  | Rest      | Fountain    | Adventurers heal in exchange for gold, and keep going down instead of fleeing |
  | Gold mine | Vein        | Gives a little gold all the time, to refill chests                            |
  | Battery   | Crystal     | Stores éter and feeds the traps of its area                                   |

### Traps

**Proposed**

- Costs are in éter, for a goblin that costs 10:

  | Trap         | Cost | Effect                                       | Worst for              |
  | ------------ | ---- | -------------------------------------------- | ---------------------- |
  | Spikes       | 8    | Hurt whoever steps on them                   | Mage                   |
  | Sticky floor | 6    | Holds whoever steps on it, without hurting   | Warrior                |
  | Arrows       | 12   | Fly along a straight corridor                | Cleric                 |
  | Fire         | 15   | Burns an area for a while, monsters included | Groups that stay close |

- A trap takes time to rearm, so a large group uses it up and those behind walk past.
- A thief can see and disarm traps, and has to stop to do it, which leaves them exposed.
- Traps add up: a sticky floor in front of arrows is worth more than both apart. Finding those pairs is
  part of the fun.

## Monsters

**Agreed**

- Monsters are summoned with éter from a catalog that grows.
- They die for good, and the player summons others.
- They level up and can evolve. An evolution reached in play unlocks that form in the catalog.
- A monster that dies returns part of its éter, and more if it leveled up by killing adventurers.
- The evolution tree is shown to the player.
- There is no cap on the number of species or skills.

**Proposed**

- A monster returns half of what its current form costs, and a little more for each level. An evolved one
  can return more than its first summon cost, and always less than replacing it:

  | Monster that dies                  | Cost | Returns |
  | ---------------------------------- | ---- | ------- |
  | New goblin                         | 10   | 5       |
  | Goblin with several levels         | 10   | 8       |
  | Summoned hobgoblin                 | 40   | 20      |
  | Goblin that evolved into hobgoblin | 10   | 20      |

- The tree is a bestiary, with silhouettes for the forms still to be found.
- The first families are those of the board game, each with the kind of damage that hurts it most:

  | Family                    | Weak to  |
  | ------------------------- | -------- |
  | Zombie, skeleton, specter | Holy     |
  | Goblin, orc, troll        | Physical |
  | Demon, dragon, imp        | Magic    |

## Adventurers

**Agreed**

- Groups come in as a surprise, with no warning before they enter.
- Some leave and others die. The dead leave their gold, weapons and armor, and those belongings attract
  others.
- Parts of the summoned monsters attract them too.

**Proposed**

- The four classes of the board game, each drawn by something different:

  | Class   | Drawn by          | Inside                       | Leaves                    |
  | ------- | ----------------- | ---------------------------- | ------------------------- |
  | Warrior | Strong monsters   | Goes first and endures       | Weapons and armor         |
  | Mage    | Éter              | Hits hard and falls easily   | More éter, spell research |
  | Thief   | Treasure          | Disarms traps and steals     | Gold, trap research       |
  | Cleric  | Fallen companions | Heals and revives companions | Relics                    |

- The bait decides who tends to come, never when.
- A group weighs what it has gathered against how badly it is doing. Rookies run early and the greedy stay
  too long, so a well-placed chest can talk a group into one more floor.
- Whoever escapes tells what they saw. The next groups come prepared for it, and only for that.
- An adventurer who escapes keeps their name and level, and can return. That makes rivals without
  writing them.

### Loot

**Proposed**

- Belongings have three uses: bait in a chest, equipment for a monster, or a little éter when melted.
- Gold is only bait.

## Spells

**Agreed**

- The player casts spells on parts of the dungeon, for example when a group gets too far.

**Proposed**

- They cost the éter of the core, or of the battery in that area.
- First spells: collapse a corridor, freeze the floor, heal the monsters in an area, put out the lights.

## Research

**Agreed**

- There is a research tree, probably for spells.

**Proposed**

- It has three branches:
  - **Spells**: new and better ones.
  - **Traps and rooms**: more to build with, batteries and conduits included.
  - **Core**: more capacity, larger floors and more tasks for the assistant.
- It is paid with éter. Some of it opens by defeating a class: mages teach spells, and thieves teach traps.

## The city

**Agreed**

- A city grows outside because the dungeon exists: people move in, offer services and form a guild.
- It is floor 0, on the same isometric grid and in the same floor selector. The player cannot build there.

**Proposed**

- A new game starts with a path, some trees and the entrance. The city is how progress is seen.
- The player looks at it and never manages it. Touching a building tells what it does.
- Each building helps the adventurers, so a rich city is worth having and dangerous to have:

  | Arrives | When                                   | Changes                                    |
  | ------- | -------------------------------------- | ------------------------------------------ |
  | Camp    | The first adventurers escape with loot | More groups come                           |
  | Inn     | Visits are steady                      | The wounded heal and return sooner         |
  | Smith   | Weapons and monster parts come out     | Groups come better equipped                |
  | Church  | Many people die                        | More clerics come                          |
  | Guild   | The dungeon is well known              | Organized groups that share what they know |

- When nobody comes out alive for long, people leave.
- The streets show people, without telling who will go in or when.

## Visual style

**Agreed**

- Isometric pixel art. The camera does not rotate.
- Figures have volume and weight: five tones for each color, shadows that change hue instead of only
  darkening, a thick black outline, and large hands and feet.
- Figures do not have big heads.
- Floors are blocks with a texture of their own, such as irregular mossy stones, or snow over rock.
- A figure is built once from simple volumes, spheres and capsules, and code turns it into pixel art. Every
  side and every pose comes from that one build.
- A thief is hard to see in the dark, because that is what a thief wants.

**Proposed**

- For each pixel, the code finds the volume that is seen, measures the light on it, and picks one of the five
  tones of its material, with nothing in between. Eyes and mouths are placed by hand on top.
- A floor tile is 64 by 32 pixels and a person about 45 tall, always enlarged by whole numbers so the
  pixels stay sharp.
- Facing the camera, a figure turns slightly toward it so its face is seen. From behind, it follows the
  line of the floor exactly.
- An environment changes the colors of its monsters: a goblin of the ice is the same build in another palette.
  An evolution reuses the volumes of the form before it, and equipment is added as more volumes.
- Classes and species are told apart by silhouette, color and an oversized weapon or hat.
- The dungeon is dark, and ánimas, éter, batteries and fire glow. The light goes down in steps, and hardly
  tints the figures. Floor 0 is in daylight.
- The walls nearest the camera are cut low, so they never hide what is behind them.

## Technical direction

**Agreed**

- Every floor is simulated in the background, and only the one on screen is drawn.
- Little of Dungeon Game's art is expected to serve an isometric view.
- The game is for desktop, and may work on iPad. It is not made for phones.
- A game is saved from a menu, and by itself every minute.

**Proposed**

- One simulation runs every floor in a worker, the one on screen included, and the page only draws. Changing
  floors changes what is drawn.
- The simulation is deterministic from a seed, so it can be tested and balanced without a screen.
- Saves stay in the browser. Each dungeon keeps its last save by hand apart from the automatic one, and opening
  the game offers to continue the last one, paused.
- The code that turns volumes into pixel art starts inside the game. It runs when the game is built, so the
  browser receives finished images. `@sdxc/raster` draws smooth 2D shapes, so it does not take part in this.
- The first step is a prototype that answers one question: whether watching a group come in is fun. It has:
  - One floor, with the core, a treasure room and a lair.
  - Two traps: spikes, which hurt, and a sticky floor, which holds.
  - Three monsters: a goblin, which is cheap, a skeleton, which endures and fears clerics, and a troll, which
    is expensive and slow.

## Open questions

- The game's name.
- Whether an evolved monster may return more éter than its first summon cost.
- The monsters beyond the first three, the evolutions, and all the numbers.
- How often groups come, and how the difficulty rises.
- The size of the grid, and how long a session lasts.
- Whether skills and creatures come from a generator that combines them.
- Whether the event and objective cards of the board game have a place here.
- How large the figures are, against how much dungeon fits on screen.
- An adventurer mode, where people enter a dungeon someone else built, and the accounts to share them.
- What would be sold. The idea is a free game with paid expansions.

## Set aside

- Happy customers who pay to enter and never die, with a jackpot at the core.
- Progress while the game is closed.
- Breeding monsters from chosen parents, with inherited skills.
- Wars and invasions by armies.
- Turns and hexagons.
- Joining ready-made rooms instead of building each tile.
