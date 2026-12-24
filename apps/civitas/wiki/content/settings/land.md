How developers get land, what they pay for it, and how far the city may spread.

{{table settings.land}}

## Leases

[[Leasing land]] explains how a lease works. These rules change it.

**{{name settings.landTenure}}**

- _{{name options.landTenure.leasehold}}_: developers hold the land for some years.
- _{{name options.landTenure.freehold}}_: they still pay for it, but nothing ever expires, so the length and renewal of leases stop mattering.

**{{name settings.leaseYearsResidential}}**, **{{name settings.leaseYearsCommercial}}** and **{{name settings.leaseYearsIndustrial}}** say how long each one lasts. Mixed-use buildings take the residential length. A shorter lease paid by the month means larger payments.

**{{name settings.leaseRenewal}}**

- _{{name options.leaseRenewal.unless-planned}}_: it is renewed as long as the land is still zoned for the same use. To get the land back, change its zone.
- _{{name options.leaseRenewal.always-revert}}_: the land and its buildings go to the city every time.

**{{name settings.renewalPrice}}**

- _{{name options.renewalPrice.premium}}_: the same premium again.
- _{{name options.renewalPrice.free}}_: nothing.

## What the city earns

**{{name settings.reservePrice}}** is the share of the land's value that developers pay as its premium. A high share brings the city more; a low one leaves developers more to build with.

**{{name settings.premiumPayment}}**

- _{{name options.premiumPayment.monthly}}_: the premium is spread over the lease, with interest.
- _{{name options.premiumPayment.upfront}}_: a developer needs the money for the land and the building together, so building starts more slowly.

**{{name settings.landIncome}}**

- _{{name options.landIncome.building}}_: premiums go into a fund that pays only for building and for buying land, and is spent before the treasury is.
- _{{name options.landIncome.spendable}}_: they go to the treasury and can pay wages too.

**{{name settings.groundRent}}**

- _{{name options.groundRent.share-of-premium}}_: the holder also pays {{percent leases.GROUND_RENT_SHARE}} of the premium every month.
- _{{name options.groundRent.none}}_: the premium is all there is to pay.

## Prices and rents

**{{name settings.landValuation}}**

- _{{name options.landValuation.rent-paid}}_: land comes to be worth what residents really pay in rent. The change begins at {{rules.valuationStart}} residents and is complete at {{rules.valuationFull}}.
- _{{name options.landValuation.list-rent}}_: it keeps a higher value for good, as if every home paid full rent.

**{{name settings.housingPressure}}** sets how much of its income a family can spend on rent before it looks for a cheaper home, or leaves the city if there is none. With _{{name options.housingPressure.off}}_, rents don't rise either when homes are short. See [[Rents]].

**{{name settings.vacancyRents}}**

- _{{name options.vacancyRents.fall}}_: rents drop while many homes stand empty.
- _{{name options.vacancyRents.hold}}_: they stay where they were.

## City limits

**{{name settings.cityLimits}}**: see [[City limits]].

- _{{name options.cityLimits.open}}_: the whole map is yours.
- _{{name options.cityLimits.province}}_: you start with {{founding.side}} km on each side and buy the rest from the province.
- _{{name options.cityLimits.neighbours}}_: the same, and you can also buy from the neighbouring cities.

**{{name settings.landPurchase}}** says whether that land costs its full price or half.

**{{name settings.mapSize}}**: a smaller map runs lighter on an old computer. The smallest is about the size of the land a city starts with.

<notice kind="note">

**{{name settings.landPricing}}**, **{{name settings.leaseResale}}** and **{{name settings.leaseTransferDuty}}** change nothing in the game yet, whatever you choose.

</notice>
