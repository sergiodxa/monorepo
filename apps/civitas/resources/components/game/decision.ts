/**
 * A simulated government's decision in the player's language: what it changed and the
 * measurement that moved it, as the engine recorded both, so the notice and the history list
 * explain each change without the page re-deriving the rule.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Decision } from "~/app/services/simulation/governance";

import type { Names } from "./engine-messages";
import type { Locale } from "./language";

import { messageOr } from "./names";
import { policyName } from "./policy";

/**
 * Why the government acted: a run of deficit or surplus months for the budget rule, or the
 * share of wages that utility bills took against its limit for tariff relief.
 */
function reasonFor(locale: Locale, decision: Decision): string {
	let { t, percent } = locale;
	if (decision.rule === "tariff-relief") {
		return t("decisions.bills", {
			share: percent(decision.measured),
			limit: percent(decision.threshold),
		});
	}
	let months = Math.abs(decision.measured);
	return decision.measured < 0
		? t("decisions.deficit", { months })
		: t("decisions.surplus", { months });
}

/** The sentence for `decision`, naming the government that took it and why. */
export function decisionText(locale: Locale, names: Names, decision: Decision): string {
	let government = names.governments[decision.government]?.name ?? decision.government;
	let reason = reasonFor(locale, decision);
	let { action } = decision;
	if (action.kind === "tax-rate") {
		let rate = new Intl.NumberFormat(locale.tag, { style: "percent", maximumFractionDigits: 2 });
		let values = {
			government,
			tax: messageOr(locale, `engine.taxes.${action.tax}`, action.tax),
			from: rate.format(action.from),
			to: rate.format(action.to),
			reason,
		};
		return action.to > action.from
			? locale.t("decisions.raised", values)
			: locale.t("decisions.lowered", values);
	}
	let values = { government, policy: policyName(locale, action.policy), reason };
	return action.kind === "enact-policy"
		? locale.t("decisions.enacted", values)
		: locale.t("decisions.repealed", values);
}
