# Dungeon Game

A real-time action RPG with one city and one endless dungeon. The player goes down, fights,
comes back with loot and pending experience, grows stronger at home and goes deeper.
References: Is It Wrong to Try to Pick Up Girls in a Dungeon? (DanMachi), Diablo 1,
Torchlight 1 and The Legend of Zelda: A Link to the Past.

"Dungeon Game" is a working title. The game lives in `apps/dungeon-game`.

Every section separates two kinds of statement:

- **Agreed**: decided with Sergio.
- **Proposed**: how the game does it today, which playtesting may still change. Every number is of
  this kind unless it says otherwise.

The numbers live in the `balance.ts` files of `app/services/game/`, and those win over this document.

## Principles

- One character, played directly. The game is an RPG, so whatever would be solved on a
  management screen is solved by walking, fighting or talking to someone.
- Every trip down asks the same question: keep going or go home.
- Each system has one job. A system that repeats another one's job is removed.

## Combat and presentation

**Agreed**

- Real-time hack and slash. The character can always go alone, and may hire up to two adventurers of the
  Guild (see [Hired companions](#hired-companions)). The small glow that joins the character
  below only gathers small loot: it never fights, blocks or warns, and foes ignore it.
- Zelda-style controls: move, one button per hand, and other buttons for spells. The whole game
  is playable without a mouse, and with a PlayStation-style gamepad.
- Top-down pixel art in an anime style, with A Link to the Past as the reference.
- Art starts simple and cheap.

**Proposed**

- A tap of a spell's button, or of the bow's, fires in the facing direction, with light aim assist
  toward the nearest enemy the character can see.
- Holding the button aims, with a dotted line to the target and the edge of the area, and letting go
  fires. A roll, a wound or opening a screen cancels it without spending mana.
- The aim stays for a moment after letting go of the right stick, so the same thumb can press the
  button of a spell.
- Floors are built from hand-designed rooms that the seed connects.

### Art and sound

**Agreed**

- Art is drawn with `@sdxc/raster` and sound is made with `@sdxc/synth`, both from code.
- Colors are parameters, so a variant is the same drawing generated with another palette.
- The visual reference is _A Link to the Past_: compact figures with a big head on a short body.
- The player customizes their character: hairstyle, face, skin, eyes, facial hair, one thing on the face,
  earrings, pointed ears and a white streak. Any of them goes with any other, and none is tied to a
  gender. Hair and eyes also come in colors nobody is born with.
- These choices, and the first clothes, are made only when creating the character. Afterwards the
  look stays fixed.
- The character's room is small and furnished, so it reads as a home.
- Worn equipment is visible: helmet, body armor, boots and weapon.
- Places are drawn at twice the detail of figures: 32 by 32 pixels for each tile, with figures and
  what they carry at 16 by 24.
- Rooms are composed from one set of tiles, drawn once with care, and never painted one by one.
- The dungeon is dark. Outside the character's light almost nothing shows, except what glows:
  crystals, a campfire and the warning of an attack.
- The dark has color, and is never plain black. Each stratum has its own: violet in the caves, green in the
  forest, teal in the ruins, red in the forge, blue in the ice and purple in the Abyss. Each style of floors
  has a shade of the one of its stratum. Only the color says where the character is: the dark hides as much as
  a black one would.
- Safe zones and floor cities are the exception, because people live there. A safe zone can be seen
  whole from the moment the character comes in, as the town by day, and a floor city keeps only a soft
  shadow far from its lamps. Torches and lanterns give the reason, each keeps the colors of its
  stratum, and no skill, spell or rule makes them dark. Camps have only the light of their fire.
- The light the character carries is a flame: warm close to them, fainter outward so each floor keeps its color, with
  an edge that sways a little. It only changes how the light looks, never how far it reaches, and it stays still with
  less motion.
- The room of a boss is dark until the boss sees the character. Then it lights up whole, in every stratum, and stays
  lit after the boss falls. Two bosses fight with the dark and keep it: the light goes out while Fenrir hides, and dims
  for whoever stands in the night Nidhogg breathes. For the powers that work "in the dark" the room still counts as dark.
- The floor of each of the 26 styles has a color of its own, far from the others of its stratum, so a glance at the
  floor says where the character is. The drawing of the floor stays, a little darker, and warnings, foes and loot stand
  out as much as over the floor without color. Safe zones, cities, courts, sanctuaries and the halls of the hordes keep
  the plain floor.
- Each style has three grounds that take turns from room to room: its usual floor and two more, with less than half of
  the color of the style, such as planks in the mine or furrows in the garden. Paths worn by many steps join the doors
  of a room, and patches of another ground show by its walls, away from where people fight. All of them have four close
  tones, so the eye finds first whatever stands on them. They are only drawn, never look like water, ice, a trap or a
  warning, and follow a room of any shape. They come from a random stream of their own, so a room always looks the same
  and playthroughs already begun have them too. A room with scenery of its own (`adorned`) keeps the ground it brings.
- The game fills the whole window, whatever its shape.
- Menus are part of the game: drawn letters, drawn windows and a pointer beside the choice.

**Proposed**

- Whoever speaks is told by the frame before the text is read. There are five, each with a shape of its own and not only a
  color: a god, a gold band with a sun on top; the glow, a round band with loose sparks; a person, a word balloon with
  its tail; the Guild, a steel plate with cut corners and a shield; and the game itself, a thin plain line. A voice has
  the same frame everywhere it speaks, and a menu where nobody speaks keeps the usual one.
- Whoever speaks and has a body shows their face beside the words. It is the head of the very figure they have in the
  game, at twice its size, with what they wear now, and never a portrait drawn apart: whoever did not come back is gray
  with the eyes shut, and the character has their own headpiece on. In a conversation each one is on their side. A
  counter, with no room to spare, shows it as large as it is drawn. Gods, the glow, signs, letters and notices have none.
- One near-black outline goes around each figure and also draws its folds. Each material uses two or
  three flat tones with strong contrast, and highlights are blocks of light, with no gradients.
- A sprite is a small grid of palette keys painted pixel by pixel, so edges stay sharp. Raster's
  gradients and masks add light, darkness and spell glow on top.
- One drawing serves many uses through its palette: rare variants, stronger enemies, materials,
  item rarity and the look of each stratum.
- Characters are drawn facing down, up and to one side, and mirrored for the other. Each weapon is
  its own sprite, held in the hand.
- A character is built from layers in this order: long hair, legs and boots, body, head with its
  hairstyle, the face and what goes on it, headpiece. Each layer has its own palette, so any combination works without drawing it
  separately.
- Headpieces are open metal or leather bands with a forehead plate, so the hairstyle stays visible.
- Attacking, blocking and dodging have their own body poses, and a dodge is a roll.
- Sprites are generated once when the game loads and kept as images.
- Sound effects are short synth notes with noise and pitch sweeps, varied slightly each time so
  repeated hits do not sound the same.
- Each stratum has its own music, with more tracks joining in when a fight starts. The slow rhythm
  of the dungeon is heard in it more clearly on deeper floors.
- Each style of floors has an **air**: a quiet background under the music, such as drops in the caves, embers in the
  forge or wind in the ice, so a player knows where they are without looking. Similar styles share sounds.

**Proposed**

- An air is one or two beds, which never stop, and small sounds that fall at random moments and places. The beds are
  noise that keeps changing its level and its speed, so no turn of them is heard twice.
- It stays about 8 dB under the calm music. In a fight, and before a boss, it drops to a third of that and the small
  sounds stop, so nothing competes with a warning. It comes back once the fight has been over for a few seconds.
- No air uses a sound close to a warning of its own style: no whistle in the aerie, no rattle in the catacombs, no
  bubbles in the lava rivers. Nothing in it beats like a heart or hums.
- It follows the volume of the sounds, with no control of its own. The town and the title have none.

### Controls

**Agreed**

- L1 and R1 are the character's hands. Each one attacks or defends with what that hand holds.
- The character has no dominant hand. The player chooses the hand each time they equip a weapon or a
  shield, and that hand's button uses it: L1 for the left one and R1 for the right one.
- The right stick aims bows and spells. It never moves the character.
- Holding a spell's button aims it and letting go casts it. A tap casts it straight ahead.
- Square, Triangle and Circle cast the three spells, and Cross dodges.
- On a keyboard the right hand moves with the arrows, and the left hand attacks, defends, dodges and
  casts with keys that sit together.
- On an iPad or an iPhone the game is played with touch controls on the screen.

**Proposed**

| Action                          | PlayStation              | Keyboard    |
| ------------------------------- | ------------------------ | ----------- |
| Move                            | Left stick               | Arrows      |
| Right hand                      | R1                       | S           |
| Left hand                       | L1                       | A           |
| Charged attack                  | Hold that hand's button  | Hold S or A |
| Spells 1, 2 and 3               | Square, Triangle, Circle | W, E, R     |
| Dodge, or interact when at rest | Cross                    | D           |
| Run                             | Hold L2                  | Hold Shift  |
| Use the selected item           | R2                       | F           |
| Change the selected item        | D-pad left/right         | G           |
| Map                             | Touchpad                 | Tab         |
| Pause and inventory             | Options                  | Q or Escape |

On a touch screen:

- The left thumb moves with a stick that appears wherever it lands on the left half of the screen.
  Pushing past its ring runs, because running spends stamina and has to be on purpose.
- The right thumb has the attack in the largest button, where holding it charges, with the shield,
  the dodge and the belt's item around it, and room for the three spells.
- The dodge button changes its picture when it would talk, open or use something. Touching the
  belt changes the selected item.
- Buttons are only there while they do something, so the town shows no attack and no shield.
- Held sideways, the controls lie over the lower corners of the game. Held upright, the game takes
  the upper part and the controls have the lower one to themselves.
- Pressing a key or a gamepad button hides them, and touching the screen brings them back.

Rules for every device:

- Any weapon for one hand, and any shield, can go in either hand, and works the same in both.
- A two-handed weapon uses both buttons: R1 for quick hits and L1 for heavy ones.
- Cross interacts only next to something usable and with no enemy nearby. Otherwise it dodges.
- Walking into an open door, the stairs or a passage takes it, with no button, once no enemy is awake. An invisible character may take the stairs anyway.
- Holding up a shield keeps the character facing the same way while moving, so they can back away
  from an enemy without turning.
- While a spell or a bow is held, the left stick or the arrows aim and the character stands still. The
  right stick aims while they walk slowly, and on a touch screen the finger drags from the button.
- A chant starts with the press and ends by itself, even if the button is let go early. Held past its
  end, the spell waits to be let go.
- A press made just before an action ends is remembered, so combos and dodges feel responsive.
- The gamepad vibrates on a wound and, more lightly, on a well-timed block, where the browser
  supports it. An option turns it off.
- On-screen prompts follow the last device used.

## Stamina, defense and wounds

**Agreed**

- Leveling up does not give a growing pool of hit points: a clean stab is serious at any level.
- Defense is active: the character blocks with a shield or dodges.
- Armor wears down as it protects, and its wear can show as a bar.
- **Stamina** is to physical actions what mana is to spells. When it runs low the character cannot
  run or strike.
- Strength sets how much stamina there is. Endurance sets how much each action spends and how fast
  it recovers.
- Wounds replace hit points: healthy, wounded, badly wounded, fallen. That count is the same at
  every level.

**Proposed**

- Running, striking, dodging and blocking spend stamina. It recovers quickly while doing none of
  them. Running is free where nobody fights: the town, its buildings, the camps, the safe zones and
  the cities below.

A hit resolves in order:

1. **Dodged**: nothing happens.
2. **Blocked**: it costs stamina according to the attacker's strength, and wears the shield.
   Without enough stamina the block fails. A shield covers only the front, for the character and for
   enemies, so attacks from the side or behind get past it.
3. **Stopped by armor**: armor stops hits up to its protection and wears down. The more worn it is,
   the less it stops.
4. **Wound**: any other hit moves the character one step toward fallen.

- Wounds do not heal by themselves. A potion treats one and takes a few seconds to drink; a bed or
  a safe zone treats all of them. The hearts at the top of the screen show them.
- Enemies follow the same rules. Common ones fall to one clean hit and stronger ones to two; the bosses
  that guard the stairs have a life bar. They get tired too, which opens the moment to strike.
- At most two enemies prepare an attack at the same time, and only one beside a boss, so a group can
  be read.
- Each floor makes enemies hit harder and resist more. From floor 16 on, their resistance grows at the
  pace of the character's levels.
- A hit on an enemy that has not noticed the character cannot be blocked, and armor does not stop it.

## The god

**Agreed**

- The player picks a god at the start. The god works as a starting class and leaves every play
  style open.
- Gods come from real mythologies, with original designs and personalities.
- The god is who the player worships, present as a statue in the player's home. The player has
  no guild of their own.
- The choice is fixed for the whole playthrough.
- A playthrough starts with a screen where the player moves among the gods and chooses one, seeing the gear, the
  branch of magic and how hard the start is.
- The character then appears inside the Guild, in front of the counter, with leather armor and the gift of the god.
- Every god gives a weapon and a spell, and has one branch of magic. At most two gods share a weapon or a branch,
  and no pair of both comes twice.
- The church of the city is one short room with a single statue, a kind winged guardian who is no god in particular.
  The character wakes up there after a fall, and one box tells what was lost and what is owed.
- Each floor city has a church to a single god, who may not be the player's. Two
  floor cities in a row never share a god.

**Proposed**

- The first screen opens by itself once the character is created, and shows one god at a time with very little
  text: the statue of the god beside the character with the gift in their hands, the name of the god, a row for each piece of
  gear, the branch of magic with its round emblem, and how hard the start is. The first spell, the blessing and the
  attribute that grows faster are told when the gift is received and in the wiki. The order goes from the easiest to
  understand to the strangest, and lives in `STYLE_ORDER`.
- A new game asks how to begin. **Create a character** is the full creation. **Quick Play** draws the character at
  random, in a normal game in any dungeon, and asks only for the god, which chance can choose too. The character
  appears at the entrance of floor 1, already registered, with everything the first day gives: the gift, the bag, the
  potions, the first job and the key. Two windows give it instead of a trip to the counter. Nothing is written
  until the god is chosen, so leaving before that loses nothing.
- How hard a start is has three levels, easy, normal and hard, each with its own drawing. `START_LEVELS` has the one of
  every god, taken from the falls and the floors of the first five trips that `balance.ts levels` measures.
- Each branch of magic has a round emblem, shown wherever its name goes beside a spell.
- Choosing asks once more, and the question opens on going back, since it lasts the whole playthrough.
- The statue at home is of the god chosen. A playthrough saved with no god opens the screen when it loads, and one
  begun long ago finds the weapon in the bag or the chest.
- The seed decides which god each floor city's church belongs to. An offering there grants a
  blessing from that god until the player returns home, and strengthens the player's own when it is
  the same god. It costs 0.1 expeditions. Pending experience is still applied only at home.
- The god speaks only through short messages, when experience is applied or a mission begins.
- A god gives an **affinity** (one attribute grows 30% faster), a fixed **blessing**, and its own style
  of level-up mission.
- A god also gives the **starting weapon**, which sells as any common piece. All are iron, except the wooden bows of Neith
  and Skadi, Pollux's leather cestus, Illapa's leather sling and Hecate's wooden staff, and the shields are wooden. The first spell is the
  basic one of the god's branch:

| God        | Right hand  | Left hand | First spell          | Branch     |
| ---------- | ----------- | --------- | -------------------- | ---------- |
| Týr        | Long sword  | Shield    | Battle Cry           | War        |
| Neith      | Bow         |           | Needle               | Threads    |
| Kagutsuchi | Short sword | Shield    | Fireball             | Fire       |
| Athena     | Spear       | Shield    | Barrier              | Protection |
| Thor       | Hammer      |           | Spark                | Lightning  |
| Hermes     | Dagger      | Dagger    | Blink                | Portals    |
| Pollux     | Cestus      |           | Far Fist             | Body       |
| Skadi      | Bow         |           | Shard                | Ice        |
| Illapa     | Sling       |           | Echo                 | Sound      |
| Hecate     | Staff       |           | Energy Orb, Fireball | Energy     |
| Shu        | Chakram     |           | Gust                 | Wind       |
| Pachamama  | Scepter     | Shield    | Rock                 | Earth      |
| Amaterasu  | Chakram     |           | Ray of Light         | Light      |
| Morrigan   | Short sword |           | Venom Dart           | Darkness   |
| Hades      | Trident     | Skull     | Skeleton Warrior     | Necromancy |
| Ogún       | Heavy sword |           | Nail                 | Metal      |
| Cernunnos  | Scepter     | Horn      | Wolf                 | Nature     |
| Odin       | Spear       | Runestone | Blast Rune           | Runes      |
| Loki       | Dagger      | Mask      | Decoy                | Illusion   |
| Hephaestus | Hammer      |           | Enchanted Edge       | Forge      |
| Poseidon   | Trident     |           | Water Jet            | Water      |

- Hecate teaches a second spell, Fireball, and leaves the third slot for one found or bought.
- No weapon is in the hands of more than two gods. No branch belongs to more than one.
- The seven gods who gave no spell before (Týr, Neith, Athena, Thor, Hermes, Pollux and Ogún) give it to new
  playthroughs only. Their books in chests are of their branch in every playthrough.
- A playthrough begun with fewer gods keeps the ones its floor cities and its people had. All of
  them can be chosen in every new one.
- The gods of the game, the last four of them for [the newest branches](#the-newest-branches):

| God        | Mythology | Style             | Affinity  | Blessing                                                                                               | Level-up mission                                             |
| ---------- | --------- | ----------------- | --------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| Týr        | Norse     | Sword and shield  | Strength  | A well-timed block returns more damage                                                                 | Duel a champion                                              |
| Neith      | Egyptian  | Bow               | Dexterity | Hits on a foe that has not noticed the character are stronger, and grow with dexterity                 | Track a unique prey, which can get away twice                |
| Kagutsuchi | Japanese  | Fire magic        | Magic     | Charged attacks set foes on fire, and fire spreads between foes                                        | Beat a group using only magic                                |
| Athena     | Greek     | Spear and shield  | Endurance | Armor stops more while the character stands still, and so does the shield                              | Survive three waves of foes                                  |
| Thor       | Norse     | Hammers           | Strength  | The heavy hits of a weapon stun                                                                        | Bring down a giant                                           |
| Hermes     | Greek     | Daggers           | Agility   | A dodge makes the next hit stronger                                                                    | Steal something with no guard noticing                       |
| Pollux     | Greek     | Fists             | Endurance | From the third hit on, a combo gives stamina back                                                      | Win a fight with nothing but fists                           |
| Skadi      | Norse     | Ice magic         | Agility   | Slowed foes take more damage, and stay slowed for longer                                               | Cross a floor without being hit                              |
| Illapa     | Inca      | Sound magic       | Magic     | Echoes and lightning jump between foes                                                                 | Beat a group with a single spell                             |
| Hecate     | Greek     | Staff and spells  | Magic     | A spell different from the last one cast is stronger and costs less mana                               | Beat a group with three different spells                     |
| Shu        | Egyptian  | Wind magic        | Agility   | A foe pushed against a wall or a pillar is stunned                                                     | Beat a group without being touched                           |
| Pachamama  | Inca      | Earth magic       | Endurance | Blocking a hit makes the next earth spell stronger                                                     | Defend a place without leaving it                            |
| Amaterasu  | Japanese  | Light magic       | Magic     | Beating a foe with light gives back stamina and mana                                                   | Clear a room of undead                                       |
| Morrigan   | Celtic    | Dark magic        | Dexterity | Poisoned foes take more damage                                                                         | Beat a champion that is poisoned                             |
| Hades      | Greek     | Summoning         | Magic     | Each foe that falls near the character's summoned allies heals them                                    | Beat a group without striking a single blow                  |
| Ogún       | Yoruba    | Heavy sword       | Strength  | Each foe past the first that one swing reaches makes it stronger                                       | Beat three foes with one swing                               |
| Cernunnos  | Celtic    | Nature magic      | Endurance | A foe that one of the character's animals is fighting takes more damage from the character             | Beat a group without losing an animal                        |
| Odin       | Norse     | Rune magic        | Magic     | A foe that a rune has reached takes more damage from the next hit that is not one                      | Beat three foes with runes                                   |
| Loki       | Norse     | Illusion magic    | Agility   | A foe that is busy with somebody else, or has lost sight of the character, takes more damage from them | Cross a floor leaving three awake foes behind, with no wound |
| Hephaestus | Greek     | Enchanted weapons | Strength  | An enchanted weapon does not wear, and each foe that falls mends it a little                           | Beat a foe in heavy armor with an enchanted weapon           |
| Poseidon   | Greek     | Water magic       | Dexterity | A hit on a soaked foe gives back a little mana, at most once every two seconds                         | Beat a group of four, three of them soaked                   |

### A branch for each god

**Agreed**

Every god has a weapon and a branch of magic of their own, and gives both at the start. No weapon belongs to more than
two gods and no branch to more than one.

| God        | Equipment           | Branch     | Ancestral ally    |
| ---------- | ------------------- | ---------- | ----------------- |
| Týr        | Long sword, shield  | War        | Standard-bearer   |
| Neith      | Bow                 | Threads    | Giant spider      |
| Kagutsuchi | Short sword, shield | Fire       | Fire Elemental    |
| Athena     | Spear, shield       | Protection | Marble warrior    |
| Thor       | Hammer              | Lightning  | Thunder Elemental |
| Hermes     | Two daggers         | Portals    | Winged messenger  |
| Pollux     | Cestus              | Body       | Castor, his twin  |
| Skadi      | Bow                 | Ice        | Ice Elemental     |
| Illapa     | Sling               | Sound      | Celestial llama   |
| Hecate     | Staff               | Energy     | Energy spirit     |
| Shu        | Chakram             | Wind       | Air Elemental     |
| Pachamama  | Scepter, shield     | Earth      | Golem             |
| Amaterasu  | Chakram             | Light      | Light Elemental   |
| Morrigan   | Short sword         | Darkness   | Shadow            |
| Hades      | Trident, skull      | Necromancy | Raise the Fallen  |
| Ogún       | Heavy sword         | Metal      | Iron beast        |
| Cernunnos  | Scepter, horn       | Nature     | White Stag        |
| Odin       | Spear, runestone    | Runes      | Valkyrie          |
| Loki       | Dagger, mask        | Illusion   | Double            |
| Hephaestus | Hammer              | Forge      | Living Armor      |
| Poseidon   | Trident             | Water      | Cyclops           |

**Proposed**

The spells of the eight new branches, whose damage is of the weapon types or, for Energy, of a type of its own that no
foe is weak to or resists:

| Branch     | Damage | Basic                                                                      | Advanced                                                                | Superior                                                                              | Ancestral                                                              |
| ---------- | ------ | -------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| War        | Slash  | Battle Cry: pushes who is close, and the next blows are stronger           | Banner: whoever is on the character's side hits harder near it          | Terror: the foes of an area run away and do not attack; a boss only hesitates         | Standard-bearer: fights little, strengthens and heals whoever is near  |
| Threads    | Slash  | Needle: a thread that wounds, slows, and later goes from a foe to the next | Web: a net on the floor holds whoever steps on it                       | Tied Fates: ties several foes, and what wounds one wounds the rest                    | Giant Spider: white and gold, wraps a foe and jumps to the next        |
| Protection | Blunt  | Barrier: stops what comes from the front and sends shots back              | Wall of Shields: closes the way to foes and shots, not to the character | Gaze of Medusa: turns to stone the foes ahead, who then suffer more from heavy blows  | Marble Warrior: stands between the foes and the character              |
| Portals    | Pierce | Blink: appears further ahead, wounding whoever is crossed                  | Swap: changes places with a foe, who is left dazed                      | Two Doors: the character, allies and shots go through; a foe who does comes out dazed | Winged Messenger: appears beside each foe in turn, strikes and is gone |
| Body       | Blunt  | Far Fist: a blow that reaches across the room                              | Hard Skin: for some seconds hits wound less and do not interrupt        | Frenzy: faster blows that spend less stamina                                          | Castor: boxes beside the character, and hits harder on the same foe    |
| Sound      | Blunt  | Echo: a wave that bounces off walls                                        | Boom: bursts around the character and stuns                             | Resonance: in an area, each blow on a foe rings on the others                         | Celestial Llama: its steps ring and stun, and it spits from afar       |
| Energy     | Energy | Energy Orb: flies after its foe                                            | Energy Beam: crosses everything in a line while the button is held      | Overflow: a burst that is stronger with more mana left                                | Energy Spirit: shoots without rest and gives a little mana back        |
| Metal      | Pierce | Nail: a shot that ignores part of the armor                                | Chains: catch a foe and drag it to the character                        | Magnet: draws foes and their shots to a point, and closes on them                     | Iron Beast: charges in a straight line and does not stop for anything  |

- The Valkyrie takes the place of the Rune Guardian, and its grimoire becomes hers for whoever has it.

## Character progress

### Attributes

**Agreed**

- Five attributes: strength, endurance, dexterity, agility and magic.
- Each runs from 0 to 999 internally. The player sees only its letter, from I to S.
- Experience is earned while playing and applied only at the player's own base. Until then it is
  pending.
- Enemies far below the character give no experience.

**Proposed**

- One letter per 100 points: I is 0–99, H is 100–199, up to S at 900–999.
- When pending experience is applied, arrows mark what grew and the god comments on what is
  close to the next letter.

| Attribute | Governs                                                       |
| --------- | ------------------------------------------------------------- |
| Strength  | Stamina, swords, hammers, part of spears, tridents and slings |
| Endurance | Stamina cost and recovery                                     |
| Dexterity | Bows, slings, chakrams, daggers, part of spears and tridents  |
| Agility   | Movement speed, dodging and part of chakrams                  |
| Magic     | Mana and the power of every spell                             |

### Levels

**Agreed**

- Each character level opens a new layer of all five attributes, starting from zero. Earlier
  layers keep their points and their power.
- The same score is worth more in a higher level's layer.
- This creates a choice: maximize the current layer, or level up early to start a stronger one.
- Leveling up takes a special mission from the character's god, separate from Guild jobs, which
  unlocks when its conditions are met.

**Proposed**

- Each layer is worth twice the previous one, and leveling up grants a fixed bonus so a higher
  level almost always wins.
- The mission unlocks with one attribute at D (500) and a feat of the god, done several times
  in the level. It can be postponed, and tried again after losing it.
- Each god has four feats. The first level asks for the one that god is known by. Each new level asks
  for another, chosen by the seed: all of them come up before one repeats, and never the same twice in a
  row. The god says which one as the level opens, and the statue and the growth menu keep telling it with
  how far along it is.
- Only the feat asked for counts, from the moment it is asked. Every feat can be done with whatever the
  first one of that god needs, so no equipment closes the way, and each takes about as long as that one.
- Each level learns more slowly than the one before.

The feats of each god:

| God        | On the first level                                                                   | Later                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Týr        | 8 attacks parried, or dodged with a two-handed weapon                                | 80 foes beaten that had seen the character; 25 strong foes or bosses beaten; 30 attacks taken without a wound                    |
| Neith      | 8 hits on foes that have not noticed                                                 | 5 foes beaten before they notice; 25 charged attacks or full draws; 30 rooms cleared with nothing past the guard                 |
| Kagutsuchi | 12 foes beaten with fire, spells or allies                                           | 12 foes beaten while on fire; 6 seconds of fire on foes; 3 charged attacks or full draws                                         |
| Athena     | 12 attacks held off while standing firm                                              | 16 attacks taken without a wound; 12 foes beaten while standing still; 20 rooms cleared with nothing past the guard              |
| Thor       | 25 heavy hits                                                                        | 20 foes beaten by a heavy hit; 12 strong foes or bosses beaten; 4 hits with 3 or more foes around                                |
| Hermes     | 6 hits right after a dodge                                                           | 8 attacks rolled through; 45 rooms cleared with nothing past the guard; 10 hits on foes that have not noticed                    |
| Pollux     | 12 combos of 5 hits                                                                  | 20 foes beaten from the third hit of a combo on; 10 attacks rolled through; 30 strong foes or bosses beaten                      |
| Skadi      | 12 foes beaten while slowed                                                          | 12 hits on foes already slowed; 3 foes beaten before they notice; 10 rooms cleared with nothing past the guard                   |
| Illapa     | 12 jumps of an echo or of lightning                                                  | 10 foes beaten with sound or lightning; 5 hits with 3 or more foes around; 5 charged attacks or full draws                       |
| Hecate     | 15 hits of a spell different from the last one                                       | 8 foes beaten by a spell different from the last one; 12 foes beaten with fire, spells or allies; 8 strong foes or bosses beaten |
| Shu        | 8 foes pushed against something solid                                                | 8 hits on foes that have not noticed; 5 attacks rolled through; 30 rooms cleared with nothing past the guard                     |
| Pachamama  | 10 hits of an earth spell cast after a block                                         | 35 attacks taken without a wound; 30 foes beaten while standing still; 35 foes beaten with earth spells                          |
| Amaterasu  | 10 foes beaten with light                                                            | 40 hits with light; 30 foes beaten without a wound on the character; 10 strong foes or bosses beaten                             |
| Morrigan   | 12 foes beaten while poisoned                                                        | 15 hits on foes already poisoned; 6 strong foes or bosses beaten; 3 hits with 3 or more foes around                              |
| Hades      | 12 foes beaten by the allies                                                         | 25 hits of the allies; 40 foes that fall near an ally; 45 foes beaten without a wound on the character                           |
| Ogún       | 15 hits of a swing that reached several                                              | 10 foes beaten by a swing that reached several; 7 hits with 3 or more foes around; 45 rooms cleared                              |
| Cernunnos  | 15 hits on a foe one of the character's animals is fighting                          | 10 foes beaten while an animal is fighting them; 25 hits of the allies; 45 rooms cleared                                         |
| Odin       | 15 hits of a rune                                                                    | 10 foes beaten by a rune; 12 hits with anything else on a foe marked by a rune; 10 strong foes or bosses beaten                  |
| Loki       | 12 hits on a foe that is busy with somebody else, or has lost sight of the character | 8 foes beaten that way; 8 hits on foes that have not noticed; 8 attacks rolled through                                           |
| Hephaestus | 20 hits with an enchanted weapon                                                     | 10 foes beaten with an enchanted weapon; 25 heavy hits; 10 strong foes or bosses beaten                                          |
| Poseidon   | 15 hits on a soaked foe                                                              | 10 soaked foes beaten; 15 swings that reach more than one foe; 10 strong foes or bosses beaten                                   |

### Skills

**Agreed**

- Each level grants one skill. Skills do not improve.
- The player chooses it from three. They are pseudo-random, weighted by what the character did during
  that level.
- Some skills are unique and rare. A character can have at most one. One whose condition was met is
  among the three, and the player may take it or not.

**Proposed**

- Skills never repeat on a character. When the character did little, others they lack complete the
  three. What a level offers is saved at once, so it cannot be rerolled.
- The choice opens after the level scene. It can be left for the next prayer at the statue at home,
  where a level that never brought its skill also offers its choice.
- The god explains which behavior earned the skill.
- There are 31 normal skills, each earned by one way of playing. The table has some of them.
- The scene of a new level is in the light of the god and inside a frame of theirs, with a border that repeats a thing
  of that god (the chain of Týr, the waves of Poseidon) and a seal in each corner. The 21 frames differ in shape, so they
  are told apart without color. The frame grows from its corners with the light and the scene lasts the same as without it;
  with reduced motion everything is in place from the start. There is no nickname and no sound for it.
- The choice of a skill is a screen of its own: "Level 5 Skill" large on top, the statue of the god behind, and a card for
  each skill with a medal, its name and what it does. Unique ones stand out with a border in the light of the god, a ribbon
  and what earned them. With two cards the statue stands whole between them, and with one beside it. On an upright phone the
  statue is on top and the cards are rows under it.
- A unique skill says what was done to earn it ("You beat a boss while on the brink") when it is offered, and from then on
  in the skills of the character. Until then it is a secret, and the hints of the god stay vague.
- Unique skills have secret conditions. Meeting one puts that skill among the three of the next level,
  first and marked as unique, and meeting several shows them together. One left aside needs its
  condition met again. The god gives vague hints.

| During the level the character… | Possible skill                             |
| ------------------------------- | ------------------------------------------ |
| Used a lot of magic             | More mana, or faster mana recovery         |
| Fought hand to hand a lot       | Faster swings, or a stronger end to combos |
| Used a bow a lot                | A bow that is drawn faster                 |
| Took a lot of damage            | Actions cost less stamina while wounded    |
| Fought surrounded               | More damage per nearby enemy               |
| Dodged a lot                    | A counterattack after a well-timed dodge   |
| Blocked a lot                   | More time for a well-timed block           |
| Attacked without being noticed  | Less noise                                 |
| Went very deep                  | Camps treat a second wound                 |
| Beat stronger opponents         | More damage against stronger enemies       |

| Unique skill | Secret condition                     | Effect                                        |
| ------------ | ------------------------------------ | --------------------------------------------- |
| Last Flame   | Beat a boss while badly wounded      | Survive one fatal wound per expedition        |
| Oath         | Gain a level without fleeing a fight | A charged hit that grows while standing still |
| Void Step    | Beat a boss without being touched    | Dodge through enemies                         |
| Echo         | Beat a boss using only a basic spell | Spells sometimes cast twice                   |

## Weapons and armor

### Weapons

**Agreed**

- Weapons have no proficiency levels. Growth comes from attributes and from better equipment.
- Swords come as short swords, long swords and heavy two-handed swords.
- A one-handed weapon leaves the other hand, whichever it is, for a shield or a short weapon such as a
  dagger. Two long swords cannot be used together.
- There is a weapon for fighting hand to hand, worn on the fists.

**Proposed**

- Each weapon type is complete from the first day and feels different to use. All of them have a
  charged attack: the bow draws, the sling whirls a heavy stone, the chakram goes farther and stays there, the heavy ones strike the ground, and the rest turn or lunge.

| Weapon      | Hands | Handling                                     | Attribute              |
| ----------- | ----- | -------------------------------------------- | ---------------------- |
| Dagger      | One   | Very fast, short reach                       | Dexterity              |
| Short sword | One   | Fast, cheap in stamina                       | Strength and dexterity |
| Long sword  | One   | Balanced, with a charged turn all around     | Strength               |
| Heavy sword | Two   | Slow, wide swings that hit several           | Strength               |
| Hammer      | Two   | Slow, stuns                                  | Strength               |
| Spear       | One   | Long reach in a line                         | Strength and dexterity |
| Trident     | One   | Shorter than a spear, wounds up to three     | Strength and dexterity |
| Bow         | Two   | Ranged                                       | Dexterity              |
| Sling       | One   | Ranged, shorter and quicker than a bow       | Dexterity and strength |
| Chakram     | One   | Thrown through a line of foes, it comes back | Dexterity and agility  |
| Cestus      | Two   | Fastest and shortest, long combos that push  | Strength and agility   |
| Staff       | Two   | Makes every spell stronger, and gives mana   | Magic                  |
| Scepter     | One   | Half of what a staff gives to spells         | Magic                  |

- The hand beside a scepter can hold a shield or an object made for spells. None of them strikes. These
  serve any branch, and three more are [made for one](#the-newest-branches):

| Object | What it gives                                                                     |
| ------ | --------------------------------------------------------------------------------- |
| Book   | The other half of the power: with a scepter, exactly as much as a staff           |
| Orb    | Less power, and mana that returns faster                                          |
| Skull  | Less power, stronger darkness, and summoned allies with more life and more damage |

- The cestus is worn as a pair and guards against light hits. A character whose weapon breaks
  fights with bare fists, which use the same moves with much less damage.
- The other hand's button uses whatever that hand holds:

| Other hand   | What it does                                              |
| ------------ | --------------------------------------------------------- |
| Shield       | Blocks for as long as it is held up                       |
| Short weapon | Adds quick strikes, and parries only with good timing     |
| Nothing      | A two-handed weapon gives heavy hits, slower and stronger |

- Short weapons are daggers and short swords. Two weapons can be used together when at least one of them
  is short.
- One weapon hits at full power in either hand. With two at once, each hit has 10% less power and costs
  20% less stamina, whichever hand it comes from, and one hand can strike before the other one's cut
  ends. A pair does more damage than one weapon, and pays for it with no shield.

### Combos

**Agreed**

- Hits chain into combos, and a combo increases damage.

**Proposed**

- Pressing either hand's button again in time continues the combo, and alternating hands mixes both
  weapons in it. Each hit that connects is stronger than the
  last, up to a limit, so later hits get through armor that stopped the first ones.
- The combo carries over from one enemy to the next, which rewards moving through a group.
- It ends after a short pause, when the character is hit, or when stamina runs out. A dodge or a
  well-timed block keeps it alive.
- Each weapon has its own chain, ending in a finisher:

| Weapon      | Hits | Finisher                       |
| ----------- | ---- | ------------------------------ |
| Dagger      | 5    | A stab that ignores some armor |
| Short sword | 4    | A lunge                        |
| Long sword  | 3    | A wide slash                   |
| Heavy sword | 2    | A slam that hits all around    |
| Hammer      | 2    | A blow that stuns              |
| Spear       | 3    | A thrust through several       |
| Trident     | 3    | A wider thrust, up to three    |
| Cestus      | 6    | An uppercut that pushes        |
| Bow         | 3    | A piercing arrow               |
| Sling       | 3    | A stone that pushes            |
| Chakram     | 3    | A stronger throw               |

- A short weapon beside another weapon adds its strikes to the chain, making it longer.
- The finishers of the long sword, scepter, heavy sword, staff and hammer have a movement of their own: the weapon goes
  back, passes through its cut and stays at the end of it. Thrusts, punches and shots are too quick for it to be seen.

#### The link after a finisher

**Agreed**

- When a finisher ends, the weapon flashes for an instant. Pressing a spell or a heavy hit in that
  instant skips the pause and goes straight on.

**Proposed**

- The flash begins as the finisher stops cutting and lasts 0.3 seconds for every weapon, also past the
  end of the pause. That is enough to answer the light and the sound with a finger on a phone, and
  short enough to need attention.
- Any press to strike or cast between the start of the finisher and the flash leaves it without a flash,
  so pressing over and over never links. That press still plays after the pause, as always.
- The first press in the flash is the only try. It costs its usual stamina or mana, and without enough
  the link fails.
- What it goes on to depends on what the hands hold:

| Held                 | Button in the flash | What follows                                           |
| -------------------- | ------------------- | ------------------------------------------------------ |
| Weapon for one hand  | Its own             | Its charged attack, without holding the button         |
| Two weapons          | Either              | The charged attack of that hand                        |
| Weapon for two hands | Heavy hits          | A heavy hit that begins where it starts to cut         |
| Bow                  | Heavy arrows        | A heavy arrow with the string already drawn            |
| Any                  | A spell             | The spell at once, with half of its chant already said |

- The quick button of a weapon for two hands starts its chain again after the pause.
- A pair can still strike with the other hand before the finisher ends. Doing it gives up the link, so
  the player chooses between more quick hits and one strong attack.
- The bow flashes a moment after its third arrow leaves.
- A linked spell still aims while its button is held, and its chant can still be interrupted.
- The blade turns white and a star at its point closes as the time runs out, with one sound when it
  opens and another when the link works. The dummy of the yard is a good place to practice.

### Equipment slots

**Agreed**

| Slot       | Holds                                   | Visible |
| ---------- | --------------------------------------- | ------- |
| Left hand  | A weapon or a shield                    | Yes     |
| Right hand | A weapon or a shield                    | Yes     |
| Head       | A helmet                                | Yes     |
| Body       | Body armor                              | Yes     |
| Feet       | Boots                                   | Yes     |
| Accessory  | One ring or amulet, with a magic effect | No      |

- A two-handed weapon fills both hands.
- The three armor pieces add their protection together. Body armor gives most of it. Each one wears
  and breaks on its own.
- A character counts as heavy when at least two of the three pieces are heavy, so one heavy piece
  can be worn freely.
- An accessory gives no protection and never wears, which makes it a choice of effect alone.
- The belt and the magic bag are always carried and take no slot.

### Armor

**Agreed**

- Armor is **light** or **heavy**, shown as a word and never as a number.
- Light armor moves freely. Heavy armor is slower and makes actions spend more stamina.
- Rare materials such as orichalcum give good protection at a light weight.
- Body armor can be painted. Paint covers the shoulder edges and a stripe on the chest and back, and
  the rest keeps the color of its material.

**Proposed**

- Weight also changes the dodge: a long roll in light armor, a short step in heavy armor.
- The smith paints armor for 25 coins, in the same colors as clothes. Paint never changes its
  protection.
- The material sets weight and protection:

| Material   | Weight | Protection | Found               |
| ---------- | ------ | ---------- | ------------------- |
| Leather    | Light  | 3          | From the start      |
| Iron       | Heavy  | 4.6        | From the start      |
| Steel      | Heavy  | 7          | From floor 5        |
| Orichalcum | Light  | 7.5        | Rare, from floor 12 |

## Magic

**Agreed**

- A character holds up to three spells. Grimoires teach them.
- A spell can be forgotten. Its progress is lost completely, and using it again takes learning it
  again from level 1.
- Spells use mana and have a cooldown. Strong spells also need a recited chant.
- Each spell improves with use, automatically, following a fixed list of improvements by level.
- Improvements add effects drawn from one shared list, which equipment uses too.
- A well-trained basic spell should still leave the player considering a more advanced one.
- Spells have four ranks: basic, advanced, superior and ancestral. Each branch has one ancestral spell, which
  takes the place of another among the three. Ancestral spells need a chant, improve at levels 5, 10, 20 and 35,
  and their grimoires are sold and found from floor 25 on, rarer in chests than superior ones.
- An ally leaves with its spell when it is forgotten or another takes its slot, so there are never more than the
  three slots can call.
- The golem is ancestral, and whoever already knew it or held its grimoire keeps it, with its level and its
  practice, above floor 25 too.
- Elementals follow the rule of every other ally: each spell keeps one, so several can come with the character at
  once, beside skeletons, animals or each other. Calling one again replaces only its own.
- The magic grows to twenty-one branches and eighty-four spells, as [told below](#the-newest-branches).

**Proposed**

- There are eighty-four spells in twenty-one branches, one of each rank in every branch:

| Element    | Basic            | Advanced        | Superior       | Ancestral         |
| ---------- | ---------------- | --------------- | -------------- | ----------------- |
| Fire       | Fireball         | Wall of Flames  | Meteor         | Fire Elemental    |
| Ice        | Shard            | Blizzard        | Ice Prison     | Ice Elemental     |
| Lightning  | Spark            | Chain Lightning | Storm          | Thunder Elemental |
| Wind       | Gust             | Whirlwind       | Hurricane      | Air Elemental     |
| Earth      | Rock             | Spikes          | Earthquake     | Golem             |
| Light      | Ray of Light     | Sanctuary       | Healing        | Light Elemental   |
| Darkness   | Venom Dart       | Mist            | Eclipse        | Shadow            |
| Necromancy | Skeleton Warrior | Skeleton Archer | Skeleton Mage  | Raise the Fallen  |
| Nature     | Wolf             | Hawk            | Bear           | White Stag        |
| Runes      | Blast Rune       | Binding Rune    | Runic Circle   | Valkyrie          |
| Illusion   | Decoy            | Invisibility    | Confusion      | Double            |
| Forge      | Enchanted Edge   | Floating Shield | Rain of Swords | Living Armor      |
| Water      | Water Jet        | Geyser          | Tidal Wave     | Cyclops           |
| Threads    | Needle           | Web             | Tied Fates     | Giant Spider      |
| Portals    | Blink            | Swap            | Two Doors      | Winged Messenger  |
| War        | Battle Cry       | Banner          | Terror         | Standard-bearer   |
| Protection | Barrier          | Wall of Shields | Gaze of Medusa | Marble Warrior    |
| Body       | Far Fist         | Hard Skin       | Frenzy         | Castor            |
| Sound      | Echo             | Boom            | Resonance      | Celestial Llama   |
| Energy     | Energy Orb       | Energy Beam     | Overflow       | Energy Spirit     |
| Metal      | Nail             | Chains          | Magnet         | Iron Beast        |

- What the newer ones do, and the effects they gain at levels 5, 10, 20 and 35:

| Spell             | At level 1                                                                                                                               | Then                                                                                |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Gust              | A blade of wind that cuts and pushes                                                                                                     | Pushes harder; pierces                                                              |
| Whirlwind         | Drags the foes around it to its center                                                                                                   | Slows; grows; follows a foe                                                         |
| Hurricane         | Turns around the character and moves with them, hitting and pushing                                                                      | Pushes harder; stuns; gives mana back; two more leave it                            |
| Rock              | A heavy stone                                                                                                                            | Stuns; bursts into splinters                                                        |
| Spikes            | A line of stone rises ahead                                                                                                              | Slows; longer; pushes                                                               |
| Earthquake        | The ground shakes around the character for three seconds, hurting and staggering whoever stands on it                                    | Slows; grows; stuns; leaves cracks                                                  |
| Golem             | Calls a golem: slow, tough, and foes turn to it                                                                                          | Pushes; stuns; strikes the ground; bursts when it falls                             |
| Fire Elemental    | Calls a being of fire that leaves embers where it walks, which burn whoever steps on them                                                | Its blows burn; tougher; strikes the ground; bursts when it falls                   |
| Ice Elemental     | Calls a slow being of ice whose cold slows every foe near it                                                                             | Tougher; its cold reaches further; freezes; breaks into splinters when it falls     |
| Thunder Elemental | Calls a being of thunder, very fast and frail, that leaps from foe to foe with one signal                                                | Stuns now and then; leaps to more; tougher; each blow hits all around it            |
| Air Elemental     | Calls a being of air that drags foes together before each blow, pushes them, and turns their shots aside                                 | Pushes harder; gathers from further; sends shots back; each blow hits all around it |
| Light Elemental   | Calls a being of light that stays with the character: it lights the room, its flash leaves foes unable to see, and it gives stamina back | More stamina; its flash reaches further; gives mana; stuns now and then             |
| Shadow            | Calls a shadow no foe notices, which comes out behind one, strikes its back and hides                                                    | Poisons; slows; strikes a second foe; stuns now and then                            |
| Ray of Light      | A quick ray                                                                                                                              | Dazzles, which stuns; bounces                                                       |
| Sanctuary         | A lit circle that hurts foes and gives stamina back to whoever stands in it                                                              | More stamina; grows; gives mana back                                                |
| Healing           | A burst of light that hurts foes around, and treats one wound                                                                            | Dazzles; grows; gives stamina back; treats two wounds                               |
| Venom Dart        | A dart that poisons                                                                                                                      | Slows; three darts                                                                  |
| Mist              | A cloud that poisons, where foes lose sight of the character                                                                             | Slows; grows; follows a foe                                                         |
| Eclipse           | The room goes dark: foes take damage and hit less hard                                                                                   | Slows; poisons; gives stamina back; bursts at its end                               |
| Skeleton Warrior  | Calls a skeleton with a sword and a shield, and foes turn to it a little                                                                 | Lasts longer; gives hits back                                                       |
| Skeleton Archer   | Calls a skeleton that shoots arrows from far away and steps back from foes                                                               | Goes through a foe; two arrows; stuns                                               |
| Skeleton Mage     | Calls a skeleton that casts darkness from a distance                                                                                     | Poisons; two darts; explodes; follows its target                                    |
| Raise the Fallen  | Raises the last foe beaten in the trip, which fights with the attacks of its species; never a boss, and without a champion's traits      | Lasts longer; poisons; explodes when it falls; stuns now and then                   |
| Wolf              | Calls a wolf that leaps at foes and hunts the wounded                                                                                    | Slows; leaps twice                                                                  |
| Hawk              | Calls a hawk that dives from the air, is safe while it flies and finds hidden foes                                                       | Goes through a foe; stuns; dives twice                                              |
| Bear              | Calls a bear that foes turn to first, which no hit stops                                                                                 | Lasts longer; pushes; stuns; strikes the ground                                     |
| White Stag        | Calls a stag that seldom fights: other animals hit harder and slowly heal near it, and it gives mana back                                | More mana; stamina; smaller wounds near it; slows foes                              |
| Blast Rune        | A rune on the floor that bursts under a foe                                                                                              | Pushes; reaches further                                                             |
| Binding Rune      | A rune on the floor that hurts and holds for 2 seconds                                                                                   | Slows; reaches further; its chains burst                                            |
| Runic Circle      | A ring around the character that hurts and throws out whoever is in it, for seven seconds                                                | Slows; grows; stuns; bursts at its end                                              |
| Valkyrie          | Calls a warrior who leaps with a spear, writes runes that slow, and treats a wound once when the character is about to fall              | Her leap goes through; takes more hits; leaps twice; her runes burst                |
| Decoy             | Leaves a copy of the character that stands for 8 seconds and draws the foes; blows for it reach others                                   | Lasts longer; bursts when it is gone                                                |
| Invisibility      | Foes lose the character for 7 seconds; the first hit ends it and is stronger                                                             | Bursts; stuns; lasts longer                                                         |
| Confusion         | The foes of a place fight each other for 6 seconds; a boss hesitates for 1.1                                                             | Lasts longer; grows; leaves them stunned; the place stays                           |
| Double            | Calls an ally that looks like the character and fights with the weapon they hold                                                         | Takes more; stuns; gives hits back; bursts when it falls                            |
| Enchanted Edge    | For nine seconds the weapon hits harder, takes more life and ignores 30% of the armor                                                    | Lasts longer; burns                                                                 |
| Floating Shield   | A shield turns around the character and stops the next hit that gets past their own guard                                                | Pushes; hits back; two shields                                                      |
| Rain of Swords    | Seven swords fall over an area with the damage type of the weapon held                                                                   | Wider; stuns; eleven swords; they stay in the floor and cut                         |
| Living Armor      | Calls an empty armor with a hammer, which foes turn to                                                                                   | Lasts longer; stops hits for the character; stuns; gives hits back                  |
| Water Jet         | A burst of water that pushes a little and leaves its foe soaked                                                                          | Soaks for longer; pierces                                                           |
| Geyser            | The floor bubbles under a foe, and a column of water bursts there, which stuns and soaks                                                 | Soaks for longer; wider; up to three                                                |
| Tidal Wave        | A wide wave takes foes along until a wall, where they crash                                                                              | Soaks for longer; stuns against walls; wider; a second wave                         |
| Cyclops           | Calls a slow giant that throws rocks from afar and stamps on whoever is close, whose splash soaks                                        | Soaks for longer; stuns; a wider splash; two rocks                                  |

- **The forge** is called Forging in the game, so nothing confuses it with the stratum of the same name or with the
  smith. Its strength is the weapon in the hands instead of magic: its material, the attribute it trains and the
  skills behind it. A staff or a scepter lends 60% of its strength, so the branch serves whoever fights. The edge and
  the shield also live on blows: the edge only works on them, and each one keeps the shield turning a little longer.
  Neither is saved, so both end when a game is closed.

- **Runes** land under the foe aimed at, or as far as the player points: a tap leaves one 50 pixels ahead, and holding
  a direction takes it from 24 pixels to 140 in 0.9 seconds. Under a foe one goes off after half a second wherever that
  foe goes, and otherwise as soon as somebody steps on it. Three wait for 40 seconds, and the oldest makes room. The
  small ones a roll leaves from level 10 wait apart, two of them for 10 seconds, cost nothing and train nothing.
- **Water** leaves foes soaked for three seconds, or six from level 5 on. A soaked foe takes 25% more from hits of
  lightning and ice, 15% more if it is a boss, and neither burns nor catches fire until it dries. Hits of allies and
  companions count too. A tidal wave carries a foe at its own speed and hurts it again at the wall. Heavy foes and
  bosses let it pass with a shove, and those fixed to the floor stay put.
- **Healing** treats a wound once on each floor of a trip, so potions, camps and beds keep their worth.
  Past that it still hurts whoever is around.
- **Summoned allies** fight by themselves and have their own life. Each spell has one ally at a time:
  casting it again calls a new one in place of the one before. They follow the character from room to
  room and from floor to floor, leave with them, and are gone when a trip ends. What they beat counts as beaten by the
  character. Foes attack them too. They never block the character's way, and nothing the character does hurts them.
  - They fight any foe that is awake, and start the fight with one that has noticed nobody when it is within 150 pixels
    of the character and in sight of them or of the ally. Hidden foes stay unknown to them, and in the missions of Neith
    and Hermes they wait until the character is noticed. They signal before each strike, and are safe from ailments and
    traps.
  - The character can send them. While an ally stands and there is a foe to send it at, the button of its spell gives
    an order instead of casting: a tap for the foe ahead or the nearest one, and holding to aim at another or at a
    spot up to 120 pixels away. An order costs no mana, starts no wait, needs no chant and leaves the character free
    to walk, guard or strike; it is no blow of theirs, so the count below goes on. The ally stays on that foe anywhere in the
    room, whether it has noticed anybody or not, until it falls, another order comes or they leave the room. At a
    spot it fights whoever is within 90 pixels, and an archer stays on the spot and shoots whoever it sees; either comes back after 4 seconds with nobody to fight.
  - An arrow over the spell's icon tells when its button sends. A foe to send an ally at is one that is awake, or one
    in sight of the character or of the ally; the foes a mission leaves to the character do not count. With none, the
    button casts. It also casts when the ally has less than 35% of its life and the spell is ready, so a hurt ally can be
    renewed in the middle of a fight.
  - The skeleton warrior is the wall of its branch: its shield leaves 70% of a hit from the front and keeps it on its
    feet, and foes turn to it a little before others. The golem of the earth branch is the big wall.
  - The valkyrie of runes walks as any other, leaps from up to 104 pixels and thrusts from 38. Every 7 seconds she
    writes a rune under her foe, which slows for 3.5. When the character is one wound from falling she goes to them and
    treats one, once in each call and only where the floor has not treated one yet: she shares that limit with the
    spell of healing, so calling her again and again heals nobody.
  - The archer and the mage fight from afar with little life. The archer reaches further, shoots more often, pierces and
    steps back while it draws; each arrow is weaker than a dart. Both need to see their target, and what they shoot
    passes by the character and the other allies.
  - They grow with what the character trains, never with the floor by itself. Their life grows with every level of the
    spell, past its last effect too, and with the character's magic, so with the training of a floor an ally takes about
    as many blows there as on the first ones: at floor 75 with a spell at level 30, a common foe needs three for the
    warrior and two for the archer or the mage. Their damage grows with the spell and very little with magic, since they
    strike again and again for the mana of one cast. The skull adds to both.
  - What the character wears answers for them. Allies take many more blows, and those cost no wound, so each foe is
    answered at most once every 3 seconds for all the allies together, and is safe from another stun for 3 seconds after
    one ends. These answers wear no armor and train nothing. At floor 75, a golem on its own clears about half of
    the rooms with a piece that burns and 5% without it, and three that stun keep foes stunned for about 15% of a fight.
  - They need the character to fight too. Once a foe is awake, after 5 seconds with no blow or spell of the
    character's own that reaches one, they wear down and are gone in 10 more. The mission of Hades, which forbids those
    blows, leaves them whole.
  - A character who fights beside three skeletons gets about as far as one with a basic and two superior spells, and
    somewhat further with much magic. Over 25 trips, one who only calls gets further than one who only casts, and
    less far than one who fights with a staff and three small spells.

- The shop sells grimoires at 300 coins for a basic spell, 1,500 for an advanced one from floor 5 on,
  5,000 for a superior one from floor 12 on and 15,000 for an ancestral one from floor 25 on. The floor is the
  deepest one reached. The branches that have a spell of a rank take turns, so each one has its day in every
  rank within twenty-one days, and every other day
  Nina tells which book arrives the next morning. 5% of the chests also hold a grimoire, of any branch.
- Half of the books in chests are of the branch of the character's god, each of those once, and the rest of any.
- Whoever worships a god of magic learns more from chests, so a mage does not
  depend on coins. 20% of them hold a grimoire, and after four without one the next has it. The
  gods of magic are a list of their own: all but Týr, Neith, Athena, Thor, Hermes, Pollux and Ogún. From floors 5, 12 and 25 on the
  chance is 60% until a chest gives the first book of the rank that floor opens, and that book is of it.
  Most followers bring home the first of each rank within two trips.
  Selling every spare book is worth about a twentieth of what a trip earns.
- The bookcase at home is a library: it keeps one grimoire of each spell, takes no room from the bag or the chest,
  and is safe when the character falls. Reading a book there teaches its spell and spends it, and it can go back to
  the bag. A book in it counts as owned, so neither Nina nor the chests offer it again.
  - One board shows the collection, 21 branches by 4 ranks: the book, its faded cover once it is gone, or a dark gap
    that only tells branch and rank. Each one remembers where the first came from: a chest and its floor, the shop
    or the god.
  - It gives no coins and no bonus, neither for a branch nor for all 84.
  - The button uses whatever is closest, the bookcase as any other thing.
- The list for fire:

| Level | Fireball           | Wall of Flames          | Meteor                   |
| ----- | ------------------ | ----------------------- | ------------------------ |
| 1     | Direct damage      | Damages whoever crosses | Large explosion          |
| 5     | Burns              | Burns                   | Burns                    |
| 10    | Explodes on impact | Longer wall             | Stuns                    |
| 20    | –                  | Pushes whoever touches  | Leaves fire on the floor |
| 35    | –                  | –                       | Three meteors            |

- Between those levels, damage rises and the cooldown falls. From the first effect on, the mana cost rises too, always
  slower than the damage: up to half more for a basic spell, 30% for an advanced one, 20% for a superior one and about
  10% for one that calls an ally. After the last effect damage and cost keep rising, by less each time.
- No price, cooldown or damage depends on the size of the mana bar, so a bigger bar is pure gain.
- Shared effects: burn, explode, poison; slow, stun, push; pierce, bounce, multiply, chase; leave
  an area on the floor; recover stamina, recover mana.

### The newest branches

**Agreed**

The ancestral spells and these branches are built, and so are the gods who teach them. Every ally follows the same rules: it grows with the
level of its spell and the character's magic, or their weapon for the living armor, answers hits with the effects of the armor, and takes orders.

- The ancestral spells of the first eight branches:

| Branch     | Spell             | How it fights                                                                                     |
| ---------- | ----------------- | ------------------------------------------------------------------------------------------------- |
| Fire       | Fire Elemental    | In the front line, leaves embers where it steps and bursts when it falls                          |
| Ice        | Ice Elemental     | Slow, and slows every foe near it                                                                 |
| Lightning  | Thunder Elemental | Very fast, leaps from foe to foe, with little life                                                |
| Wind       | Air Elemental     | Pushes and gathers foes, and turns arrows aside                                                   |
| Earth      | Golem             | The wall                                                                                          |
| Light      | Light Elemental   | Hardly attacks: lights the room, by the rules of the dark, dazzles and gives stamina back         |
| Darkness   | Shadow            | Foes never notice it: it appears behind one, strikes and hides                                    |
| Necromancy | Raise the Fallen  | The last foe beaten rises and fights for the character, never a boss nor its traits as a champion |

- Five of the newest branches, each with the god who teaches it. The other eight are in the table of
  [gods](#a-branch-for-each-god):

| Branch   | God        | Basic          | Advanced        | Superior       | Ancestral    |
| -------- | ---------- | -------------- | --------------- | -------------- | ------------ |
| Nature   | Cernunnos  | Wolf           | Hawk            | Bear           | White Stag   |
| Runes    | Odin       | Blast Rune     | Binding Rune    | Runic Circle   | Valkyrie     |
| Illusion | Loki       | Decoy          | Invisibility    | Confusion      | Double       |
| Forge    | Hephaestus | Enchanted Edge | Floating Shield | Rain of Swords | Living Armor |
| Water    | Poseidon   | Water Jet      | Geyser          | Tidal Wave     | Cyclops      |

- **Nature** is played with a pack, and its damage is physical, so it works where the elements do not. The wolf
  is fast, cuts, and chases whoever flees or stays far. The hawk pierces from the air, is hard to hit and shows
  hidden foes. The bear has much life, a heavy blunt paw, and draws the foes. The white stag strengthens the
  other animals near it and gives mana back, and hardly attacks.
- **Runes** have to serve with a foe already close, with no time to prepare a room. They are thrown at the floor, as
  far as wanted, also under a foe, where they go off after half a second. With nobody there they wait for a
  step. From level 10 of a rune spell, a dodge leaves a small one behind. Up to three wait at once. The blast rune
  is blunt, the binding rune holds whoever steps on it, the runic circle hurts and pushes out whoever enters
  it around the character, and the valkyrie, who serves Odin, fights with a spear and writes runes of her own.
- **Illusion** deceives more than it hits, for going down without fighting. The decoy stands and draws the foes, whose blows
  for it can reach each other. Invisibility makes them lose the character for some seconds, and the first
  hit ends it and is stronger. Confusion makes the foes of an area fight each other, and a boss only hesitate. The double
  looks like the character, hair and clothes included, and fights with the same weapon.
  - Invisibility cools down from the moment the character is seen again, so it always leaves a gap. After the hit that
    ends it the common foes take 2.5 seconds to find them; a boss finds them at once.
  - An invisible character is still heard, so running gives them away, and a foe in the middle of an attack ends it
    where they were. The awake foes of a room, which close its stairs to anybody else, leave them open to one they do not
    see. A boss still guards its own, and shut doors and passages still take a fight.
  - Slipping past everybody gives about a quarter of the coins of a floor and a third of its experience, both from the rooms
    that shut, which is what keeps it from being the best way to play: it is for leaving, for crossing a floor already known, and for a mission.
  - What a deceived foe beats counts as the character's. A great foe hesitates once every 12 seconds at most.
  - The double and the decoy have a pink edge and wash, and the invisible character a pale one, seen through.
- **Forge** is magic for whoever fights with weapons. The enchanted edge hits harder and ignores part of the
  armor for some seconds. The floating shield turns around the character and stops some hits. The rain of swords falls on
  an area with the kind of damage of the weapon held. The living armor fights beside the character, and
  later stops hits for them.

**Proposed**

The three objects and the four gods are built.

- The four gods are of magic, so chests help their followers with grimoires:

| God        | Mythology | Gift                | Teaches        | Affinity  | Blessing                                                                   | Level-up mission                                    |
| ---------- | --------- | ------------------- | -------------- | --------- | -------------------------------------------------------------------------- | --------------------------------------------------- |
| Cernunnos  | Celtic    | Scepter and horn    | Wolf           | Endurance | A foe an animal is fighting takes more damage from the character           | Beat a group without losing an animal               |
| Odin       | Norse     | Spear and runestone | Blast Rune     | Magic     | A foe that a rune reached takes more from the next hit                     | Beat three foes with runes                          |
| Loki       | Norse     | Dagger and mask     | Decoy          | Agility   | A hit on a foe busy with somebody else is stronger                         | Reach the stairs with foes left behind and no wound |
| Hephaestus | Greek     | Hammer              | Enchanted Edge | Strength  | An enchanted weapon does not wear, and mends a little with each foe beaten | Beat a strong armored foe with an enchanted weapon  |
| Poseidon   | Greek     | Trident             | Water Jet      | Dexterity | A hit on a soaked foe gives back a little mana                             | Beat a group, most of them while soaked             |

- No new weapon is needed. Three of the branches have an object for the other hand, which gives little to the
  spells of any other. The forge has none, since it works on the weapon:

| Object    | Branch   | What it gives                                                   |
| --------- | -------- | --------------------------------------------------------------- |
| Horn      | Nature   | Stronger animals. The skull keeps darkness and every other ally |
| Runestone | Runes    | Stronger runes, and one more that can wait                      |
| Mask      | Illusion | Stronger illusions that last longer                             |

- Each object has a mythic piece and two legendary ones. They are found, sold
  and made like any other:

| Object    | Mythic             | Legendary                              |
| --------- | ------------------ | -------------------------------------- |
| Horn      | Gjallarhorn        | Horn of Amalthea; Olifant              |
| Runestone | Runes of Sigrdrífa | Rök Stone; Jelling Stone               |
| Mask      | Mask of Dionysus   | Mask of Agamemnon; Mask of Tutankhamun |

| Piece               | What it does                                                                   |
| ------------------- | ------------------------------------------------------------------------------ |
| Gjallarhorn         | Calling an ally freezes every foe that has noticed the character               |
| Horn of Amalthea    | A foe that spells or allies bring down gives every ally some life              |
| Olifant             | Allies hit harder while the character has a wound                              |
| Runes of Sigrdrífa  | The first hit of a weapon after a spell is much stronger and gives mana        |
| Rök Stone           | Spells hit harder with each hit in a row                                       |
| Jelling Stone       | A spell and a weapon that take turns on a foe hit harder                       |
| Mask of Dionysus    | Rolling through an attack hides the character and makes the next spells harder |
| Mask of Agamemnon   | Spells hit harder on whoever does not see the character                        |
| Mask of Tutankhamun | A wound freezes the foes around                                                |

### What equipment adds to spells

**Agreed**

- What a staff, a scepter or a mage's object has among its effects goes with every spell, once for each foe
  a cast reaches. Other weapons give theirs only to their own hits.
- The effects of armor and shields answer whoever strikes the character from up close. They add nothing to
  the character's own hits.
- They answer whoever strikes a summoned ally from up close too, and stamina and mana go to the character. The shield's
  answer only a blow that the ally stops with its own shield.
- A ring or an amulet adds its effects to every attack, with a weapon or a spell.

## The dungeon

**Agreed**

- One seed per playthrough generates every floor. The same seed gives the same floors, and floors
  stay the same between expeditions.
- Some floors hold a safe zone for resting, with merchants and someone who repairs equipment.
- Less often, a whole floor is safe, like a small city. A boss with minions guards the stairs on
  the floor before it.
- Floors require a character level, so progress stops for a character who never levels up.

**Proposed**

- Resting at a camp treats one wound and mends half of what armor and shield have lost, once for each
  trip. Afterwards its fire is out.
- A passage joins the two stairs of a floor. It opens the first time from the far side, and stays
  open for the rest of the playthrough.
- The seed fixes the rooms of a floor for good, and the day changes who waits in them.
- Rooms have twelve outlines besides the rectangle: bitten at the corners, round, in an L, narrow, in a cross, with
  niches, in a T, in a zigzag, around a rock, narrow in the middle, with eight sides, and small. Each style of floors
  prefers a few of them. Up to four rooms of a floor take the free space beside them and are as large as two or four,
  with one more group of foes unless a nest or a champion fills them.
- The outline of a room never changes where its doors lead. Every way is two tiles wide at least, and whatever would cut
  one, as spikes or lava, leaves it free. Safe zones and the rooms of bosses stay rectangles.
- A playthrough that began while all rooms were rectangles keeps them on every floor it had reached, and on
  the ones where a request it had taken waits. Deeper floors have the new outlines.
- Rooms branch out from the entrance, and about one door more for every five rooms joins two branches, so most of them lead back
  another way instead of to a dead end. A door never opens where it would bring the stairs down closer, in the first room or in
  the room of a boss, which keeps its only way in. What tells the story waits where every way to the stairs goes through.
- A playthrough that began while every branch was a dead end keeps its floors that way down to the deepest one it had reached or
  has a request on. Deeper floors have the new doors.
- Some rooms are made by hand: a derailed train, a colossus broken in two, a mushroom as wide as half the room that lights it, a fallen
  tree, a wrecked ship, a great bell, a crucible with metal still in it and a frozen fountain. Four floors of every ten have one, never
  two, in place of a common fight and only in the styles it suits. They keep the doors, the foes and the chest of the room they take, have
  no rule and no prize of their own, and nothing in the game says they are different.
- What is in them stands in the way like rock, with at least two tiles free from every door to the others, and is always the same: the
  design is the point. They wait on the same floors as the new doors.
- A safe zone is a refuge people settled in, with an open floor in the middle and a plan for each stratum. The forge is
  against the far wall in all of them; the bank, the shop, the carrier and the tent, which has a fire, share the rest of that
  wall and the near side, which the seed can mirror. The stairs, the passage, the doors and the way between them are the same
  in every plan. Each service is used from its front, with nothing to walk into behind it.
- Repairs in safe zones and floor cities cost half as much again as in town, and so do
  goods. What the character sells is paid as in town.

| Floor                           | Contents                               |
| ------------------------------- | -------------------------------------- |
| Multiple of 3                   | Empty camp: limited rest, no merchants |
| Multiple of 5 that is not of 15 | Safe zone with merchants and repairs   |
| 15, 30, 45 and 60               | Floor city                             |
| 14, 29, 44, 59 and 74           | Boss and minions guarding the stairs   |
| 75                              | The one who went before, and the door  |

- A stratum is 15 floors, with its own enemies and rules. Level 1 reaches the city on floor 15,
  level 2 the one on floor 30, and so on.
- Monsters are back on every trip, and bosses after 5 days. A new day fills the chests again, always in the middle of the same room, and the map marks the ones already found until they are opened. Loot uses randomness separate from the floor seed.

### Strata

**Agreed**

- The seed decides the order of the strata.

**Proposed**

Each stratum changes how the player fights, through one rule of its own:

| Stratum           | Its rule                                                 | Boss     |
| ----------------- | -------------------------------------------------------- | -------- |
| Caves             | Darkness: the character sees only what is near           | Asterion |
| Buried forest     | Enemies hide, and poison drains stamina                  | Arachne  |
| Flooded ruins     | Shallow water slows movement and spreads lightning       | Lerna    |
| Forge of the deep | Heat makes heavy armor cost more stamina                 | Talos    |
| Frozen underworld | Cold slows stamina recovery, and fallen adventurers walk | Fenrir   |

- All five appear once before any repeats, across floors 1–75.
- Deep water and lava stop the character and the enemies, while arrows and spells fly over them.
- Depth sets how strong enemies are and how harsh the rule is, so any stratum can come first. On
  floors 1–15 the rule is barely felt.
- From floor 76 on comes the Abyss, where the seed mixes two rules in each stratum and bosses return
  as variants.
- The journal in the pause menu tells the player which stratum comes next, so they can prepare.

### Styles of floors

**Agreed**

- A stratum has three styles of 5 floors: 1–5 as it always looked, 6–10 and 11–15 a new one each. The change comes
  right after a safe zone, so it is noticed.
- The rule, the boss, the city and the music stay the same for the whole stratum. The boss's room takes the look of
  the third style.
- A new style brings a look and a light of its own, one **detail** in its rooms, small enough that it is never a second
  rule, and three monsters with different roles. About two thirds of its groups have one of them, and the rest are the
  ones of the stratum.
- A new monster is first met alone or with its own kind, and then in groups.
- In the Abyss the two rules last 15 floors, but the style changes every 5: one of the six of its two strata, never the
  one before, in the colors of the Abyss. Its detail and its monsters come with it.
- The rooms, the stairs and the passages of a floor stay the ones its seed always made. The detail is laid over them, and
  never covers stairs, doors or anything that is used. It stays out of camps, safe zones, cities and the boss's room.
- Every detail warns before it hurts, and hurts or bothers enemies too.

| Stratum           | Floors 6–10                                             | Floors 11–15                                       |
| ----------------- | ------------------------------------------------------- | -------------------------------------------------- |
| Caves             | Abandoned mine: a cart runs along the rails             | Labyrinth: hoof prints lead to the stairs          |
| Buried forest     | Mushroom marsh: puffballs burst in spores               | The Loom: webs on the floor slow whoever crosses   |
| Flooded ruins     | Sunken temple: a floodgate covers marked tiles in water | Hydra's nest: some pools are poisoned              |
| Forge of the deep | Rivers of lava: cracks spit a jet after a warning       | City of bronze: belts carry whoever stands on them |
| Frozen underworld | Frozen crypt: a roll slides farther on clear ice        | Wolf's lair: deep snow muffles steps               |

**Proposed**

- The ten styles are made. Most rooms with enemies have the detail of their style, and the numbers of each are in its
  folder under `app/services/game/styles/`, where the wiki reads them too.
- What hurts among the details hits like a trap of its floor and can be rolled through: the cart, the jet, the puffballs
  and a web on fire. The others only change how a room is walked: the water, the belts, the clear ice and the deep snow. The
  poisoned pools take stamina from the character and life from the enemies.
- Hoof prints are the only detail that gives something away: the shortest way to the stairs, and never where the chests are.
- Between the three monsters of a style there are always two weaknesses at least, so one type of damage never answers all.
- Any of them can be a champion, a rival, a rare one or an outbreak, can be raised by a spell, and can be fooled by an
  illusion. Some refuse a trait that would leave them without an answer, like a mirror on one that hides.

| Style          | Monster       | Role     | Behavior                                                                            |
| -------------- | ------------- | -------- | ----------------------------------------------------------------------------------- |
| Abandoned mine | Ghost miner   | Ambusher | Comes out of the wall nearest to the character, where a light grows, and swings     |
|                | Rock worm     | Rusher   | Digs after the character under a crack, and lies out in the open once it is up      |
|                | Muki          | Shooter  | Throws a lit charge, which a blow or an arrow sends back                            |
| Labyrinth      | Young bull    | Rusher   | Runs in a long straight line, and is stunned when it meets a wall                   |
|                | Bull devotee  | Armored  | Sweeps wide with an axe, and then brings it down from above                         |
|                | Gargoyle      | Ambusher | One more statue until somebody is near, but its eyes open red; comes down on a ring |
| Mushroom marsh | Burstcap      | Swarm    | Runs up and bursts, over enemies too                                                |
|                | Giant toad    | Armored  | Pulls the character to it with its tongue, and hops on them                         |
|                | Marsh witch   | Caller   | Makes burstcaps sprout, heals with her cauldron and flees                           |
| Loom           | Weaver        | Caller   | Wraps another enemy in silk, which stops hits until it is cut or burned             |
|                | Mantis        | Rusher   | Stands still with its arms up, and answers a careless blow with two cuts            |
|                | Spiderling    | Swarm    | Drops from the ceiling, where a shadow grows                                        |
| Sunken temple  | Mummy         | Armored  | Shoots bandages that pull and slow                                                  |
|                | Mosaic guard  | Ambusher | Rises out of a picture on the floor that has stones missing                         |
|                | Tide priest   | Caller   | Rolls a wave that pushes, and strengthens the enemies that stand in water           |
| Hydra's nest   | Hydra spawn   | Rusher   | Falls into two small ones, once, unless the last blow is fire                       |
|                | Pufferfish    | Swarm    | Swells, and shoots spines all around                                                |
|                | Triton        | Shooter  | Throws a trident that comes back; until then it only has weak blows                 |
| Rivers of lava | Lava snake    | Ambusher | Swims in the lava, and can be hit when it lunges onto the bank                      |
|                | Magma snail   | Armored  | Has its shell in front and leaves fire behind                                       |
|                | Ash bird      | Shooter  | Falls into ashes and rises once, unless the ashes are struck                        |
| City of bronze | Automaton     | Armored  | Strikes three times in the same rhythm, and then winds itself up with its back open |
|                | Bronze hound  | Rusher   | Hunts in pairs, one from each side                                                  |
|                | Bronze owl    | Caller   | Holds a light on the character that makes the others faster                         |
| Frozen crypt   | Frozen knight | Armored  | Waits behind its shield and answers a blow from the front                           |
|                | Haunted sword | Swarm    | Points, waits, flies straight and gets stuck in the wall                            |
|                | Banshee       | Caller   | Her scream grows in a ring and wakes whoever sleeps; a hit cuts it short            |
| Wolf's lair    | Berserker     | Rusher   | Faster with each wound, and with each enemy that falls near                         |
|                | Ice giant     | Armored  | Stomps, and throws a block of ice that stays as cover                               |
|                | Raven         | Swarm    | Circles and dives in turns, to the last one; none fly off, as they are underground  |

#### Eleven more styles

**Agreed**

- The monsters to come live in styles of their own, two more for each stratum and one for the Abyss.
- One playthrough shows every style.

**Proposed**

- A stratum keeps its 15 floors and has five styles of 3 floors instead of three of 5. The change comes right
  after a camp, which is on every third floor. This replaces "three styles of 5 floors" above once it is built.
- The first style and the one of the boss stay the ones they are, so each boss keeps its room.
- Rooms, stairs, passages and chests stay where the seed put them, in games already begun too. There, only the
  look of a floor and who lives on it change.
- In the Abyss the style changes every 3 floors, among all those of its two strata and the dragons' lair.

| Stratum           | Floors 1–3        | 4–6           | 7–9            | 10–12              | 13–15          |
| ----------------- | ----------------- | ------------- | -------------- | ------------------ | -------------- |
| Caves             | Caves             | Burrow        | Catacombs      | Abandoned mine     | Labyrinth      |
| Buried forest     | Buried forest     | Wild garden   | Mushroom marsh | Harpies' nest      | Loom           |
| Flooded ruins     | Flooded ruins     | Swamp         | Sunken temple  | Temple of serpents | Hydra's nest   |
| Forge of the deep | Forge of the deep | Orc fortress  | Rivers of lava | Gate of demons     | City of bronze |
| Frozen underworld | Frozen underworld | Cursed castle | Frozen crypt   | Oni mountain       | Wolf's lair    |

| New style          | Who lives there                                                      | Who rules      |
| ------------------ | -------------------------------------------------------------------- | -------------- |
| Burrow             | Rats, giant rats, kobolds                                            | Rat king       |
| Catacombs          | Zombies, ghouls, crawling hands, skeleton mages                      | Lich           |
| Harpies' nest      | Harpies, griffins, the bear with an owl's head                       | Harpy queen    |
| Wild garden        | Carnivorous plants, mandrakes, cacti, boars                          | Wasp queen     |
| Temple of serpents | Lamias, gorgons, basilisks                                           | Lamia queen    |
| Swamp              | Lizardmen, fishmen, kappas, octopuses                                | Lizardman king |
| Orc fortress       | Orcs, ogres, cyclopes                                                | Orc king       |
| Gate of demons     | Succubi, greater demons, cerberi, living bombs                       | Imp king       |
| Cursed castle      | Vampires, empty armors, headless riders, dark mages, enchanted books | Wight king     |
| Oni mountain       | Oni, trolls, werewolves, wendigos                                    | Oni king       |
| Dragons' lair      | Dragons, whelps, wyverns, chimeras, manticores, sphinxes             | The dragon     |

- Slimes, mimics, gelatinous cubes and floating eyes turn up in any stratum. Ordinary minotaurs live in the
  Labyrinth, ordinary hydras in the Hydra's nest, and goblin mages in the caves.

### Rooms

**Agreed**

- The dungeon is about combat. It has no puzzles.
- The layout is fixed, but the enemies in each room change every time they return, and so does
  where the chests are. Knowing a floor helps without making it routine.

**Proposed**

- Floor 1 has 12 rooms, and deeper floors have up to 20. The stairs down are far from the stairs up.
- Some rooms have a statue of a god nobody has cared for in a long time, in the place of one of their pillars. It is
  overgrown, broken or shattered, and the style of the floor decides what grows on it. It gives nothing and nobody
  explains it. It stops steps and arrows as the pillar did, never stands near anything that is used, and goes with the
  pillar when a foe breaks it. The Labyrinth has none, since its own statues may be a gargoyle.

| Room     | What it holds                                                   |
| -------- | --------------------------------------------------------------- |
| Combat   | Most rooms: a mix of enemy roles, sometimes with the doors shut |
| Hazard   | Combat among spikes or arrows, which hurt enemies too           |
| Nest     | Many more enemies than usual, guarding a chest                  |
| Champion | One strong enemy that carries good equipment                    |
| Quiet    | No enemies: a pause, sometimes a fallen adventurer to search    |

Hazard rooms and quiet rooms appear from floor 2, shut doors from floor 3, nests from floor 4 and
champions from floor 5. A shut door is solid: nobody stands on it.

**Agreed: something enormous in each stratum**

- In a few rooms the character passes beside a part of something far too big for the room. It is only there to be
  seen: no use, no text, no sound, no movement, and no effect on the fight.
- Each stratum has two, on two of its fifteen floors and never on the same one. Whoever goes through every room of a
  stratum sees both. The Abyss has its own two, again in every fifteen floors.
- They are on the far wall, or under the ice, and always behind whoever walks by. They stay away from doors, stairs,
  chests and anything to use. What grows on a wall by chance gives way to them.
- Playthroughs that have begun have them too, since they move nothing the seed placed.
- The dungeon is a giant asleep. Some of these let whoever looks closely suspect it, and the game never says so there.

| Stratum | One                             | The other                              |
| ------- | ------------------------------- | -------------------------------------- |
| Caves   | Ribs that hold up the ceiling   | A shell as tall as the wall            |
| Forest  | A root from one wall to another | A braid of fine roots                  |
| Ruins   | The fingers of a fallen statue  | Its foot, in a sandal                  |
| Forge   | Half of a gear                  | A chain from one wall to another       |
| Frozen  | Somebody long asleep under ice  | A tusk inside of the wall              |
| Abyss   | The lines of a fingertip        | An eye that is shut, in the very stone |

The Labyrinth, the mine, the temple of serpents and the sunken temple have none, because their own far walls hold
something that has to be seen.

### The small wrong detail

**Agreed**

- In some rooms one little thing is not as it should be, and nobody mentions it. It is odd or funny, never frightening.
- It is only a drawing. It has no text, no sound and no reward, and it is never a clue to something else.
- It costs a frame nothing; the table, one more picture like any furniture.

**Proposed**

- One floor of every four has one, away from the safe zones, always the same for a playthrough. It takes the one seen least on the floors above
  among those that fit its stratum, so over 75 floors none comes more than two or three times.

| Detail                                             | Where                | Strata              |
| -------------------------------------------------- | -------------------- | ------------------- |
| A door drawn in chalk, with a flower pot beside it | Far wall             | Caves, ruins        |
| A window with curtains and a sunny morning         | Far wall             | Forge, frozen       |
| A line of small washing, and one giant sock        | Far wall             | Frozen              |
| How tall somebody was each year, until the last    | Far wall             | Caves, forest       |
| Footprints that end in the middle of the floor     | Floor                | Caves, frozen       |
| The shadow of a pillar that is not there           | Floor                | Caves, ruins, forge |
| A flower between the slabs, and its watering can   | Floor                | Forge               |
| A puddle that reflects the moon and the stars      | Floor                | Forest, ruins       |
| Fallen leaves sorted by color and by size          | Floor                | Forest              |
| A row of mushrooms, one of which is a cup of tea   | Floor                | Caves, forest       |
| A table set for two, with the soup still warm      | Safe zones           | All                 |
| A snowman with sunglasses and a cold drink         | In place of a pillar | Forge               |

- The Abyss has the ones of the stratum each of its floors is dressed as.
- The table is only in the safe zones, since nobody would sit to eat among monsters: one of them every 35 floors has it, on
  open floor with room to walk all around it, and it is solid as the rest of the furniture.
- Every other goes in common rooms, away from doors, chests, bodies, notes, crystal and whatever the style of the floor lays there.
  A room with another decoration has none. The snowman takes the place of a pillar, and stops steps and arrows as it did.
- The wiki does not list them, and the news only says that there is something to notice.

### Enemies

**Proposed**

- Every enemy has one of six roles. Fights come from mixing roles in a room.

| Role     | What it does                        | How to answer                                            |
| -------- | ----------------------------------- | -------------------------------------------------------- |
| Rusher   | Charges in a straight line          | Dodge, then strike                                       |
| Shooter  | Keeps its distance and fires        | Close in, use cover, or a bow                            |
| Armored  | Stops the first hits                | Get behind it, tire it with a combo, or break its shield |
| Swarm    | Weak alone, surrounds in numbers    | Wide swings, area spells                                 |
| Ambusher | Waits hidden for the player to pass | Watch for signs, keep the shield up                      |
| Caller   | Strengthens or summons others       | Defeat it first                                          |

- A foe that notices the character shows it for a moment, with an exclamation mark in a small square
  bubble over its head and a short sound. Until then it can be caught by surprise.
- Every attack shows a clear signal before it lands, so a wound feels like the player's mistake.
- An enemy's shield wears with each hit it stops, as the player's does. After a few it breaks for
  good, and that enemy can then be attacked from the front.
- Enemies notice by sight and noise. Running and heavy armor make more noise, so going slowly in
  light armor allows attacks from behind.
- In part of the ordinary rooms the foes are not standing on guard. Some sleep, and some eat, sit by a small fire,
  practice or talk, by what fits their kind: the dead neither sleep nor eat, and machines rest in their own way.
  One asleep sees nothing and hears as ever, so going slowly gives a surprise. A sign shows who sleeps.
- Bosses, champions, kings, rivals, and whoever has a name or is wanted for a job are always on guard.
- Some foes eat others, by the [food chain of each style](../research/dungeon-game/food-chain.md). In a room with a
  hunter and its food, the hunt is under way when the character enters, and those groups no longer fight side by side.
  It lasts about ten seconds and leaves one winner, out of breath and with its armor worn.
- Whoever steps into a hunt is noticed by both sides, though each pays them less attention than usual. What falls to a
  hunter leaves no experience, crystals or loot and counts for no job, so waiting is safer and pays less.
- When thirty of a kind of some chain fall within a day or two, the rest keep away for three days. Half of them are missing
  from the ordinary rooms, and what they ate comes in their place, one more to a room; a kind that eats nobody gives way to
  the one of the floor most like it. No room has fewer foes, and a kind the character has a job for never keeps away.
- That can bring an outbreak of what they ate, once every ten days at most and within the usual limit of two. It is an
  ordinary one, with its warning and its job. An adventurer in the town tells of it, and it ends by itself.
- The bestiary says in a line what a kind hunts, of the ones already met, and whether it sleeps, once one has fallen.
- Each stratum has its own species, plus stronger versions with another color and size. Those of the
  caves:

| Species       | Role    | Behavior                                        | Part or drop          |
| ------------- | ------- | ----------------------------------------------- | --------------------- |
| Skeleton      | Rusher  | Charges in a straight line                      | Bone, what it carries |
| Archer        | Shooter | Keeps its distance and shoots                   | Bone, what it carries |
| Guard         | Armored | Blocks from the front and turns slowly          | Bone, what it carries |
| Bat           | Swarm   | Erratic flight, comes in groups                 | Wing                  |
| Wolf          | Rusher  | Circles in a pack and attacks from behind       | Hide                  |
| Goblin        | Caller  | Flees when alone and comes back with two others | Ear, what it carries  |
| Goblin archer | Shooter | Backs away while firing                         | Ear, its bow          |

- Those of the other strata:

| Stratum           | Species                                                |
| ----------------- | ------------------------------------------------------ |
| Buried forest     | Wasp, spider, hunter, treant, sprite                   |
| Flooded ruins     | Crab, jellyfish, eel, drowned, siren                   |
| Forge of the deep | Imp, salamander, turret, golem, smith's shade          |
| Frozen underworld | Wisp, ice wolf, frost archer, wight, fallen adventurer |

### Slimes

**Agreed**

- A slime splits in two when it is hit. The pieces do not split again until they have grown back, which
  they do when the character leaves the room or after some time.
- There are variants, each with a color and a power of its own. Each style of floors has its own.
- Meeting a golden slime shows a notice, so the player knows to hunt it quickly.
- A slime that defeats the character becomes a slime king.

**Proposed**

- A floor only has the slime of its style, besides the green and the golden ones, so many colors never have to be
  told apart at once. Each also has a sign or a shape of its own, for whoever does not see the color.
- The pieces keep the variant of the slime they come from.
- The powers come from a few shared pieces: what it does on touch, what it leaves behind, how it moves, what
  protects it and how it splits.

| Stratum           | Style              | Color or look           | Power                                                              |
| ----------------- | ------------------ | ----------------------- | ------------------------------------------------------------------ |
| Caves             | Caves              | Yellow                  | Gives a shock back to a metal weapon, unless it has just leapt     |
|                   | Burrow             | Brown                   | Sinks into the ground and comes up under the character             |
|                   | Catacombs          | Gray, with bones        | A skeleton comes out of it when it falls                           |
|                   | Abandoned mine     | Teal, with crystals     | The crystals inside stop some hits, and it leaves more of them     |
|                   | Labyrinth          | Sand                    | Rushes in a straight line, and splashes against the wall           |
| Buried forest     | Buried forest      | Purple                  | Leaves a trail that poisons                                        |
|                   | Wild garden        | Pink, with a flower     | Lets out pollen that slows                                         |
|                   | Mushroom marsh     | Orange, with a cap      | Bursts in spores as it splits                                      |
|                   | Harpies' nest      | Sky blue                | Leaps very high, and comes down on its shadow                      |
|                   | Loom               | Silk                    | Sticks to the character until shaken off                           |
| Flooded ruins     | Flooded ruins      | Blue                    | Grows back much sooner in water                                    |
|                   | Swamp              | Olive                   | Hides in the mud, with only its eyes out                           |
|                   | Sunken temple      | Turquoise               | Pushes with a wave when it lands                                   |
|                   | Temple of serpents | Striped                 | Spits poison from afar                                             |
|                   | Hydra's nest       | Indigo                  | Splits in three instead of two                                     |
| Forge of the deep | Forge of the deep  | Red                     | Leaves fire behind                                                 |
|                   | Orc fortress       | Rust, with a helmet     | The helmet stops hits until it is knocked off                      |
|                   | Rivers of lava     | Black, cracked in fire  | Swims in lava, and is hard once it cools                           |
|                   | Gate of demons     | Crimson, with horns     | Its pieces burst if left alone                                     |
|                   | City of bronze     | Bronze                  | Metal in front: from behind, or with a blunt weapon                |
| Frozen underworld | Frozen underworld  | White                   | Slows on touch                                                     |
|                   | Cursed castle      | Wine                    | Heals with the wounds it makes                                     |
|                   | Frozen crypt       | Almost clear            | Hardly seen until it moves, and slides on the ice                  |
|                   | Oni mountain       | Night blue, with a horn | Its landing shakes the ground around it                            |
|                   | Wolf's lair        | Silver, with fur        | Comes in a pack, faster the more there are                         |
| Abyss             | Any                | Black                   | Dims the light around it, and its eyes are all that shows          |
|                   | Dragons' lair      | Changes color           | Changes power with each color                                      |
| Any               | Any                | Green                   | None: it leaps and splits                                          |
|                   | Any, very rare     | Golden                  | Never attacks: it flees, does not split, and gives much experience |

- The notice of the golden slime comes with a sound of its own on entering its room. It flees around the room for
  about 20 seconds, blinks during the last 5, and then sinks into the floor. The doors stay open.
- The slime king takes the variant of its floor, and so do the slimes it sheds.
- The slime that defeats the character becomes a slime king as a [rival](#rivals): it keeps its variant, has a name,
  and what it took floats inside its body. Each time it wins again it grows larger. A piece of a slime counts too.
  A golden one never attacks, so it cannot become one.

### Dragons

**Agreed**

- Dragons come in five colors: red, blue, white, black and green, each with a breath of its own.
- Whelps are met in ordinary rooms and grown dragons only in the Abyss. A dragon can also be a boss.
- A grown dragon is one of the largest monsters of the game.
- In a dark room the largest monsters are seen whole, each by a soft light of its own shape that moves with it.

**Proposed**

- Their shapes, names and powers are the game's own. Horns, crest, wings and tail tell them apart as well as the color.
- Every breath warns before it comes. A whelp breathes a small version of the one of its color.
- A grown dragon keeps its footing as a veteran does, takes as long to beat as one, and leaves a larger crystal than
  other common foes.
- The dragons' lair has dragons of one color each time.
- The dragon that is a boss is Fafnir, gold all over, and lives only in the Abyss. It guards the end of its first stratum
  always, and takes turns with the five dragons with a name further down, where they guard about two of every three. It breathes fire and flies; from half of its bar on it calls two whelps and
  breathes cold and venom, or, once it has come back, chains three breaths and then rests. Its trophy, an amulet, asks
  for a last blow that lands while it is about to attack.

| Color | Breath                                    | What it leaves                         | Weakness  |
| ----- | ----------------------------------------- | -------------------------------------- | --------- |
| Red   | A cone of fire                            | The floor burning for a moment         | Ice       |
| Blue  | A long jet of water that pushes           | Puddles that spread lightning          | Lightning |
| White | A cold wind that slows                    | A frozen floor, where rolls go farther | Fire      |
| Black | A cloud of shadow that puts out the light | Only its eyes show where it is         | Light     |
| Green | A cloud of spores that poisons            | Small plants that grab the feet        | Slash     |

### The monsters still missing

**Agreed**

- The game gets the monsters any fantasy player expects to meet and that it does not have yet.
- A slime splits in two when it is hit. The pieces do not split again, but left alone they grow back and can: it can be
  farmed. Only the first slime leaves items: what splits off or grows back gives experience and crystals. The same
  goes for whatever a king summons.
- A mimic looks like a chest until somebody is near. It never stands where a real chest goes, and the map never marks it.
- Whelps are met in ordinary rooms and grown dragons only in the Abyss. A dragon can also be a boss.
- Ordinary minotaurs are met once Asterion has fallen for the first time, and ordinary hydras once Lerna has.
- Goblins and orcs can be led by a king later on, which is a design of its own. The lich is the king of the skeletons,
  and is not met as an ordinary foe.
- There are two rats: a small one that comes in large groups, and a giant one, alone or leading a few.
- What is drawn small is easy to hit: the blows of the character land some pixels beyond its body, while how it touches,
  walks and is pushed stays as small as its drawing.
- The succubus is a demon woman who takes life, mana or stamina to heal. She is dressed, and neither her attacks nor her
  texts are about seduction.
- A lamia is a woman in armor down to the waist and a snake below it. She is dressed, and a queen can lead them later on.
- A slime has no face.
- Nothing gory, no sacred beings of a living religion, and no design or name that belongs to another game.

**Proposed**

- There are 51 besides the slimes, counting the five dragons and the five whelps once each. Most live in the
  [eleven more styles](#eleven-more-styles), three to six in each, and take the roles a style needs. Between the ones of
  a style there are always two weaknesses at least.
- A style lasts three floors: on the first its monsters come alone, and from the second on in groups. The Abyss mixes
  all of them.
- The warning is the time between the first sign of the attack and its blow.
- In place of the tengu, still venerated in shrines, there is a cat with two tails. The floating eye has no smaller eyes
  around it, and the bear with feathers has a face and a name of its own.

| Monster        | Where                                   | Role     | How it fights, and its warning                                                                                | Weak to; resists                    | What only it does                                                               |
| -------------- | --------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------- |
| Slime          | Every style, from floor 1               | Swarm    | Squashes flat and hops, 0.5 s                                                                                 | Ice; slash, water, and by its color | Splits in two with any hit but one of ice; the pieces grow back when left alone |
| Wandering eye  | Any stratum, from its floor 4           | Shooter  | Opens wide and a thin line shows where the ray goes, 0.9 s                                                    | Pierce; light, darkness             | Its lid stops most of a hit while it is shut                                    |
| Mimic          | Any stratum, from its floor 3           | Ambusher | A tooth shows under the lid; bites, 0.5 s, and leaps, 0.55 s                                                  | Fire; slash, earth                  | A false chest, with better loot than its floor                                  |
| Jelly cube     | Any stratum                             | Ambusher | Shakes, stretches and falls forward, 0.7 s                                                                    | Lightning; pierce, slash            | Almost clear: only what it swallowed is seen, and it leaves it                  |
| Goblin mage    | Caves                                   | Shooter  | A wobbly flame grows over its hand, 0.75 s, and it throws it                                                  | Water; fire, earth                  | One spell of every three goes off in its own hands and burns whoever is near    |
| Rat            | Burrow                                  | Swarm    | Lifts its tail and darts, 0.42 s                                                                              | Fire; darkness, wind                | When one falls, the others run off for a moment                                 |
| Giant rat      | Burrow                                  | Rusher   | Rears up and bites, 0.5 s, then bites again, 0.42 s                                                           | Slash; darkness, earth              | The small ones do not run off while it stands beside them                       |
| Kobold         | Burrow                                  | Ambusher | Its eyes shine behind a stone; jabs, 0.45 s, or lays a snare, 0.65 s                                          | Water; earth, fire                  | The snare stays on the floor and slows whoever steps on it, foes too            |
| Zombie         | Catacombs                               | Rusher   | Raises both arms and falls forward, 0.8 s                                                                     | Light; darkness, ice                | A hit never stops its attack: step aside instead of trading blows               |
| Skeletal mage  | Catacombs                               | Caller   | Its bones spin, 0.7 s, and go around another foe; cold from the floor, 0.85 s                                 | Blunt; ice, darkness                | The bones stop one blow whole, and fall with the mage                           |
| Ghoul          | Catacombs                               | Rusher   | Drops to all fours and jumps, 0.45 s                                                                          | Fire; darkness, ice                 | Faster the more wounds the character has                                        |
| Crawling hand  | Catacombs                               | Ambusher | Fingers come out of the ground; grabs, 0.45 s                                                                 | Slash; ice, earth                   | Holds on for a moment, and a roll shakes it off                                 |
| Minotaur       | Labyrinth, after Asterion               | Rusher   | Scrapes the floor and charges up to three times, 0.85 s and then 0.45 s; horns, 0.55 s                        | Pierce; blunt, darkness             | Breaks pillars; the third charge always ends in a long rest                     |
| Boar           | Wild garden                             | Rusher   | Lowers its tusks and paws the ground, 0.5 s                                                                   | Ice; earth, blunt                   | Cannot turn: past its target it goes on to the wall                             |
| Mandrake       | Wild garden                             | Caller   | A tuft of leaves; swells and screams in a ring, 0.9 s                                                         | Fire; earth, darkness               | Buried until somebody passes; its scream wakes the room                         |
| Snapping plant | Wild garden                             | Ambusher | Its head bends back and bites, 0.5 s; a vine pulls, 0.7 s                                                     | Slash; water, earth                 | Rooted: it is as dangerous as it is close                                       |
| Cactus         | Wild garden                             | Ambusher | Looks like a plant; its spines stand up, 0.7 s                                                                | Slash; pierce, earth                | Spines all around, and none left for a moment                                   |
| Harpy          | Harpies' nest                           | Shooter  | Beats its wings and throws three feathers, 0.65 s; swoops, 0.55 s                                             | Lightning; wind, light              | Shoots on the wing, and lands to rest                                           |
| Feathered bear | Harpies' nest                           | Armored  | Stands up and brings both paws down, 0.7 s; runs, 0.55 s                                                      | Lightning; ice, darkness            | Turns its head all the way around: nobody takes it from behind                  |
| Griffin        | Harpies' nest                           | Rusher   | A gust that pushes away, 0.6 s, then dives where the character ends, 0.35 s more                              | Pierce; wind, light                 | The gust comes first and decides where the dive lands                           |
| Lizardman      | Swamp                                   | Rusher   | Draws its spear back and lunges, 0.5 s; turns and sweeps its tail, 0.5 s                                      | Ice; water, slash                   | The tail answers whoever goes around it                                         |
| Fishman        | Swamp                                   | Rusher   | Crouches and leaps with a harpoon, 0.45 s                                                                     | Lightning; water, ice               | Faster in water, slower out of it                                               |
| Octopus        | Swamp                                   | Shooter  | Its head swells and spits, 0.7 s                                                                              | Slash; water, darkness              | The ink stays as a dark pool that slows                                         |
| Kappa          | Swamp                                   | Armored  | Slaps the floor with both hands, 0.6 s; rolls in its shell, 0.55 s                                            | Blunt; water, slash                 | Spilling the water on its head leaves it weak until it finds more               |
| Basilisk       | Temple of serpents                      | Shooter  | Its crest rises and its eyes light, 1 s                                                                       | Light; earth, darkness              | Its look turns to stone only whoever is looking at it                           |
| Lamia          | Temple of serpents                      | Rusher   | Twists and sweeps with her tail, 0.55 s; rises with her arms open and closes a coil, 0.85 s                   | Ice; water, slash                   | The coil holds and squeezes until the character rolls or hits her               |
| Gorgon         | Temple of serpents                      | Shooter  | Her snakes stand up and her eyes light, 1 s                                                                   | Slash; earth, darkness              | A raised shield sends her look back and turns her to stone                      |
| Hydra          | Hydra's nest, after Lerna               | Rusher   | Bites with one head after another, 0.7 s and then 0.5 s; spits, 0.8 s                                         | Fire; water, darkness               | A bite for each head it has left; fire takes one away for good                  |
| Orc            | Orc fortress                            | Armored  | Shoulders its shield and pushes, 0.5 s, then chops, 0.5 s                                                     | Lightning; blunt, fire              | The push opens the way for the chop, so it is the push that has to be dodged    |
| Orc crossbow   | Orc fortress                            | Shooter  | Kneels and winds the string, 0.9 s                                                                            | Slash; fire, wind                   | One heavy bolt that pushes back; then it reloads in the open                    |
| Ogre           | Orc fortress                            | Armored  | Lifts a trunk with both hands, 0.95 s                                                                         | Darkness; blunt, earth              | The trunk gets stuck, and a ring runs from it along the floor                   |
| Cyclops        | Orc fortress                            | Shooter  | Tears a stone from the floor, 0.95 s; stomps, 0.8 s                                                           | Pierce; earth, lightning            | An arrow or a blow from the front while it aims blinds it                       |
| Living bomb    | Gate of demons                          | Swarm    | Lights its fuse when close, 1.2 s                                                                             | Water; fire, blunt                  | A blow sends it rolling, and it bursts among the others                         |
| Great demon    | Gate of demons                          | Caller   | Opens a ring of fire that imps come from, 0.8 s; claws, 0.55 s                                                | Light; fire, darkness               | Hitting the ring closes it before anybody comes                                 |
| Succubus       | Gate of demons                          | Rusher   | Opens her wings and reaches out with a pale light, 0.8 s; claws, 0.5 s                                        | Light; fire, darkness               | Draws out stamina and heals with it, until she is hit or left behind            |
| Cerberus       | Gate of demons                          | Armored  | Three heads: bites, 0.5 s, breathes fire, 0.75 s, and howls, 0.8 s                                            | Water; fire, darkness               | The three take turns, always in the same order                                  |
| Empty armor    | Cursed castle                           | Shooter  | Aims a gauntlet, 0.7 s, and it flies there and back                                                           | Water; slash, pierce                | Without its gauntlet it can only push                                           |
| Spellbook      | Cursed castle                           | Swarm    | Opens at a page and its color says what comes, 0.6 s                                                          | Fire; lightning, darkness           | Fire, ice or wind by the page; shut, it only flutters                           |
| Dark mage      | Cursed castle                           | Shooter  | Draws a circle and throws two slow bolts, 0.7 s                                                               | Pierce; darkness, lightning         | Goes up in smoke when somebody comes close, and the smoke shows where it lands  |
| Vampire        | Cursed castle                           | Rusher   | Opens its cape and glides, 0.55 s                                                                             | Light; darkness, slash              | Gets life back with each hit it lands; turns to mist when badly hurt, once      |
| Headless rider | Cursed castle                           | Rusher   | Rides across the room, 0.6 s; throws its lantern head, 0.7 s                                                  | Lightning; pierce, wind             | The head comes back to its hand, and without it, it rides blind                 |
| Troll          | Oni mountain                            | Armored  | Drags its arm behind and sweeps, 0.7 s; stomps, 0.85 s                                                        | Fire; earth, slash                  | Its wounds close when nobody hits it, unless it burns                           |
| Oni            | Oni mountain                            | Armored  | Swings an iron club, 0.65 s, and jumps, 0.9 s                                                                 | Ice; blunt, darkness                | Red with rage once hurt: hits harder and rests longer                           |
| Werewolf       | Oni mountain                            | Rusher   | Claws twice, 0.45 s; once changed it pounces too, 0.5 s                                                       | Pierce; darkness, slash             | Fights as a hunter first, and howls and changes when hurt                       |
| Two-tailed cat | Oni mountain                            | Shooter  | Two blue flames grow on its tails, 0.7 s                                                                      | Wind; fire, light                   | Leaves a copy of itself that vanishes with one hit                              |
| Wendigo        | Oni mountain                            | Rusher   | Stands up tall and breathes in, 0.6 s, then runs with its claws out                                           | Fire; ice, darkness                 | Grows faster and stronger the longer nobody hits it, and a hit calms it         |
| Whelp          | One stratum each, and the dragons' lair | Rusher   | Breathes in with a puffed chest, 0.8 s, and breathes a small version of its color; bites, 0.5 s               | By its color                        | Sneezes after each breath, and that is the time to hit it                       |
| Sphinx         | Dragons' lair                           | Rusher   | Three signs light on the floor, 2.1 s, and one stays dark; a paw, 0.8 s                                       | Darkness; light, slash              | The dark sign is the only safe place                                            |
| Wyvern         | Dragons' lair                           | Rusher   | Flies over in a line, 0.65 s; its tail curls over its back and stings, 0.6 s                                  | Pierce; wind, earth                 | Poison from its tail, never from its mouth: the front is the safe side          |
| Manticore      | Dragons' lair                           | Shooter  | Its tail points and shoots three times, 0.7 s and then 0.5 s; a paw, 0.55 s                                   | Blunt; pierce, fire                 | Each volley opens wider than the one before                                     |
| Chimera        | Dragons' lair                           | Rusher   | The lion pounces, 0.6 s; the goat breathes fire, 0.85 s; the snake spits, 0.7 s                               | Water; fire, darkness               | The head that shines says which attack comes                                    |
| Dragon         | Dragons' lair, in the Abyss             | Rusher   | Breathes in and lets out the breath of its color, 1.05 s; tail, 0.75 s; flies up and lands, 0.7 s on the ring | By its color                        | The largest of the common ones, and always alone                                |

### The families for the next update

Sergio chose these on 2026-12-29, for the update after the one with the kings. What says "proposed" is still to
confirm.

**Elementals.** The same beings a character can call are also met as foes: fire, ice, thunder, air and light. Earth,
water and shadow join them as foes, since the ally of those elements is another being. Each fights as its ally does,
turned against the character: the one of fire leaves embers, the one of ice slows whoever is near, the one of thunder
leaps from one target to another, the one of air turns shots aside and pulls, and the one of light blinds. Each
resists its own element and is weak to the opposite one. They live in the styles that fit them, and all meet in the
Abyss.

The game has them now. A wild one wears darker colors, horns of dark rock, red eyes and a black hollow in the chest where
an ally has its light. They wait in some styles, alone or with one of the place, and in pairs of opposites in the
Abyss. The first three floors of a stratum have none. What each does besides its blows:

| Element | Where                                    | What sets it apart                                        |
| ------- | ---------------------------------------- | --------------------------------------------------------- |
| Fire    | Orc Fortress, Rivers of Lava             | Leaves embers, and bursts a moment after it falls         |
| Ice     | Frozen Crypt, Wolf's Lair                | Slows whoever is near, always                             |
| Thunder | City of Bronze, Oni Mountain             | Leaps twice in a row                                      |
| Air     | Harpies' Nest                            | Turns shots aside while it hovers, and draws in and blows |
| Light   | Abandoned Mine, Sunken Temple            | Mends the others from behind                              |
| Earth   | Labyrinth, Wild Garden                   | No blow interrupts it, under a crust that breaks          |
| Water   | Swamp, Hydra's Nest                      | Comes up underfoot, and is fast over water                |
| Shadow  | Catacombs, Gate of Demons, Cursed Castle | Waits in a dark stain, and comes out with its claws ready |

**Lords of the elements.** One elemental of each kind has a name and is a boss, with a drawing of its own and nothing
taken from the games that use the same names. The four classic ones come from old books and tales:

| Element | Lord                                                     |
| ------- | -------------------------------------------------------- |
| Fire    | Ifrit                                                    |
| Earth   | Gnome                                                    |
| Air     | Sylph                                                    |
| Water   | Undine                                                   |
| Ice     | Jokul (proposed: the frost of the Norse tales)           |
| Thunder | Raiju (proposed: the thunder beast of Japan)             |
| Light   | Lucero (the bright star of the morning; Sergio chose it) |
| Shadow  | Erebus (proposed: the darkness of the Greeks)            |

Where they are met is proposed: a sanctuary of their element, an optional room on a floor of a fitting style, so they
take the place of no boss there is now. The first time one falls it leaves the grimoire of its elemental, or a gem for
whoever has it already.

The game does it this way today, all of it proposed. One of the three floors of the style has the sanctuary, always the
same in a playthrough, as one room more with a door that leads only there and never closes; nothing else of the floor
moves. Nobody is in it when the
character enters: touching the circle calls the lord, which is Sergio's idea and is settled. Its lines light up one
after another, and the lord comes out in a second and a half, in which nobody can be hurt. A lord left behind goes back
into its circle, whole, and a save made at any moment loads with the circle waiting. From half of its life on it fights in another way
and calls two of its wild elementals, one at each side, twice at most. It leaves a piece of equipment, a gem and a large crystal every
time, comes back after seven days in which its circle is dark, and fights harder once it has fallen.

| Lord   | Style          | Weak to   |
| ------ | -------------- | --------- |
| Ifrit  | Rivers of lava | Ice       |
| Gnome  | Abandoned mine | Wind      |
| Sylph  | Harpies' nest  | Earth     |
| Undine | Swamp          | Lightning |
| Jokul  | Frozen crypt   | Fire      |
| Raiju  | Oni mountain   | Earth     |
| Erebus | Cursed castle  | Light     |
| Lucero | Sunken temple  | Darkness  |

**Dragons with a name.** Fafnir stops being the only one: each color has a dragon with a name, older and larger than
the others of its color. They are bosses, and only of the Abyss: they guard the stairs of its boss floors, as Fafnir
does. Fafnir keeps floor 89, and the six take turns further down in an order of each game, all of them once before any
comes back (proposed). A lair and a normal room only
have the common dragons. Sergio chose the names, each from an old tale:

| Color | Name      | From                                                                    |
| ----- | --------- | ----------------------------------------------------------------------- |
| Red   | Typhon    | The giant of the Greeks that breathed fire, shut under the volcano Etna |
| Blue  | Leviathan | The great monster of the sea                                            |
| White | Lindorm   | The pale serpent dragon of the Scandinavian tales                       |
| Black | Nidhogg   | The dragon of the Norse tales that gnaws the roots of the world         |
| Green | Ladon     | The dragon of the Greeks that guards the garden of golden apples        |

Every dragon, whelps included, keeps its own colors when it is strong or rare (Sergio's decision); its eyes and its
size tell it apart.

Each fights in a way of its own and waits with two whelps of its color. The last blow each trophy asks for is told by
the adventurers, as with the others (all of this is built and proposed):

| Dragon    | How it fights                                                                    | Weakness; immune | Trophy, and the last blow it asks for                                                       |
| --------- | -------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------- |
| Typhon    | Slow, with fists that reach the whole room, rocks and the stones of his volcano  | Water; fire      | A hammer whose last hit of a chain bursts into fire; a charged attack                       |
| Leviathan | Dives and comes up below, sends a tide and turns the water into a whirl          | Lightning; water | Armor that pushes everyone away when the character is wounded; right after a roll           |
| Lindorm   | Slithers across the room over the ice it leaves, bites and breathes cold         | Fire; ice        | Boots that keep the character safe for 1.2 s after a roll through an attack; from behind it |
| Nidhogg   | Runs through the pillars until a wall stuns him, calls roots, breathes the night | Light; darkness  | A scepter whose spells hit harder on whoever has half of their life or less; a spell        |
| Ladon     | Five heads that bite in turn, venom like a fan, golden apples and a garden       | Slash; earth     | An amulet that gives stamina and mana with each enemy down; while he is about to attack     |

**Their rooms are larger** (Sergio's decision, on 2026-12-30): larger than the room of any other boss, and clearly smaller
than the lair of Tiamat. Fafnir has one too. All six are the same size, halfway between the two (proposed):

| Room                 | Tiles    | Pixels     |
| -------------------- | -------- | ---------- |
| Any other boss       | 20 by 12 | 320 by 192 |
| A dragon with a name | 30 by 18 | 480 by 288 |
| The lair of Tiamat   | 40 by 24 | 640 by 384 |

- The pillars, four to six, stand away from the middle, so the dragon has it for itself. The only door is in the middle of
  its side, and the way down and the passage keep their distance to the corners.
- **Each has a design of its own** (Sergio's decision), the same on whatever floor its dragon is met (the designs are
  proposed). What is painted on the floor is only to be seen: nothing there stops, slows or hurts anybody.
  - Typhon: the prison under the volcano, with the chains that held him broken and the floor cracked by his fists.
  - Leviathan: the bottom of a sea that is gone, with dry sand, the ribs of a whale, an anchor and a wreck.
  - Lindorm: a hall of ice, with a ring of runes that bites its own tail, and the skins it has shed.
  - Nidhogg: a hollow under the tree of the world, with its roots bitten off and old bones.
  - Ladon: the garden of the golden apples, with a round path, beds of flowers and the great trees.
  - Fafnir: the hall of a king, with his rug, his banners and the treasure in heaps against the walls.
- Their floor has no water (Sergio's decision), and no ice, snow, mud or spores from the rules of the stratum either. What
  the dragon itself leaves there, as the puddles of Leviathan, stays.
- The view leans toward the dragon while it fights, so a warning is seen before the blow comes, on an upright phone too.
- The fight is as long and as hard as it was (measured with the scripted player). Attacks that cover the room begin from any
  corner. Typhon's crack, Leviathan's tide, Lindorm's breath and Nidhogg's root reach as much of the room as before.
  Lindorm slithers a little farther and rests a little longer. Nidhogg's run is shorter, so it seldom carries him out of
  reach, and a wall stuns him for longer, since he meets one less often. Ladon walks faster.
- The rest of a floor stays the one of its seed, and a trip saved in one of these rooms goes on in the larger one.

**Tiamat, the queen of dragons** (built, with her set). Sergio's idea, on 2026-12-29: a queen with five heads, a
mix of the five dragons, and the strongest monster of the game (Sergio's decision). Tiamat is the mother of the first
dragons in the Babylonian tales, and the game takes its own way from there. Her body is plum, on four legs, with no
wings. The five colors run from her necks down her chest and come back in the five plumes of her tail. She wears a
collar of glazed brick, and one horned crown for the five heads.

- **Her children, and Fafnir** (Sergio agreed). There are six dragons with a name and five heads. Typhon, Leviathan,
  Lindorm, Nidhogg and Ladon are her children, one for each head. Fafnir is not: he was the son of a king who became a
  dragon to guard a treasure, so he is gold and no head is his. The key to her lair is in that treasure.
- **Where.** A lair of her own under the Abyss. Its door is on floor 89, in the room where Fafnir waits, and shows once
  he falls and leaves its key (Sergio's decision). It has five seals, one of the color of each of her children, dark
  at first, and each lights when that dragon falls. With the five lit, whoever has the key opens it, so the six have to
  fall (Sergio's decision). It is no floor, so the floors of a seed stay as they are, and the key is never lost or sold.
- **The door** (drawn; Sergio's decision). An arch set in the wall, of the same stone as the room it is in, so it never looks
  brought from another place: a wall of its own, in blue brick and gold, clashed with the rooms (Sergio). One blue stone
  at the top of the arch is all that is left of it. Its two dark leaves carry her likeness: five round seals with the
  head of each child, and a neck from each one down to the lock, under her crown. A dark seal is stone and old bronze.
  A lit one takes its color, with its neck, and shines in the dark, so nobody needs to tell what is missing. The horns,
  fins and antlers tell the heads apart without the color. The key makes the lock shine, the leaves slide apart, and a
  stair goes down behind them.
- **Its place in the room.** Four tiles wide and three high, against the far wall, in the middle. In 43 of 300 games
  that wall already has a way out there, and the door goes to its left.
- **When.** Out of 300 games, whoever goes straight down has the six on floor 194 as a rule, on 164 at the soonest and
  on 314 at the latest. A save counts the dragons it had already beaten, and whoever had beaten Fafnir has the key.
- **Room.** She is taller than a whole screen, so her lair has the size of a hall and the view follows the character.
- **Her lair** (drawn, proposed). The stair of salt behind the door comes out in the near wall of a hall of violet stone
  covered in salt, with no water and no gold. Five nests are open in the far wall, each with the broken shell of
  one of her children, its light and its seal, in the order of the door. From each nest a neck of flat scales goes along the
  floor to the magic circle in the middle, as the necks of the door go to its lock. Columns and tall crystals of salt stand
  only by the sides, for cover, so the middle is hers.
- **How far the view is** (Sergio's decision). A third farther away than in the rest of the game, only in her lair, so all of
  her fits with the character, who looks smaller. At the usual distance, whoever fights at her feet would not see her three
  upper heads whole, and those also warn before they strike.
- **Coming back.** She returns 5 days after she falls, as the other bosses do. No whelps wait with her.

**She comes out as she is beaten** (Sergio's idea). The lair is empty but for a magic circle on the floor. She has three
life bars, one under the other, and each one that empties brings out more of her:

| Bar    | What is out              | How she fights                                                                                     |
| ------ | ------------------------ | -------------------------------------------------------------------------------------------------- |
| First  | The five heads           | One head attacks at a time. Now and then they sink, and the circle opens somewhere else            |
| Second | Her chest and claws too  | She stays in place. Two heads attack one after another, and her claws strike whoever is close      |
| Third  | All of her, on four legs | The circle closes and she walks. The bar splits in five, one part for each head, and they can fall |

- During the first two bars a blow to any head lowers the bar, and none of them falls.
- When a bar empties the heads draw back, the circle shines and pushes everyone away, and she rises. Nothing hurts her
  or the character while she does, which gives a moment to breathe. What is left of a blow never goes on to the next bar.
- Each bar weighs as much as the whole one of a dragon with a name, so the fight is about three times as long.
- Whoever leaves or falls finds her again as at the start, with only the circle and the three bars full.

Each head is weak to what its dragon with a name is weak to, resists its own element and is immune to nothing, so a
warrior without magic can win:

| Head  | Attack                                                  | Weakness  |
| ----- | ------------------------------------------------------- | --------- |
| Red   | A cone of fire that leaves the floor burning            | Water     |
| Blue  | A jet that sweeps the room and leaves puddles           | Lightning |
| White | A cold wind that slows and freezes the floor            | Fire      |
| Black | A bite out of a cloud of shadow                         | Light     |
| Green | A fan of spores that poisons, with plants on the ground | Slash     |

- **Who attacks.** Her crown goes to the head that is about to strike. That head draws back and its breath lights inside
  its mouth, while its neighbor leans away; the mark on the floor and a call of its own say the same. Color is never the
  only sign.
- **When to strike.** After an attack the head stays low for a moment, within reach of any weapon. Bows and spells reach
  the raised ones too.
- **A head that falls**, during the third bar, vanishes with its neck, and its attack goes with it, so only the ones left to
  beat are seen (Sergio's decision; it turned to white salt before). Nothing is cut and nothing bleeds, and it never grows
  back, which is what the Hydra does. The player chooses the order.
- **Anger.** Fewer heads never make it easier: those left attack closer together, and the last one strikes without pause
  between and rests longer after it.
- **The end.** The circle opens once more and takes her away asleep, with the last head still on her, and the crown stays on the floor.

What she leaves follows the rules of the sets:

- **A set of five**, one piece for each head and at the level of a god's (Sergio's decision), where the other dragons
  have three:

| Head  | Piece                 | Where it goes                                              |
| ----- | --------------------- | ---------------------------------------------------------- |
| White | Corona de Tiamat      | Head                                                       |
| Red   | Coraza de Tiamat      | Body                                                       |
| Green | Botas de Tiamat       | Feet                                                       |
| Blue  | Tabla de los destinos | The jewel, an amulet named after the tablet she gives away |
| Black | Colmillo de Tiamat    | The hand, as the weapon of the character's god             |

- **How it looks** (drawn; Sergio likes it). Each piece has the color and something of the head that leaves it, and the gold of
  Tiamat joins them: a crown with ice standing on it, open so the hair shows; a red breastplate with a golden belly and horns
  on its shoulders; green boots with claws; a tablet of blue clay with signs and fins; and a fang of ivory and violet, with
  a plum grip, in each of the 13 shapes. The five heads of light have a neck each, which comes out of the character.
- **How it is won.** The last head to fall leaves its piece, so the player chooses which one to go for. If they have it
  already, the head that fell before it does. Five victories complete the set.
- **Complete**, every fifth hit makes her five heads rise in light around the character and strike whoever is near. Hits of
  the weapon, of spells and of allies all go to the same count, in any mix, and a spell or a blow that reaches several foes
  counts once for each (Sergio's decision).
- **What each hit does.** The five hits take an element in turn, fire, water, ice, shadow and poison, so the
  color says how many are left. The hits of the heads and what goes on burning or poisoning do not count, and while the
  heads are out the count waits. As the count is quick, how hard the heads hit is a share of the hit that took its color: the full share measures as the best sets of the gods do.
- **The weapon** is the one exception to the rule that no set has any (Sergio's decision): there are four places to wear
  something besides the hands. Its shape is the weapon of the character's god (Sergio's idea), the one each playthrough
  begins with:

| Shape       | Gods                 |
| ----------- | -------------------- |
| Long sword  | Týr                  |
| Heavy sword | Ogun                 |
| Short sword | Kagutsuchi, Morrigan |
| Dagger      | Hermes, Loki         |
| Spear       | Athena, Odin         |
| Trident     | Hades, Poseidon      |
| Hammer      | Thor, Hephaestus     |
| Cestus      | Pollux               |
| Bow         | Neith, Skadi         |
| Sling       | Illapa               |
| Chakram     | Shu, Amaterasu       |
| Staff       | Hecate               |
| Scepter     | Pachamama, Cernunnos |

- For Hermes it is a single dagger (Sergio's decision), and the other hand is free for any other.
- Not everyone still fights with the weapon of their god by then (Sergio's concern). It falls in that shape, and the smith
  of the city can forge it again into any other of the table, for gold and as often as wanted (Sergio likes it). It costs two trips to the deepest floor reached. It stays the
  same piece of the set, with its improvements.
- **No trophy** (Sergio's decision), where the other dragons leave one: her set is enough of a prize.

A picture of all of her for each pose, as the others are kept, would not fit: five heads that fall in any order would
take hundreds of MB. Drawn in layers (the body, each neck with its head, the crown) she takes about 6 MB for the first
bar, 6 for the second and 8 for the third, 20 in all. The three phases of Leviathan take 25. These are sizes worked out
from the drawings; an iPad has to confirm them. Each phase is painted in the background during the one before it.

**Golems.** The golem of the Forge becomes a family, where the material decides what it stands and what breaks it:

| Material | Toughness | What sets it apart                                       |
| -------- | --------- | -------------------------------------------------------- |
| Mud      | Least     | Water softens it, fire hardens it; its blows slow        |
| Stone    | Middle    | The one there is now                                     |
| Iron     | Most      | Slow and armored; thunder goes through it                |
| Crystal  | Low       | Breaks under physical blows and resists or returns magic |

The game has them now. Mud waits in the Burrow, the Mushroom Marsh and the Swamp, iron in the Orc Fortress, the Cursed
Castle and the City of Bronze, crystal in the Abandoned Mine, the Sunken Temple and the Frozen Crypt, and
the three together in the Abyss. Water leaves the mud one soft for some seconds and fire leaves it baked, harder and with
stronger blows, until a blunt one cracks it. Lightning leaves the plates of the iron one hanging. The crystal one sends
back a spell that comes from its front while it is on the watch, and little of any other gets in.

**Ghosts.** One for each way of falling: the drowned who leaves water, the burnt who leaves flames, the knight who still keeps
guard. They go through walls and their light says where they come out, as the ghost miner does. Nothing
gory: they are sad or stubborn, never wounded.

The game has them now. The castaway waits in the Swamp, the Sunken Temple and the Hydra's Nest, and leaves a
puddle where it comes out; its oar leaves the character
slow, heavy with water. The cinder ghost waits in the Rivers of Lava and the Gate of Demons, leaves a
fire where it comes out and throws three flames, until water puts them out for some seconds. The ghost knight waits in the
Cursed Castle, the Frozen Crypt and the Wolf's Lair, salutes before a cut, and answers a blow to its front while it
keeps guard. In front of somebody far from every wall they walk.

**Armed folk by trade.** Skeletons, goblins and orcs each have the same few trades, so a player who learns a trade on
one people recognizes it on another by its weapon:

| Trade   | Skeletons | Goblins  | Orcs     | What it does                    |
| ------- | --------- | -------- | -------- | ------------------------------- |
| Fighter | There is  | There is | There is | Comes close and strikes         |
| Shooter | There is  | There is | There is | Keeps its distance and shoots   |
| Mage    | There is  | There is | There is | Casts, and helps the others     |
| Shield  | There is  | There is | There is | Covers the ones behind it       |
| Spear   | There is  | There is | There is | Strikes from further, in a line |

Groups are put together from trades, such as a shield in front of a mage, and a king calls those of its people.

The game has them all now. The skeleton with a shield is the guard there already was. The new ones wait where their
people live, from the fourth floor of a stratum: skeletons in the Catacombs and the Labyrinth, goblins in the Burrow and
the Abandoned Mine, orcs in the Orc Fortress and the Gate of Demons, and groups of each people in the Abyss. Everybody
with a spear keeps its length away and thrusts in a narrow line. The goblin with a shield runs once it breaks, and the
chant of the orc mage mends and rouses the others.

**The world outside.** There is no world to explore out of the town: the game is about going down. Proposed instead,
the outside comes to the town: travelers, caravans and letters with requests that are settled in the dungeon.

### Weaknesses and resistances

**Agreed**

- Damage has a type. A foe weak to it takes more, one that resists it takes less, and one immune to it takes none.
- Every foe has at least one weakness, at any depth.
- On the first floors common foes have only weaknesses, and just bosses, champions and the guardian of a floor resist
  something. Further down everybody does, and each resistance is stronger.
- Only a boss can be immune, to one type.
- Nobody gets far with a single kind of attack.

**Proposed**

- Three types come from weapons and eight from magic:

| Type                                                      | Comes from                                                  |
| --------------------------------------------------------- | ----------------------------------------------------------- |
| Slash                                                     | Short, long and heavy swords, chakram; the skeleton warrior |
| Pierce                                                    | Dagger, spear, trident, bow; the skeleton archer            |
| Blunt                                                     | Hammer, sling, cestus, fists, staff, scepter, the golem     |
| Fire, ice, lightning, wind, earth, light, darkness, water | Their spells; poison counts as darkness                     |

| Floors  | Common foes               | Champions, wanderers and guardians | Bosses                                |
| ------- | ------------------------- | ---------------------------------- | ------------------------------------- |
| 1–15    | 1 weakness                | 1 weakness, 1 resistance           | 1 weakness, 1 resistance              |
| 16–45   | 1 weakness, 1 resistance  | 1 weakness, 2 resistances          | 1 weakness, 1 resistance, 1 immunity  |
| From 46 | 1 weakness, 2 resistances | 1 weakness, 2 resistances          | 1 weakness, 2 resistances, 1 immunity |

- A weakness adds half of the damage. A resistance takes a quarter away on the first floors and grows to three
  quarters. Immunity also stops what comes with the hit: fire, slowness, poison.
- Each species always has the same ones, in the order they appear with depth, so what a player learns stays true.
- Immunity is only to magic, since a warrior may carry a single weapon and a mage can always strike.
- Whatever god a character has, each boss can be hurt with something they start with.
- A hit says it: "Weak", "Resists" or "Immune" over the foe the first times, each with its own sound and color.
  The bestiary keeps what the player has found out about each species.

### The bestiary

**Agreed**

- It fills in by playing: a foe met shows its drawing, its name and its floor. Beating more of them, and meeting
  them on other floors, adds each floor, how many fell, its weakness, its resistances and its immunity.
- It also has the foes with a name.
- A kind somebody asks for and the character never met shows only its name and its drawing.
- People of the town sometimes tell of a foe, and that fills part of its page. Neighbors may exaggerate or be wrong.

**Proposed**

- It is an entry of its own in the pause menu, after the journal: a grid of some seventy kinds with the page of one
  beside it needs a whole window, while the journal is a list of short pages. It took the place of the chapter of
  the journal about weaknesses.
- The kinds go by the stratum they are from, in the order of the playthrough, with the boss last and the ones that
  travel alone at the end. A kind nobody met is a dark shape and "???", and a stratum the character is not about to
  reach has no name. The foe at the end of the story is not in the list, nor in the total, until it is met.
- A common foe tells its weakness after 5 falls, its first resistance after 12 and the second after 20, and a
  stronger one counts as 3. Wanderers and guardians tell everything with 2, and bosses with 3. A hit that shows a
  weakness, a resistance or an immunity writes it down at once.
- **Agreed.** Beating many of a common kind makes its weak points known, without saying which they are, and from
  then on the character and everybody on their side hurt it more. The same kind much deeper counts as another one.
  Today it takes 50 falls, with a stronger foe worth 3, every hit takes 50 % more life and armor, and each stratum of fifteen
  floors has its own count, the Abyss too. Bosses and what is met alone have no weak points.
- A fall counts by the same rule as the Guild's jobs: whoever or whatever takes the foe down.
- A playthrough from before the bestiary opens with the common kinds of every floor it reached as met there, with
  none beaten and nothing learned. Bosses and wanderers are in it only when the save proves they were met.
- A resistance is told only when it shows at the depths where that kind was met, with the floor it starts at.
- A kind that a job, a request or the news names shows its drawing and its name, and its page says that nothing
  else is known. The job tells the floors to look on only for a kind already met. The jobs, the board in the
  street and the requests show the drawing.
- Up to three people a day have something to tell, none on one day in five, half of them neighbors. It is said in
  place of one of their own lines, after requests, stories, rivals and news, and again the same day if asked.
  They speak of common kinds that live from ten floors above the deepest one to five below it, and more often of
  one the character is asked for; never of bosses, guardians or wanderers.
- Adventurers are always right. They tell a floor of a kind never met, or one weakness or resistance of each, which
  is known from then on with their name beside it until a fight shows it. The rest is left for fights.
- What neighbors tell is a rumor, and one in three is wrong: another type of damage, a resistance told as an
  immunity, or a floor two to four away and never deeper. None says that a foe is weak to what it resists or is
  immune to. A page has two rumors at most, and they can disagree.
- A rumor ends once: with a hit of that damage, with the falls that teach the same thing, by meeting the kind on
  that floor, or by walking three quarters of the floor when it lives elsewhere. A notice says who was right, and
  a wrong one stays in the page, struck out. A true resistance that only shows deeper stays a rumor meanwhile.
- The ones with a name are the rivals that wait, the veterans seen, the foes people asked about and the wanderer the character knows
  of, then the last 30 that fell, with the floor, the day and how many times they had won.
- A save from before it starts with what it proves: what was found out, the bosses beaten, the trophies, the job
  and the requests under way and the rivals that wait.

### Champions

**Agreed**

- A champion has traits that change how it fights, and the player can see them before fighting it.

**Proposed**

- One trait from floor 5 and two from floor 30, decided by the seed and the day. Each has a color or a mark
  on the champion's body, and its name shows over it when it notices the character.
- There are eight: it bursts a moment after falling, protects the foes around it, leaves fire where it
  walks, calls others when badly hurt, strikes faster with each wound, drinks life from its hits, throws back
  arrows and spells from the front, and steps through shadows to the character's back.
- Two traits that leave no safe answer together never come together.

### Fallen adventurers

**Agreed**

- Some of the bodies the character searches get up and attack. Beating one leaves the same loot that
  searching it would have given.

**Proposed**

- One in three from floor 4 on, decided by the seed and the day. It takes a second to rise, and fights with
  the weapon it carries.
- The grave of a hardcore character never rises.

### Bosses

**Agreed**

- Each of the five bosses has a name of its own and a title, always the same.

**Proposed**

- The name and the life bar go at the foot of the screen, where they cover no face: bosses are tall and fight against the
  far wall, so the top is where they look from. The same goes for kings, lords, Tiamat and what is left of a horde.
- As a boss wakes its name and its title take the place of the bar for 4 seconds, or until the first hit. The title says what creature
  it is and stays true on any floor, since they all come back in the Abyss.

| Boss     | Title                         |
| -------- | ----------------------------- |
| Asterion | the Minotaur of the Labyrinth |
| Arachne  | the Venom Weaver              |
| Lerna    | the Hydra of Many Heads       |
| Talos    | the Bronze Giant              |
| Fenrir   | the Wolf of the Long Winter   |

- Only the five bosses that guard the stairs and the kings of a species show a life bar, with a mark at half. Each hit that gets
  past the armor lowers it by its power, up to a fifth of the bar, and none goes past the mark at once.
- At the mark the boss roars and changes how it fights. The first time it is always the same way: the
  Minotaur charges, and from half on breaks the room's pillars and brings the ceiling down.
- Whoever is made of stone, metal, crystal or marble cracks as its life goes down: at three quarters, at half and at one
  quarter. From half on, what it has inside shines through: the fire of Talos or a golem, the crystal of a guardian.
  Flesh never cracks. It says how a fight goes on the body itself, for common golems and machines too.
- Those who guard stairs show the whole of a blow: they gather it, give it their strength as the signal ends, swing it,
  put their weight on it and come back from it. The ones that charge run on their legs. More frames never change when
  a blow lands, how far it reaches or how it is signaled. The Hydra keeps the frames she had: more could not be told
  apart, and hers cost the most to draw.
- Bosses return after 5 days. From then on the seed and the day it last fell decide whether its second
  half is that one or a fiercer one, as the Minotaur's axe without rest. An adventurer in town tells which.
  Bosses of the Abyss follow the same rule on each floor.
- Whoever waits at the end of the story keeps three wounds, with a phase for each.
- Their first defeat gives the best reward.
- Apart from it, each leaves a trophy once in each playthrough, on any visit, when the last blow is the
  one it asks for. An adventurer in town hints at it. Trophies are legendary pieces that luck never
  finds, and they never break.
- A hit given back to a boss that lands from a dive always reaches it, however far it dived from.

| Boss     | Last blow                               | Trophy            | What it does                         |
| -------- | --------------------------------------- | ----------------- | ------------------------------------ |
| Asterion | A charged attack, or a bow fully drawn  | Horns of Asterion | Charged attacks hit harder           |
| Arachne  | Within a second of a roll               | Arachne's mantle  | Hits after a roll slow               |
| Lerna    | A spell, and not what it leaves burning | Staff of Lerna    | Its spells poison                    |
| Talos    | From behind                             | Nail of Talos     | Short sword, much harder from behind |
| Fenrir   | His own attack given back               | Gleipnir          | Cestus whose guard gives hits back   |

- Hands that cannot give a hit back, such as a bow or a two-handed sword, win Fenrir's by hitting him
  right after rolling through an attack.

### Travel

**Agreed**

- Back to the city: walk, use an item, or pay for a safe trip from a safe zone, which is expensive.
- Down: pay for transport, only to floor cities already visited.

**Proposed**

- The return item takes 3 seconds and is interrupted by a hit.
- Transport is sold in safe zones, floor cities and at the dungeon's entrance in town. It also goes to
  floor 75 once the door is open.

### Outbreaks

**Agreed**

- Sometimes a floor fills with one species. More monsters means more drops and more experience.
- Other adventurers warn the player: "I saw many X on floor A."
- Any monster, stronger versions included, has a low chance of being a **rare variant**, with another
  color and a crystal larger than its strength would give. Outbreaks make finding one likelier because there are more monsters.
- An adventurer may report having seen a rare variant. When they do, one is there for certain.
- Nobody can tell how long an outbreak will last.

**Proposed**

- An outbreak lasts at least two days, and then ends on any day or when the floor is cleared. One with
  an accepted job lasts until the job's last day. Its groups are larger than usual, and its
  randomness is separate from the floor seed.
- They begin from day 3, near the deepest floor reached, with two at most at the same time.
- Good reputation brings warnings by letter, one short line each. They never open by themselves: a
  notice counts them, and they wait in the pause. Each adventurer knows certain floors.
- The Guild can post jobs to contain an outbreak.

### A foreboding on arriving

**Agreed**

- A short line when the character comes to a floor with something special, and only then. It hints at what there is and
  never says where. It never stops the game.

**Proposed**

- It goes in the notice of the arrival, after the name of the floor. There is one line for each thing: a king, a
  wanderer, an outbreak, a sanctuary and a horde. With more than one on a floor, only the first of that list is told.
- Whatever an adventurer, a letter or the board of the Guild already told is left out: the line is for what nobody
  mentioned.
- It comes once for each floor of a trip. A sanctuary is left out once the character has been in it, and a horde is felt
  only on the first visit to its floor, since every hall has one each day.

### Kings and taken floors

**Agreed**

- Some species have a king, as the goblins and the orcs do. Kings turn up now and then, and summon ordinary
  foes of their species to serve them.
- Some floors are taken by one species. Every room holds it, and its king waits at the stairs down.
- While the king stands, the rooms that were cleared fill again. Once it falls, no more come.
- Some rooms bring far more foes than now, some of which multiply, so they are a place to gain experience.
- The rooms fill again when the character leaves them, as only the room the character is in moves.
- A king has a life bar, as bosses do.
- What a king summons, and what splits off a slime, gives experience and crystals but no items. Leaving a king
  alive to go on fighting is a risk the player chooses.
- The king of the skeletons is a lich, which is why it can raise them. Goblins and skeletons have mages too.
- There are lamias, half woman and half snake, and harpies. Both have a queen.
- The slime king is huge. Each hit takes slimes off it, and it shrinks until it is the size of any other slime.
- The rat king leads a great many weak rats, small enough for many to fit in a room. Giant rats are another species.
- No king runs out of servants, the lich included: it goes on calling until it falls. The player chooses between
  leaving it alive to gain experience and defeating it soon to go on.
- A small foe can be hit in an area larger than its drawing, so aiming at it is not hard.

**Proposed**

- A taken floor is an event. It stays taken over days and trips until its king falls, and then goes back to
  normal; days later another floor is taken. An outbreak is different: it ends by itself, and has no king.
- One floor is taken at a time, always one the character has already reached, without a safe zone and where nothing
  else is going on. The Guild pays for its king. Whoever comes back to a room leaves the smallest crystal and no
  items, so going on pays more than clearing the same rooms again.
- The crown of a king shines a little, so it can be told apart in the dark.
- The king calls with a horn, which is the warning, and a hit cuts the call short. It keeps up to three servants
  at once on floor 5 and ten from floor 20 on, and is open to blows right after calling.
- A king weighs more the deeper it is: it hits harder and rests less, and its bar loses less with each hit, 16% on
  floor 5 and 4.5% from floor 20 on. The fight lasts from 8 to 16 seconds, longer than a champion or a veteran.
- A style with no king of its own can be taken by any king of its stratum.
- The king itself leaves a good piece of equipment, a gem and a large crystal.
- The stairs down open when the king falls, as a boss's do. The stairs up are always open.
- A horde ("horda") is a great many foes in one room, whatever their species. It comes in halls, rooms of two
  screens by two where the view follows the character, as it does in the cities. About 30 foes are in sight at once and more keep arriving, up to 100 or more in all.
- Everyday hits stop the fight for an instant only while they are few: a storm of them leaves it at nearly its
  whole pace. Great blows, such as a timed block, always stop it.
- Most foes of a horde fall to one hit, and only a few of them attack at the same time. They hit softer and
  wait longer between attacks on the first floors.
- A room of today holds 100 foes at 60 frames a second on a computer, but past 30 the character cannot be seen
  among them. An iPad has not been measured.
- Each floor with a safe zone has one hall, so there is somewhere to rest and repair on the same floor. It is a room added
  to the floor, and the others stay where its seed put them. A taken floor has no hall of its own.
- The hall hangs from any ordinary room between the stairs, by any of its four sides, and from the safe zone on about one
  floor in five. It has one door and never hangs from the room of a boss or of the stairs down, so nobody
  has to cross it to go down. The map shows its size from the room beside it.
- The floors a playthrough had reached while every hall was under the safe zone keep theirs there.

- There are fourteen kings and queens: two for each stratum, one more in the forest and in the ruins, and two that turn up in any. In the Abyss any of them can come:

| Stratum           | King           | Whom it calls                              | How it fights                                              |
| ----------------- | -------------- | ------------------------------------------ | ---------------------------------------------------------- |
| Caves             | Goblin king    | Goblins, their archers and mages           | Hides behind its own, and flees when left alone            |
|                   | Lich           | Skeletons, their archers, guards and mages | Raises again the ones that fell                            |
| Buried forest     | Wasp queen     | Wasps                                      | Flies, and sends them diving all at once                   |
|                   | Toad king      | Giant toads                                | Leaps and crushes, and pulls with its tongue               |
|                   | Harpy queen    | Harpies                                    | Her screech pushes away, and then she dives with her claws |
| Flooded ruins     | Triton king    | Tritons and fishmen                        | Throws its trident and pushes with waves                   |
|                   | Lizardman king | Lizardmen                                  | Fights behind a shield, and makes them advance in a line   |
|                   | Lamia queen    | Lamias                                     | Coils around the character while the others close in       |
| Forge of the deep | Orc king       | Orcs                                       | Fights in front, and its shout makes them furious          |
|                   | Imp king       | Imps                                       | Vanishes and appears elsewhere, and throws fire from afar  |
| Frozen underworld | Wight king     | Wights and wisps                           | Slow and armored, and chills whoever is close              |
|                   | Oni king       | Smaller oni                                | Swings a huge club that breaks the floor                   |
| Any               | Slime king     | Nobody: it sheds slimes                    | Leaps and crushes, less and less as it shrinks             |
|                   | Rat king       | Rats                                       | Weak by itself, never alone                                |

- The slime king is faster and hurts less the smaller it is. The slimes it shed stay in the room. It does not grow
  back during the fight, but starts whole again once the character leaves the room.
- Species whose boss already rules them have no king: wolves, spiders, minotaurs and hydras. Neither do machines,
  dragons, whose grown ones lead the whelps, or foes that live alone.

### Wanderers

**Agreed**

- Every 7 days of the game, one unique foe stands on a floor near the deepest one reached, for that day
  only. A day of the game passes only while playing.
- The day before, the town tells the floor: its adventurers, the board in the street, and a letter for
  whoever has a good reputation.
- Each has a design and a way of fighting of its own, with a warning before every attack. It has no life
  bar, which belongs to bosses.
- Beating it always leaves a good piece of equipment, a gem and a large crystal.

**Proposed**

- There are eight. The first three are the bellringer, who tolls around itself and then under itself; the
  lantern moth, which closes a ring of embers and comes down inside it; and the quarry ram, which charges
  three times and breaks the floor behind it. The other five fight in ways none of these does. Each playthrough shuffles the order in which they take turns.
- They come on days 7, 14, 21 and so on, to the deepest floor reached or one of the two above it, which the
  Guild always lets the character enter. They never come to a city, a boss's floor or floor 75.
- They choose a floor without an outbreak or a rare foe, and share one only when all of them have
  something, but never the floor of a king. While one is announced, nothing else begins on its floor.
- It takes the place of the foes of one ordinary room, away from the stairs down when it can. It sleeps
  until the character comes close, so nobody has to fight it. The rest of the floor stays the same.
- A fight that has begun goes on when the day ends, and still pays. Leaving the room ends it. Sleeping
  through the day, or being rescued, misses it until the next week.
- It braces itself: a hit takes a fifth of a wound unless it is resting, stunned or asleep. The way to beat
  it is to read its attacks and answer in its rests.
- The piece is new, rare or better, and the crystal is of the largest size.

### The dungeon answers

**Agreed**

- When the last monster of a floor falls, the screen shakes and a notice says that a powerful monster has
  appeared on the floor.

**Proposed**

- It is a guardian of stone and crystal that the dungeon makes on the spot, in the colors of the stratum and
  with one attack that belongs to it.
- It appears in a large room away from the character, and the map marks it. Fighting it is optional.
- It leaves a good piece of equipment, a gem and a crystal of the largest size.
- Each floor answers once a day. Floor cities, floors with a boss and floor 75 never do.
- It stays until it falls, the character leaves the dungeon or the day ends. A fight that has begun goes on.

### Rivals

**Agreed**

- The foe that defeats the character stays on that floor with a name, stronger, and carrying something of
  theirs.
- If it defeats them again it earns a title, such as "Gromak, the Scourge of Týr".
- A special message tells that a foe with a name was defeated.

**Proposed**

- It takes the best piece of equipment out of the lost bag, or some of its crystals when there is none. Other
  adventurers cannot take what it holds. When the bag has neither, nobody stays.
- It waits near where the character fell and comes back on every trip until it is beaten, with its name
  over it and what it took in sight. It takes the place of the common foes of one room, never one of a
  champion, a boss or a mission, and it does not count for ending an outbreak.
- Beating it gives back what it took, with a gem and a larger crystal. Losing to it again makes it stronger,
  up to the third rank, and it takes something else. At the third it takes nothing more, so nobody loses
  piece after piece.
- The second rank gives a title and the third a greater one that replaces it. A title tells a fact: the god of
  the character, the place, the floor, what it stole, its wins or its kind. The seed picks it once, the save
  keeps it, and it changes no number of the fight. Two rivals that wait never share one.
- The title shows under the name while the foe sleeps and for 4 seconds after it wakes, in the notices, in the
  journal and in what the town says.
- The message shows for about 3 seconds over the game, one after another, with what came back or who asked for
  it. It leaves the character, the status and the prompts in sight, and waits when there is no room. The five
  bosses get it too.
- There are three at most. When a fourth appears, the oldest one goes away and leaves what it held where
  it was.
- The town talks about them, and the journal keeps a list with their floor and what they hold.
- Bosses, wanderers, guardians, bodies that got up and traps make no rival, and neither does a hardcore death.
- A rival counts among the monsters of its floor, which stays quiet until the rival falls too.

### Veterans

**Agreed**

- Some ordinary monsters have a name because they have lived a long time. They are mostly on deep floors, where
  fewer people arrive.

**Proposed**

- None lives above floor 10. From there 15% of the floors have one, which grows to 85% at floor 60, and every
  floor of the Abyss has its own from floor 76. A floor has one at most; cities and floors of a boss have none.
- The seed decides its kind, name, title and traits with chance of its own, so it is the same on every trip and
  the other rooms of the floor do not change.
- It takes the place of the common foes of one room, with the doors open. Rooms of missions, rivals, requests,
  wanderers and champions stay theirs, and when none is free it does not show on that trip.
- It is a harder fight than a champion. The deeper it lives, the older and stronger it is, in three steps.
- It leaves a rare piece or better and a gem, and is gone for the rest of the playthrough.
- Its title tells a fact about its long life, such as "the One Nobody Saw Arrive": how many centuries (one for
  every ten floors), the place, the floor or its kind.
- There are 48 titles, and each floor takes another one until all were given, so none comes up twice nearby (Sergio
  found that eight repeated too much). Rivals and foes somebody asks about keep away from the titles of the last to fall.
- When it beats the character it becomes a rival with its own name, title and traits, and leaves its floor. It
  keeps that title and gets stronger with each win. With nothing to take, it stays as it was.
- Its name shows over it, in the message of its defeat and in the bestiary once it has been seen.

## Loot and equipment

**Agreed**

- Monsters drop a **magic crystal** whose size depends on their strength. Crystals are only good
  for selling to the Guild.
- Everything the character picks up is for fighting or is money. Monsters leave no parts to collect and sell, and nobody
  makes pieces to order (Sergio's decision, on 2026-12-30: finding better pieces on the way down is simpler, and parts were only sold or
  handed over).
- What a neighbor asks for from a kind of monster, such as a fang or a hide, only falls while they wait for it, and takes
  no room.
- Chests hold equipment, grimoires, gems and coins.
- Equipment comes from chests, bosses and fallen adventurers. Monsters that use weapons can drop
  equipment too.
- Equipment is generated, with ranks from common to mythic.
- The deeper the floor, the fewer weak pieces and the more strong ones it gives, until only steel and
  orichalcum are left.
- Every use wears equipment down, slowly. A common, uncommon or rare piece that wears out breaks and is
  lost. An epic or legendary one stays, and is no use until somebody mends it. Mythic items,
  trophies and pieces of a set never wear at all and show no bar (Sergio's decision).
- **Gems** raise the rarity of a piece the player already owns, up to epic and never to legendary or
  mythic, and bring it up to the deepest floor reached. They are bits of the dungeon itself, apart
  from the crystals monsters leave, and improving a piece never fails.
- Each of the 22 kinds of equipment (13 weapons, the shield, 3 pieces of armor, 3 objects for spells, the
  ring and the amulet), and of the 3 objects made for a branch of magic, has one mythic piece and two or three legendary ones, each with a power of its own. The shield has
  many more: 7 mythic and 21 legendary.
- When luck picks a name among every kind, each shield is 0.6 times as likely as any other piece, so the rest do not get
  much rarer. When the kind is already a shield, all its names are as likely.
- Each one comes out once in a playthrough: while the character has it, luck never makes another.
- Mythic pieces cannot be sold. No shop, bank or trade-in takes one, and the counter says why.
- A legendary piece can come out again once it was sold.
- **Luck** makes a better rarity more likely in what the character finds, and never gives more pieces, coins
  or crystals. It is not a sixth attribute: the character's own rises with their level and no menu shows it.
  Any piece can have it as a property, in the place of another one, and no piece is special for having it.

**Proposed**

- Weapons wear when they hit, and shields and armor when they stop a hit. The game warns well before a break.
- The town's smith repairs equipment, and safe zones and floor cities do it at a higher price.
- A broken piece keeps its slot and its weight. Its hand fights with fists, it blocks and protects from nothing, and
  its properties and its power stop. A smith or a repairer mends it as any other; the fire of a camp, the favor of a god
  and the pieces that mend others leave it as it is. The status shows it faded, with an empty bar.
- An armed monster drops what it visibly carries.
- Rarity sets how many properties an item has, and depth sets its base power:

| Rarity    | Properties                        | Sources                 |
| --------- | --------------------------------- | ----------------------- |
| Common    | None                              | Shops, dungeon          |
| Uncommon  | 1                                 | Shops, dungeon          |
| Rare      | 2 or 3                            | Shops, dungeon          |
| Epic      | 4 or 5                            | Shops, dungeon          |
| Legendary | 4 and a unique effect             | Dungeon, mostly bosses  |
| Mythic    | 5 and an effect that changes play | Dungeon, extremely rare |

- Legendary and mythic items appear from floor 6 on, and only from who stands out: bosses, kings, champions,
  guardians, lords, wanderers and veterans (Sergio's decision, on 2026-12-30, after finding far too many). Chests,
  bodies and common foes leave epic ones at best.
- Depth makes them likelier down to floor 45 and no further, so the deep floors do not fill the chest at home. One descent to
  floor 89 with the character's own luck finds 7.5 legendary and 3.1 mythic pieces, half of what it did.
- Floors 1 to 15 give the first materials and common pieces. Below, what is weak fades out:

| What fades       | From floor | Gone by floor |
| ---------------- | ---------- | ------------- |
| Wood and leather | 15         | 40            |
| Iron             | 25         | 60            |
| Common pieces    | 15         | 60            |
| Uncommon pieces  | 45         | 110           |

- The character's own luck is 2% for each level, up to 15%. Each lucky piece worn adds 4%, the same on every
  floor, so six add 24%. The sum multiplies the luck of whatever leaves the piece.
- A lucky piece counts while it has been worn since the character arrived on the floor, so nobody changes
  clothes before each chest. A trip that is saved and resumed goes on with the same ones.
- Luck changes chests, foes, champions, bosses, wanderers and fallen adventurers. Trophies, sets, the first
  gift of the guardian, what Tiamat and Noa give and the shops do without it.
- Gems can offer luck.
- A piece that luck made better falls with golden rays and a burst of light, whether or not it is legendary.
- In one descent to floor 89, simulated, the character finds 2.6 mythic pieces without luck, 3.1 with their own
  and 4.9 with six lucky pieces on, out of 25. Six lucky pieces cost about twice the wounds in a fight.
- Orichalcum grows faster with every floor. It passes steel before floor 60 and is about 7 of every 10
  pieces on floor 100. It is light, so light armor is about as common on every floor.
- What common and uncommon pieces leave goes to rare and epic ones, never to legendary or mythic.
- The rule holds for everything made for a floor: chests, bodies, foes, champions, bosses, wanderers and what
  the shops show each day.
- A step up with gems takes 1 to uncommon, 2 to rare and 4 to epic. Each one shows two properties and
  the player picks one. A rarity that needs more to reach its minimum gets the missing one by itself,
  told before picking: only the step from rare with two properties to epic does. An epic made with
  gems has four, so the best found ones keep an edge.
- What a step offers comes from the seed and the piece, so loading a save shows the same two.
- On an epic, legendary or mythic piece one gem only changes its floor, and none is spent on a piece
  already there.
- A boss leaves 3 gems the first time it falls and 1 after that, a champion and a wanderer leave 1, and 8%
  of the chests have one. Common foes leave none.
- Nobody buys gems, and an improved piece sells for what it was before its first one, so gems are for
  wearing and never for trade.
- Bruno explains them the first time the player brings one to the smithy.
- Legendary and mythic items, and bosses, draw on mythology: Mjölnir, Gungnir, Fenrir.
- A named piece is an object a myth, a legend, a saga or history tells of, of the same kind when there is
  one, or something tied to a figure of a myth. Its power comes from that story, and its wiki page tells it.
  Objects that are sacred to a living religion are left out, and an invented name is the last resort.
- Luck finds 25 mythic pieces and 50 legendary ones. The trophies of the six bosses are the third legendary
  piece of their kind. A power changes how somebody fights before it raises a number, and a mythic one does
  more than the legendary ones of its kind without winning alone. The numbers are `UNIQUE` in `balance.ts`,
  and what each piece does is data in `named/powers.ts`.
- What the character has is worked out from where pieces can be: worn, in the bag, in the chest, on the floor
  of the trip, in a lost bag, for sale after somebody found it, kept by a friend, a rival or a grave.
  One that is gone for good can come out again, a mythic one too, since losing it for ever would be too harsh.
- A mythic piece lost in a fall can be on sale after somebody finds it, so it can be bought back.
- When every piece a find could be is taken, it is an epic one.
- The bank never takes back a mythic piece for a loan, so the loan stays until it is paid.
- Copies from saves before this rule stay, and every copy of a legendary piece can be sold.

### Sets

Sergio's idea, on 2026-12-29: pieces that belong together and give something more when they are worn at once. They
want one for each god, so every way of playing has its own, one for each dragon and one for each king. Sets by legend,
made of pieces with a name from the same tale, were proposed and left out by them. What follows is the whole design,
proposed and waiting for their changes. Names are the Spanish ones; the English come once they are settled.

What all sets share:

- A set gives its power only when it is complete (Sergio's decision), and that power changes how the character plays.
- "Set" is a rarity of its own, beside legendary and mythic, with its own color and mark (Sergio's decision). As a
  trophy, one of a set never wears and is never sold, so a set, once complete, is kept for good.
- "Trophy" is one too (Sergio's decision): what a boss leaves once in a playthrough for the last blow it asks for.
  It keeps its power and never wears, with a color and a mark of its own. The 11 of today stop being
  legendary, and those a save holds change with it.
- Alone, a piece of a set has no power: it is worth what a common piece of orichalcum is (Sergio's decision). A jewel,
  which stops no blow, has two simple properties instead (proposed).
- Pieces of a set always fall from monsters (Sergio's decision). A god never gives one away, and neither do chests or
  shops.
- A dragon that comes back to the stairs where it fell leaves another piece 1 time in 4, and Tiamat 3 in 4 after her
  first fall (Sergio's decision, since sleeping nearby completed a set in three fights). The first fall on each stairs
  is always sure.
- Loose good pieces stay worth wearing: a set is one way to play and never the only one.
- A set adds to the blessing of a god and never repeats it, so it is of use to who follows another.
- A set is made of what is worn, never of weapons, but for the one of Tiamat (Sergio's decision), so the hands stay free for any piece.
- There is one place for a ring or an amulet, so no set asks for both.
- The smith improves its pieces like any other, so a set found early is not left behind.
- The inventory says which pieces are owned, which are missing and what the complete set gives. A complete outfit
  shows on the character.

**By god.** Head, body, feet and a jewel, a ring or an amulet (the jewel is proposed, after Sergio asked for it). It
takes the four. No other piece stands in for one of them.
A god's set is the longest and the strongest, a dragon's leaves the jewel free, and a king's is the shortest. Tiamat's is the only one of five, as strong as a god's.

They fall from who stands out, rarely, from floor 10 on (the floor is proposed),
and the pieces of the character's own god fall more often than those of the rest (Sergio's decision; three times as
often, proposed).

| God        | Set             | Head, body, feet and jewel                                                                 | Complete                                                                                    |
| ---------- | --------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Týr        | La promesa      | Vincha del juramento, Cota del juez, Botas del firme, Anillo de la palabra                 | After a timely block, the next blow stuns                                                   |
| Neith      | La cazadora     | Velo de la cazadora, Manto de hilos, Sandalias silenciosas, Amuleto de la lanzadera        | A foe that falls far away or without seeing the character hides them from the rest          |
| Kagutsuchi | Las brasas      | Vincha de brasas, Armadura de ceniza, Botas de carbón, Amuleto de la brasa viva            | A foe that falls burning bursts into flames                                                 |
| Athena     | La lechuza      | Casco de la lechuza, Coraza de la guardiana, Sandalias de la estratega, Amuleto del olivo  | Standing still for a moment, a shield of light that lasts a few seconds and stops a blow    |
| Thor       | La tormenta     | Casco del trueno, Cota de la tormenta, Botas del gigante, Amuleto de las dos cabras        | A heavy blow and the last of a combo call a bolt of lightning                               |
| Pollux     | Los gemelos     | Vincha de los gemelos, Chaleco del luchador, Botas del luchador, Anillo del hermano        | A combo of four brings a twin of light that strikes along for a few seconds                 |
| Hermes     | El mensajero    | Sombrero alado, Capa del viajero, Sandalias del mensajero, Amuleto de la tortuga           | Rolling with a foe near leaves a copy that distracts                                        |
| Hephaestus | La fragua       | Vincha de la fragua, Delantal del herrero, Botas de hierro negro, Anillo del yunque        | With an enchanted weapon, blows let out sparks that hurt whoever is near                    |
| Hecate     | La encrucijada  | Corona de tres lunas, Túnica de la encrucijada, Zapatos de medianoche, Amuleto de la llave | After three different spells in a row, the fourth is free and stronger                      |
| Hades      | El inframundo   | Casco de sombras, Manto del inframundo, Botas del barquero, Amuleto de la granada          | Now and then a foe that falls gets up as a shadow and fights for the character for a while  |
| Cernunnos  | El bosque       | Cuernos del ciervo, Manto de hojas, Botas de musgo, Anillo de raíz                         | An animal that is called brings a cub that fights too                                       |
| Odin       | Los cuervos     | Sombrero del caminante, Manto de los cuervos, Botas del caminante, Amuleto del ojo perdido | Two ravens attack whoever is marked                                                         |
| Loki       | El engaño       | Vincha del embustero, Capa de mil caras, Zapatos sin huellas, Anillo de la risa            | Once in a while, a copy takes the wound that was coming                                     |
| Skadi      | El invierno     | Gorro de piel, Abrigo de nieve, Botas de nieve, Amuleto del copo                           | Hits slow, and a slowed foe that keeps being hit freezes                                    |
| Shu        | El cielo        | Pluma del cielo, Túnica del viento, Sandalias de nube, Anillo de la brisa                  | Pushes go much further, and a foe that hits a wall lets out a gust that hurts those near it |
| Poseidon   | La marea        | Corona de coral, Armadura de escamas, Botas de la marea, Amuleto del caballito de mar      | A blow to a soaked foe raises a wave, every few seconds                                     |
| Morrigan   | El cuervo negro | Vincha de plumas negras, Capa del cuervo, Botas de la bruma, Anillo del presagio           | A foe that falls poisoned passes its poison to those near it                                |
| Ogun       | El camino       | Casco del camino, Coraza del camino, Botas del camino, Anillo del camino                   | A blow that reaches two or more sends a wave ahead                                          |
| Pachamama  | La tierra       | Chullo de colores, Poncho de la tierra, Ojotas del sendero, Amuleto de la mazorca          | Blocking a blow raises stones around that hurt whoever is near                              |
| Illapa     | El relámpago    | Vincha del relámpago, Túnica brillante, Sandalias de la lluvia, Amuleto del granizo        | Lightning and echoes leap, and the last leap comes back to the first foe                    |
| Amaterasu  | El amanecer     | Diadema del amanecer, Manto del sol, Sandalias de la mañana, Amuleto del alba              | A foe that falls by light bursts into a flash that blinds the rest                          |

How the game does them:

- Pieces of the gods fall only from who stands out: a champion leaves one 20% of the time, and a boss or a foe with a
  name 40% (Sergio's decision, on 2026-12-30: any foe could leave one, almost one a floor, and three or more on one of every four from 76 on, and they came from too many sets).
  The character's own god is three times as likely as any other, and after eight pieces of other gods in a row the next is
  theirs. Only pieces still missing fall. Called foes and hordes leave none.
- A set with one piece is 20 times as likely as one not begun, and with two 10 times. With three it is as likely as a new one, so
  the fourth is as hard to find as the first (Sergio's decision; the numbers are proposed).
- With every one of them beaten from floor 10 to 69, simulated 600 times, a character finds 20 pieces of the gods where they
  found 55, of 8 sets where they were of 20. Half have a first whole set by floor 59 and their own god's by floor 64, once 36 and 38.
- Nobody buys a piece of a set, so at home they take no slot of the chest, whose first one has 24. In the bag they do. The two largest homes keep them in the Collection.
- Frozen by Skadi, held as gold by Midas and dancing by Oberon only work on foes that are not great, as anything that stops
  one does.
- Measured on floor 50 by a clumsy and by an average hand, 84 floors and 84 kings each, none changes how often either is
  won: 93 to 100% with a set and 99 to 100% without.
- Each power was compared with the same pieces without it, 48 floors and 48 hordes by an average hand, each god with a
  follower of their own on floor 20, 35 or 50. Kagutsuchi, Morrigan and Hephaestus change a horde the most. Those of Athena, Thor, Hermes,
  Pollux, Skadi, Shu, Ogun and Loki hardly acted and were raised. Athena's shield, lost at the first step, now stays six
  seconds: on floor 50, whoever fights only with weapons takes 0.9 wounds a floor instead of 1.5, and 1.1 with Loki.
- Sergio asked on 2026-12-29 for the quiet ones to be noticed in any fight. The same followers, before and after, by how often each
  acts on a floor and in a horde: Neith 0.6 and 0, now 2.4 and 4; Thor 0.8 and 0.9, now 1.9 and 5; Hermes 0.3 and 1.5, now 1.6 and
  4.3; Pollux 0.4 and 2.1, now 0.9 and 2.9; Skadi 0.9 and 0.1, now 4.3 and 32; Shu 0.4 and 0.7, now 4.9 and 20; Ogun 0.5 and 5, now
  1.4 and 18. A floor takes the same time within 2%. With weapons on floor 50 the hordes won go from 55 to 70% with Hermes and from
  52 to 72% with Pollux, and stay as they were with the rest.
- They do it by happening more often, with weaker lightning for Thor, and by showing more: a mark over who lost the character with Neith
  and embers on the character for each wound with the orc king.
- Illapa's comes back to the first foe for his followers and for whoever casts lightning or an echo, twice a floor and thirteen times a
  horde. The first measure read zero because it only counted chain lightning.
- The cub of Cernunnos stays forty seconds, and the shadow of Hades eighteen, one of every four foes that fall and can rise.

**By dragon.** Head, body and feet. A named dragon leaves one that is still missing each time it falls, so three
victories complete it. For Fafnir, the helm is the Helm of Fafnir that exists today (Sergio likes that it has a set of
its own). It stays mythic and keeps its power, and luck can still find it, so Fafnir only leaves it to who lacks it. With nothing
missing, a dragon leaves two more gems. "In the dark" is any room without a light of its own (`world/lit.ts`). Measured on
floor 50 by a clumsy and by an average hand, none changes how often a floor or a king is won.

| Dragon    | Pieces                            | Complete                                                         |
| --------- | --------------------------------- | ---------------------------------------------------------------- |
| Typhon    | Casco, Coraza y Botas de Tifón    | Blows burn                                                       |
| Leviathan | Casco, Coraza y Botas de Leviatán | Blows soak, and hurt more whoever is soaked                      |
| Lindorm   | Casco, Coraza y Botas de Lindorm  | Blows slow                                                       |
| Nidhogg   | Casco, Coraza y Botas de Nidhogg  | A foe hit in the dark loses sight of the character for a moment  |
| Ladon     | Casco, Coraza y Botas de Ladón    | The last blow of each chain brings up sprouts that hold the feet |
| Fafnir    | Yelmo, Coraza y Botas de Fafnir   | Now and then a charged attack breathes fire as the dragon does   |

**By king.** The crown, worn on the head, and a jewel. The two are the whole set, and the body and the feet stay free for
any other good piece. A king leaves the crown the first time it falls and the jewel in a later one. Which one comes is worked out from what the
character still has, wherever it is kept, so a piece lost for good falls again, and with nothing missing the king leaves two
more gems. Played by an average hand on floors 20 and 50, no set of a king changes how often a floor or a king is won.

Fighting only with weapons on floor 50, the lich, the toad, the wight and the wasp act many times a floor, and those that wait for
a wound or a charged attack once or twice. The wasp poisons at the third blow, no longer the fifth, the orc king gives 25% for each
wound and pushes foes further, and the lizardman's armor stops blows 60% stronger.

Those of the lizardman and of the rat were still the least noticed, so Sergio agreed to give them more on 2026-12-29. A blow the
lizardman's armor stops no longer knocks the character back, which happens twice a floor and five times a horde. The rat king's also
quickens swings, draws and shots, by 8% for each foe near and up to 40%: an average hand beats 60% of the hordes of floor 50 with it and
48% without, 60 of them each.

| King           | Pieces                                   | Complete                                                                         |
| -------------- | ---------------------------------------- | -------------------------------------------------------------------------------- |
| Goblin king    | Corona de lata, Anillo del tesoro        | More coins turn up                                                               |
| Lich           | Corona de huesos, Amuleto del liche      | Each foe that falls gives back some mana                                         |
| Rat king       | Corona mordida, Anillo de queso          | The more foes are near, the faster the character moves and attacks               |
| Slime king     | Corona gelatinosa, Anillo pegajoso       | A wound lets out a small slime that fights for the character                     |
| Wasp queen     | Corona de panal, Amuleto de miel         | Every third blow in a row poisons                                                |
| Toad king      | Corona de la laguna, Anillo de burbuja   | Rolling reaches further and hurts at the end                                     |
| Harpy queen    | Corona de plumas, Amuleto del chillido   | A wound lets out a screech that pushes everyone away                             |
| Triton king    | Corona de perlas, Anillo de caracola     | A charged attack throws a wave                                                   |
| Lizardman king | Corona del pantano, Amuleto de caparazón | Armor stops stronger blows, and those do not knock the character back            |
| Lamia queen    | Corona de la serpiente, Anillo enroscado | The last blow of each chain holds the foe in place                               |
| Orc king       | Corona de hierro, Amuleto del colmillo   | The more wounds the character has, the harder they hit and the further they push |
| Imp king       | Corona de llamas, Anillo de humo         | After a wound, the character comes out on the other side of the room             |
| Wight king     | Corona helada, Amuleto del invierno      | A cold around the character slows whoever comes near                             |
| Oni king       | Corona de cuernos, Amuleto del garrote   | A charged attack splits the ground ahead                                         |

### A third legendary piece of each kind

Sergio asked for more legendary pieces, on 2026-12-29. With one more, every kind has three legendary ones and one
mythic, with the trophies apart: 75 found by luck, 11 trophies and 25 mythic ones. The hammer, the sling and the
amulet are approved; the rest are proposed. As sets are a rarity of their own, no legendary piece has to become
mythic.

| Kind        | Piece                         | What it does                                                                                                                                  |
| ----------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Dagger      | Daga de Medea                 | Hits harder whoever is poisoned, burning or slowed                                                                                            |
| Short sword | Espada de Espartaco           | The more foes are around, the harder it hits                                                                                                  |
| Long sword  | Espada de Nuada               | The last blow of each chain dazzles whoever is around                                                                                         |
| Heavy sword | Joyosa                        | After it fells a foe, the next heavy blow costs no stamina for five seconds. If that one fells another, it goes on, as long as there are foes |
| Hammer      | Maza del Dagda                | Every third foe it fells heals a little                                                                                                       |
| Spear       | Lanza de Don Quijote          | A blow at a run hits harder the longer the run was                                                                                            |
| Trident     | Tridente de Tritón            | The last blow of each chain leaves a puddle that slows foes                                                                                   |
| Bow         | Arco de Robin Hood            | The second arrow in a row on the same foe splits the first and hits twice as hard                                                             |
| Sling       | Honda de Ayar Cachi           | The last stone of each chain opens a crack ahead, which hurts whoever is on it                                                                |
| Chakram     | Disco del Discóbolo           | The longer the throw is charged, the more foes it cuts                                                                                        |
| Cestus      | Puños de Enkidu               | A foe pushed into another one hurts it too                                                                                                    |
| Staff       | Bastón de Merlín              | After a great spell, the basic ones are free for some seconds                                                                                 |
| Scepter     | Cetro de Midas                | The last blow of each chain turns a foe into gold for a moment, and it leaves coins if it falls so                                            |
| Shield      | Escudo de Arturo              | After a timely block, the next blow is much stronger                                                                                          |
| Book        | Libro de las mil y una noches | When mana runs short, spells take stamina                                                                                                     |
| Orb         | Orbe de Morgana               | A spell goes through the first foe and carries on                                                                                             |
| Skull       | Calavera de cristal           | An ally is born with a shield that stops the first blow                                                                                       |
| Horn        | Cuerno de Oberón              | A blow of an ally sometimes makes the foe dance                                                                                               |
| Runestone   | Piedra de Rosetta             | The mark of a rune goes to a foe nearby too                                                                                                   |
| Mask        | Máscara de hierro             | Mana comes back faster while an illusion distracts a foe                                                                                      |
| Head        | Penacho de Moctezuma          | Without wounds, everything costs less stamina                                                                                                 |
| Body        | Cota de Beowulf               | Whoever wounds the character takes more from them for some seconds                                                                            |
| Feet        | Botas del gato con botas      | The second of two rolls in a row costs no stamina                                                                                             |
| Ring        | Anillo de Aladino             | The first potion of each floor is not spent                                                                                                   |
| Amulet      | Collar de Freya               | The first spell in each room costs nothing                                                                                                    |

How the game does three of them, since what they asked for did not fit as written:

- A wound is whole, so the club of the Dagda closes a third of one with every third foe felled while there is one: nine foes for a wound.
- A chakram already cuts everyone in its way, so a longer charge makes the disc of the Discobolus fly further and wider, and it reaches more.
- Only Odin leaves the mark of a rune, so with the Rosetta Stone the runes of anybody leave it, and it reaches one foe more.

## Carrying things

**Agreed**

- The character carries a **magic bag** that opens into a space of its own. The magic belongs to
  the bag, an object they carry, and never to the character.
- When the character falls, the bag drops and stays on that floor. The character can go back for it,
  and every day that passes other adventurers find it and take things.
- What they take stays in the world: an item can turn up for sale in the city.
- An adventurer who thinks well of the player gives back something taken from a lost bag.
- Crystals are small, like shards, so a bag holds many. They still have a limit, so sometimes money
  stays on the floor.
- Armor can be changed only with no enemies nearby.
- The chest at home fills up, and improving the home enlarges it. The library beside it only takes grimoires, one of
  each, and has a place for every one. The bank has no limit.
- The Collection at home keeps the pieces of sets, the ones with a name, the trophies and whatever is legendary or mythic, with
  no limit and no slot of the chest. It is a piece of furniture of its own, like the library, and only the two largest homes have
  it (Sergio's decision, on 2026-12-30). In the others those pieces stay in the chest, where only the ones of sets take no slot.

**Proposed**

- What is inside the bag weighs nothing and only takes up slots. Weight matters for what is worn.
- Gems stack in one slot, and each piece of equipment takes its own.
- Crystals have their own pouch in the bag, counted by the hundred. Small and large ones take the
  same room, so a full pouch is worth more on deeper floors.
- A dropped bag loses its crystals first and its items after, until nothing is left. Fewer
  adventurers reach deep floors, so a bag lasts longer there.
- Each dropped bag empties on its own, so falling again leaves the first one where it was.
- Money carried on an expedition goes in the bag too.
- A belt has four places shared by every potion, one place for each, so carrying mana or stamina is a
  choice against healing; any mix goes, four of a kind included. The return item has a place of its own.
  The status shows the places one by one, and frames every bottle of the chosen kind. The belt is worn, so
  it stays with the character when the bag drops.
- The shop and the merchants below buy potions back at the share they pay for anything used, so a belt
  full of the wrong ones always has a way out.
- A mana potion gives back half of the full mana, and cannot be started with the bar full. A stamina potion
  fills the bar and has no action spend stamina for 30 seconds, which the bar shows; a second one
  starts the time again and never adds up. Both take 1 second to drink, against 1.5 of the healing one, and
  a hit interrupts any of the three without spending it.
- The button that changes the item goes only through what the belt carries, in the same order always:
  healing, mana, stamina, return item. It goes back to healing when what was chosen runs out.
- The bank's unlimited storage is for money. Items go in the chest.
- The Guild makes the bags out of magic crystals, which is why it buys them. It gives a basic
  one to whoever registers, and sells larger ones:

| Bag    | Item slots | Crystals | Coins |
| ------ | ---------- | -------- | ----- |
| Basic  | 12         | 200      | Free  |
| Good   | 18         | 400      | 1,000 |
| Fine   | 24         | 700      | 4,000 |
| Master | 32         | 1,200    | 7,500 |

- Opening the inventory pauses the game.

### What falls on the floor

**Agreed**

- Small loot (crystals and gems) falls to the floor. The glow brings it, and until the glow joins, walking over it
  takes it. Money goes straight in the bag. What does not fit stays on the floor.
- Equipment stays on the floor until the character picks it up.
- Legendary pieces and anything above, mythic and set included, stand in a column of light with a color for each
  rank, seen across the room and over the dark.
- A button puts on what was just picked up, until the character moves. Armor still asks for no foe awake.
- No option leaves out what is below a rarity.

**Proposed**

- Equipment and grimoires take the button that talks and opens. The closest
  one goes first, the prompt names it with its rank, and walking never takes anything. That button rolls with a foe awake.
- What falls where nobody can walk lands on the closest ground.
- The button that puts a piece on is the one that changes the item of the belt. The piece goes to the hand that holds its
  kind, or else a weapon to the right one and a shield or an object to the left. What comes off goes in the bag.
- With a full bag the piece can still be put on from the floor, and what comes off stays there.
- The offer ends with the first step. A direction still held from walking up to the piece gives it 40 pixels.
- The columns are gold for legendary, red for mythic, copper for a trophy and green for a set, with one to three threads of
  light so the color is not the only sign. They dim while a foe is awake, go under every warning, and keep still with less motion.
- Whatever else waits gives a small glint over the dark.
- What stays on a floor is lost with the trip. Coming to another floor tells how many great finds stayed on the last one,
  the stone tells it as it starts, and the way out of floor 1 waits once for them. Ordinary pieces are never told.

### The glow that gathers

**Agreed**

- A small golden glow circles the character below. When crystals or gems fall it shoots out to them,
  also in the middle of a fight, takes them leaving a trail, and comes back, so the player keeps
  attacking. If the character leaves the room first, it takes what is left and catches up.
- It brings small loot and never equipment, of any rank. Walking over small loot still picks it up.
- With no room in the bag it goes there, blinks red and comes back without it, and the player is
  told once in each room. Full slots and a full pouch are told apart, because they are solved
  differently, and it goes back for whatever fits once there is room.

**Proposed**

- It comes out of the fire of the first camp, on floor 3, with a window that explains it. A playthrough
  already past that floor has it from the start of its next trip.
- It works in the whole dungeon, cities and quiet rooms included, and stays out of the town.
- What takes a decision stays with the character: opening a chest, taking back a lost bag, the item of a
  grave and what a god wants stolen. The glow brings the gems that come out of a chest once it is open.
- What the character leaves on the floor on purpose stays there, also after saving and going on.
- With the glow, a crystal beside the stairs no longer stops the character from taking them, because
  the glow brings it along.
- After a fall it takes nothing more, and what is on the floor stays there.
- It is drawn over the dark without lighting the room, and under every warning of an attack. With less
  motion it rests beside the character, leaves no trail and turns red without blinking.

## The city

### The town

**Agreed**

- The character's home opens onto the street, and the dungeon is entered from the town. The home has
  no stairs to it.
- The town is composed from a tilesheet of its own, like the dungeon and the home.
- It fills its whole map like one big room. The top side is a mountain, with the dungeon's entrance
  in it, and the other three sides are the town's stone wall.

**Proposed**

- A small town on a single map, larger than the screen, which follows the character. An old paved
  forecourt and the main square lie in front of the dungeon's entrance, with the Guild beside it. The
  smith, the shop, the church, the bank, the character's home and other houses
  are around them.
- It has no foes. The character keeps their weapon away, except in the yard of their home, and can
  walk, run and roll.
- Neighbors and adventurers walk its streets and say something when spoken to.
- Coming back to the town makes a trip safe: its crystals are kept and the game is saved.

### A town that changes

**Agreed**

- It is a town of adventurers: it has no children and no school.
- A house nobody used becomes an inn for adventurers, in four stages: closed with boards, under repair, open, and
  full of light with a sign and people at the door. It grows with each adventurer the character brings home safe,
  and it is only seen: it has no menu of its own.
- Some days there is a feast in the square, told some days ahead. What it has depends on the favors done, since
  whoever was helped brings something. It gives a small thing, and missing it is nothing to regret.
- Somebody asks for a few plain things of one kind, found below one at a time. The whole set stays in sight in the
  town. They take no place in the bag and never fall in place of equipment.
- Neighbors comment how things were done: without a wound, at the last moment, with help or very fast. A few lines
  each, in their own voice, said once.
- After a fall some people, not all, have something to say about it, with an icon over their head that is not the one of
  whoever has a request.
- Somebody helped below opens a place in a house that stood empty, some days later. Each has one small use of its own
  and nothing to look after.

**Proposed**

- The inn is under repair with 1 adventurer brought home, open with 3 and full of light with 6. Berta runs it.
- The first feast is on day 12, with another every 16 days, and the board of the street tells it 4 days ahead. The
  character eats once, for a potion, or 60 coins when the belt has no room for it.
- The sets are four bells for Flora, four plates for Ramona and four lamps for Ulises, asked for in that order from
  floor 3 on and 5 days apart. Each thing waits on one of the last floors reached. A whole set pays half a trip and
  4 points of reputation. They are apart from the three requests that can be under way.
- Neighbors comment only the fall of a boss or a foe with a name, for 2 days and two of them for each fight. Very
  fast is under 20 seconds.
- After a fall three people at most speak: up to two about what beat the character, with advice that is true in the rules or a
  piece of story, and another with something of their own. The icon is round, blue and with a heart. It goes away once heard or
  after 3 days, and none of the last 30 things said comes back. Nobody gives anything, so falling is never worth it.
- There are two places, one for each house that stood empty, and both come from requests that already existed. They open
  3 days after. The doors are shut on the day of a feast and while a request has whoever runs them somewhere else.
- Teo, once found and told of, opens a kitchen, and nobody asks for him again. It has one dish a day, of eight, that treats
  one wound for half the price of a healing potion. The bed at home still treats them all for free, at the cost of a day.
- Ulises, once taken to his floor, opens a barber's. The character changes their hairstyle, the color of their hair and their
  beard there, for free. The rest of the look is still chosen once, when the character is made.

### The Guild

**Agreed**

- It stands by the dungeon entrance and controls it: jobs match the character's level, access to
  floors depends on it, and it buys the crystals.

**Proposed**

- Crystal prices ignore reputation and basic jobs are always available, so a player with a bad
  reputation can recover.

### The church and the jobs

**Proposed**

- After a fall, the character wakes up in the church, before the statue, one day later and with their wounds treated.
  The bill of the Guild and what is lost are the same wherever they fell.
- The adventurers who go to pray do it in front of the statue, each to their own god.
- The Guild registers a new character at its counter, and gives them the basic bag, two potions and a
  first job, already accepted, that floors 1 to 3 are enough for. Until then the dungeon is closed to
  them, and nothing else in the city is.
- The altar at the feet of the statue gives two healing potions, or as many as fit, to a registered character who has none and
  cannot pay for one with their coins, savings and unsold crystals. It gives them again whenever that
  is so.
- The Guild's board has three jobs each day, decided by the seed and the day: hunt a species, bring
  crystals out, or reach a floor. They fit the deepest floor reached, and one is always basic. A job
  to contain an outbreak is added to them.
- The character takes one at a time and hands it in at the counter before its last day. A missed one
  lowers reputation, and so does giving one up, by less.
- The board in the street, beside the door of the Guild, tells what happens today, and nothing on it is
  accepted there: the wanderer the day before and on its day, the outbreaks and rare foes of the floors
  reached, and who in the town asks for help and what for. The job against an outbreak stays at the counter,
  and a request is accepted by talking to whoever asks. The board inside is only for hiring companions.
- A sign over that board shows while it says something the character has not read, and its papers are as many
  as its notices, up to four. Reading a notice makes a rare foe wait, as hearing of it does.

### Reputation

**Agreed**

- It belongs to the player. Completing jobs and leveling up raise it; failing jobs lowers it.
- Shops charge an item's real price plus a surcharge that shrinks as reputation grows. A bad
  reputation means poor goods at high prices, and a better one gradually unlocks better goods.

**Proposed**

| Reputation | From | Price of an item worth 100 | Best goods offered |
| ---------- | ---- | -------------------------- | ------------------ |
| Bad        | 0    | 160                        | Common             |
| Neutral    | 20   | 130                        | Uncommon           |
| Good       | 60   | 110                        | Rare               |
| Excellent  | 85   | 100                        | Epic               |

- A new character starts at 30. The prices in this document are those of a neutral reputation.

### Shops and the bank

**Agreed**

- Shops buy and sell. Nobody takes commissions. The smith of the town forges the Fang of Tiamat into another kind of weapon.
- Every counter, in town and below, is a set of cards: whoever attends and the coins there are, a vertical bar
  of options, what the option in sight has, and the detail of what the pointer is on. Things to look at go in
  slots with icons, as in the bag. Payments, savings, loans, jobs and homes stay as
  lines, since they are names and numbers, and paint keeps its colors beside the character.
- An option with a single thing in it by nature, such as selling the crystals or the next bag, is done from the
  bar without going inside.
- Several things are sold together: each press marks one, a button adds up the total, and a question names them
  before they are gone. Each one pays what it pays alone. What is worn is never listed, and mythic and set
  pieces show a padlock, say why and take no mark.
- The bank keeps money safe, buys items without selling any, and gives loans for buying items.

**Proposed**

- Celina, who made armor, and Anselmo, who made jewelry, are neighbors with requests and tales of their own. Their
  workshop is a closed house, free for one of the places somebody brings to the town.
- Each day the smith has four pieces for sale, and the shop two accessories and its grimoires.

### Other adventurers

**Agreed**

- They do not compete with the player or affect progress. They are members of the same Guild who
  share outbreak warnings and may offer missions as reputation grows.
- There are more of them than the ones in the streets. They come and go through the Guild, the floor
  cities and the safe zones, each where their own day takes them.
- Each has a story of their own.

**Proposed**

- Each one worships a god of their own, and can be met praying in the church.
- A story has three or four meetings. The depth the character has reached and the days that have passed open
  each one, so they are found along the way and never announced as a list.
- One of them does not come back. Whoever finds them in time can save them with a potion, and otherwise finds
  what is left of them. Either ending stays for the rest of the playthrough.
- They go down on their own, and the character comes across them. A floor walked for the first time in a day
  rolls once: 6 in 100 somebody hurt, 7 a fight, 14 something left behind, so never two on a floor. Four days pass
  between two hurt, two between fights and one between traces. Floors with a mission, an outbreak, a wanderer, a king,
  a boss, a safe zone or whoever did not come back have none. They never open a chest nor empty a room.
- **Traces**: a cold fire, a bundle or a signed note. Only somebody known is named by what is not signed. Whoever
  wrote the note mentions it in town.
- **A fight**: they fight on their own in a room of common foes, with 1.8 times the life of a companion. The
  character can help or go on, and nothing is lost by going on. Whoever was helped says thanks, trusts the character as
  after a trip and speaks of it later; the reputation goes up by 1. What they bring down is theirs: it leaves no
  crystal nor pieces, teaches nothing and counts for no job. What the character brings down pays as always.
- **Hurt**: they wait by a lamp and ask to be taken home. They follow like a neighbor who is taken to a floor, and do not
  fight. The three ways out are to climb, a return stone and the trip a safe zone or a city sells. The Guild pays what it
  charges for a rescue from the floor they were found on, or from the one the trip was bought on when that is up to five
  floors deeper, so the fare always leaves something. The reputation goes up by 3.
- Nobody dies for a mistake. Hurt again, they kneel and can be helped up; if nobody does, if the character falls or
  if they are left for another day, the Guild carries them home, for no pay and no loss of reputation.

### Requests

**Agreed**

- Neighbors and adventurers ask the character for things, and each one has their own reasons. A sign over
  their head shows who has something to ask.
- An adventurer who asks for help may come along to see it done.
- A neighbor may ask to be taken to a floor, and has to get there safe.

**Proposed**

- One person asks each day, and sometimes two or three. Up to three requests can be under way, with no last
  day, apart from the job of the Guild. Refusing or giving up costs nothing.
- They ask to beat a foe with a name, hunt a few of one kind, find something lost, find somebody who is late, or take
  something to somebody below. Each person has three of their own, in their own words. They pay from 0.2 to
  0.33 of a trip to their floor, and 3 points of reputation.
- In a hunt every foe of the kind counts one, on any floor, once the request is taken. Called foes and hordes count
  none. A small line tells the progress.
- A foe people ask about has a title of its own kind, about its place or the harm it does, and never about
  beating the character.
- An adventurer who comes along is a guest: free, without a share of the crystals, in one of the two places of
  the companions. With both taken the request can still be done.
- From floor 3, a neighbor may ask to be taken as far as two floors below the deepest one reached. They do not
  fight, take no place, and pay 0.9 of a trip on arriving. Going home or falling ends it without paying, and
  letting the Guild carry them home costs 2 points of reputation.

### Hired companions

**Agreed**

- The character can hire other adventurers at the Guild and go down with them, two at most.
- They are hired at the notice board of the Guild. Whoever is hired waits beside the entrance of the dungeon, and
  goes in with the character.
- Summoned allies take none of their places, so a character who summons can hire too.
- Now and then they say something in a speech bubble on the map, which never stops the game.
- The people of the town ask for help. At least one of them always has something to ask, and sometimes an
  adventurer comes along for it without charging. A monster somebody asks about always has a name.
- Neighbors who are not adventurers may ask to be taken to a floor, at most two below the deepest one reached.
  They follow the character and never fight, so they are a burden, and they pay more than other requests.
- Noa can be hired too, once beaten and back in the town.

**Proposed**

- A board at the Guild offers three or four of its adventurers each day, with their level, god, way of fighting
  and price. Whoever is away, hurt or lost is not on it, and one at most of those who bring the news is. It opens
  after the first trip, and good reputation opens the second place.
- A contract lasts one trip, also when the trip is saved and goes on another day. It costs 0.13 of an expedition
  in advance and 15% of the value of the crystals for each companion, so company makes a trip safer and pays less
  than going alone.
- Trips together bring trust, at 2, 5 and 10 of them. It lowers the advance to 0.10, makes openings longer and
  changes what they say.
- Each one fights in one of six ways (guard, archer, heavy, quick, mage and caller), with gear of their own that
  the character cannot change. Their level follows the deepest floor the character has reached.
- They follow the rules of summoned allies: they walk along through doors and stairs, never block the way, and
  the character's blows do not hurt them. They go for the foe the character attacks, without a button of their
  own. Three seconds after the last hit of the character, or of an ally of their spells, they only defend
  themselves, without counting the time a blow, a bow or a chant takes to prepare. They never use the character's
  potions.
- Each one has a signature move that leaves a foe open for a moment. The character's next blow on it is a team
  blow, with 75% more power, and 30% more on a boss.
- What they bring down gives less experience than what the character does, and the last blow on a boss is always
  the character's. Each companion in the room gives a boss 40% more life.
- Companions have two places of their own, apart from the allies of the spells.
- One out of life goes down on one knee for 20 seconds. The character can help them up once a trip by holding a
  button beside them. Otherwise the Guild takes them home, where they rest for two days, in both modes. When the
  character falls, the trip ends for everyone.
- They speak now and then in a bubble, in words of their own, which leaves foes, signs and dangers in sight.
- A hired companion also warns, in words of their own, that a piece of armor or a weapon is about to break and that one
  potion is left. Only with no awake foe in the room, at least a minute after the last warning, and once for each piece.
  The potion is told when the belt goes down to one, never to whoever set out with one. Who goes alone sees only the
  marks on the screen, and a neighbor who is being taken to a floor says nothing.
- Noa's name is on the board every day from their return, below the others and under the same rules: price, trust,
  share, level and places. Nothing announces it before; Noa tells the character on one of the visits in the square.
- Noa fights with the weapon of the character's god, in chains of three hits, and their move is the turn of the
  last part of the fight at the door, which hits every foe close by and opens one. They are as strong as the
  others, never stronger.
- While hired, Noa leaves their place in the square. After a fall below they rest there for two days.
- Noa has words of their own for the fires, the cities and the floor of the last door.

## Cheats

**Agreed**

- A sequence on the title screen unlocks a menu of cheats, from then on in the pause menu: up, up, down,
  down, left, right, left, right, B, A. A gamepad ends it with its right and lower buttons, and a touch
  screen takes swipes and two taps.
- Going to any floor, coins, crystals and gems, filling in the bestiary, attributes and level, changing god, learning any spell, making equipment, endless
  life, endless stamina, endless mana and only rare foes mark the playthrough for good. Hardcore does not allow them.
- The menu goes in groups, by what each cheat changes: character, magic, equipment, dungeon and looks. A new
  cheat goes in the group it belongs to, never at the end of a list.
- Learning a spell is the library with every book in it, whatever the god or the level, with no price and no wait,
  and at any level from 1 to 99.
- Coins and crystals come by the thousand, the ten thousand or the hundred thousand, in a window that says how
  many there are and stays open to give more.
- Gems come by one, ten or a hundred in that same window, and go to the bag.
- Filling in the bestiary writes every kind with all it is and where to hit it, on every floor, with no limit.
  A kind added to the game later, like Tiamat, joins by itself. The dungeon has no end, so the veterans go 75
  floors below the deepest one reached. Rivals come and go, so they stay out. It opens the bestiary to be read.
- A window that teaches a spell or makes a piece starts on what it is for.
- Equipment is made to measure, with the properties of any piece, or with a name, through what the dungeon uses, so
  the game itself could have made any of it. The lists come from the data: a new piece, kind or rarity shows
  up by itself. It goes to the bag, and a full bag takes nothing.
- A piece with a name the playthrough already has is not made again; one sold or lost is. A boss keeps its trophy
  while the character has one.
- Giant heads and Game Boy colors only change how the game looks, and mark nothing.

## Economy

**Proposed**

Prices are balanced in **expeditions**: what a typical trip earns at the player's current depth.
Coins are worked out from that, so the balance holds however deep the player goes.

### Income

| Source     | Share of income                     | Character                              |
| ---------- | ----------------------------------- | -------------------------------------- |
| Equipment  | From 35% to 50% deeper than floor 9 | Uneven: a rare find can pay for a week |
| Crystals   | Most of the rest                    | Steady, at a fixed price               |
| Guild jobs | From 5% to 10%                      | Known in advance, with a deadline      |

- The shares are those that the scripted players measure.
- An expedition is 75 coins on floor 1. It grows with depth, faster down to floor 15.
- The Guild pays 10 coins for each point of a crystal.
- A shop pays 25% to 35% of an item's real price depending on reputation, and only buys what it
  trades in. The bank pays 20% for anything.

### Costs

What follows the depth is priced in expeditions of the deepest floor reached:

| Cost                     | In expeditions                     |
| ------------------------ | ---------------------------------- |
| Healing potion           | 0.07, and never less than 25 coins |
| Mana potion              | 0.05, and never less than 20 coins |
| Stamina potion           | 0.04, and never less than 15 coins |
| Offering in a floor city | 0.1                                |
| Paid trip down           | 0.25                               |
| Paid trip home           | 0.3                                |
| Rescue after falling     | 0.5                                |

What has a price of its own is in coins:

| Cost                  | Coins     |
| --------------------- | --------- |
| Return item           | 40        |
| Steel body armor      | 4,000     |
| Steel long sword      | 4,000     |
| Orichalcum long sword | 12,000    |
| Orichalcum body armor | 14,000    |
| Cottage               | 7,000     |
| House                 | 83,000    |
| Large house           | 330,000   |
| Mansion               | 1,300,000 |

- The homes cost about 10, 25, 50 and 100 expeditions to floors 5, 15, 30 and 60.
- Repairs cost more for better materials, rarities and levels. Upkeep takes about a third of what the
  first trip earns, and from 8% to 20% once the character is established.
- Whoever lacks a sword, armor or shield can take a used starting one from the smith for free.
- A piece made to order takes the worn one in for part of the price.
- The home has no rent or upkeep.

### Loans

**Agreed**

- A missed payment lowers reputation, and the Guild keeps half of the player's crystal income until
  they catch up. After three in a row, the bank takes back the equipment the loan paid for.
- The bank never takes the home, and a player in debt can always keep playing and paying.

**Proposed**

- The bank lends up to five expeditions' worth for equipment, and up to half the price of a home
  improvement. Good reputation raises them to nine expeditions and 70%.
- A loan is paid in weekly installments, for up to 30 weeks, and costs 20% more in total.

## The base

**Agreed**

- It starts very simple and grows through several stages up to a mansion.
- It serves to rest, store things, pray to the god's statue and practice. It has no employees.

**Proposed**

- **Rest**: a better home gives a temporary stamina and mana bonus at the start of an expedition.
- **Chest**: more storage, from 24 slots to 120.
- **Collection**: a showcase in the large house and the mansion, which fills up as pieces come. What belongs there goes by itself when it is stored in
  the chest, however full it is. Its window has each set begun with a place for every piece, an empty one in the shape of what
  is missing, and then the pieces with a name, the trophies, the mythic and the legendary ones, each in one place only. The ones
  of the bag are among them, faded and with the mark of the books that can be stored. Taking a piece out needs room in the bag, and nothing takes them all out at once.
  Moving to a large house puts what the chest had of it in its place, with nothing to do.
- **Statue**: applies pending experience, and offers a blessing for the next expedition. A better
  statue offers more and stronger ones.
- **Yard**: a dummy for testing weapons and spells, from the cottage on.
- Stages: borrowed room, cottage, house, large house, mansion.
- **Rooms**: a home gets more of them as it grows. The entrance has the door to the street and the statue, and
  every other room is one opening away from it. They work as the rooms of the dungeon do: walking through an
  opening moves the view, and a window wider than a room shows the ones beside it.

  | Stage                     | Entrance                      | Left          | Right | Back     |
  | ------------------------- | ----------------------------- | ------------- | ----- | -------- |
  | Borrowed room and cottage | Everything                    |               |       |          |
  | House                     | Statue and bookcase           | Bed and chest |       |          |
  | Large house               | Statue, bookcase and showcase | Bed           | Chest |          |
  | Mansion                   | Statue and showcase           | Bed           | Chest | Bookcase |
  - What is tall stands against the far wall, so nothing hides the character.
  - The character always wakes up beside the bed, and the arrow leads through the openings.

## Time

**Agreed**

- In town it is day in the browser's light mode and night in its dark mode. At night its lamps light what
  is around them. The clock of the days does not change the sky.
- Days pass while playing. They drive deadlines, loan payments and outbreaks.

**Proposed**

- A day lasts 24 minutes, one for each hour. Time stops in menus and while the game is closed, and
  sleeping moves to the next day.

## Death

**Agreed**

The mode is chosen when a playthrough starts.

|          | Normal                                                      | Hardcore             |
| -------- | ----------------------------------------------------------- | -------------------- |
| On death | The Guild rescues the character, who wakes up in the church | The playthrough ends |
| Lost     | The bag, until it is recovered, and pending experience      | Everything           |
| Kept     | Worn equipment, applied attributes, base and bank           | Nothing              |
| Cost     | Time and a rescue fee                                       | –                    |

**Proposed**

- An unaffordable rescue fee becomes debt.
- The rescue takes one day, so there is time to go back for the bag.
- The game saves by itself, at home and on reaching the town, and offers no earlier saves to load.
- Three games fit side by side, each with its own character, dungeon, mode and cheats. A new one takes
  the first free place, and replacing or deleting one is always asked about first.
- The options have two aids, off at first and kept with the options, never in a game. With **longer warnings**, every
  foe holds its attack half a second more once its aim is settled, and its marks on the floor wait with it. With
  **fires that heal everything**, a rest at a camp treats every wound and mends the same as ever. Nothing is lost by
  using them and nothing in the game mentions it.
- The same window has the size of the texts and the color of the warnings. The size is only for what is read while
  playing, about 1.4 times larger: letters a quarter larger in the windows overflow more than a third of them,
  since they are laid out to fill the smallest screens. The color is the usual one of each warning, or blue or white for
  all of them, pale while a hit is coming and strong right before it lands.
- From the options of the title, a game goes to a JSON file and comes back from one, into the place the player
  chooses. A file is read with
  the same validation as a save and opened once before it replaces anything, and editing it is fine.
- Every copy of a hardcore game shares its one life: once the character dies, no copy opens in that
  browser, whether it was made before or brought in after. Another device cannot know, which is accepted.
- The browser is asked to keep the games for good once there is one worth keeping.
- A new playthrough on the same seed can hold the grave of a hardcore character, with one of
  their items.

### The memorial

**Agreed**

- A wall in the church remembers every hardcore character who died in this browser.

**Proposed**

- Each one shows their looks, god, level, the floor they reached, the days they lived and what defeated them.
- It outlives the playthrough: replacing or deleting a game leaves it as it is, and it can be read from any
  of the three games.

## Story

**Agreed**

- The story is heard in fragments, little by little, on the way down.
- Something happens on floor 75 that gives the game an ending.
- After it, the endless Abyss opens as the postgame.
- The story is about **the one who went before**: an adventurer who reached deeper than anyone, years
  ago, and never came back. They are alive on floor 75, guarding the door to the Abyss, and fight
  the player to keep it shut. Beating them opens it.
- The dungeon is itself a gigantic, ancient monster. The monsters inside are like its antibodies,
  defending it from invaders, and a crystal is the heart of one of them.
- It is alive without being biological: a being of stone, crystal and magic, never of flesh.
- The Guild is not a villain.
- The one who went before learned this from the crystals, and keeps the door shut because of it.
- Gods are worshipped through statues because that is how people worship gods. There is no mystery
  behind it.

**Proposed**

- Fragments follow depth rather than strata, so they make sense in any order the seed picks:

| Floors | What the player finds                                 | Who they seem to be       |
| ------ | ----------------------------------------------------- | ------------------------- |
| 1–15   | Stories in the city, a name carved in the first camps | A legend                  |
| 16–30  | Practical notes: warnings, tricks, jokes              | A good adventurer         |
| 31–45  | People in the floor cities who knew them              | A person, with friends    |
| 46–60  | Notes that grow short and worried                     | Someone who saw something |
| 61–75  | Barricades facing down, and requests to turn back     | Someone protecting others |

- They worshipped the same god as the player, so the last fight is against someone who mastered the
  same style.
- They fight by the player's own rules: stamina, wounds, armor that wears, combos and spells.
- The dungeon sleeps. Adventurers near the surface barely bother it, and going past the door risks
  waking it, with the city standing on top.
- What the player learns explains rules they already know:

| Rule                                   | Why                                                 |
| -------------------------------------- | --------------------------------------------------- |
| Monsters return on every trip          | It makes new defenders                              |
| Stronger monsters have larger crystals | A stronger defender needs a larger heart            |
| Deeper floors are more dangerous       | It protects what matters most                       |
| Each stratum is so different           | Each one is a dream of the sleeping dungeon         |
| Outbreaks                              | It stirs in its sleep                               |
| Safe zones and floor cities            | Places where it sleeps so deeply that nothing forms |
| Some monsters carry weapons            | It dreams of the adventurers who came in            |
| The Abyss has no bottom                | It never stopped growing                            |

- The world shows it before anyone says it: veins of crystal that light up and fade slowly, all together,
  a low hum on deep floors, and stone that seems to have been shaped on purpose.
- The crystal is only light. It barely shows on the first floors and is brightest from floor 50 on, every room in
  the dark has some, and with reduced motion it stays steady. Its lilac belongs to no warning of an attack, and it is
  drawn as part of the wall, so nobody takes it for something to pick up.
- The Guild suspects the truth without being sure. Its ranks and floor limits exist to keep people
  safe and to disturb the dungeon as little as possible, and it tells the player what it knows once
  they have earned that trust.
- Opening the door has a visible effect: outbreaks become more frequent and reach any floor.
- Their name is Noa. When beaten they yield instead of dying, hand over a mythic weapon the
  character does not have, or another mythic piece once they have them all, and return to the city,
  where they can be visited.

## The first half hour

**Proposed**

The game teaches by doing, with short prompts and no separate tutorial.

| Minute | What happens                                                | What it teaches                 |
| ------ | ----------------------------------------------------------- | ------------------------------- |
| 0      | The player looks at the gods on one screen and chooses one  | Choosing a god                  |
| 3      | The Guild registers the character                           | Jobs                            |
| 5      | Floor 1: a few enemies in each room                         | Attack, dodge, block, stamina   |
| 12     | Floors 2 and 3, with the first chest and the first camp     | Loot, wounds, resting, the glow |
| 20     | The bag and the wounds suggest going back                   | Deciding when to return         |
| 22     | Crystals are sold and the job is paid                       | Money, reputation               |
| 25     | In the borrowed room, the statue applies the experience     | Attributes and their letters    |
| 28     | Going down again, clearly stronger, with a shortcut to open | The loop of the whole game      |

- The Guild lends the first room. The character starts with leather armor, gets the first weapon
  from their god, and the basic bag and two potions from the Guild.
- Other systems appear when they become useful: the bank when something costs more than the player has, outbreaks after a few days, the level-up mission
  when its conditions are met.
- Hardcore mode offers to skip the prompts.

## Technical direction

**Proposed**

- An app of its own, with a deterministic engine separate from rendering, so scripted players
  run many expeditions to balance combat, loot and the economy.
- Separate random streams for floors, loot, outbreaks and wanderers.
- The RPG engine in [ADR-202](../adr/ADR-202-rpg-engine-editor-and-player.md) targets hand-made
  maps and events, so this game does not build on it.

## Open questions

- The game's name.
- How portraits of the people are made.

## Set aside

- Changing the buttons.
- A showcase at home for trophies and weapons.
- Noa helping the player in outbreaks on their own. They only talk about them, unless hired for that trip.
- A guild management tycoon, as a separate game that could share this world.
