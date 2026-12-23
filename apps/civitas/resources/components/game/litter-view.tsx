/**
 * Street litter on the page: the map view's colours and legend, the Laws window's block that prices
 * every sweeping, bin and campaign level beside the decrees and names the dirtiest street, and the
 * road card's row. Every figure comes from the engine's monthly litter report.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { iife } from "@sdxc/iife";
import { Button, Label, Select } from "@sdxc/ui";
import { css } from "remix/component";

import type { Command } from "~/app/services/simulation/commands";
import type { Point } from "~/app/services/simulation/geometry";
import type {
	BinLevel,
	DirtiestStreet,
	DistrictCoverage,
	LitterReport,
	SweepingLevel,
} from "~/app/services/simulation/litter";

import { NOTICEABLE_LITTER } from "~/app/services/simulation/litter";
import { segmentTiles } from "~/app/services/simulation/road-graph";

import type { Locale } from "./language";
import type { WorldView } from "./view";

import { hudSurface } from "./hud";
import { streetTitle } from "./road";
import { segmentAt } from "./view";

/** Litter from which the map and legend call a street filthy. */
export const FILTHY_LITTER = 0.4;

/** The legend's bands, cleanest first, by the litter each starts at and its colour. */
export const LITTER_BANDS: ReadonlyArray<{
	band: "light" | "dirty" | "filthy";
	from: number;
	color: string;
}> = [
	{ band: "light", from: 0, color: "#c9b458" },
	{ band: "dirty", from: NOTICEABLE_LITTER, color: "#c47a2c" },
	{ band: "filthy", from: FILTHY_LITTER, color: "#7a3b16" },
];

const SWEEPING_LEVELS: ReadonlyArray<SweepingLevel> = ["none", "basic", "standard", "intensive"];
const BIN_LEVELS: ReadonlyArray<BinLevel> = ["few", "enough", "many"];

/** The colour a road segment with `dirt` litter is drawn in. */
export function litterColor(dirt: number): string {
	let color = LITTER_BANDS[0]!.color;
	for (let band of LITTER_BANDS) if (dirt >= band.from) color = band.color;
	return color;
}

/** The dirtiest street's name, as its signs read, falling back to its number. */
export function dirtiestName(locale: Locale, view: WorldView, dirtiest: DirtiestStreet): string {
	let segment = view.roads.segments[dirtiest.segment];
	let title = segment === undefined ? null : streetTitle(locale, segment);
	return title ?? dirtiest.name ?? dirtiest.street;
}

/** What makes the dirtiest street dirty, in the engine's figures: crews, bins, shops and buses. */
export function dirtiestFacts(locale: Locale, dirtiest: DirtiestStreet): string {
	let { t } = locale;
	let facts = [
		dirtiest.sweptEveryDays === null
			? t("litter.unswept")
			: t("litter.sweptEvery", { days: dirtiest.sweptEveryDays }),
		t("litter.binsShare", { share: locale.percent(dirtiest.binsShare) }),
		t("litter.shops", { count: dirtiest.shops }),
	];
	if (dirtiest.busStop) facts.push(t("litter.busStop"));
	return facts.join(" · ");
}

/** The tile in the middle of the dirtiest street's segment, to select and frame it; null if gone. */
export function dirtiestTile(view: WorldView, dirtiest: DirtiestStreet): Point | null {
	let segment = view.roads.segments[dirtiest.segment];
	if (segment === undefined) return null;
	let tiles = segmentTiles(view.roads, segment);
	return tiles[Math.floor(tiles.length / 2)] ?? null;
}

/** Neighbourhoods the "Por distrito" detail lists at most: those set apart, then the dirtiest. */
export const NEIGHBOURHOODS_LISTED = 12;

/** The choice that keeps each part of a neighbourhood at the level it already has. */
export const KEEP_LEVELS = "keep";

/**
 * One kind of cleaning across a neighbourhood's districts: its crews or bins against what they
 * need, and the level they share: "city" when they all follow the city, "mixed" when they differ.
 */
export interface NeighbourhoodCoverage<Level extends string> {
	have: number;
	need: number;
	level: Level | "city" | "mixed";
}

