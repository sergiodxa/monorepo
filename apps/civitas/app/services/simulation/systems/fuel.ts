/**
 * The fuel system: once a month it moves the world oil price by the game's oil market setting and
 * passes a third of the gap through to the local wholesale fuel price, which diesel and gas follow.
 * It runs after the month's bills, so each month is billed at the prices it was played at; a
 * steady market leaves the state absent, which every reader takes as the base price.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { MONTH } from "../calendar";
import { initialFuel, nextWholesale } from "../fuel";
import { nextOilMonth } from "../oil";

/** Moves the oil price and the local fuel price one month, from the seeded `oil` stream. */
export const fuel: System = {
	name: "fuel",
	interval: MONTH,
	owns: ["fuel"],
	phases: {
		publish({ world }) {
			let { settings } = world.data.config;
			let current = world.data.fuel ?? initialFuel();
			if (settings.oilMarket === "steady" && world.data.fuel === undefined) return;
			let { state } = nextOilMonth(
				current.oil,
				world.random("fuel"),
				settings.oilMarket,
				world.data.time,
			);
			world.data.fuel = { oil: state, wholesale: nextWholesale(current.wholesale, state.price) };
		},
	},
	invariants: [
		{
			name: "fuel-prices-finite",
			watch: () => (world) => {
				let { oil, wholesale } = world.data.fuel ?? initialFuel();
				let prices = [oil.price, wholesale];
				return prices.every((price) => Number.isFinite(price) && price >= 0)
					? []
					: [`fuel prices out of range: oil ${oil.price}, wholesale ${wholesale}`];
			},
		},
	],
};
