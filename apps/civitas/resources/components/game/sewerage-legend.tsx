/**
 * The sanitation view's legend: how many buildings send their sewage to treatment, raw to the
 * water, to a cesspit or overflowing, each with its map colour, and the offers to sewer the
 * streets that lack one folded under it, so the view that shows the gaps also fills them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { SewerOffers } from "~/app/services/simulation/commands";
import type { Sewerage } from "~/app/services/simulation/sewerage";

import type { Locale } from "./language";
import type { SewageFate } from "./sewerage-view";

import { hudSurface } from "./hud";
import { SewerOffersPanel } from "./sewer-offers";
import { SEWAGE_COLORS, sewageCounts } from "./sewerage-view";

/** The fates the legend lists, those of buildings that make sewage. */
const LEGEND_FATES: ReadonlyArray<Exclude<SewageFate, "none">> = [
	"treated",
	"untreated",
	"cesspit",
	"overflowing",
];

/**
 * The legend for `sewerage`, or a line saying it is on its way before the engine answers; the
 * offers show once the engine has quoted them and some street still lacks a sewer, and before
 * the player has an outfall the legend says one comes first.
 */
export function SewerageLegend(
	handle: Handle<{
		locale: Locale;
		sewerage: Sewerage | null;
		offers: SewerOffers | null;
		names: Readonly<Record<string, { name: string }>>;
	}>,
) {
	return () => {
		let { locale, names, offers, sewerage } = handle.props;
		let { t } = locale;
		let counts = sewerage === null ? null : sewageCounts(sewerage);
		return (
			<figure
				data-sewerage-legend
				mix={[
					hudSurface(),
					css({
						margin: "0",
						justifySelf: "center",
						inlineSize: "fit-content",
						maxInlineSize: "100%",
						padding: "0.375rem 0.75rem",
						borderRadius: "12px",
						display: "grid",
						gap: "0.375rem",
						fontSize: "0.75rem",
						pointerEvents: "auto",
					}),
				]}
			>
				<div
					mix={css({
						display: "flex",
						flexWrap: "wrap",
						alignItems: "center",
						gap: "0.375rem 0.875rem",
					})}
				>
					<figcaption mix={css({ fontWeight: "800" })}>{t("sewerage.title")}</figcaption>
					{counts === null ? (
						<span>{t("sewerage.loading")}</span>
					) : (
						LEGEND_FATES.map((fate) => (
							<span
								key={fate}
								data-fate={fate}
								mix={css({ display: "flex", alignItems: "center", gap: "0.375rem" })}
							>
								<span
									aria-hidden="true"
									style={{ backgroundColor: SEWAGE_COLORS[fate] }}
									mix={css({ inlineSize: "0.75rem", blockSize: "0.75rem", borderRadius: "3px" })}
								/>
								<span>{t(`sewerage.fates.${fate}`, { count: counts[fate] })}</span>
							</span>
						))
					)}
				</div>
				{offers === null || offers.city.length === 0 || offers.outfall ? null : (
					<span data-needs-outfall mix={css({ color: "var(--hud-muted)" })}>
						{t("sewers.needsOutfall")}
					</span>
				)}
				{offers === null || offers.city.length === 0 || !offers.outfall ? null : (
					<details mix={css({ "& > summary": { cursor: "pointer", fontWeight: "700" } })}>
						<summary>
							{t("sewerage.offers", { count: Object.keys(offers.neighbourhoods).length })}
						</summary>
						<div mix={css({ paddingBlockStart: "0.375rem", maxInlineSize: "20rem" })}>
							<SewerOffersPanel locale={locale} offers={offers} names={names} />
						</div>
					</details>
				)}
			</figure>
		);
	};
}
