/**
 * The panel that opens when the player places a water source or power plant no line of the city
 * reaches: it says so, what joining it would take and cost, and lets them connect it, build it
 * alone or step back, so a source never goes up feeding nobody without the player knowing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { ConnectionOffer } from "~/app/services/simulation/commands";

import { toUnits } from "~/app/services/simulation/money";

import type { Locale } from "./language";

/**
 * The lines `offer` lays, in words: "water main and power line", in the order the engine lists
 * them, with their longest length and what they cost together.
 */
export function connectionLine(locale: Locale, offer: ConnectionOffer): string {
	let { t } = locale;
	let lines = offer.networks.map((network) => t(`connection.lines.${network}`));
	return t("connection.offer", {
		lines: new Intl.ListFormat(locale.tag, { type: "conjunction" }).format(lines),
		length: (offer.length / 1000).toLocaleString(locale.tag, { maximumFractionDigits: 1 }),
		cost: locale.money(toUnits(offer.cost)),
	});
}

/**
 * Shows `offer` for the building the player just placed; its buttons submit `choice` as
 * `connect`, `alone` or `cancel`, which the game answers.
 */
export function ConnectionPanel(
	handle: Handle<{
		offer: ConnectionOffer;
		/** What building and lines cost together, in currency units, once the engine priced them. */
		total?: number;
		locale: Locale;
	}>,
) {
	return () => {
		let { locale, offer, total } = handle.props;
		let { t } = locale;
		return (
			<form
				data-connection-panel
				aria-label={t("connection.group")}
				mix={css({
					display: "grid",
					gap: "0.375rem",
					fontSize: "0.8125rem",
					maxInlineSize: "22rem",
				})}
			>
				<strong>{t("connection.apart")}</strong>
				<span data-connection-offer>{connectionLine(locale, offer)}</span>
				{total === undefined ? null : (
					<span data-connection-total mix={css({ fontWeight: "700" })}>
						{t("connection.total", { cost: locale.money(total) })}
					</span>
				)}
				<div mix={css({ display: "flex", flexWrap: "wrap", gap: "0.5rem" })}>
					<Button type="submit" size="sm" name="choice" value="connect">
						{t("connection.connect")}
					</Button>
					<Button type="submit" size="sm" variant="outline" name="choice" value="alone">
						{t("connection.alone")}
					</Button>
					<Button type="submit" size="sm" variant="ghost" name="choice" value="cancel">
						{t("connection.cancel")}
					</Button>
				</div>
			</form>
		);
	};
}