/** One row of the detail: a neighbourhood with the districts it spreads over, summed. */
export interface LitterNeighbourhood {
	/** The neighbourhood's name, or "" for districts no neighbourhood names. */
	key: string;
	name: string;
	districts: number[];
	/** Its most littered district's share. */
	dirt: number;
	sweeping: NeighbourhoodCoverage<SweepingLevel>;
	bins: NeighbourhoodCoverage<BinLevel>;
	costs: DistrictCoverage["costs"];
}

/** The level the districts share for one kind of cleaning, read off each district's coverage. */
function sharedLevel<Level extends string>(
	parts: ReadonlyArray<{ level: Level; own: boolean }>,
): Level | "city" | "mixed" {
	let levels = new Set(parts.map((part) => (part.own ? part.level : "city")));
	if (levels.size !== 1) return "mixed";
	return [...levels][0] as Level | "city";
}

/**
 * The detail's rows: a neighbourhood's districts summed into one, so the player sets its cleaning
 * once; districts needing neither sweepers nor bins drop out, and those no neighbourhood names
 * share one row. Rows set apart from the city come first, then the most littered.
 */
export function litterNeighbourhoods(locale: Locale, litter: LitterReport): LitterNeighbourhood[] {
	let groups = new Map<string, Array<{ district: number; coverage: DistrictCoverage }>>();
	for (let [key, coverage] of Object.entries(litter.coverage)) {
		if (coverage.sweeping.need === 0 && coverage.bins.need === 0) continue;
		let group = groups.get(coverage.neighbourhood) ?? [];
		group.push({ district: Number(key), coverage });
		groups.set(coverage.neighbourhood, group);
	}
	let rows = [...groups].map(([key, parts]) => neighbourhoodRow(locale, litter, key, parts));
	let own = (row: LitterNeighbourhood) =>
		row.sweeping.level !== "city" || row.bins.level !== "city";
	return rows
		.sort(
			(a, b) => Number(own(b)) - Number(own(a)) || b.dirt - a.dirt || a.name.localeCompare(b.name),
		)
		.slice(0, NEIGHBOURHOODS_LISTED);
}

/** One neighbourhood's districts summed: crews, bins, each level's cost and the worst litter. */
function neighbourhoodRow(
	locale: Locale,
	litter: LitterReport,
	key: string,
	parts: ReadonlyArray<{ district: number; coverage: DistrictCoverage }>,
): LitterNeighbourhood {
	let sum = (pick: (coverage: DistrictCoverage) => number) =>
		parts.reduce((total, part) => total + pick(part.coverage), 0);
	let sweepingCosts = Object.fromEntries(
		SWEEPING_LEVELS.map((level) => [level, sum((coverage) => coverage.costs.sweeping[level])]),
	) as Record<SweepingLevel, number>;
	let binCosts = Object.fromEntries(
		BIN_LEVELS.map((level) => [
			level,
			{
				monthly: sum((coverage) => coverage.costs.bins[level].monthly),
				install: sum((coverage) => coverage.costs.bins[level].install),
			},
		]),
	) as Record<BinLevel, { monthly: number; install: number }>;
	return {
		key,
		name: key === "" ? locale.t("litter.unnamed") : key,
		districts: parts.map((part) => part.district).sort((a, b) => a - b),
		dirt: Math.max(0, ...parts.map((part) => litter.dirt[String(part.district)] ?? 0)),
		sweeping: {
			have: sum((coverage) => coverage.sweeping.have),
			need: sum((coverage) => coverage.sweeping.need),
			level: sharedLevel(parts.map((part) => part.coverage.sweeping)),
		},
		bins: {
			have: sum((coverage) => coverage.bins.have),
			need: sum((coverage) => coverage.bins.need),
			level: sharedLevel(parts.map((part) => part.coverage.bins)),
		},
		costs: { sweeping: sweepingCosts, bins: binCosts },
	};
}

