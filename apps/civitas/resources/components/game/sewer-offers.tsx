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
 * The neighbourhood offers by `names`, costliest first, leaving out any with no street left to
 * sewer; a neighbourhood without a name in the mirror keeps its id, so a just-founded one shows.
 */
export function namedOffers(
	offers: SewerOffers,
	names: Readonly<Record<string, { name: string }>>,
): NamedSewerOffer[] {
	return Object.entries(offers.neighbourhoods)
		.filter(([, offer]) => offer.length > 0)
		.map(([neighbourhood, offer]) => ({
			...offer,
			neighbourhood,
			name: names[neighbourhood]?.name ?? neighbourhood,
		}))
		.sort((a, b) => b.cost - a.cost);
}

/**
 * The line that comes first while the city has no outfall, with a button that picks the outfall
 * tool; the form carries `data-action="place-outfall"` so the page tells it from an offer.
 */
export function OutfallFirst(handle: Handle<{ locale: Locale }>) {
	return () => {
		let { t } = handle.props.locale;
		return (
			<form
				data-action="place-outfall"
				data-needs-outfall
				mix={css({ display: "grid", gap: "0.375rem", justifyItems: "start", margin: "0" })}
			>
				<span>{t("sewers.outfallFirst")}</span>
				<Button type="submit" size="sm">
					{t("sewers.placeOutfall")}
				</Button>
			</form>
		);
	};
}

/**
 * The sewer offers as forms the page submits with `neighbourhood` (empty for the whole city).
 * Before the city has an outfall the offers stay listed but disabled under the outfall line;
 * an offer no road joins to the sewers says so and is disabled too.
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
		if (offers.city.length === 0) {
			return (
				<p data-sewer-offers mix={css({ margin: "0", fontSize: "0.75rem" })}>
					{t("sewers.allSewered")}
				</p>
			);
		}
		return (
			<div
				data-sewer-offers
				mix={css({
					display: "grid",
					gap: "0.375rem",
					fontSize: "0.75rem",
					inlineSize: "max-content",
					maxInlineSize: "100%",
				})}
			>
				<strong>{t("sewers.title")}</strong>
				{offers.outfall ? null : <OutfallFirst locale={locale} />}
				{namedOffers(offers, names).map((offer) => (
					<OfferRow
						key={offer.neighbourhood}
						locale={locale}
						offer={offer}
						neighbourhood={offer.neighbourhood}
						name={offer.name}
						outfall={offers.outfall}
					/>
				))}
				<OfferRow
					locale={locale}
					offer={offers.city}
					neighbourhood=""
					name={t("sewers.city")}
					outfall={offers.outfall}
					primary
				/>
			</div>
		);
	};
}

/**
 * One offer: its name, length and price, the lots waiting for it, and its button, disabled
 * while the city has no outfall or while no road joins these streets to the sewers.
 */
function OfferRow(
	handle: Handle<{
		locale: Locale;
		offer: SewerOffer;
		neighbourhood: string;
		name: string;
		outfall: boolean;
		primary?: boolean;
	}>,
) {
	return () => {
		let { locale, name, neighbourhood, offer, outfall, primary } = handle.props;
		let { t } = locale;
		let usable = outfall && offer.joined;
		return (
			<form
				data-sewer-offer={neighbourhood}
				mix={css({
					display: "grid",
					gridTemplateColumns: "minmax(0, 1fr) auto",
					alignItems: "center",
					gap: "0.125rem 0.75rem",
					margin: "0",
					"& small": { color: "var(--hud-muted)", fontVariantNumeric: "tabular-nums" },
				})}
			>
				<input type="hidden" name="neighbourhood" value={neighbourhood} />
				<span>
					{name}
					<br />
					<small>
						{t("sewers.offer", {
							km: offer.length / 1000,
							cost: locale.money(toUnits(offer.cost)),
						})}
					</small>
					{offer.waiting > 0 ? (
						<>
							<br />
							<small data-sewer-waiting>{t("sewers.waiting", { count: offer.waiting })}</small>
						</>
					) : null}
				</span>
				<Button
					type="submit"
					size="sm"
					variant={primary === true ? "solid" : "outline"}
					disabled={!usable}
				>
					{t("sewers.lay")}
				</Button>
				{outfall && !offer.joined ? (
					<small data-sewer-unjoined mix={css({ gridColumn: "1 / -1", maxInlineSize: "22rem" })}>
						{t("sewers.unjoined")}
					</small>
				) : null}
			</form>
		);
	};
}
