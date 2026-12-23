/**
 * Taxes by kind and by the government that levies them: every government holding the taxation
 * power and levying a kind over a territory collects it there, at its own rate, so a national and
 * a local tax on the same base stack. Which kinds each government levies is constitutional data.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Government, PropertyBand, TaxKind, TaxRates, WorldState } from "./types";
import type { World } from "./world";

import { roundCentavos } from "./money";

/** The highest tax rate any government may set, as a fraction. */
export const MAX_TAX_RATE = 0.5;

/** The property tax's bands, from $ to $$$$$. */
export const PROPERTY_BANDS: ReadonlyArray<PropertyBand> = [
	"property1",
	"property2",
	"property3",
	"property4",
	"property5",
];

/**
 * The property tax band each social class pays in, by class index: extreme lower and lower in $,
 * working and lower middle in $$, middle in $$$, upper middle in $$$$, the new rich and old money
 * in $$$$$. The tax follows the family, so a band's rate reaches only the classes in it.
 */
export const CLASS_BAND: ReadonlyArray<PropertyBand> = [
	"property1",
	"property1",
	"property2",
	"property2",
	"property3",
	"property4",
	"property5",
	"property5",
];

/**
 * The rates a city levying the property tax starts with, by band, as fractions of a home's
 * rental value a month: rising with the band, near 6% on a town's mix of families.
 */
export const DEFAULT_PROPERTY_RATES: Readonly<Record<PropertyBand, number>> = {
	property1: 0.03,
	property2: 0.05,
	property3: 0.07,
	property4: 0.09,
	property5: 0.12,
};

/** Whether `tax` is one of the property tax's bands. */
export function isPropertyBand(tax: string): tax is PropertyBand {
	return (PROPERTY_BANDS as ReadonlyArray<string>).includes(tax);
}

/** The general property tax rate: the mean of the five bands' rates, which the general control moves. */
export function propertyLevel(rates: TaxRates): number {
	return PROPERTY_BANDS.reduce((sum, band) => sum + rates[band], 0) / PROPERTY_BANDS.length;
}

/**
 * The five bands' rates with their mean moved to `level`, keeping their spread: scaled together
 * when any is set, and spread as the defaults are when all stand at zero. None passes the cap.
 */
export function propertyRatesAt(rates: TaxRates, level: number): Record<PropertyBand, number> {
	let current = propertyLevel(rates);
	let base = current > 0 ? rates : DEFAULT_PROPERTY_RATES;
	let mean = current > 0 ? current : propertyLevel({ ...rates, ...DEFAULT_PROPERTY_RATES });
	let out = { ...DEFAULT_PROPERTY_RATES };
	for (let band of PROPERTY_BANDS) {
		out[band] = Math.round(Math.min(MAX_TAX_RATE, (base[band] * level) / mean) * 10_000) / 10_000;
	}
	return out;
}

/** The town size, in residents, from which the property tax starts to be collected. */
export const PROPERTY_TAX_START = 1_000;

/** The town size from which the property tax is collected at its full rates. */
export const PROPERTY_TAX_FULL = 3_000;

/**
 * The share of its rates the property tax collects at the town's size: none below
 * `PROPERTY_TAX_START`, rising evenly to all of it at `PROPERTY_TAX_FULL`, so a new town's start
 * pays nothing and no step jumps.
 */
export function propertyPhase(world: {
	data: Pick<WorldState, "population">;
	municipality: string;
}): number {
	let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
	let residents = cohorts.reduce((sum, count) => sum + count, 0);
	let phase = (residents - PROPERTY_TAX_START) / (PROPERTY_TAX_FULL - PROPERTY_TAX_START);
	return Math.min(1, Math.max(0, phase));
}

/**
 * The property tax rate a family of class `index` pays on its home's rental value, every levying
 * government's rate on its band added and phased in by town size; with no class, the average
 * over the city's families.
 */
export function propertyRate(
	world: {
		data: Pick<WorldState, "governments" | "territories" | "population">;
		municipality: string;
	},
	index?: number,
): number {
	let phase = propertyPhase(world);
	let rate = (band: PropertyBand) => phase * levyRate(world.data, world.municipality, band);
	if (index !== undefined) return rate(CLASS_BAND[index] ?? "property3");
	let classes = world.data.population[world.municipality]?.classes ?? [];
	let total = classes.reduce((sum, count) => sum + count, 0);
	if (total === 0) return rate("property2");
	return classes.reduce(
		(sum, count, i) => sum + (count / total) * rate(CLASS_BAND[i] ?? "property3"),
		0,
	);
}