/** A select's answer as a command field: the city's level, a level of its own, or left out. */
function chosenLevel<Level extends string>(
	value: FormDataEntryValue | null,
	levels: ReadonlyArray<Level>,
): { ok: true; level?: Level | null } | { ok: false } {
	if (value === KEEP_LEVELS) return { ok: true };
	if (value === "") return { ok: true, level: null };
	if (typeof value === "string" && levels.includes(value as Level)) {
		return { ok: true, level: value as Level };
	}
	return { ok: false };
}

/**
 * One `set-litter-level` for each district a neighbourhood's form names: an empty choice returns
 * that level to the city's, and keeping a mixed neighbourhood as it is leaves the level out. None
 * for any other form or a value the city does not offer.
 */
export function readLitterLevelCommands(
	data: FormData,
	intent: string | null,
	actor: string,
): Command[] {
	if (intent !== "set-litter-level") return [];
	let listed = data.get("districts");
	let districts = (typeof listed === "string" ? listed : "")
		.split(",")
		.filter((part) => part !== "")
		.map(Number);
	if (
		districts.length === 0 ||
		districts.some((district) => !Number.isInteger(district) || district < 0)
	) {
		return [];
	}
	let sweeping = chosenLevel(data.get("sweeping"), SWEEPING_LEVELS);
	let bins = chosenLevel(data.get("bins"), BIN_LEVELS);
	if (!sweeping.ok || !bins.ok) return [];
	if (sweeping.level === undefined && bins.level === undefined) return [];
	return districts.map((district) => ({
		type: "set-litter-level",
		actor,
		district,
		...(sweeping.level === undefined ? {} : { sweeping: sweeping.level }),
		...(bins.level === undefined ? {} : { bins: bins.level }),
	}));
}

/** One neighbourhood's form: its crews and bins against what it needs, and a level for each. */
function DistrictLevels(
	handle: Handle<{ locale: Locale; row: LitterNeighbourhood; city: LitterReport }>,
) {
	return () => {
		let { city, locale, row } = handle.props;
		let { t } = locale;
		let crews = new Intl.NumberFormat(locale.tag, { maximumFractionDigits: 1 });
		let monthly = (amount: number) => t("litter.perMonth", { amount: locale.money(amount) });
		let id = `${row.key || "unnamed"}`.replace(/\W+/g, "-");
		return (
			<form
				data-litter-district={row.key}
				mix={css({
					display: "grid",
					gap: "0.25rem",
					margin: "0",
					paddingBlock: "0.375rem",
					borderBlockStart: "1px solid var(--hud-edge)",
				})}
			>
				<input type="hidden" name="districts" value={row.districts.join(",")} />
				<strong>
					{t("litter.districtLine", { name: row.name, dirt: locale.percent(row.dirt) })}
				</strong>
				<small mix={css({ color: "var(--hud-muted)", fontVariantNumeric: "tabular-nums" })}>
					{t("litter.coverage", {
						crews: crews.format(row.sweeping.have),
						crewsNeeded: crews.format(row.sweeping.need),
						bins: locale.integer(row.bins.have),
						binsNeeded: locale.integer(row.bins.need),
					})}
				</small>
				<div mix={css({ display: "grid", gridTemplateColumns: "auto 1fr", gap: "0.25rem 0.5rem" })}>
					<Label htmlFor={`sweeping-${id}`}>{t("litter.sweepingLabel")}</Label>
					<Select id={`sweeping-${id}`} name="sweeping">
						{row.sweeping.level === "mixed" ? (
							<Select.Option value={KEEP_LEVELS} selected>
								{t("litter.mixed")}
							</Select.Option>
						) : null}
						<Select.Option value="" selected={row.sweeping.level === "city"}>
							{t("litter.sameAsCity", {
								level: t(`policies.catalog.street-sweeping.${city.sweeping}.name`),
							})}
						</Select.Option>
						{SWEEPING_LEVELS.map((level) => (
							<Select.Option key={level} value={level} selected={row.sweeping.level === level}>
								{t("litter.levelOption", {
									level: t(`policies.catalog.street-sweeping.${level}.name`),
									cost: monthly(row.costs.sweeping[level]),
								})}
							</Select.Option>
						))}
					</Select>
					<Label htmlFor={`bins-${id}`}>{t("litter.binsLabel")}</Label>
					<Select id={`bins-${id}`} name="bins">
						{row.bins.level === "mixed" ? (
							<Select.Option value={KEEP_LEVELS} selected>
								{t("litter.mixed")}
							</Select.Option>
						) : null}
						<Select.Option value="" selected={row.bins.level === "city"}>
							{t("litter.sameAsCity", {
								level: t(`policies.catalog.litter-bins.${city.bins}.name`),
							})}
						</Select.Option>
						{BIN_LEVELS.map((level) => (
							<Select.Option key={level} value={level} selected={row.bins.level === level}>
								{t("litter.levelOption", {
									level: t(`policies.catalog.litter-bins.${level}.name`),
									cost:
										row.costs.bins[level].install > 0
											? t("litter.withInstall", {
													monthly: locale.money(row.costs.bins[level].monthly),
													install: locale.money(row.costs.bins[level].install),
												})
											: monthly(row.costs.bins[level].monthly),
								})}
							</Select.Option>
						))}
					</Select>
				</div>
				<div>
					<Button type="submit" size="sm" variant="outline" name="intent" value="set-litter-level">
						{t("litter.apply")}
					</Button>
				</div>
			</form>
		);
	};
}

