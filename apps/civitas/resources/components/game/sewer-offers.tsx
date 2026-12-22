/**
 * The offer to lay sewers under the streets that have none, by neighbourhood and for the whole
 * city, each with the length and the price the engine quotes, so the player finds where the city
 * still lives on cesspits and sewers it from the networks flyout.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { SewerOffer, SewerOffers } from "~/app/services/simulation/commands";

import { toUnits } from "~/app/services/simulation/money";

import type { Locale } from "./language";

/** A neighbourhood's offer with its name, the costliest first so the largest gaps lead. */
export interface NamedSewerOffer extends SewerOffer {
	neighbourhood: string;
	name: string;
}

/**
 * The neighbourhood offers by `names`, costliest first; a neighbourhood without a name in the
 * mirror keeps its id, so a just-founded one still shows.
 */
export function namedOffers(
	offers: SewerOffers,
	names: Readonly<Record<string, { name: string }>>,
): NamedSewerOffer[] {
	return Object.entries(offers.neighbourhoods)
		.map(([neighbourhood, offer]) => ({
			...offer,
			neighbourhood,
			name: names[neighbourhood]?.name ?? neighbourhood,
		}))
		.sort((a, b) => b.cost - a.cost);
}

/**
 * The sewer offers as forms the page submits with `neighbourhood` (empty for the whole city);
 * before the player has an outfall it says why nothing can be sewered yet, in place of offers
 * the engine would refuse.
 */
export function SewerOffersPanel(
	handle: Handle<{
		locale: Locale;
		offers: SewerOffers;
		names: Readonly<Record<string, { name: string }>>;
	}>,
) {
	return () => {
		let { locale, names, offers } = handle.props;
		let { t } = locale;
		let line = (offer: SewerOffer) =>
			t("sewers.offer", {
				km: offer.length / 1000,
				cost: locale.money(toUnits(offer.cost)),
			});
		if (offers.city.length === 0) {
			return (
				<p data-sewer-offers mix={css({ margin: "0", fontSize: "0.75rem" })}>
					{t("sewers.allSewered")}
				</p>
			);
		}
		if (!offers.outfall) {
			return (
				<p
					data-sewer-offers
					mix={css({ margin: "0", fontSize: "0.75rem", color: "var(--hud-muted)" })}
				>
					{t("sewers.needsOutfall")}
				</p>
			);
		}
		let row = css({
			display: "grid",
			gridTemplateColumns: "1fr auto",
			alignItems: "center",
			gap: "0.125rem 0.5rem",
			margin: "0",
			"& small": { color: "var(--hud-muted)", fontVariantNumeric: "tabular-nums" },
		});
		return (
			<div data-sewer-offers mix={css({ display: "grid", gap: "0.375rem", fontSize: "0.75rem" })}>
				<strong>{t("sewers.title")}</strong>
				{namedOffers(offers, names).map((offer) => (
					<form key={offer.neighbourhood} data-sewer-offer={offer.neighbourhood} mix={row}>
						<input type="hidden" name="neighbourhood" value={offer.neighbourhood} />
						<span>
							{offer.name}
							<br />
							<small>{line(offer)}</small>
						</span>
						<Button type="submit" size="sm" variant="outline">
							{t("sewers.lay")}
						</Button>
					</form>
				))}
				<form data-sewer-offer="" mix={row}>
					<input type="hidden" name="neighbourhood" value="" />
					<span>
						{t("sewers.city")}
						<br />
						<small>{line(offers.city)}</small>
					</span>
					<Button type="submit" size="sm">
						{t("sewers.lay")}
					</Button>
				</form>
			</div>
		);
	};
}
