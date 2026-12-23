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
	/** A figure in the unit another parameter names. */
	number: number;
	/** A tile coordinate along one axis. */
	tile: number;
	zone: ZoneName;
	utility: "electricity" | "water";
	/** A kind of care: primary, emergency, diagnostics, inpatient, surgery or intensive. */
	careKind: string;
	/** A building type id. */
	building: string;
	/** How many of each building type, by id. */
	buildings: Record<string, number>;
	/** A city account: treasury, households or businesses. */
	account: string;
	/** A ledger reason, such as `commuter-wages`. */
	reason: string;
	/** A compass point: north, north-east, east and so on round. */
	direction: string;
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
	"development.sewer-needed": { zone: "zone", lots: "count", neighbourhood: "name" },
	"migration.arrived": { people: "count", kept: "currency", region: "currency" },
	"finance.running-cost": { building: "building", cost: "currency", surplus: "currency" },
	"waste.backlog": { districts: "count", tonnes: "number", days: "number" },
	"litter.dirty-street": { street: "name", cause: "name", dirt: "share" },
	"commute.far": { districts: "count", people: "count", minutes: "number", expected: "number" },
	"commute.jammed": {
		districts: "count",
		people: "count",
		minutes: "number",
		jammed: "number",
		expected: "number",
	},
	"waste.site-filling": { building: "building", share: "share", years: "number" },
	"transit.corridor": { from: "name", to: "name", drivers: "count", minutes: "number" },
	"transit.no-corridor": { reason: "name" },
	"transit.line-full": { line: "name", riders: "count", buses: "count" },
	"transit.line-empty": { line: "name", riders: "count", buses: "count" },
	"transit.line-late": { line: "name", minutes: "number" },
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
	"migration.services.fewer-arrivals": { school: "share", care: "share", fewer: "share" },
	"migration.services.word-spreading": { school: "share", care: "share", fewer: "share" },
	"migration.services.care-exposure": {
		extra: "share",
		traffic: "share",
		industry: "share",
		other: "share",
	},
	"migration.services.no-school-in-reach": { pupils: "count" },
	"migration.services.no-school-by-bus": { pupils: "count" },
	"migration.services.care-unmet": { kind: "careKind", units: "count" },
	"migration.services.care-referred": { kind: "careKind", units: "count" },
	"migration.services.care-blocked": { kind: "careKind", units: "count" },
	"migration.services.first-bed-referral": {},
	"migration.left.services-missing": { people: "count", school: "share", care: "share" },
	"migration.left.waste-uncollected": { people: "count", dirty: "share" },
	"migration.left.priced-out": { people: "count", priced: "count", rise: "share" },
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
	"utility.stranded": {
		utility: "utility",
		network: "count",
		capacity: "load",
		demand: "load",
	},
	"utility.unjoined": {
		utility: "utility",
		sources: "count",
	},
	"utility.isolated": {
		utility: "utility",
		network: "count",
		demand: "load",
		available: "load",
		served: "share",
	},
	"utility.at-capacity": {
		utility: "utility",
		segments: "count",
		segment: "name",
		design: "name",
		served: "share",
	},
	"utility.river": { allowance: "m3/day", firm: "m3/day", capacity: "m3/day", served: "share" },
	"development.water-near": { committed: "m3/day", available: "m3/day" },
	"development.water-inland": { direction: "direction", distance: "number" },
	"utility.at-largest": {
		utility: "utility",
		segments: "count",
		segment: "name",
		served: "share",
	},
	"economy.largest-outflow": { account: "account", amount: "centavos", reason: "reason" },
	"economy.largest-inflow": { account: "account", amount: "centavos", reason: "reason" },
	"economy.graduates-idle": { people: "count" },
	"economy.shopping-away": { share: "share", amount: "centavos" },
	"reliability.month": {
		buildings: "share",
		roads: "share",
		paid: "centavos",
		needed: "centavos",
		failures: "count",
		outOfService: "count",
	},
	"reliability.plant-failed": { building: "building", cost: "centavos" },
	"reliability.road-failed": { segment: "name", cost: "centavos" },
	"reliability.potholes": { segments: "count", broken: "count", carDamage: "centavos" },
	"reliability.truck-wear": { street: "name", passes: "count", built: "count" },
	"traffic.worst-stretch": { street: "name", cars: "count", capacity: "count", minutes: "number" },
	"reliability.road-works": { patched: "count", resurfaced: "count", cost: "centavos" },
	"renewal.worth-it": { building: "building", cost: "centavos", saving: "centavos", days: "count" },
	"command.unknown-actor": { actor: "name" },
	"command.unknown-building-type": { building: "name" },
	"command.private-building-type": { building: "building" },
	"command.lacks-power": { government: "government", power: "power" },
	"command.technology-unavailable": { building: "building" },
	"command.city-too-small": { building: "building", population: "count" },
	"command.gas-off": { building: "building" },
	"fuel.oil-supply-cut": { change: "share" },
	"fuel.oil-glut": { change: "share" },
	"fuel.oil-moved": { change: "share" },
	"fuel.treasury-exposed": { share: "share", amount: "centavos" },
	"fuel.subsidy-drag": { drag: "share" },
	"fuel.households-jump": { change: "share", amount: "centavos" },
	"command.road-crosses-water": { x: "tile", y: "tile" },
	"command.road-blocked": { x: "tile", y: "tile" },
	"command.road-too-steep": { rise: "metres", allowed: "metres", x: "tile", y: "tile" },
	"command.unknown-zone": { zone: "name" },
	"command.empty-area": {},
	"command.unknown-density": { density: "name" },
	"command.density-not-allowed": { density: "name", zone: "name" },
	"command.no-zone-for-density": { density: "name" },
	"command.cannot-survey": { government: "government" },
	"command.no-deposit": { building: "name", resource: "name" },
	"command.nothing-to-demolish": { x: "tile", y: "tile" },
	"command.not-road-owner": { owner: "government" },
	"command.unknown-road-design": { design: "name" },
	"command.segment-not-found": { segment: "name" },
	"command.building-not-found": { building: "name" },
	"command.nothing-to-renovate": { building: "building" },
	"command.not-an-upgrade": { building: "building", target: "building" },
	"command.grown-not-placed": { building: "building", from: "building" },
	"command.reservoir-drawn": {},
	"command.needs-river": {},
	"command.reservoir-too-small": { storage: "count", minimum: "count" },
	"command.reservoir-too-large": { tiles: "count" },
	"command.reservoir-floods-homes": { homes: "count", residents: "count" },
	"command.lot-size-out-of-range": { min: "metres", max: "metres" },
	"command.plat-one-zone": {},
	"command.invalid-toll": {},
	"command.invalid-street-name": { length: "number" },
	"command.litter-off": {},
	"command.invalid-litter-level": {},
	"command.unknown-line": { line: "name" },
	"command.invalid-frequency": { max: "count" },
	"command.no-depot": {},
	"command.depot-full": { berths: "count" },
	"command.stop-off-network": {},
	"command.route-unreachable": {},
	"command.unknown-tax": { tax: "name" },
	"command.tax-not-levied": { government: "government", tax: "tax" },
	"command.tax-rate-out-of-range": { max: "share" },
	"command.unknown-policy": { policy: "name" },
	"command.unknown-policy-parameter": { policy: "policy", parameter: "name" },
	"command.policy-parameter-out-of-range": {
		policy: "policy",
		parameter: "name",
		min: "number",
		max: "number",
		unit: "name",
	},
	"command.policy-parameter-off-step": {
		policy: "policy",
		parameter: "name",
		min: "number",
		step: "number",
		unit: "name",
	},
	"command.no-policy-in-force": { government: "government", key: "name" },
	"command.unknown-provider": { government: "government", provider: "name" },
	"command.invalid-loan-terms": { minMonths: "months", maxMonths: "months" },
	"command.in-arrears": { government: "government" },
	"command.no-shared-revenue": { government: "government" },
	"command.unknown-loan": { government: "government", loan: "name" },
	"command.repay-positive": {},
	"command.nothing-to-repay": { government: "government" },
	"command.invalid-agreement": { maxMonths: "months" },
	"command.unknown-agreement": { government: "government", agreement: "name" },
	"command.not-awaiting-answer": { government: "government", agreement: "name" },
	"command.request-needs-site": { building: "building" },
	"command.not-in-force": { government: "government", agreement: "name" },
	"command.bill-pending": { government: "government", bill: "name" },
	"command.not-vetoable": { government: "government", bill: "name" },
	"command.unknown-neighbourhood": { neighbourhood: "name" },
	"command.not-on-offer": { parcel: "name" },
	"command.waste-already-collected": {},
	"command.invalid-neighbourhood-name": { maxLength: "count" },
	"command.cannot-grade": { government: "government" },
	"command.height-not-a-number": {},
	"command.height-below-sea": { height: "metres", lowest: "metres" },
	"command.height-above-map": { height: "metres", highest: "metres" },
	"command.grade-occupied": { x: "tile", y: "tile" },
	"command.shape-blocked": { x: "tile", y: "tile", count: "count" },
	"command.already-level": {},
	"command.fill-under-water": { height: "metres", surface: "metres", x: "tile", y: "tile" },
	"command.out-of-map": {},
	"command.water-on-site": { x: "tile", y: "tile" },
	"command.road-on-site": { x: "tile", y: "tile" },
	"command.line-on-site": { x: "tile", y: "tile" },
	"command.line-crosses-water": { x: "tile", y: "tile" },
	"command.line-blocked": { x: "tile", y: "tile" },
	"command.unknown-network": { network: "name" },
	"command.unknown-line-design": { design: "name" },
	"command.building-on-site": {},
	"command.ground-too-low": { lowest: "metres", minimum: "metres" },
	"command.ground-too-high": { highest: "metres", maximum: "metres" },
	"command.ground-too-steep": { fall: "metres", maximum: "metres" },
	"command.needs-coast": {},
	"command.needs-water": {},
	"command.ground-too-soft": { load: "count", limit: "count" },
	"command.redevelop-footprint": { building: "building" },
	"command.no-waterside-lot": {},
	"command.no-connection": {},
	"command.sewer-unjoined": {},
	"command.intake-below-outfall": { distance: "metres" },
	"command.outfall-above-homes": { homes: "count" },
	"command.outfall-above-intake": { distance: "metres" },
	"command.sanitation-off": {},
	"command.sanitation-already-on": {},
	"command.no-river": {},
	"command.dredging-under-way": {},
	"command.canal-too-short": {},
	"command.canal-no-water": {},
	"command.canal-nothing-to-dig": {},
	"command.canal-crosses-street": { street: "name", x: "tile", y: "tile" },
	"command.canal-crosses-building": { building: "building", x: "tile", y: "tile" },
	"command.canal-outside": { x: "tile", y: "tile" },
	"command.no-outfall": {},
	"command.nothing-to-sewer": {},
	"command.no-water-seller": {},
	"command.buying-water": {},
	"command.no-upstream-towns": {},
	"command.basin-under-way": {},
	"command.invalid-basin": { maxYears: "number" },
	"command.invalid-bulk-water": { small: "m3/day", large: "m3/day", maxYears: "number" },
	"command.outside-jurisdiction": { government: "government" },
	"command.outside-limits": { x: "tile", y: "tile" },
	"command.area-not-whole-tiles": {},
	"command.not-a-tile": {},
	"command.insufficient-funds": { government: "government", balance: "centavos", cost: "centavos" },
	"command.actor-cannot-pay": { account: "account", building: "building" },
	"command.not-controlled": { government: "government" },
	"command.invalid-funding": {},
	"command.funder-national": { government: "government" },
	"command.line-unused": { reason: "name" },
	"command.funder-cannot-pay": {
		government: "government",
		balance: "centavos",
		amount: "centavos",
	},
	"command.funder-no-surplus": {
		government: "government",
		amount: "centavos",
		surplus: "centavos",
	},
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
