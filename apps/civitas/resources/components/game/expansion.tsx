/**
 * Under the inspector, how the selected building grows on its own site: the button to start
 * growing into the type the catalog names as its expansion, or the date the growth ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { Building } from "~/app/services/simulation/types";

import { BUILDING_TYPES } from "~/app/services/simulation/catalog";

import type { Locale } from "./language";

import { buildingName } from "./names";

/** Days in a game year, so a growth's duration reads in years once it passes one. */
const DAYS_PER_YEAR = 365;

/**
 * The expansion line for `building`: while it grows, what it becomes and when, and the engine
 * refuses any other upgrade meanwhile; for an operating building the player owns whose type
 * names an expansion, a form whose submit asks to start it. Nothing otherwise.
 */
export function Expansion(handle: Handle<{ building: Building; owned: boolean; locale: Locale }>) {
	return () => {
		let { building, owned, locale } = handle.props;
		let { t } = locale;
		if (building.expanding !== undefined) {
			return (
				<p data-expanding mix={css({ margin: "0", fontSize: "0.8125rem" })}>
					{t("expansion.underway", {
						building: buildingName(locale, building.expanding),
						date: building.completesAt === undefined ? "—" : locale.date(building.completesAt),
					})}
				</p>
			);
		}
		let to = BUILDING_TYPES[building.type]?.expansion;
		if (to === undefined || !owned || building.status !== "operating") return null;
		let days = BUILDING_TYPES[to]?.constructionDays ?? 0;
		return (
			<form data-expansion mix={css({ display: "grid", gap: "0.25rem", justifyItems: "start" })}>
				<input type="hidden" name="building" value={building.id} />
				<input type="hidden" name="to" value={to} />
				<Button type="submit" size="sm">
					{t("expansion.start", { building: buildingName(locale, to) })}
				</Button>
				<span mix={css({ fontSize: "0.75rem", color: "var(--hud-muted)" })}>
					{days >= DAYS_PER_YEAR
						? t("expansion.years", { count: Math.round(days / DAYS_PER_YEAR) })
						: t("expansion.days", { count: days })}
				</span>
			</form>
		);
	};
}
