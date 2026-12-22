/**
 * The request for bulk water by aqueduct, shown while placing a reception station: a station
 * delivers only what an agreement buys, so the player picks a daily volume and a term, reads the
 * seller's price and drought cut, and asks from the same panel.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { AgreementOf } from "~/app/services/simulation/agreements";

import {
	BULK_WATER_CAPACITIES,
	BULK_WATER_DROUGHT_CUT,
	BULK_WATER_PRICE,
} from "~/app/services/simulation/regional-water";

import type { AgreementAnswer } from "./agreement-request";
import type { Locale } from "./language";
import type { WorldView } from "./view";

import { AgreementRequest } from "./agreement-request";

/** Terms the panel offers, in years; ten is preselected, long enough to repay a station. */
export const WATER_YEARS: ReadonlyArray<number> = [5, 10, 20, 30];

/**
 * The player's bulk-water agreement that still binds, active or awaiting an answer, or null; a
 * station without one delivers nothing.
 */
export function waterAgreement(
	view: Pick<WorldView, "agreements" | "player">,
): AgreementOf<"bulk-water"> | null {
	for (let agreement of Object.values(view.agreements)) {
		if (agreement.kind !== "bulk-water" || agreement.terms.buyer !== view.player) continue;
		if (agreement.status === "active" || agreement.status === "proposed") return agreement;
	}
	return null;
}

/** What a bulk-water agreement secures, in a line, or that its answer is still to come. */
export function heldWater(
	locale: Locale,
	agreement: AgreementOf<"bulk-water">,
	seller: string,
): string {
	if (agreement.status === "proposed") return locale.t("water.awaiting", { seller });
	return locale.t("water.held", {
		seller,
		capacity: locale.integer(agreement.terms.capacity),
		years: agreement.terms.years,
		price: locale.price(agreement.terms.pricePerCubicMetre),
	});
}

/** The request panel; `held` comes from `heldWater` and hides the form while it holds. */
export function WaterRequest(
	handle: Handle<{ locale: Locale; held?: string; answer?: AgreementAnswer }>,
) {
	return () => {
		let { answer, held, locale } = handle.props;
		let { t } = locale;
		let choice = css({ display: "flex", alignItems: "center", gap: "0.375rem" });
		let group = css({ margin: "0", padding: "0", border: "0", display: "grid", gap: "0.125rem" });
		return (
			<AgreementRequest
				title={t("water.title")}
				lead={t("water.lead")}
				ask={t("water.ask")}
				held={held}
				answer={answer}
			>
				<fieldset data-water-capacity mix={group}>
					<legend mix={css({ fontWeight: "700" })}>{t("water.capacity")}</legend>
					{BULK_WATER_CAPACITIES.map((capacity, index) => (
						<label key={capacity} mix={choice}>
							<input
								type="radio"
								name="capacity"
								value={String(capacity)}
								defaultChecked={index === 0}
							/>
							{t("water.perDay", { amount: locale.integer(capacity) })}
						</label>
					))}
				</fieldset>
				<fieldset data-water-years mix={group}>
					<legend mix={css({ fontWeight: "700" })}>{t("water.term")}</legend>
					<div mix={css({ display: "flex", flexWrap: "wrap", gap: "0.25rem 0.75rem" })}>
						{WATER_YEARS.map((years) => (
							<label key={years} mix={choice}>
								<input
									type="radio"
									name="years"
									value={String(years)}
									defaultChecked={years === 10}
								/>
								{t("water.years", { years })}
							</label>
						))}
					</div>
				</fieldset>
				<span data-water-terms mix={css({ color: "var(--hud-muted)" })}>
					{t("water.terms", {
						price: locale.price(BULK_WATER_PRICE),
						cut: locale.integer(BULK_WATER_DROUGHT_CUT * 100),
					})}
				</span>
			</AgreementRequest>
		);
	};
}
