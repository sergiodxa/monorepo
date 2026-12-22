/**
 * The card beside the parcel under the pointer while buying land: what it costs, who sells it,
 * how large it is, what it touches and what already stands on it, and whether the treasury can
 * pay, with the button that buys it, so a purchase is always a deliberate second step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { ParcelOffer } from "~/app/services/simulation/land-sales";

import { toUnits } from "~/app/services/simulation/money";

import type { Locale } from "./language";

import { DISPLAY_FONT, hudSurface } from "./hud";

/**
 * What already stands on a parcel in words, roads and buildings each counted only when there
 * are any, so the card never lists "0 buildings".
 */
function standingLine(locale: Locale, standing: ParcelOffer["standing"]): string {
	let { t } = locale;
	let parts = [
		standing.roads > 0 ? t("land.roads", { count: standing.roads }) : null,
		standing.buildings > 0 ? t("land.buildings", { count: standing.buildings }) : null,
	].filter((part): part is string => part !== null);
	let [first = "", second] = parts;
	return second === undefined ? first : t("land.and", { first, second });
}

/** Square metres in a hectare. */
const HECTARE = 10_000;

/** Shows `parcel` at `at`, with what the treasury's `balance` (centavos) leaves to buy it. */
export function ParcelCard(
	handle: Handle<{
		parcel: ParcelOffer;
		seller: string;
		balance: number;
		locale: Locale;
		at: { left: number; top: number };
	}>,
) {
	return () => {
		let { at, balance, locale, parcel, seller } = handle.props;
		let { t } = locale;
		let short = parcel.price - balance;
		let features = (["water", "highwayFrontage"] as const).filter(
			(feature) => parcel.features[feature],
		);
		return (
			<aside
				data-parcel-card
				aria-live="polite"
				style={{ left: `${at.left}px`, top: `${at.top}px` }}
				mix={[
					hudSurface(),
					css({
						position: "absolute",
						zIndex: "3",
						inlineSize: "16rem",
						padding: "0.625rem 0.75rem",
						borderRadius: "14px",
						display: "grid",
						gap: "0.375rem",
						fontSize: "0.8125rem",
						pointerEvents: "auto",
					}),
				]}
			>
				<header mix={css({ display: "grid", gap: "0.125rem" })}>
					<span mix={css({ fontSize: "0.75rem", color: "var(--hud-muted)" })}>
						{t("land.seller", { seller })}
					</span>
					<strong mix={css({ fontFamily: DISPLAY_FONT, fontSize: "1.125rem" })}>
						{locale.money(toUnits(parcel.price))}
					</strong>
					<span>
						{t("land.area", {
							hectares: (parcel.area / HECTARE).toLocaleString(locale.tag, {
								maximumFractionDigits: 1,
							}),
						})}
					</span>
				</header>
				{features.length === 0 ? null : (
					<ul
						mix={css({
							margin: "0",
							padding: "0",
							listStyle: "none",
							display: "flex",
							flexWrap: "wrap",
							gap: "0.25rem",
						})}
					>
						{features.map((feature) => (
							<li
								key={feature}
								data-feature={feature}
								mix={css({
									padding: "0.0625rem 0.5rem",
									borderRadius: "999px",
									background: "var(--hud-well)",
									fontSize: "0.75rem",
								})}
							>
								{t(`land.features.${feature}`)}
							</li>
						))}
					</ul>
				)}
				{parcel.standing.roads + parcel.standing.buildings === 0 ? (
					<p mix={css({ margin: "0", color: "var(--hud-muted)" })}>{t("land.empty")}</p>
				) : (
					<p mix={css({ margin: "0" })}>
						{t("land.standing", { what: standingLine(locale, parcel.standing) })}
					</p>
				)}
				<form
					data-parcel-action
					mix={css({
						margin: "0",
						paddingBlockStart: "0.375rem",
						borderBlockStart: "1px solid var(--hud-edge)",
						fontWeight: "700",
					})}
				>
					{short > 0 ? (
						<span style={{ color: "#c92a2a" }}>
							{t("land.short", { amount: locale.money(toUnits(short)) })}
						</span>
					) : (
						<Button type="submit" size="sm">
							{t("land.buy", { price: locale.money(toUnits(parcel.price)) })}
						</Button>
					)}
				</form>
			</aside>
		);
	};
}
