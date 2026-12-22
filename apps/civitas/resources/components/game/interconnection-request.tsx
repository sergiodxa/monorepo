/**
 * The request to join the region's grid ahead of its era, shown while placing a grid contract L:
 * the government that runs the grid opens it once the city draws enough, so the panel says how
 * much it asks against what the city draws today, and its answer comes back in place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { AgreementOf } from "~/app/services/simulation/agreements";

import type { AgreementAnswer } from "./agreement-request";
import type { Locale } from "./language";
import type { WorldView } from "./view";

import { AgreementRequest } from "./agreement-request";
import { powerText } from "./rail";

/** Terms the panel offers, in years; ten is preselected. */
export const INTERCONNECTION_YEARS: ReadonlyArray<number> = [5, 10, 20];

/** The player's most recent request to join the region's grid, whatever became of it, or null. */
export function latestInterconnection(
	view: Pick<WorldView, "agreements" | "player">,
): AgreementOf<"interconnection"> | null {
	let latest: AgreementOf<"interconnection"> | null = null;
	for (let agreement of Object.values(view.agreements)) {
		if (agreement.kind !== "interconnection" || agreement.terms.grantee !== view.player) continue;
		if (latest === null || agreement.proposedAt >= latest.proposedAt) latest = agreement;
	}
	return latest;
}

/**
 * The answer to show for `agreement`: accepted, or refused with what the city draws against
 * what the grantor asks; nothing while it waits or after it ended.
 */
export function interconnectionAnswer(
	locale: Locale,
	agreement: AgreementOf<"interconnection"> | null,
	grantor: string,
): AgreementAnswer | undefined {
	let response = agreement?.response;
	if (agreement === null || response === undefined || agreement.status === "ended")
		return undefined;
	if (response.accepted)
		return { ok: true, text: locale.t("interconnection.accepted", { grantor }) };
	return {
		ok: false,
		text: locale.t("interconnection.refused", {
			grantor,
			measured: powerText(locale, response.measured ?? 0),
			threshold: powerText(locale, response.threshold ?? 0),
		}),
	};
}

/**
 * The request panel for `grantor`, who opens the grid once the city draws `threshold` kW;
 * `demand` is what it draws now. `held` replaces the form while an agreement holds.
 */
export function InterconnectionRequest(
	handle: Handle<{
		locale: Locale;
		grantor: string;
		threshold: number;
		demand: number;
		held?: string;
		answer?: AgreementAnswer;
	}>,
) {
	return () => {
		let { answer, demand, grantor, held, locale, threshold } = handle.props;
		let { t } = locale;
		let choice = css({ display: "flex", alignItems: "center", gap: "0.375rem" });
		return (
			<AgreementRequest
				title={t("interconnection.title")}
				lead={t("interconnection.lead", { grantor, threshold: powerText(locale, threshold) })}
				ask={t("interconnection.ask", { grantor })}
				held={held}
				answer={answer}
			>
				<span data-interconnection-demand mix={css({ color: "var(--hud-muted)" })}>
					{t("interconnection.demand", { demand: powerText(locale, Math.round(demand)) })}
				</span>
				<fieldset
					data-interconnection-years
					mix={css({ margin: "0", padding: "0", border: "0", display: "grid", gap: "0.125rem" })}
				>
					<legend mix={css({ fontWeight: "700" })}>{t("interconnection.term")}</legend>
					<div mix={css({ display: "flex", flexWrap: "wrap", gap: "0.25rem 0.75rem" })}>
						{INTERCONNECTION_YEARS.map((years) => (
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
			</AgreementRequest>
		);
	};
}
