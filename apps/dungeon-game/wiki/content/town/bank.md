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
| Orders at the [[Workshop]]    | [[Bruno's smithy]]            |
| A [[Home]] and your loans     | [[Nina's shop]]               |
| Carriers and offerings        | The [[Bags]] of the Guild     |
| What you owe [[The Guild]]    | Merchants and repairers below |

If you fall, the rescue is paid from your savings.

## Selling

The bank buys anything in your bag for {{percent economy.BANK_PAYS}} of its price, less than the shops pay. It does not take crystals, or what somebody gave you for free.

## Loans

You can have one for equipment and one for a [[Home]]. You pay back {{gain economy.LOAN.cost}} more than you were lent, in weekly payments, for up to {{economy.LOAN.weeks}} weeks. A loan for equipment is for a piece on sale in town that you cannot afford. How much the bank lends depends on your [[Reputation]] and on how deep you go.

- Each payment is taken by itself every {{economy.WEEK}} days, from your savings and your coins. If you are in the dungeon that day, only your savings count.
- If you cannot pay, you lose reputation ({{economy.LOAN.missed}}) and [[The Guild]] keeps up to {{percent economy.GUILD_KEEPS}} of your crystals until you are even.
- After {{economy.LOAN.patience}} missed payments in a row, the bank takes the piece you bought. It never takes your home.

You cannot ask for another loan while you are behind.

A loan is worth it for something you will use in every trip, like a good armor. Pay it early if you can.
