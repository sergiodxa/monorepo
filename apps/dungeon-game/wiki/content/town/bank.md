---
title: The bank
aliases:
  - Bank
  - Loan
  - Loans
  - Savings
icon: /images/items/coin.png
---

[[people/leonor|Leonor]] keeps your coins safe, and lends you others.

## Savings

What you leave in the bank is not lost when you [[Falling|fall]], so leave your coins here before each trip.

| Can be paid from your savings | Only with the coins you carry |
| ----------------------------- | ----------------------------- |
| A [[Home]] and your loans     | [[Bruno's smithy]]            |
| Carriers and offerings        | [[Nina's shop]]               |
| What you owe [[The Guild]]    | The [[Bags]] of the Guild     |
|                               | Merchants and repairers below |

If you fall, the rescue is paid from your savings.

## Banks below

Your savings are the same in every bank, so you can leave coins on one floor and take them out in town.

| Where                                                                | What it keeps when you leave or take out coins | What a loan costs                |
| -------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------- |
| Town                                                                 | Nothing                                        | {{gain economy.BANKS.town.cost}} |
| [[Cities]], every {{world.DEPTHS.stratum}} floors                    | Nothing                                        | {{gain economy.BANKS.city.cost}} |
| [[Safe places\|Safe zones]], every {{world.DEPTHS.safeEvery}} floors | {{percent economy.BANKS.zone.fee}}             | {{gain economy.BANKS.zone.cost}} |

The more dangerous the place, the dearer the loan. The banker of a safe zone only keeps savings, lends for a piece on sale there and takes your payments.

## Selling

The bank buys anything in your bag for {{percent economy.BANK_PAYS}} of its price, less than the shops pay. It does not take crystals, or the used pieces Bruno gives away. Like everybody else, it does not buy [[Named pieces|mythic pieces]].

## Loans

You can have one for equipment and one for a [[Home]]. In town you pay back {{gain economy.LOAN.cost}} more than you were lent, in weekly payments, for up to {{economy.LOAN.weeks}} weeks. A loan for equipment is for a piece on sale that you cannot afford. How much the bank lends depends on your [[Reputation]] and on how deep you go.

- Each payment is taken by itself every {{economy.WEEK}} days, from your savings and your coins. If you are in the dungeon that day, only your savings count.
- If you cannot pay, you lose reputation ({{economy.LOAN.missed}}) and [[The Guild]] keeps up to {{percent economy.GUILD_KEEPS}} of your crystals until you are even.
- After {{economy.LOAN.patience}} missed payments in a row, the bank takes the piece you bought, unless it is mythic. It never takes your home.

You cannot ask for another loan while you are behind.

A loan is worth it for something you will use in every trip, like a good armor. Pay it early if you can.
