What people earn, what they spend, who owns the companies and how fast the outside world asks for more.

{{table settings.economy}}

## Growth

**{{name settings.growthPace}}** decides whether the world outside grows along with the city.

With _{{name options.growthPace.fixed}}_, the region always offers the same jobs and buys from the same amount of industry, developers build only with money they have, and people may leave as fast as they like. With _{{name options.growthPace.slow}}_, _{{name options.growthPace.normal}}_ or _{{name options.growthPace.fast}}_:

- the market for your industry grows with the city, up to a yearly limit;
- the region offers more jobs and more workers as you grow;
- developers can borrow, once they hold {{percent developer-credit.EQUITY_SHARE}} of what a building costs;
- a city in trouble empties slowly: at most {{percent growth.WEEKLY_DEPARTURE_LIMIT}} of its people leave in a week.

All three presets use _{{name options.growthPace.fixed}}_. Pick another pace if you want a big city.

## Fuel

**{{name settings.oilMarket}}**: fuel and gas follow it.

- _{{name options.oilMarket.steady}}_: the price stays where it starts.
- _{{name options.oilMarket.normal}}_: it drifts, with a crisis now and then.
- _{{name options.oilMarket.volatile}}_: wider swings and more crises.

**{{name settings.generationFuel}}**

- _{{name options.generationFuel.bought}}_: the owner of a generator pays for what it burns.
- _{{name options.generationFuel.free}}_: it costs nothing to run.

**{{name settings.vehicleFuel}}**: see [[Fuel and cars]].

- _{{name options.vehicleFuel.bought}}_: families pay for the fuel of their trips to work, and shops for that of their deliveries.
- _{{name options.vehicleFuel.free}}_: nobody pays for it.

## Pay

**{{name settings.wages}}**: see [[Wages]].

- _{{name options.wages.qualified}}_: a job that asks for more studies pays more.
- _{{name options.wages.flat}}_: every job pays the same.

**{{name settings.wageLevel}}**

- _{{name options.wageLevel.town}}_: wages start at {{percent wage-level.START_LEVEL}} of what Buenos Aires pays, and catch up as the city's jobs improve.
- _{{name options.wageLevel.city}}_: the whole wage from the start.

**{{name settings.pensions}}**

- _{{name options.pensions.national}}_: everyone from {{pensions.PENSION_AGE}} on gets {{percent pensions.PENSION_WAGES}} of a basic wage each month. The nation pays it, and it is spent in the city.
- _{{name options.pensions.none}}_: retired people have no income of their own.

## People and their homes

**{{name settings.arrivals}}**

- _{{name options.arrivals.open-posts}}_: newcomers earn what the jobs they come for pay, so your jobs decide your [[Social classes|social classes]].
- _{{name options.arrivals.city-mix}}_: the mix is the same whatever jobs you have.

**{{name settings.fertility}}**: see [[Births, ages and deaths]].

- _{{name options.fertility.today}}_: small families, and a city that ages.
- _{{name options.fertility.high}}_: more children, so the city needs more schools and ages less.

**{{name settings.tenure}}**

- _{{name options.tenure.census}}_: some families own their home and pay only its costs ({{percent tenure.OWNER_COSTS}} of the rent). Others live in borrowed or informal homes and pay nothing.
- _{{name options.tenure.everyone-rents}}_: families have less left to spend in shops.

## Shops and companies

**{{name settings.shopping}}**: see [[Shopping]].

- _{{name options.shopping.local-shops}}_: what your shops can't serve is spent outside the city.
- _{{name options.shopping.anywhere}}_: all of it goes to your companies, even with no shop open.

**{{name settings.ownership}}**: how much of the companies' profits stays with residents. See [[Companies]].

- _{{name options.ownership.mostly-outside}}_: {{percent dividends.RESIDENT_OWNED_SHARE}}.
- _{{name options.ownership.residents}}_: {{percent dividends.HOUSEHOLD_OWNED_SHARE}}.
