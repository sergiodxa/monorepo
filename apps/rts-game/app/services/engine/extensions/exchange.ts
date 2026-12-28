/**
 * Trading at a market: a lot of one resource for another that serves as money. Every trade moves the
 * price for all sides, so selling the same thing over and over is worth less each time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { World } from "../world";

import { command, Extension } from "../extension";

/** The price of a lot before anybody trades, the least it falls to, and how far a trade moves it. */
const FIRST_PRICE = 100;
const LEAST_PRICE = 20;
const PRICE_STEP = 3;

export const EXCHANGE = new Extension({
	id: "exchange",
	schema: s.object(
		{
			/** The resource everything is paid with. */
			money: s.string(),
			goods: s.array(s.string()),
			/** How much changes hands in each trade. */
			lot: s.number(),
			/** The part of the price the market keeps, in percent. */
			fee: s.number(),
		},
		{ unknownKeys: "error" },
	),
	resources: ({ goods, money }) => [money, ...goods],
	/** The price of a lot of each resource somebody traded. */
	shared: (): Record<string, number> => ({}),
	commands: {
		exchange: command({
			schema: s.object({
				kind: s.literal("exchange"),
				building: s.number(),
				resource: s.string(),
				isBuying: s.boolean(),
			}),
			run(world, player, { building, isBuying, resource }) {
				let market = world.entities.get(building);
				if (market === undefined || market.owner !== player || !world.works(market)) return;
				let config = EXCHANGE.configOf(world, market);
				if (config === undefined || !config.goods.includes(resource)) return;
				let side = world.players[player]!;
				let money = { [config.money]: priceOf(world, config, resource, isBuying) };
				let goods = { [resource]: config.lot };
				let [given, taken] = isBuying ? [money, goods] : [goods, money];
				let missing = world.lacking(side, given);
				if (missing !== null) return world.refuse(player, "lacks", missing);
				world.pay(side, given);
				world.pay(side, taken, 1);
				let prices = EXCHANGE.sharedOf(world);
				let next = (prices[resource] ?? FIRST_PRICE) + (isBuying ? PRICE_STEP : -PRICE_STEP);
				prices[resource] = Math.max(LEAST_PRICE, next);
			},
		}),
	},
});

/** What a lot costs, or what is paid for it, once the market keeps its part. */
export function priceOf(
	world: World,
	{ fee }: { fee: number },
	resource: string,
	isBuying: boolean,
): number {
	let price = EXCHANGE.sharedOf(world)[resource] ?? FIRST_PRICE;
	return Math.round((price * (100 + (isBuying ? fee : -fee))) / 100);
}
