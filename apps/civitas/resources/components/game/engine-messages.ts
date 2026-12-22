/**
 * The engine's catalogue messages in the player's language: each parameter formatted by its
 * kind (money, loads, shares, names by id), then written into the bundle's sentence for the
 * message's id. The engine decides what to say; this module only words it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {
	Message,
	MessageId,
	MessageParams,
	ParamKind,
	ParamKinds,
} from "~/app/services/simulation/messages";

import { MESSAGES } from "~/app/services/simulation/messages";
import { toUnits } from "~/app/services/simulation/money";

import type { Locale } from "./language";

import { buildingName, hasMessage, messageOr } from "./names";
import { policyName } from "./policy";

/** The names a message may refer to by id, read from the city the page mirrors. */
export interface Names {
	governments: Record<string, { name: string }>;
	accounts: Record<string, { name: string }>;
}

/** What a parameter is formatted with: the language, the city's names and its sibling params. */
export interface Context {
	locale: Locale;
	names: Names;
	params: Record<string, unknown>;
}

/** The message at a dotted bundle path with values, or `fallback` while no bundle writes it. */
function write(locale: Locale, key: string, values: Record<string, string>, fallback: string) {
	if (!hasMessage(key)) return fallback;
	let translate = locale.t as (key: string, values: Record<string, string>) => string;
	return translate(key, values);
}

/** A figure with at most one decimal, in the player's language. */
function figure(locale: Locale, value: number): string {
	return value.toLocaleString(locale.tag, { maximumFractionDigits: 1 });
}

/** A figure followed by its unit, as the bundle writes the unit. */
export function measure(locale: Locale, unit: "kW" | "water" | "metres", value: number): string {
	return write(locale, `engine.units.${unit}`, { value: figure(locale, value) }, `${value}`);
}

/**
 * Counts of building types as one list in the player's language, "House ×2 and Shop": each name
 * stays singular as the catalogue gives it, with a count beside it when there is more than one.
 */
export function buildingList(locale: Locale, counts: Record<string, number>): string {
	return new Intl.ListFormat(locale.tag).format(
		Object.entries(counts).map(([type, count]) =>
			count === 1
				? buildingName(locale, type)
				: `${buildingName(locale, type)} ×${locale.integer(count)}`,
		),
	);
}

/** An account's name in the player's language: the city's own accounts by id, others as named. */
export function accountName(locale: Locale, names: Names, id: string): string {
	return messageOr(
		locale,
		`engine.accounts.${id}`,
		names.accounts[id]?.name ?? governmentName(names, id),
	);
}

/** A ledger reason in the player's language, or its id in words until a bundle names it. */
export function reasonName(locale: Locale, id: string): string {
	return messageOr(locale, `engine.reasons.${id}`, id.replaceAll("-", " "));
}

/** A government's name, or its id for a government the city has never heard of. */
function governmentName(names: Names, id: string): string {
	return names.governments[id]?.name ?? id;
}

/**
 * How each kind of parameter reads. Every kind the catalogue declares has an entry, so a new
 * kind fails the type check until the page knows how to write it.
 */
const FORMATS: { [Kind in ParamKind]: (value: ParamKinds[Kind], context: Context) => string } = {
	count: (value, { locale }) => locale.integer(value),
	kW: (value, { locale }) => measure(locale, "kW", value),
	"m3/day": (value, { locale }) => measure(locale, "water", value),
	load: (value, { locale, params }) =>
		measure(locale, params.utility === "electricity" ? "kW" : "water", value),
	centavos: (value, { locale }) => locale.money(toUnits(value)),
	currency: (value, { locale }) => locale.money(value),
	metres: (value, { locale }) => measure(locale, "metres", value),
	share: (value, { locale }) => locale.percent(value),
	months: (value, { locale }) => locale.integer(value),
	number: (value, { locale }) => figure(locale, value),
	tile: (value) => String(value),
	zone: (value, { locale }) => messageOr(locale, `zoneNames.${value}`, value),
	utility: (value, { locale }) => messageOr(locale, `engine.utilityNames.${value}`, value),
	careKind: (value, { locale }) => messageOr(locale, `engine.careKinds.${value}`, value),
	building: (value, { locale }) => buildingName(locale, value),
	buildings: (value, { locale }) => buildingList(locale, value),
	account: (value, { locale, names }) => accountName(locale, names, value),
	reason: (value, { locale }) => reasonName(locale, value),
	direction: (value, { locale }) => messageOr(locale, `engine.directions.${value}`, value),
	government: (value, { names }) => governmentName(names, value),
	power: (value, { locale }) => messageOr(locale, `engine.powers.${value}`, value),
	tax: (value, { locale }) => messageOr(locale, `engine.taxes.${value}`, value),
	policy: (value, { locale }) => policyName(locale, value),
	name: (value) => value,
};

/** One parameter as the sentence shows it, formatted by the kind the catalogue gives it. */
export function formatParam(kind: ParamKind, value: unknown, context: Context): string {
	let format = FORMATS[kind] as (value: unknown, context: Context) => string;
	return format(value, context);
}

/**
 * The lot counts of a stalled zone that are above zero, as one list: "3 without a road to the
 * region, 2 open". Blocks no lot hit stay out of the sentence.
 */
function stalledBlocks(locale: Locale, params: MessageParams<"development.stalled">): string {
	let count = (value: number) => locale.integer(value);
	let money = (value: number) => locale.money(toUnits(value));
	let parts: Array<[number, string, Record<string, string>]> = [
		[params.noRoad, "noRoad", {}],
		[params.site, "site", {}],
		[params.noDemand, "noDemand", {}],
		[
			params.electricity,
			"electricity",
			{
				committed: measure(locale, "kW", params.powerCommitted),
				available: measure(locale, "kW", params.powerAvailable),
			},
		],
		[
			params.water,
			"water",
			{
				committed: measure(locale, "water", params.waterCommitted),
				available: measure(locale, "water", params.waterAvailable),
			},
		],
		[params.funds, "funds", { balance: money(params.fundsBalance), cost: money(params.fundsCost) }],
		[params.open, "open", {}],
	];
	return new Intl.ListFormat(locale.tag, { type: "unit" }).format(
		parts
			.filter(([value]) => value > 0)
			.map(([value, block, values]) =>
				write(locale, `engine.lotBlocks.${block}`, { count: count(value), ...values }, block),
			),
	);
}

/** The bundle path of a catalogue id's sentence. */
export function messageKey(id: MessageId): string {
	return `engine.${id}`;
}

/**
 * `message` as the player reads it in `locale`. A message whose id no bundle words yet shows
 * its id, so new engine content appears before it is translated, and a test catches it.
 */
export function say(locale: Locale, names: Names, message: Message): string {
	let params = message.params as Record<string, unknown>;
	let kinds = MESSAGES[message.id] as Record<string, ParamKind>;
	let context: Context = { locale, names, params };
	let values: Record<string, string> = {};
	for (let [name, kind] of Object.entries(kinds)) {
		values[name] = formatParam(kind, params[name], context);
	}
	if (message.id === "development.stalled") {
		values.blocks = stalledBlocks(locale, message.params);
	}
	if (message.id === "development.sewer-needed") {
		let { neighbourhood } = message.params;
		values.where =
			neighbourhood === ""
				? write(locale, "engine.development.sewerWhere.unnamed", {}, "unnamed")
				: write(locale, "engine.development.sewerWhere.named", { neighbourhood }, neighbourhood);
	}
	return write(locale, messageKey(message.id), values, message.id);
}
