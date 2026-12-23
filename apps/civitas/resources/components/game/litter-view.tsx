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

/** Districts the "Por distrito" detail lists at most: every one set apart, then the dirtiest. */
export const DISTRICTS_LISTED = 12;

/** One district in the detail: its index, name, litter and coverage. */
export interface LitterDistrict {
	district: number;
	name: string;
	dirt: number;
	coverage: DistrictCoverage;
}

/**
 * The districts the detail lists: those set apart from the city first, then the most littered,
 * up to `DISTRICTS_LISTED`; a district without a neighbourhood is named by its number.
 */
export function litterDistricts(locale: Locale, litter: LitterReport): LitterDistrict[] {
	let rows = Object.entries(litter.coverage).map(([key, coverage]) => ({
		district: Number(key),
		name: coverage.neighbourhood || locale.t("litter.unnamed", { district: Number(key) }),
		dirt: litter.dirt[key] ?? 0,
		coverage,
	}));
	let own = (row: LitterDistrict) => row.coverage.sweeping.own || row.coverage.bins.own;
	return rows
		.sort((a, b) => Number(own(b)) - Number(own(a)) || b.dirt - a.dirt || a.district - b.district)
		.slice(0, DISTRICTS_LISTED);
}

/**
 * The `set-litter-level` a district's form asks for, an empty choice returning that level to the
 * city's; null for any other form or a value the city does not offer.
 */
export function readLitterLevelCommand(
	data: FormData,
	intent: string | null,
	actor: string,
): Command | null {
	if (intent !== "set-litter-level") return null;
	let district = Number(data.get("district"));
	let sweeping = data.get("sweeping");
	let bins = data.get("bins");
	if (!Number.isInteger(district) || district < 0) return null;
	if (typeof sweeping !== "string" || typeof bins !== "string") return null;
	if (sweeping !== "" && !SWEEPING_LEVELS.includes(sweeping as SweepingLevel)) return null;
	if (bins !== "" && !BIN_LEVELS.includes(bins as BinLevel)) return null;
	return {
		type: "set-litter-level",
		actor,
		district,
		sweeping: sweeping === "" ? null : (sweeping as SweepingLevel),
		bins: bins === "" ? null : (bins as BinLevel),
	};
}

/** One district's form: its crews and bins against what it needs, and a level for each. */
function DistrictLevels(
	handle: Handle<{ locale: Locale; row: LitterDistrict; city: LitterReport }>,
) {
	return () => {
		let { city, locale, row } = handle.props;
		let { t } = locale;
		let { coverage, district } = row;
		let crews = new Intl.NumberFormat(locale.tag, { maximumFractionDigits: 1 });
		let monthly = (amount: number) => t("litter.perMonth", { amount: locale.money(amount) });
		return (
			<form
				data-litter-district={district}
				mix={css({
					display: "grid",
					gap: "0.25rem",
					margin: "0",
					paddingBlock: "0.375rem",
					borderBlockStart: "1px solid var(--hud-edge)",
				})}
			>
				<input type="hidden" name="district" value={String(district)} />
				<strong>
					{t("litter.districtLine", { name: row.name, dirt: locale.percent(row.dirt) })}
				</strong>
				<small mix={css({ color: "var(--hud-muted)", fontVariantNumeric: "tabular-nums" })}>
					{t("litter.coverage", {
						crews: crews.format(coverage.sweeping.have),
						crewsNeeded: crews.format(coverage.sweeping.need),
						bins: locale.integer(coverage.bins.have),
						binsNeeded: locale.integer(coverage.bins.need),
					})}
				</small>
				<div mix={css({ display: "grid", gridTemplateColumns: "auto 1fr", gap: "0.25rem 0.5rem" })}>
					<Label htmlFor={`sweeping-${district}`}>{t("litter.sweepingLabel")}</Label>
					<Select id={`sweeping-${district}`} name="sweeping">
						<Select.Option value="" selected={!coverage.sweeping.own}>
							{t("litter.sameAsCity", {
								level: t(`policies.catalog.street-sweeping.${city.sweeping}.name`),
							})}
						</Select.Option>
						{SWEEPING_LEVELS.map((level) => (
							<Select.Option
								key={level}
								value={level}
								selected={coverage.sweeping.own && coverage.sweeping.level === level}
							>
								{t("litter.levelOption", {
									level: t(`policies.catalog.street-sweeping.${level}.name`),
									cost: monthly(coverage.costs.sweeping[level]),
								})}
							</Select.Option>
						))}
					</Select>
					<Label htmlFor={`bins-${district}`}>{t("litter.binsLabel")}</Label>
					<Select id={`bins-${district}`} name="bins">
						<Select.Option value="" selected={!coverage.bins.own}>
							{t("litter.sameAsCity", {
								level: t(`policies.catalog.litter-bins.${city.bins}.name`),
							})}
						</Select.Option>
						{BIN_LEVELS.map((level) => (
							<Select.Option
								key={level}
								value={level}
								selected={coverage.bins.own && coverage.bins.level === level}
							>
								{t("litter.levelOption", {
									level: t(`policies.catalog.litter-bins.${level}.name`),
									cost:
										coverage.costs.bins[level].install > 0
											? t("litter.withInstall", {
													monthly: locale.money(coverage.costs.bins[level].monthly),
													install: locale.money(coverage.costs.bins[level].install),
												})
											: monthly(coverage.costs.bins[level].monthly),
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
					let rows = litterDistricts(locale, litter);
					if (rows.length === 0) return null;
					return (
						<details data-litter-districts>
							<summary>{t("litter.byDistrict")}</summary>
							<small mix={css({ color: "var(--hud-muted)" })}>{t("litter.byDistrictWhy")}</small>
							{rows.map((row) => (
								<DistrictLevels key={row.district} locale={locale} row={row} city={litter} />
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
