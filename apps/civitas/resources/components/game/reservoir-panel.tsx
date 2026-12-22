/**
 * The panel over the map once the player has marked out a river reservoir: how large it is, what
 * it holds and releases in a drought, what it costs and everything it drowns, with a build button
 * that names the homes it floods, so no home goes under water by a stray click.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { Point, Rect } from "~/app/services/simulation/geometry";
import type { ReservoirSummary } from "~/app/services/simulation/reservoirs";

import type { Locale } from "./language";

import { measure } from "./engine-messages";

/**
 * Everything `lost` lists in words, in the order a player weighs it: homes and who lives there,
 * other buildings, then roads and network lines; empty when it drowns nothing built.
 */
export function drownedLine(locale: Locale, lost: ReservoirSummary["lost"]): string {
	let { t } = locale;
	let parts: string[] = [];
	if (lost.homes > 0) {
		parts.push(
			t("reservoir.homesWithResidents", {
				homes: t("reservoir.homes", { count: lost.homes }),
				residents: t("reservoir.residents", { count: lost.residents }),
			}),
		);
	}
	if (lost.buildings.length > 0) {
		parts.push(t("reservoir.buildings", { count: lost.buildings.length }));
	}
	if (lost.roadTiles > 0) parts.push(t("reservoir.roads", { count: lost.roadTiles }));
	if (lost.lineTiles > 0) parts.push(t("reservoir.lines", { count: lost.lineTiles }));
	return new Intl.ListFormat(locale.tag).format(parts);
}

/**
 * The point on `area`'s edge nearest `from`, where a feeder main from the river meets the basin;
 * `from` itself when it lies inside.
 */
export function feederEnd(from: Point, area: Rect): Point {
	return {
		x: Math.min(Math.max(from.x, area.x), area.x + area.width),
		y: Math.min(Math.max(from.y, area.y), area.y + area.height),
	};
}

/**
 * Shows `summary` for the marked-out area; `cost` is in currency units, null until the engine
 * priced it. The form submits `choice` "build" or "cancel", and the build button asks to flood
 * the homes when `floodsHomes` is set.
 */
export function ReservoirPanel(
	handle: Handle<{
		summary: ReservoirSummary;
		cost: number | null;
		/** The part of `cost` paid as right of way, named beside it when above zero. */
		rightOfWay?: number;
		floodsHomes: boolean;
		locale: Locale;
	}>,
) {
	return () => {
		let { cost, floodsHomes, locale, rightOfWay = 0, summary } = handle.props;
		let { t } = locale;
		let drowned = drownedLine(locale, summary.lost);
		return (
			<form
				data-reservoir-panel
				aria-label={t("reservoir.group")}
				mix={css({
					display: "grid",
					gap: "0.375rem",
					fontSize: "0.8125rem",
					maxInlineSize: "22rem",
				})}
			>
				<strong>
					{t("reservoir.size", {
						hectares: summary.hectares.toLocaleString(locale.tag, { maximumFractionDigits: 1 }),
					})}
				</strong>
				<span>
					{t("reservoir.holds", {
						volume: locale.integer(Math.round(summary.storage)),
						release: measure(locale, "water", Math.round(summary.release)),
					})}
				</span>
				{summary.feeder === undefined ? null : (
					<span data-feeder>
						{t("reservoir.feeder", {
							length: (summary.feeder.length / 1000).toLocaleString(locale.tag, {
								maximumFractionDigits: 1,
							}),
							cost: locale.money(summary.feeder.cost),
						})}
					</span>
				)}
				{cost === null ? null : (
					<span data-cost>
						{rightOfWay > 0
							? t("notice.costWithRightOfWay", {
									cost: locale.money(cost),
									rightOfWay: locale.money(rightOfWay),
								})
							: t("reservoir.cost", { cost: locale.money(cost) })}
					</span>
				)}
				<span
					data-drowns
					style={{ color: floodsHomes ? "#c92a2a" : undefined }}
					mix={css({ fontWeight: "700" })}
				>
					{drowned === "" ? t("reservoir.nothing") : t("reservoir.drowns", { what: drowned })}
				</span>
				<div mix={css({ display: "flex", gap: "0.5rem" })}>
					<Button type="submit" size="sm" name="choice" value="build">
						{t(floodsHomes ? "reservoir.flood" : "reservoir.build")}
					</Button>
					<Button type="submit" size="sm" variant="ghost" name="choice" value="cancel">
						{t("reservoir.cancel")}
					</Button>
				</div>
			</form>
		);
	};
}
