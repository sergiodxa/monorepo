/**
 * The catalogue of everything the engine tells a player: a stable id per message and the kind of
 * each parameter. The engine sends ids and raw figures; the page writes the sentence in the
 * player's language and formats each figure by its kind, so no engine text is ever in English.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ZoneName } from "./catalog";

/**
 * What a parameter holds and how the page formats it. Numbers stay raw: `centavos` are whole
 * centavos, `currency` is currency units, `share` runs 0 to 1, `load` is in the unit of the
 * message's `utility` (kW or m³ a day). String kinds are ids the page translates.
 */
export interface ParamKinds {
	count: number;
	kW: number;
	"m3/day": number;
	load: number;
	centavos: number;
	currency: number;
	metres: number;
	share: number;
	months: number;
	/** A tile coordinate along one axis. */
	tile: number;
	zone: ZoneName;
	utility: "electricity" | "water";
	/** A building type id. */
	building: string;
	/** How many of each building type, by id. */
	buildings: Record<string, number>;
	/** A city account: treasury, households or businesses. */
	account: string;
	/** A ledger reason, such as `commuter-wages`. */
	reason: string;
	/** A government id; the page shows its name. */
	government: string;
	power: string;
	tax: string;
	policy: string;
	/** An identifier the player typed or a command named, shown as it is. */
	name: string;
}

/** A parameter's kind. */
export type ParamKind = keyof ParamKinds;

/**
 * Every message id and its parameters' kinds. An id is never reused for a different meaning; a
 * changed sentence keeps its id, and a changed set of figures takes a new one.
 */
export const MESSAGES = {
	"development.started": { zone: "zone", started: "buildings", demand: "count" },
	"development.stalled": {
		zone: "zone",
		lots: "count",
		noRoad: "count",
		site: "count",
		noDemand: "count",
		electricity: "count",
		water: "count",
		funds: "count",
		open: "count",
		powerCommitted: "kW",
		powerAvailable: "kW",
		waterCommitted: "m3/day",
		waterAvailable: "m3/day",
		fundsBalance: "centavos",
		fundsCost: "centavos",
	},
	"migration.arrived": { people: "count", kept: "currency", region: "currency" },
	"migration.no-arrivals.no-vacant-dwelling": {},
	"migration.no-arrivals.no-open-job": {},
	"migration.no-arrivals.region-pays-better": { kept: "currency", region: "currency" },
	"migration.left.region-pays-better": {
		people: "count",
		lead: "currency",
		gain: "currency",
		months: "months",
		movingCost: "currency",
	},
	"migration.left.savings-exhausted": {
		people: "count",
		unemployed: "count",
		savings: "currency",
		livingCost: "currency",
	},
	"utility.regional": {
		utility: "utility",
		demand: "load",
		available: "load",
		served: "share",
		imported: "load",
		importCapacity: "load",
	},
	"utility.isolated": {
		utility: "utility",
		network: "count",
		demand: "load",
		available: "load",
		served: "share",
	},
	"economy.largest-outflow": { account: "account", amount: "centavos", reason: "reason" },
	"economy.largest-inflow": { account: "account", amount: "centavos", reason: "reason" },
} as const satisfies Record<string, Record<string, ParamKind>>;

/** A message id. */
export type MessageId = keyof typeof MESSAGES;

/** Every message id, for a test that each has a translation. */
export const MESSAGE_IDS = Object.keys(MESSAGES) as MessageId[];

/** The parameters message `Id` carries, typed from their kinds. */
export type MessageParams<Id extends MessageId> = {
	-readonly [Param in keyof (typeof MESSAGES)[Id]]: ParamKinds[(typeof MESSAGES)[Id][Param] &
		ParamKind];
};

/** Something the engine tells a player, as an id and the figures the sentence needs. */
export type Message = { [Id in MessageId]: { id: Id; params: MessageParams<Id> } }[MessageId];

/** Message `id` with `params`, checked against the catalogue. */
export function message<Id extends MessageId>(id: Id, params: MessageParams<Id>): Message {
	return { id, params } as Message;
}
