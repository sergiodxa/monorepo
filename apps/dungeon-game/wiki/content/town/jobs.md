---
title: Jobs and favors
aliases:
  - Job
  - Jobs
  - Board
  - Favor
  - Favors
  - Requests
icon: /images/items/coin.png
---

The board of [[The Guild]] pays you for things you would do below anyway, and it is the surest way to earn the trust of the town. Take a job before each trip.

## How they work

- The board changes every day, also in the [[Cities|cities]], where you can sleep to see the next one.
- You can have one at a time, outbreaks included.
- It only counts what you do after you take it.
- You have to hand it in at the Guild, in town or in a [[Cities|city]] below, before its last day ends. If you did the work but did not get there in time, you missed it.
- In the pause, **Jobs** shows the one you have: how much is done, where to find what it asks for, how many days are left and what it pays. The favors you said yes to are there too.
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

Every day somebody in the town asks for something, and a sign over their head shows who. The board outside the Guild lists everyone who asks. Talk to them to say yes or no: saying no costs nothing. You can have {{requests.REQUESTS.most}} under way, and they have no last day. When it is done, go back to whoever asked, and they pay you. They are apart from the job of the board.

| Favor    | What it asks for                                          | Pays, in trips to its floor               |
| -------- | --------------------------------------------------------- | ----------------------------------------- |
| Beat     | An enemy with a name of its own, which shows over it      | {{percent requests.REQUESTS.pay.foe}}     |
| Bring    | Something one kind of enemy leaves: see [[Monster parts]] | {{percent requests.REQUESTS.pay.bring}}   |
| Find     | Something they lost                                       | {{percent requests.REQUESTS.pay.find}}    |
| Look for | Somebody who is late                                      | {{percent requests.REQUESTS.pay.meet}}    |
| Deliver  | Something for somebody in one of the [[Safe places]]      | {{percent requests.REQUESTS.pay.deliver}} |
| Take     | The person who asks, down to a floor                      | {{percent requests.ESCORTS.pay}}          |

The map marks the room where the enemy, the lost thing or the person is.

The enemies people ask about are already known down there, so each has a title for the harm it does, such as the Plague of the Mine. When one falls, the screen tells you who is waiting for the news.

### Some want to come

When what an adventurer wants is an enemy beaten, they often come along to see it done, as a guest: they fight beside you for free and take no crystals. They wait at the entrance after you say yes, and go home when the trip ends. If it was not done yet, talk to them again and ask them to come. See [[Companions]].

## Taking somebody down

Once you have reached floor {{requests.ESCORTS.since}}, some days a neighbor asks you to take them to a floor. It is {{requests.ESCORTS.ahead}} below your deepest one at most, and it pays more than any other favor.

- They wait beside the entrance and go down on your next trip, apart from your companions.
- They do not fight. They stay behind you, and crouch when an enemy gets near, so clear the way and keep the enemies on you.
- If they are hurt too much they go down on one knee. Help them as you would a companion, by holding the button beside them, once on each trip.
- When you reach the floor, stay near them in a room with nobody awake. They tell you why they wanted to come, pay you there, and go home on their own.
- If you go back to town first, or you [[Falling|fall]], they go home and do not pay. If the Guild has to carry them, the town hears about it too.
- A saved trip keeps them with you.

## What the town thinks

| What you do                                       | [[Reputation]]                    |
| ------------------------------------------------- | --------------------------------- |
| Hand in a job or one against an outbreak          | +{{fight.REPUTATION.job}}         |
| Keep your word with a favor                       | +{{requests.REQUESTS.reputation}} |
| Hand in the easy one                              | +{{fight.REPUTATION.basic}}       |
| Let somebody you were taking down be carried home | {{requests.ESCORTS.hurt}}         |
| Give up a job                                     | {{fight.REPUTATION.givenUp}}      |
| Miss a job                                        | {{fight.REPUTATION.missed}}       |

If you see you will not make it, give it up: it costs less than missing it.

## Which one to take

- **Crystals** almost do themselves if you come back alive.
- **Depth** is the best one the day you were going to try a new floor.
- **A hunt** is quick if you know where that enemy lives. Its page tells you: see [[All the enemies]].
- **The easy one** is for a day when you come back badly wounded or with half your gear broken.