/** The road card's litter row for a tile on a littered street; empty without the report. */
export function litterRows(
	locale: Locale,
	view: WorldView,
	tile: Point,
): Array<readonly [string, string]> {
	let litter = view.diagnostics.litter;
	let segment = segmentAt(view, tile);
	if (litter == null || segment === undefined) return [];
	let dirt = litter.segments[segment.id] ?? 0;
	let { t } = locale;
	let rows: Array<readonly [string, string]> = [
		[t("litter.street"), t(`litter.bands.${bandOf(dirt)}`, { dirt: locale.percent(dirt) })],
	];
	if (litter.dirtiest?.segment === segment.id) {
		rows.push([t("litter.dirtiest"), t(`litter.causes.${litter.dirtiest.cause}`)]);
	}
	return rows;
}

/** The band a street with `dirt` litter falls in; under the first threshold it reads clean. */
function bandOf(dirt: number): "clean" | "light" | "dirty" | "filthy" {
	if (dirt < 0.02) return "clean";
	if (dirt < NOTICEABLE_LITTER) return "light";
	return dirt < FILTHY_LITTER ? "dirty" : "filthy";
}

/**
 * The map view's legend: the three bands and how littered the city is where people live; nothing
 * while the view is off or the game keeps no litter.
 */
export function LitterLegend(
	handle: Handle<{ locale: Locale; view: WorldView | null; shown: boolean }>,
) {
	return () => {
		let { locale, shown, view } = handle.props;
		let litter = view?.diagnostics.litter;
		if (!shown || litter == null) return null;
		let { t } = locale;
		return (
			<figure
				data-litter-legend
				mix={[
					hudSurface(),
					css({
						margin: "0",
						justifySelf: "center",
						inlineSize: "fit-content",
						maxInlineSize: "100%",
						padding: "0.375rem 0.75rem",
						borderRadius: "12px",
						display: "flex",
						flexWrap: "wrap",
						alignItems: "center",
						gap: "0.5rem 0.875rem",
						fontSize: "0.75rem",
						pointerEvents: "auto",
					}),
				]}
			>
				<figcaption mix={css({ fontWeight: "800" })}>
					{t("litter.legend", { share: locale.percent(litter.share) })}
				</figcaption>
				{LITTER_BANDS.map(({ band, color }) => (
					<span key={band} mix={css({ display: "flex", alignItems: "center", gap: "0.375rem" })}>
						<span
							aria-hidden="true"
							style={{ backgroundColor: color }}
							mix={css({ inlineSize: "1.25rem", blockSize: "0.375rem", borderRadius: "999px" })}
						/>
						{t(`litter.bandNames.${band}`)}
					</span>
				))}
			</figure>
		);
	};
}

/**
 * The Laws window's street cleaning block: what each level would cost this month beside the one in
 * force, when the campaign pays for itself, and the dirtiest street with a button to see it.
 */
