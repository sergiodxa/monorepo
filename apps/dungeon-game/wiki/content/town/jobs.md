---
title: Jobs and favors
aliases:
  - Job
  - Jobs
  - Board
  - Favor
  - Favors
icon: /images/items/coin.png
---

The board of [[The Guild]] pays you for things you would do below anyway, and it is the surest way to earn the trust of the town. Take a job before each trip.

## How they work

- The board changes every day.
- You can have one at a time, favors and outbreaks included.
- It only counts what you do after you take it.
- You have to hand it in at the Guild, in town or in a [[Cities|city]] below, before its last day ends. If you did the work but did not get there in time, you missed it.
- If you give one up, the board does not offer it again that day.

## The three on the board

The first is always **the easy one**. It asks for something from the first floors, for {{fight.BOARD.days.from}} days, however deep you go. The other two follow the deepest floor you have reached and last {{fight.BOARD.days.from}} or {{fight.BOARD.days.to}}. Your very first job is the easy one of the day, and [[people/evaristo|Evaristo]] hands it to you when you register.

| Kind     | What it asks for                                                                                                                                                          |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hunt     | Beat {{fight.JOB_GOALS.others}} to {{fight.JOB_GOALS.hunt.skeleton}} enemies of one species, and one more for every {{fight.JOB_GOALS.moreEvery}} floors you have reached |
| Crystals | Walk out of the dungeon with some [[Crystals]], or take them to the Guild of a city. A large one counts for more, and you can still sell them all                         |
| Depth    | Reach a floor: your deepest one again, or the next                                                                                                                        |

A job pays about {{percent fight.JOB_PAY.share}} of what a trip to that floor earns: see [[Prices by floor]].

## Outbreak jobs

When a floor you know fills with one kind of enemy, the Guild adds a job against it. It asks for {{economy.CONTAINMENT.count}} of them or more, gives you {{economy.CONTAINMENT.days}} days and pays twice as much as a normal one. You do not have to hear about the outbreak first, and it is offered once. See [[Outbreaks]].

## Favors

With a good [[Reputation]], some mornings one of the adventurers of the town asks you for a favor. It is a hunt of {{economy.FAVOR.count}} enemies or more, with {{economy.FAVOR.days}} days to do it. It waits on the same board, you hand it in at the same counter, and it pays {{percent economy.FAVOR.pay}} of a trip, more than a common job.

## What the town thinks

| What you do                                       | [[Reputation]]               |
| ------------------------------------------------- | ---------------------------- |
| Hand in a job, a favor or one against an outbreak | +{{fight.REPUTATION.job}}    |
| Hand in the easy one                              | +{{fight.REPUTATION.basic}}  |
| Give one up                                       | {{fight.REPUTATION.givenUp}} |
| Miss one                                          | {{fight.REPUTATION.missed}}  |

If you see you will not make it, give it up: it costs less than missing it.

## Which one to take

- **Crystals** almost do themselves if you come back alive.
- **Depth** is the best one the day you were going to try a new floor.
- **A hunt** is quick if you know where that enemy lives. Its page tells you: see [[All the enemies]].
- **The easy one** is for a day when you come back badly wounded or with half your gear broken.
