---
title: Taxes
aliases: [Business tax, Income tax, Property tax]
---

The city lives mostly on two taxes: one on what companies earn and one on homes. A third, on wages, belongs to the nation.

In {{name presets.realistic.name}}, a new rate is a bill and needs [[Passing a law|a vote]]. No tax can go above {{percent taxes.MAX_TAX_RATE}}.

## Business tax

It starts at {{percent government.taxes.cityBusiness}} of what companies in the city sell in it, sell outside it and collect in rent. It works from the first shop, so it is what a small town lives on. It grows with jobs and with what families spend.

Companies pay it out of the money they build with. Raise it and the treasury gains now, while fewer homes and shops go up later.

## Property tax

Every family pays it each month on the rent its home would fetch, whether it rents or owns. The rate depends on the family's [[Social classes|class]]:

{{table government.bands}}

A city with fewer than {{taxes.PROPERTY_TAX_START}} residents collects none of it. From there it rises little by little, and at {{taxes.PROPERTY_TAX_FULL}} residents it collects in full. Count on it for the city's second stage.

You can move the five rates together or one by one. The low bands hold most families in a working town, so they raise more and hurt more people. The high ones raise little until the city has rich residents.

## Income tax

The nation takes {{percent government.taxes.nationIncome}} of wages and [[Money from the nation|gives part of it back]]. Pensions don't pay it. You can't change its rate.

If the city collects every tax, as in {{name presets.relaxed.name}} and {{name presets.sandbox.name}}, it is yours, at {{percent government.taxes.cityIncome}} to begin with, and the nation shares nothing.

## Raising or lowering

A rise in a tax families pay does three things:

1. The treasury receives more from the next month.
2. Families keep less. They spend less in shops, which lowers what the business tax collects, and [[Public approval|approval]] falls.
3. Over the following months fewer people come and more leave.

Go up little by little and watch the population between one rise and the next. If the city stops growing, you went too far. If you need money once, for a building, [[Debt|a loan]] usually does less damage than a tax that stays.
