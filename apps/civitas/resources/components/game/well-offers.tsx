/**
 * The wells a town can sink, from the engine's offers: where each goes, the water it gives on
 * the ground there, and what it costs to build and to run, cheapest over ten years marked. Each
 * row is a form the page places at its site with its lines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { WellOption } from "~/app/services/simulation/well-offers";

import { toUnits } from "~/app/services/simulation/money";

import type { Locale } from "./language";

import { buildingName } from "./names";

/** The town's well offers, one form per option in the engine's order; nothing when there are none. */
export function WellOffersPanel(
	handle: Handle<{ locale: Locale; offers: ReadonlyArray<WellOption> }>,
) {
	return () => {
		let { locale, offers } = handle.props;
		if (offers.length === 0) return null;
		return (
			<section data-wells mix={css({ display: "grid", gap: "0.5rem", fontSize: "0.75rem" })}>
				<strong>{locale.t("wells.title")}</strong>
				<span mix={css({ color: "var(--hud-muted)" })}>{locale.t("wells.why")}</span>
				{offers.map((option, index) => (
					<WellRow
						key={`${option.building}:${option.site.x}:${option.site.y}`}
						locale={locale}
						option={option}
						cheapest={index === 0}
					/>
				))}
			</section>
		);
	};
}

/** One well: its type and site, its daily water against capacity, and its price two ways. */
function WellRow(handle: Handle<{ locale: Locale; option: WellOption; cheapest: boolean }>) {
	return () => {
		let { cheapest, locale, option } = handle.props;
		let { t } = locale;
		let money = (centavos: number) => locale.money(toUnits(centavos));
		return (
			<form
				data-well={option.choice}
				data-place=""
				mix={css({
					display: "grid",
					gridTemplateColumns: "minmax(0, 1fr) auto",
					alignItems: "center",
					gap: "0.125rem 0.75rem",
					margin: "0",
					"& small": { color: "var(--hud-muted)", fontVariantNumeric: "tabular-nums" },
				})}
			>
				<input type="hidden" name="building" value={option.building} />
				<input type="hidden" name="x" value={String(option.site.x)} />
				<input type="hidden" name="y" value={String(option.site.y)} />
				<input type="hidden" name="connect" value="true" />
				<span>
					{buildingName(locale, option.building)} · {t(`wells.choice.${option.choice}`)}
					{cheapest ? (
						<strong data-well-cheapest mix={css({ marginInlineStart: "0.375rem" })}>
							{t("wells.cheapest")}
						</strong>
					) : null}
					<br />
					<small>
						{t("wells.water", {
							volume: locale.integer(Math.round(option.capacity * option.yield)),
							capacity: locale.integer(option.capacity),
							yield: locale.percent(option.yield),
						})}
					</small>
					<br />
					<small data-well-price>
						{t("wells.price", {
							cost: money(option.cost),
							monthly: money(option.monthly),
							tenYears: money(option.tenYears),
						})}
					</small>
				</span>
				<Button type="submit" size="sm" variant={cheapest ? "solid" : "outline"}>
					{t("wells.build")}
				</Button>
			</form>
		);
	};
}
