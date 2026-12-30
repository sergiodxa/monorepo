---
title: Companions
aliases:
  - Companion
  - Hiring
  - Company
icon: /images/items/shield-iron.png
---

You do not have to go down alone. The other adventurers of [[The Guild]] can come with you, for one trip at a time.

## How to hire

The notice board on the wall of the Guild, in town, opens after your first trip. Every morning it has {{companions.BOARD.least}} or {{companions.BOARD.most}} names, each with their level, their god, how they fight and their price.

- There is room for one at first. A second place opens when your [[Reputation]] is good.
- The people of the news, [[people/ragnar|Ragnar]], [[people/ingrid|Ingrid]] and [[people/fermin|Fermín]], are never on the board more than one at a time.
- Whoever you hire waits for you beside the entrance of the dungeon and goes in with you.
- If you change your mind before going down, let them go at the board and you get your coins back.

## Hiring in a city

The [[Cities]] of the dungeon have a board of their own, at the right of the door of the Guild, with other names. Whoever you hire there starts walking with you right then, so there is no going back on it. The advance costs more the further down you are: {{percent companions.PAY.below}} more for every {{world.DEPTHS.stratum}} floors.

## What it costs

You pay an advance, and each companion keeps {{percent companions.PAY.share}} of what the [[Crystals]] of the trip are worth. A trip with company is safer and pays less than one alone.

The advance is a share of what a normal trip to your deepest floor earns: see [[Prices by floor]]. It goes down as they trust you.

| Trust                    | Trips together               | Advance                              |
| ------------------------ | ---------------------------- | ------------------------------------ |
| {{name company.trust.0}} | 0                            | {{percent companions.PAY.advance.0}} |
| {{name company.trust.1}} | {{companions.TRUST.trips.0}} | {{percent companions.PAY.advance.1}} |
| {{name company.trust.2}} | {{companions.TRUST.trips.1}} | {{percent companions.PAY.advance.2}} |
| {{name company.trust.3}} | {{companions.TRUST.trips.2}} | {{percent companions.PAY.advance.3}} |

A trip counts when you both come home from it, after {{companions.TRUST.floors}} floors at least, or after beating a boss or finishing a mission.

## How they fight

They follow you through doors and stairs, never block your way, and your blows do not hurt them. They go for the enemy you attack, and only defend themselves {{companions.JOINS.grace}} seconds after your last hit, or the last one of an ally your spells called. Charging a blow, drawing a bow or chanting a spell does not count as stopping. Their level follows the deepest floor you have reached, and their gear is their own. They never touch your potions.

| Way                               | What they do                       |
| --------------------------------- | ---------------------------------- |
| {{name company.ways.guard.name}}  | {{name company.ways.guard.about}}  |
| {{name company.ways.archer.name}} | {{name company.ways.archer.about}} |
| {{name company.ways.heavy.name}}  | {{name company.ways.heavy.about}}  |
| {{name company.ways.quick.name}}  | {{name company.ways.quick.about}}  |
| {{name company.ways.mage.name}}   | {{name company.ways.mage.about}}   |
| {{name company.ways.caller.name}} | {{name company.ways.caller.about}} |

The page of each one, in [[People of the town]], says how they fight. The [[Allies]] of your spells are apart: they take no place from your companions.

<spoiler title="For whoever has finished the story">

One more paper joins the board, every morning, below the others: the one of [[people/noa|Noa]], who fights in a way of their own.

</spoiler>

## What they warn you of

When no enemy is awake in the room, a companion tells you that:

- A piece of your armor, your shield or your weapon is about to break: {{percent fight.WORN_FROM}} of its condition or less.
- You have one potion left, if you set out with more.

They say it once for each thing, and leave at least {{companions.WARNINGS.every}} seconds between one warning and the next.

## Openings and team blows

Each companion has a move of their own, and uses it every {{companions.SIGNATURE.waits.from}} to {{companions.SIGNATURE.waits.to}} seconds of a fight. It leaves the enemy open, with marks around it, for {{companions.OPENING.lasts.0}} seconds, or up to {{companions.OPENING.lasts.3}} with somebody who trusts you.

Hit it before the marks go and you land a **team blow**, with {{gain companions.TEAM_BLOW.power}} more power and {{gain companions.TEAM_BLOW.boss}} on a boss. The opening of a boss is shorter. Only your hit closes it, so do not hurry: a strong one is worth more than the first one.

## When one of them falls

A companion out of life goes down on one knee, with a red sign over their head that empties. Get close and hold the button you talk with for {{companions.KNEELING.helps}} seconds. They stand up with {{percent companions.KNEELING.life}} of their life.

- They hold on for {{companions.KNEELING.lasts}} seconds, and can be helped once on each trip.
- After that, the Guild takes them home. They rest for {{companions.BOARD.rests}} days, and you go on without them.
- Their life comes back a little at a time when there is no fight.
- If you [[Falling|fall]], the trip ends for everyone.

## Bosses

Each companion in the room gives a boss {{percent companions.BOSS_LIFE}} more life. The last blow is always yours.

## How long it lasts

A contract is for one trip and ends when you are back in town. A trip you save keeps them, with the life they had.

## Who comes for free

Some adventurers want to be there when you do what they asked of you. They come as guests: no advance, no share of the crystals. They take one of the two places, whatever your reputation, and if both are taken you can still do it without them. See [[Jobs and favors]].
