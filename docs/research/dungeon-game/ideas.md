# Ideas from the comparison, decided

Sergio went through the 32 ideas that came out of [the comparison](./games.md) on 2026-12-30: 21 go ahead and
11 do not. Nothing here is built yet. **Decided** is what Sergio said. **Suggested** is a detail proposed here,
which whoever builds it may change if playing shows something better.

## Going ahead

### Loot and selling

- **What goes in by itself.** Decided: crystals, materials, gems and money go straight into the inventory, perhaps with
  a sound. Materials and gems that do not fit in the bag stay on the floor. Money and crystals always fit: the
  limit of the pouch goes away (200 in the basic bag, up to 1,200 in the best one), so bags differ only in their
  slots for items. This replaces what the design document agrees in "Carrying things", where crystals have a limit.
- **A great find (7).** Decided: equipment stays on the floor until the character picks it up, and legendary pieces and
  above stand in a column of light, as in Diablo 3, each rank with its own color. Later this allows ignoring
  whatever is below a chosen rarity.
- **The glow has no work left.** Open: the small golden light that joins the character at the camp of floor 3 gathers
  what falls today, and the two points above replace it. Suggested: take it out of the game.
- **Wear it from the floor (9).** Decided: after picking a piece up, a button equips it at once, until the
  character moves. Suggested: armor keeps its rule of no enemies nearby.
- **Sell several (12).** Decided: mark several items and sell them together. The shop shows its options (buy, sell and
  the rest) as a vertical bar, and each opens a grid of icons with the detail below, like the inventory and the chest.
- **Broken is not lost (13).** Decided: only for epic and legendary pieces. Mythic pieces, trophies and pieces of a set
  already stay whole for good.

### Floors and rooms

- **Floors with loops (32).** Decided: worth trying, by changing how floors are generated. Today `connect` in
  `app/services/game/world/dungeon.ts` makes a tree, so every branch ends in a dead end. Suggested: keep that tree
  and then open a few doors between rooms that are already neighbors. Rooms stay where they are, so floors that
  saved playthroughs know, their maps and their lost bags should stay valid, which a test must prove. The
  room of a boss keeps a single way in.
- **Rooms with a design of their own (6).** Decided: whole rooms made by hand, which the game places
  inside a generated floor. They are only rooms with a special design, with no name or rule for the player. Suggested:
  begin with one or two for each style, such as a derailed train in the mine or a giant fallen statue in the caves, and
  place them from a random stream of their own, as the halls are, so nothing else on the floor moves.
- **The gods below (21).** Decided: decorations based on the gods, above all their statues: covered in vines or
  plants, broken (missing parts) or shattered (almost nothing left).
- **A foreboding on arriving (27).** Decided: only when the floor has something special, such as a king, many
  monsters of one kind or a sanctuary.

### How it looks and sounds

- **Light the boss (2).** Decided: the whole room lights up when the boss sees the character.
- **Torchlight (3).** Decided, as long as it does not hurt performance.
- **More color on the floors (24).** Decided.
- **More frames of animation (25).** Decided: only for bosses and finishers, and only if performance holds.
- **Size and colors to choose (15).** Decided: try it, making sure everything fits on every screen.
- **An air for each style (16).** Decided: worth trying. A quiet background sound under the music, such as drops in the
  caves, embers in the forge or wind in the ice.

### The town and its people

- **Defeats that open conversations (10).** Decided: after a fall some people in the town, not all, talk about it. They
  carry an icon over their head, different from the one of whoever has a request. Suggested: what they say depends on
  what beat the character, and is sometimes advice and sometimes a piece of story.
- **Places somebody brings (19).** Decided: worth trying. A person rescued below opens a place in the town days later.
  Suggested: three or four in the whole game, with no management.
- **Faces (8).** Decided: the face of the sprite itself, enlarged in a box, while somebody talks. No portraits
  drawn apart.
- **Spoken warnings (28).** Decided: only with somebody hired, who says them. Suggested: armor about to break and the
  last potion, as new moments in `companions/voice.ts`.

### Starting and options

- **Never lose the playthrough (1).** Decided that it must be done. Suggested: export and import a JSON file, checked
  before it replaces anything, and ask the browser for persistent storage. Editing the file is acceptable in a
  game for one player. Accounts can come later, to share a playthrough between devices.
- **Quick Play (4).** Decided: a random character that starts straight in the dungeon, choosing only the god, or leaving
  that to chance too. The full creation stays as the other option.
- **Optional aids (5).** Decided: switches in the options, off at first. Enemies warn for half a second longer before
  they hit, and a camp heals every wound.

## Not going ahead

| Idea                                 | Why                                                     |
| ------------------------------------ | ------------------------------------------------------- |
| 11. Dangerous light                  | Not convincing                                          |
| 14. Seeing a god before choosing     | Complicated                                             |
| 17. Trials after floor 75            | Players can set them for themselves                     |
| 18. Marking what is being looked for | Nobody knows who has it                                 |
| 20. Notes on the map                 | Not wanted                                              |
| 22. Blows that show more             | Not wanted                                              |
| 23. A hero that stands out more      | Not wanted                                              |
| 26. Showing how much is at risk      | Not wanted                                              |
| 29. A hero who retires               | Not wanted                                              |
| 30. Rescue with a code               | It is a game for one player                             |
| 31. A second row of spells           | Three spells is also what fits the buttons of a gamepad |

## Suggested order

1. The playthrough that is never lost, since everything else depends on people keeping theirs.
2. Loot on the floor, wearing it at once, great finds and the new shop, which belong together.
3. Floors with loops, then the rooms made by hand and the gods, which go inside them.
4. Light and color, measured on a real iPhone before and after.
5. The town, Quick Play, the aids and the sounds, in any order.