/** The rate in force on `tax` in `rates`: the general property tax reads as the bands' mean. */
export function taxRateOf(rates: TaxRates, tax: TaxKind | "property"): number {
	return tax === "property" ? propertyLevel(rates) : rates[tax];
}

/** How far ahead another band's families must be before a home's shown band changes to it. */
export const BAND_LEAD = 1.2;

/**
 * The band a home shows: the band most of its families pay in, unless `previous` still holds at
 * least the leader's count over `BAND_LEAD`. Undefined for a home nobody lives in.
 */
export function homeBand(
	classes: ReadonlyArray<number> | undefined,
	previous: PropertyBand | undefined,
): PropertyBand | undefined {
	let counts = new Map<PropertyBand, number>();
	for (let [index, count] of (classes ?? []).entries()) {
		let band = CLASS_BAND[index] ?? "property3";
		counts.set(band, (counts.get(band) ?? 0) + count);
	}
	let leader: PropertyBand | undefined;
	for (let band of PROPERTY_BANDS) {
		if ((counts.get(band) ?? 0) > (leader === undefined ? 0 : (counts.get(leader) ?? 0)))
			leader = band;
	}
	if (leader === undefined) return undefined;
	let held = previous === undefined ? 0 : (counts.get(previous) ?? 0);
	return held > 0 && held * BAND_LEAD >= (counts.get(leader) ?? 0) ? previous : leader;
}

/** The ledger reason each kind of tax is booked under. */
export const TAX_REASONS: Readonly<Record<TaxKind, string>> = {
	income: "income-tax",
	business: "business-tax",
	property1: "property-tax-1",
	property2: "property-tax-2",
	property3: "property-tax-3",
	property4: "property-tax-4",
	property5: "property-tax-5",
};

/**
 * The governments that levy `kind` over `territory`, innermost first: the territory's own
 * government, then each enclosing one, as long as it holds the taxation power.
 */
export function levyingGovernments(
	state: Pick<WorldState, "governments" | "territories">,
	territory: string,
	kind: TaxKind,
): Government[] {
	let levying: Government[] = [];
	let current: string | null = territory;
	while (current !== null) {
		for (let government of Object.values(state.governments)) {
			if (government.jurisdiction !== current) continue;
			if (!government.powers.includes("taxation") || !government.levies.includes(kind)) continue;
			levying.push(government);
		}
		current = state.territories[current]?.parent ?? null;
	}
	return levying;
}

/**
 * The rate `kind` is collected at over `territory`: every levying government's rate added, so a
 * household budgets for the tax it pays whichever government collects it.
 */
export function levyRate(
	state: Pick<WorldState, "governments" | "territories">,
	territory: string,
	kind: TaxKind,
): number {
	return levyingGovernments(state, territory, kind).reduce(
		(sum, government) => sum + government.taxRates[kind],
		0,
	);
}

/** The ledger reason each kind of tax collected outside the playable city is booked under. */
export const REGIONAL_TAX_REASONS: Readonly<Record<TaxKind, string>> = {
	income: "regional-income-tax",
	business: "regional-business-tax",
	property1: "regional-property-tax-1",
	property2: "regional-property-tax-2",
	property3: "regional-property-tax-3",
	property4: "regional-property-tax-4",
	property5: "regional-property-tax-5",
};

/**
 * Collects `kind` on `base` centavos from `payer` for every government levying it over
 * `territory`, innermost first, and returns what was paid; a payer short of money pays what it
 * has. Taxes collected outside the playable city are booked apart, so revenue sharing pools
 * only what was collected in the city.
 */
export function collectTax(
	world: World,
	payer: string,
	base: number,
	kind: TaxKind,
	territory: string = world.municipality,
): number {
	let reason = territory === world.municipality ? TAX_REASONS[kind] : REGIONAL_TAX_REASONS[kind];
	let paid = 0;
	for (let government of levyingGovernments(world.data, territory, kind)) {
		let tax = roundCentavos(base * government.taxRates[kind]);
		paid += world.transfer(payer, government.account, tax, reason);
	}
	return paid;
}