export function LitterPanel(handle: Handle<{ locale: Locale; view: WorldView }>) {
	return () => {
		let { locale, view } = handle.props;
		let litter = view.diagnostics.litter;
		if (litter == null) return null;
		let { t } = locale;
		let costs = litter.levelCosts;
		let row = css({
			display: "flex",
			justifyContent: "space-between",
			gap: "0.75rem",
			fontVariantNumeric: "tabular-nums",
		});
		let current = css({ fontWeight: "800" });
		let monthly = (amount: number) => t("litter.perMonth", { amount: locale.money(amount) });
		return (
			<section
				data-litter-panel
				mix={css({ display: "grid", gap: "0.375rem", fontSize: "0.8125rem" })}
			>
				<h3 mix={css({ margin: "0", fontSize: "0.875rem" })}>{t("litter.title")}</h3>
				<p mix={css({ margin: "0", fontSize: "0.75rem", color: "var(--hud-muted)" })}>
					{t("litter.why", { share: locale.percent(litter.share) })}
				</p>
				<details data-litter-costs>
					<summary>{t("litter.costs")}</summary>
					<div mix={css({ display: "grid", gap: "0.125rem", marginBlockStart: "0.25rem" })}>
						{SWEEPING_LEVELS.map((level) => (
							<span
								key={level}
								data-sweeping={level}
								mix={level === litter.sweeping ? [row, current] : row}
							>
								<span>{t(`policies.catalog.street-sweeping.${level}.name`)}</span>
								<span>{monthly(costs.sweeping[level])}</span>
							</span>
						))}
						{BIN_LEVELS.map((level) => (
							<span
								key={level}
								data-bins={level}
								mix={level === litter.bins ? [row, current] : row}
							>
								<span>{t(`policies.catalog.litter-bins.${level}.name`)}</span>
								<span>
									{costs.bins[level].install > 0
										? t("litter.withInstall", {
												monthly: locale.money(costs.bins[level].monthly),
												install: locale.money(costs.bins[level].install),
											})
										: monthly(costs.bins[level].monthly)}
								</span>
							</span>
						))}
						<span data-campaign mix={litter.campaign ? [row, current] : row}>
							<span>{t("policies.catalog.litter-campaign.on.name")}</span>
							<span>{monthly(costs.campaign)}</span>
						</span>
					</div>
				</details>
				{!litter.campaign ? null : (
					<span data-campaign-pays>
						{litter.campaignPaysIn === null
							? t("litter.campaignNever")
							: t("litter.campaignPays", { months: litter.campaignPaysIn })}
					</span>
				)}
				{iife(() => {
					let rows = litterNeighbourhoods(locale, litter);
					if (rows.length === 0) return null;
					return (
						<details data-litter-districts>
							<summary>{t("litter.byDistrict")}</summary>
							<small mix={css({ color: "var(--hud-muted)" })}>{t("litter.byDistrictWhy")}</small>
							{rows.map((row) => (
								<DistrictLevels key={row.key} locale={locale} row={row} city={litter} />
							))}
						</details>
					);
				})}
				<span data-litter-habit mix={css({ color: "var(--hud-muted)", fontSize: "0.75rem" })}>
					{t("litter.habit", {
						habit: locale.percent(litter.habit),
						target: locale.percent(litter.habitTarget),
					})}
				</span>
				{litter.dirtiest === null ? null : (
					<div data-litter-dirtiest mix={css({ display: "grid", gap: "0.25rem" })}>
						<span>
							{t("litter.dirtiestLine", {
								street: dirtiestName(locale, view, litter.dirtiest),
								dirt: locale.percent(litter.dirtiest.dirt),
								cause: t(`litter.causes.${litter.dirtiest.cause}`),
							})}
						</span>
						<small mix={css({ color: "var(--hud-muted)" })}>
							{dirtiestFacts(locale, litter.dirtiest)}
						</small>
						<div>
							<Button type="button" size="sm" variant="outline" data-litter-show>
								{t("rail.showOnMap")}
							</Button>
						</div>
					</div>
				)}
			</section>
		);
	};
}
