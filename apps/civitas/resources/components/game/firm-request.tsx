/**
 * A firm's request to open a building in the city, such as a private university: what it brings,
 * the answers the player gives it, and the site the player picks, sent as the agreement's answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { AgreementOf } from "~/app/services/simulation/agreements";
import type { Command } from "~/app/services/simulation/commands";

import { programmeOf } from "~/app/services/simulation/higher-education";

import type { Locale } from "./language";
import type { WorldView } from "./view";

import { GameButton } from "./hud";
import { messageOr } from "./names";

/** The request a firm is waiting on the player to answer, or null while there is none. */
export function openFirmRequest(
	view: Pick<WorldView, "agreements" | "player">,
): AgreementOf<"firm-request"> | null {
	for (let agreement of Object.values(view.agreements)) {
		if (agreement.kind !== "firm-request" || agreement.status !== "proposed") continue;
		if (agreement.terms.grantee === view.player) return agreement;
	}
	return null;
}

/**
 * The answer that accepts `agreement` with the footprint `placement` puts where the player points,
 * so the site tool previews and builds through the firm's request; null for any other command.
 */
export function siteAnswer(
	agreement: AgreementOf<"firm-request">,
	placement: Command | null,
): Command | null {
	if (placement?.type !== "place-building" || placement.building !== agreement.terms.building) {
		return null;
	}
	return {
		type: "respond-agreement",
		actor: placement.actor,
		agreement: agreement.id,
		accept: true,
		site: { x: placement.x, y: placement.y },
	};
}

/**
 * What the firm offers, in the order a player weighs it: the seats and the degrees, the jobs, the
 * residents whose families could pay, and the day the offer lapses.
 */
export function firmRequestLines(locale: Locale, agreement: AgreementOf<"firm-request">): string[] {
	let { t } = locale;
	let { terms } = agreement;
	let degrees = terms.programmes.map((id) => {
		let awards = programmeOf(id)?.awards ?? id;
		return messageOr(locale, `qualifications.${awards}`, awards);
	});
	return [
		t("firmRequest.seats", {
			seats: terms.seats,
			degrees: new Intl.ListFormat(locale.tag).format(degrees),
		}),
		t("firmRequest.jobs", { jobs: terms.jobs }),
		t("firmRequest.paying", { paying: terms.paying }),
		t("firmRequest.expires", { date: locale.day(terms.expiresAt) }),
	];
}

/** The request's card, whose buttons the page reads by value: `site`, `later` or `decline`. */
export function FirmRequestCard(
	handle: Handle<{ locale: Locale; agreement: AgreementOf<"firm-request"> }>,
) {
	return () => {
		let { locale, agreement } = handle.props;
		let { t } = locale;
		return (
			<form
				data-firm-request={agreement.id}
				mix={css({ display: "grid", gap: "0.5rem", margin: "0", maxInlineSize: "24rem" })}
			>
				<strong>
					{messageOr(
						locale,
						`firmRequest.title.${agreement.terms.request}`,
						t("firmRequest.title.other"),
					)}
				</strong>
				<ul mix={css({ margin: "0", paddingInlineStart: "1.1rem", fontSize: "0.8125rem" })}>
					{firmRequestLines(locale, agreement).map((line) => (
						<li key={line}>{line}</li>
					))}
				</ul>
				<small mix={css({ color: "var(--hud-muted)" })}>{t("firmRequest.free")}</small>
				<div mix={css({ display: "flex", flexWrap: "wrap", gap: "0.375rem" })}>
					<GameButton name="intent" value="site">
						{t("firmRequest.site")}
					</GameButton>
					<Button type="submit" size="sm" variant="ghost" name="intent" value="later">
						{t("firmRequest.later")}
					</Button>
					<Button type="submit" size="sm" variant="ghost" name="intent" value="decline">
						{t("firmRequest.decline")}
					</Button>
				</div>
			</form>
		);
	};
}

/** The line shown while the player picks the site, with a button valued `cancel` to stop. */
export function FirmSiting(
	handle: Handle<{ locale: Locale; agreement: AgreementOf<"firm-request"> }>,
) {
	return () => {
		let { locale, agreement } = handle.props;
		let { t } = locale;
		return (
			<form
				data-firm-siting={agreement.id}
				mix={css({ display: "flex", alignItems: "center", gap: "0.75rem", margin: "0" })}
			>
				<span mix={css({ fontSize: "0.8125rem" })}>
					{messageOr(
						locale,
						`firmRequest.siting.${agreement.terms.request}`,
						t("firmRequest.siting.other"),
					)}
				</span>
				<Button type="submit" size="sm" variant="ghost" name="intent" value="cancel">
					{t("firmRequest.cancel")}
				</Button>
			</form>
		);
	};
}
