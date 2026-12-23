/**
 * The river basin offer in the networks menu: when the river arrives fouled by the towns upstream,
 * the player reads how dirty it comes in and from how many residents, picks the city's share of
 * the province's works and a term, and asks; the province's answer shows in the same place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { AgreementOf } from "~/app/services/simulation/agreements";
import type { Command } from "~/app/services/simulation/commands";

import { toUnits } from "~/app/services/simulation/money";
import { CITY_SHARE_MINIMUM } from "~/app/services/simulation/river-basin";
import { riverGrade } from "~/app/services/simulation/river-quality";

import type { AgreementAnswer } from "./agreement-request";
import type { Locale } from "./language";
import type { WorldView } from "./view";

import { AgreementRequest } from "./agreement-request";

/** The shares of the works the city may offer; the province takes none below its minimum. */
export const BASIN_SHARES: ReadonlyArray<number> = [0.3, 0.5, 0.75, 1];

/** Terms the panel offers, in years; five is preselected. */
export const BASIN_YEARS: ReadonlyArray<number> = [2, 5, 10];

/** The river as it comes in from upstream, or null where no towns upstream foul it. */
export function upstreamRiver(view: WorldView) {
	let upstream = view.diagnostics.riverQuality?.upstream;
	if (upstream === undefined || upstream.residents === 0) return null;
	return upstream;
}

/** The player's latest river basin agreement, in force, pending or answered, or null. */
export function basinAgreement(view: WorldView): AgreementOf<"river-basin"> | null {
	let latest: AgreementOf<"river-basin"> | null = null;
	for (let agreement of Object.values(view.agreements)) {
		if (agreement.kind !== "river-basin" || agreement.terms.city !== view.player) continue;
		if (latest === null || agreement.proposedAt >= latest.proposedAt) latest = agreement;
	}
	return latest;
}

/** The `propose-agreement` the offer's form asks for, or null for another form or bad input. */
export function readBasinCommand(data: FormData, view: WorldView): Command | null {
	let share = Number(data.get("share"));
	let years = Number(data.get("years"));
	if (!BASIN_SHARES.includes(share) || !BASIN_YEARS.includes(years)) return null;
	return { type: "propose-agreement", actor: view.player, kind: "river-basin", share, years };
}

/**
 * What the agreement secures while it binds, or that its answer is coming; undefined once it is
 * refused or done, so the form shows again.
 */
export function heldBasin(
	locale: Locale,
	agreement: AgreementOf<"river-basin"> | null,
): string | undefined {
	if (agreement?.status === "proposed") return locale.t("basin.awaiting");
	if (agreement?.status !== "active" || agreement.response?.accepted !== true) return undefined;
	let { cost, share, years } = agreement.terms;
	return locale.t("basin.held", {
		share: locale.percent(share),
		monthly: locale.money(toUnits(Math.round((cost * share) / (years * 12)))),
		years,
	});
}

/** The province's refusal of the latest request in its own terms, or undefined. */
export function basinAnswer(
	locale: Locale,
	agreement: AgreementOf<"river-basin"> | null,
): AgreementAnswer | undefined {
	let response = agreement?.response;
	if (response === undefined || response.accepted) return undefined;
	if (response.reason === "basin-share-short") {
		return {
			ok: false,
			text: locale.t("basin.shareShort", {
				minimum: locale.percent(response.threshold ?? CITY_SHARE_MINIMUM),
			}),
		};
	}
	if (response.reason === "city-discharges-raw") {
		return {
			ok: false,
			text: locale.t("basin.dischargesRaw", {
				raw: locale.integer(Math.round(response.measured ?? 0)),
				allowed: locale.integer(Math.round(response.threshold ?? 0)),
			}),
		};
	}
	return { ok: false, text: locale.t("notice.refused") };
}

/** The offer, shown only where the river comes in fouled from upstream. */
export function BasinOffer(
	handle: Handle<{ locale: Locale; view: WorldView; refusal?: string | null }>,
) {
	return () => {
		let { locale, refusal, view } = handle.props;
		let upstream = upstreamRiver(view);
		if (upstream === null) return null;
		let { t } = locale;
		let agreement = basinAgreement(view);
		let choice = css({ display: "flex", alignItems: "center", gap: "0.375rem" });
		let group = css({ margin: "0", padding: "0", border: "0", display: "grid", gap: "0.125rem" });
		return (
			<div data-basin-offer>
				<AgreementRequest
					title={t("basin.title")}
					lead={t("basin.lead", {
						bod: locale.integer(Math.round(upstream.bod)),
						grade: t(`inspector.riverGrades.${riverGrade(upstream.bod)}`),
						residents: locale.integer(upstream.residents),
						treated: locale.percent(upstream.treated),
					})}
					ask={t("basin.ask")}
					held={heldBasin(locale, agreement)}
					answer={refusal == null ? basinAnswer(locale, agreement) : { ok: false, text: refusal }}
				>
					<strong data-basin-after>
						{t("basin.after", {
							bod: locale.integer(Math.round(upstream.agreedBod)),
							grade: t(`inspector.riverGrades.${riverGrade(upstream.agreedBod)}`),
						})}
					</strong>
					<fieldset data-basin-share mix={group}>
						<legend mix={css({ fontWeight: "700" })}>
							{t("basin.share", { cost: locale.money(upstream.cost) })}
						</legend>
						{BASIN_SHARES.map((share, index) => (
							<label key={share} mix={choice}>
								<input
									type="radio"
									name="share"
									value={String(share)}
									defaultChecked={index === 0}
								/>
								{t("basin.shareOption", {
									share: locale.percent(share),
									amount: locale.money(Math.round(upstream.cost * share)),
								})}
							</label>
						))}
					</fieldset>
					<fieldset data-basin-years mix={group}>
						<legend mix={css({ fontWeight: "700" })}>{t("basin.term")}</legend>
						<div mix={css({ display: "flex", flexWrap: "wrap", gap: "0.25rem 0.75rem" })}>
							{BASIN_YEARS.map((years) => (
								<label key={years} mix={choice}>
									<input
										type="radio"
										name="years"
										value={String(years)}
										defaultChecked={years === 5}
									/>
									{t("water.years", { years })}
								</label>
							))}
						</div>
					</fieldset>
					<span mix={css({ color: "var(--hud-muted)" })}>
						{t("basin.terms", { minimum: locale.percent(CITY_SHARE_MINIMUM) })}
					</span>
				</AgreementRequest>
			</div>
		);
	};
}
